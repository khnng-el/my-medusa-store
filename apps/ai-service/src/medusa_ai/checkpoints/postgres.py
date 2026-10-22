import re
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from importlib.resources import files
from typing import Any, Literal

import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from pydantic import ValidationError

from .authority import AuthorityIssuer, AuthorityProof, binding_digest, session_digest
from .contracts import (
    BudgetUsage,
    CallKind,
    CheckpointError,
    CheckpointProgress,
    ExecutionBinding,
    ExecutionClaim,
    ResumeCheckpoint,
    RunIntent,
    RunLimits,
    RunView,
)
from .native import NativeSnapshot

Connection = psycopg.AsyncConnection[dict[str, Any]]
Row = dict[str, Any]


@dataclass(frozen=True)
class CheckpointDatabase:
    database: str
    user: str
    host: str = "127.0.0.1"
    port: int = 5432
    password: str = field(default="", repr=False)

    def __post_init__(self) -> None:
        if (
            not re.fullmatch(r"medusa_ai_checkpoint_[a-z0-9_]+", self.database)
            or len(self.database) > 63
            or not self.user
            or not self.host
            or type(self.port) is not int
            or not 1 <= self.port <= 65535
        ):
            raise ValueError("Invalid checkpoint database configuration")


class PostgresCheckpointStore:
    """Own AI database only. No full graph state, commerce SQL or implicit migration."""

    def __init__(self, database: CheckpointDatabase, verifier: AuthorityIssuer) -> None:
        self._database = database
        self._verifier = verifier

    @asynccontextmanager
    async def _transaction(self) -> AsyncIterator[Connection]:
        config = self._database
        try:
            async with await psycopg.AsyncConnection.connect(
                host=config.host,
                port=config.port,
                dbname=config.database,
                user=config.user,
                password=config.password,
                connect_timeout=3,
                options="-c statement_timeout=3000 -c lock_timeout=1000",
                row_factory=dict_row,
            ) as conn:
                yield conn
        except psycopg.Error:
            raise CheckpointError("storage_unavailable") from None

    async def migrate(self) -> None:
        async with self._transaction() as conn:
            version = await (await conn.execute("SHOW server_version_num")).fetchone()
            if version is None or int(version["server_version_num"]) < 150000:
                raise CheckpointError("incompatible")
            await conn.execute("SELECT pg_advisory_xact_lock(74204101)")
            await conn.execute("CREATE SCHEMA IF NOT EXISTS ai_checkpoint")
            await conn.execute(
                "CREATE TABLE IF NOT EXISTS ai_checkpoint.schema_version "
                "(singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton), version integer NOT NULL)"
            )
            versions = await (
                await conn.execute("SELECT version FROM ai_checkpoint.schema_version")
            ).fetchall()
            if versions not in [[], [{"version": 1}], [{"version": 2}]]:
                raise CheckpointError("incompatible")
            if not versions:
                source = files("medusa_ai.checkpoints").joinpath("migrations/001_checkpoint.sql")
                await conn.execute(source.read_text(encoding="utf-8"))
                await conn.execute("INSERT INTO ai_checkpoint.schema_version(version) VALUES (1)")
            if versions != [{"version": 2}]:
                source = files("medusa_ai.checkpoints").joinpath("migrations/002_native_execution.sql")
                await conn.execute(source.read_text(encoding="utf-8"))
                await conn.execute("UPDATE ai_checkpoint.schema_version SET version=2")

    async def assert_ready(self) -> None:
        async with self._transaction() as conn:
            rows = await (await conn.execute("SELECT version FROM ai_checkpoint.schema_version")).fetchall()
            if rows != [{"version": 2}]:
                raise CheckpointError("incompatible")
            await conn.execute("SELECT started_at,execution_fence,execution_until FROM ai_checkpoint.runs LIMIT 0")
            await conn.execute("SELECT native_cursor FROM ai_checkpoint.checkpoints LIMIT 0")

    async def _now(self, conn: Connection) -> int:
        row = await (
            await conn.execute(
                "SELECT floor(extract(epoch FROM clock_timestamp())*1000)::bigint AS now_ms"
            )
        ).fetchone()
        if row is None:
            raise CheckpointError("storage_unavailable")
        return int(row["now_ms"])

    def _match_thread(self, row: Row, binding: ExecutionBinding) -> None:
        if row["binding_digest"] != binding_digest(binding):
            raise CheckpointError("unauthorized")

    def _view(self, row: Row, *, replayed: bool = False) -> RunView:
        try:
            limits = RunLimits.model_validate(row["limits"])
            usage = BudgetUsage.model_validate(row["usage"])
            if (
                usage.model_calls > limits.model_calls
                or usage.tool_calls > limits.tool_calls
                or usage.retries > limits.retries
            ):
                raise ValueError("Invalid ledger")
            return RunView(
                thread_id=row["thread_id"],
                run_id=row["id"],
                revision=row["revision"],
                status=row["status"],
                limits=limits,
                usage=usage,
                deadline_at=row["deadline_at"],
                checkpoint_expires_at=row["checkpoint_expires_at"],
                latest_checkpoint_id=row["latest_checkpoint_id"],
                replayed=replayed,
            )
        except (ValidationError, ValueError, KeyError, TypeError):
            raise CheckpointError("incompatible") from None

    def _active(self, row: Row, now: int) -> None:
        if row["status"] != "active":
            raise CheckpointError("closed")
        if row["deadline_at"] <= now or row["checkpoint_expires_at"] <= now:
            raise CheckpointError("expired")

    def _cas(self, row: Row, expected_revision: int) -> None:
        if type(expected_revision) is not int or expected_revision != row["revision"]:
            raise CheckpointError("conflict")

    def _fence(self, row: Row, now: int, fence: int | None) -> None:
        if row["execution_fence"] == 0 and fence is not None:
            raise CheckpointError("conflict")
        if row["execution_fence"] and (
            type(fence) is not int or fence != row["execution_fence"] or row["execution_until"] <= now
        ):
            raise CheckpointError("conflict")

    async def _authorized_run(
        self,
        conn: Connection,
        proof: AuthorityProof,
        run_id: str,
    ) -> tuple[Row, int]:
        binding = self._verifier.verify(proof)
        row = await (
            await conn.execute(
                "SELECT r.*, t.binding_digest, t.session_revision AS current_session_revision "
                "FROM ai_checkpoint.runs r "
                "JOIN ai_checkpoint.threads t ON r.thread_id=t.id "
                "WHERE r.id=%s AND t.session_id=%s FOR UPDATE OF t, r",
                (run_id, binding.session_id),
            )
        ).fetchone()
        now = await self._now(conn)
        binding = self._verifier.verify(proof, now_ms=now)
        if row is None:
            raise CheckpointError("unauthorized")
        self._match_thread(row, binding)
        if (
            row["session_revision"] != binding.session_revision
            or row["current_session_revision"] != binding.session_revision
        ):
            raise CheckpointError("unauthorized")
        self._view(row)
        return row, now

    async def open_run(
        self,
        proof: AuthorityProof,
        intent: RunIntent,
        limits: RunLimits | None = None,
    ) -> RunView:
        binding = self._verifier.verify(proof)
        try:
            intent = RunIntent.model_validate(intent)
            limits = RunLimits.model_validate(limits or RunLimits())
        except ValidationError:
            raise CheckpointError("invalid_checkpoint") from None
        async with self._transaction() as conn:
            await conn.execute(
                "SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))", (binding.session_id,)
            )
            await conn.execute(
                "INSERT INTO ai_checkpoint.threads(id,session_id,binding_digest,session_revision,expires_at) "
                "VALUES (%s,%s,%s,%s,%s) ON CONFLICT (session_id) DO NOTHING",
                (
                    str(uuid.uuid4()),
                    binding.session_id,
                    binding_digest(binding),
                    binding.session_revision,
                    binding.session_expires_at,
                ),
            )
            thread = await (
                await conn.execute(
                    "SELECT * FROM ai_checkpoint.threads WHERE session_id=%s FOR UPDATE",
                    (binding.session_id,),
                )
            ).fetchone()
            now = await self._now(conn)
            binding = self._verifier.verify(proof, now_ms=now)
            if thread is None:
                raise CheckpointError("storage_unavailable")
            self._match_thread(thread, binding)
            if binding.session_revision < thread["session_revision"]:
                raise CheckpointError("conflict")
            deleted = await (
                await conn.execute(
                    "SELECT invalid_until FROM ai_checkpoint.deleted_sessions WHERE session_digest=%s",
                    (session_digest(binding.session_id),),
                )
            ).fetchone()
            if deleted and deleted["invalid_until"] > now:
                raise CheckpointError("deleted")
            existing = await (
                await conn.execute(
                    "SELECT * FROM ai_checkpoint.runs WHERE thread_id=%s AND request_key=%s",
                    (thread["id"], intent.request_key),
                )
            ).fetchone()
            if existing:
                view = self._view(existing, replayed=True)
                if (
                    existing["input_digest"] != intent.input_digest
                    or existing["session_revision"] != binding.session_revision
                    or view.limits != limits
                ):
                    raise CheckpointError("conflict")
                self._active(existing, now)
                return view
            active = await (
                await conn.execute(
                    "SELECT id FROM ai_checkpoint.runs WHERE thread_id=%s AND status='active' AND deadline_at>%s",
                    (thread["id"], now),
                )
            ).fetchone()
            if active:
                raise CheckpointError("conflict")
            row = await (
                await conn.execute(
                    "INSERT INTO ai_checkpoint.runs(id,thread_id,request_key,input_digest,session_revision,"
                    "limits,usage,deadline_at,checkpoint_expires_at,started_at) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *",
                    (
                        str(uuid.uuid4()),
                        thread["id"],
                        intent.request_key,
                        intent.input_digest,
                        binding.session_revision,
                        Jsonb(limits.model_dump(by_alias=True)),
                        Jsonb(BudgetUsage().model_dump(by_alias=True)),
                        min(proof.issued_at + limits.deadline_ms, proof.expires_at, binding.session_expires_at),
                        min(now + limits.retention_ms, binding.session_expires_at),
                        proof.issued_at,
                    ),
                )
            ).fetchone()
            if row is None:
                raise CheckpointError("storage_unavailable")
            await conn.execute(
                "UPDATE ai_checkpoint.threads SET session_revision=%s WHERE id=%s",
                (binding.session_revision, thread["id"]),
            )
            return self._view(row)

    async def reserve_call(
        self,
        proof: AuthorityProof,
        run_id: str,
        expected_revision: int,
        kind: CallKind,
        *,
        fence: int | None = None,
    ) -> RunView:
        self._verifier.verify(proof)
        field_names = {"model": "modelCalls", "tool": "toolCalls", "retry": "retries"}
        if kind not in field_names:
            raise CheckpointError("invalid_checkpoint")
        async with self._transaction() as conn:
            row, now = await self._authorized_run(conn, proof, run_id)
            self._active(row, now)
            self._fence(row, now, fence)
            self._cas(row, expected_revision)
            field_name = field_names[kind]
            usage = dict(row["usage"])
            if usage[field_name] >= row["limits"][field_name]:
                raise CheckpointError("budget_exceeded")
            usage[field_name] += 1
            await conn.execute(
                "UPDATE ai_checkpoint.runs SET usage=%s,revision=revision+1 WHERE id=%s",
                (Jsonb(usage), run_id),
            )
            return self._view(row | {"usage": usage, "revision": row["revision"] + 1})

    async def save(
        self,
        proof: AuthorityProof,
        run_id: str,
        expected_revision: int,
        progress: CheckpointProgress,
        *,
        fence: int | None = None,
        native: NativeSnapshot | None = None,
    ) -> ResumeCheckpoint:
        self._verifier.verify(proof)
        try:
            progress = CheckpointProgress.model_validate(progress)
            if native is not None:
                native = NativeSnapshot.model_validate(native)
        except ValidationError:
            raise CheckpointError("invalid_checkpoint") from None
        async with self._transaction() as conn:
            row, now = await self._authorized_run(conn, proof, run_id)
            self._active(row, now)
            self._fence(row, now, fence)
            self._cas(row, expected_revision)
            if row["checkpoint_count"] >= 64:
                raise CheckpointError("budget_exceeded")
            checkpoint_id, revision = str(uuid.uuid4()), row["revision"] + 1
            await conn.execute(
                "INSERT INTO ai_checkpoint.checkpoints(id,run_id,thread_id,revision,progress,expires_at,native_cursor) "
                "VALUES (%s,%s,%s,%s,%s,%s,%s)",
                (
                    checkpoint_id,
                    run_id,
                    row["thread_id"],
                    revision,
                    Jsonb(progress.model_dump(by_alias=True)),
                    row["checkpoint_expires_at"],
                    Jsonb(native.model_dump()) if native is not None else None,
                ),
            )
            await conn.execute(
                "UPDATE ai_checkpoint.runs SET latest_checkpoint_id=%s,revision=%s,"
                "checkpoint_count=checkpoint_count+1 WHERE id=%s",
                (checkpoint_id, revision, run_id),
            )
            return ResumeCheckpoint(
                run=self._view(row | {"latest_checkpoint_id": checkpoint_id, "revision": revision}),
                checkpoint_id=checkpoint_id,
                checkpoint_revision=revision,
                progress=progress,
            )

    async def load_for_resume(self, proof: AuthorityProof, run_id: str) -> ResumeCheckpoint:
        self._verifier.verify(proof)
        async with self._transaction() as conn:
            row, now = await self._authorized_run(conn, proof, run_id)
            self._active(row, now)
            checkpoint = await (
                await conn.execute(
                    "SELECT * FROM ai_checkpoint.checkpoints WHERE id=%s AND run_id=%s AND thread_id=%s",
                    (row["latest_checkpoint_id"], run_id, row["thread_id"]),
                )
            ).fetchone()
            if checkpoint is None:
                raise CheckpointError("not_found")
            if checkpoint["expires_at"] <= now:
                raise CheckpointError("expired")
            try:
                return ResumeCheckpoint(
                    run=self._view(row),
                    checkpoint_id=checkpoint["id"],
                    checkpoint_revision=checkpoint["revision"],
                    progress=CheckpointProgress.model_validate(checkpoint["progress"]),
                )
            except ValidationError:
                raise CheckpointError("incompatible") from None

    async def close_run(
        self,
        proof: AuthorityProof,
        run_id: str,
        expected_revision: int,
        status: Literal["completed", "failed"],
        *,
        fence: int | None = None,
    ) -> RunView:
        self._verifier.verify(proof)
        if status not in {"completed", "failed"}:
            raise CheckpointError("invalid_checkpoint")
        async with self._transaction() as conn:
            row, now = await self._authorized_run(conn, proof, run_id)
            self._active(row, now)
            self._fence(row, now, fence)
            self._cas(row, expected_revision)
            await conn.execute(
                "UPDATE ai_checkpoint.runs SET status=%s,revision=revision+1 WHERE id=%s",
                (status, run_id),
            )
            return self._view(row | {"status": status, "revision": row["revision"] + 1})

    async def claim_execution(self, proof: AuthorityProof, run_id: str, expected_revision: int) -> ExecutionClaim:
        async with self._transaction() as conn:
            row, now = await self._authorized_run(conn, proof, run_id)
            self._active(row, now)
            self._cas(row, expected_revision)
            if row["execution_until"] > now:
                raise CheckpointError("conflict")
            fence = row["execution_fence"] + 1
            until = min(now + 2000, row["deadline_at"], proof.expires_at)
            await conn.execute("UPDATE ai_checkpoint.runs SET execution_fence=%s,execution_until=%s,revision=revision+1 WHERE id=%s",
                               (fence, until, run_id))
            return ExecutionClaim(run=self._view(row | {"revision": row["revision"] + 1}),
                                  fence=fence, started_at=row["started_at"], lease_until=until)

    async def renew_execution(self, proof: AuthorityProof, run_id: str, fence: int) -> int:
        async with self._transaction() as conn:
            row, now = await self._authorized_run(conn, proof, run_id)
            self._active(row, now)
            if row["execution_fence"] == 0:
                raise CheckpointError("conflict")
            self._fence(row, now, fence)
            until = min(now + 2000, row["deadline_at"], proof.expires_at)
            await conn.execute("UPDATE ai_checkpoint.runs SET execution_until=%s WHERE id=%s", (until, run_id))
            return int(until)

    async def save_native(self, proof: AuthorityProof, run_id: str, expected_revision: int,
                          progress: CheckpointProgress, snapshot: NativeSnapshot, *, fence: int) -> ResumeCheckpoint:
        if type(fence) is not int or fence <= 0:
            raise CheckpointError("conflict")
        return await self.save(proof, run_id, expected_revision, progress, fence=fence, native=snapshot)

    async def load_native(self, proof: AuthorityProof, run_id: str, *, fence: int) -> NativeSnapshot | None:
        async with self._transaction() as conn:
            row, now = await self._authorized_run(conn, proof, run_id)
            self._active(row, now)
            if row["execution_fence"] == 0:
                raise CheckpointError("conflict")
            self._fence(row, now, fence)
            if row["latest_checkpoint_id"] is None:
                return None
            checkpoint = await (await conn.execute("SELECT native_cursor,expires_at FROM ai_checkpoint.checkpoints WHERE id=%s AND run_id=%s",
                                (row["latest_checkpoint_id"], run_id))).fetchone()
            if checkpoint is None or checkpoint["expires_at"] <= now:
                raise CheckpointError("expired")
            if checkpoint["native_cursor"] is None:
                raise CheckpointError("incompatible")
            try:
                return NativeSnapshot.model_validate(checkpoint["native_cursor"])
            except ValidationError:
                raise CheckpointError("incompatible") from None

    async def delete_session(self, proof: AuthorityProof) -> None:
        binding = self._verifier.verify(proof)
        async with self._transaction() as conn:
            await conn.execute(
                "SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))", (binding.session_id,)
            )
            thread = await (
                await conn.execute(
                    "SELECT * FROM ai_checkpoint.threads WHERE session_id=%s FOR UPDATE",
                    (binding.session_id,),
                )
            ).fetchone()
            binding = self._verifier.verify(proof, now_ms=await self._now(conn))
            if thread:
                self._match_thread(thread, binding)
            await conn.execute(
                "INSERT INTO ai_checkpoint.deleted_sessions(session_digest,invalid_until) VALUES (%s,%s) "
                "ON CONFLICT (session_digest) DO UPDATE SET invalid_until="
                "greatest(ai_checkpoint.deleted_sessions.invalid_until,excluded.invalid_until)",
                (session_digest(binding.session_id), binding.session_expires_at),
            )
            await conn.execute(
                "DELETE FROM ai_checkpoint.threads WHERE session_id=%s", (binding.session_id,)
            )

    async def purge_expired(self) -> int:
        async with self._transaction() as conn:
            now = await self._now(conn)
            cursor = await conn.execute(
                "DELETE FROM ai_checkpoint.checkpoints WHERE expires_at<=%s", (now,)
            )
            count = cursor.rowcount
            await conn.execute("DELETE FROM ai_checkpoint.threads WHERE expires_at<=%s", (now,))
            await conn.execute(
                "DELETE FROM ai_checkpoint.deleted_sessions WHERE invalid_until<=%s", (now,)
            )
            return count
