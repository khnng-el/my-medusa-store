"""Owned, unseeded PostgreSQL checks, separate from network-blocked offline pytest."""

import argparse
import asyncio
import getpass
import hashlib
import importlib.util
import json
import os
import re
import secrets
import sys
import uuid
from dataclasses import replace
from datetime import UTC, datetime
from pathlib import Path

import psycopg
from psycopg import sql

TEST_KEY = b"checkpoint-integration-test-key-v1"
OWNED = re.compile(r"^medusa_ai_checkpoint_test_\d{14}_[a-f0-9]{8}$")


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


async def worker(mode):
    from medusa_ai.checkpoints.authority import AuthorityIssuer, epoch_ms
    from medusa_ai.checkpoints.contracts import CheckpointError, ExecutionBinding
    from medusa_ai.checkpoints.postgres import CheckpointDatabase, PostgresCheckpointStore

    data = json.loads(sys.stdin.read())
    if data.get("packageRoot"):
        assert Path(sys.modules[PostgresCheckpointStore.__module__].__file__).is_relative_to(
            data["packageRoot"]
        )
    assert OWNED.fullmatch(data["database"])
    issuer = AuthorityIssuer(TEST_KEY)
    binding = ExecutionBinding.model_validate(data["binding"])
    proof = issuer.issue(binding, min(epoch_ms() + 19000, binding.session_expires_at))
    store = PostgresCheckpointStore(
        CheckpointDatabase(database=data["database"], user=getpass.getuser()), issuer
    )
    try:
        if mode == "restart":
            result = await store.load_for_resume(proof, data["runId"])
            output = {
                "checkpointId": result.checkpoint_id,
                "usage": result.run.usage.wire(),
                "revision": result.run.revision,
                "requiresRevalidation": result.requires_revalidation,
            }
        else:
            result = await store.reserve_call(proof, data["runId"], data["revision"], "model")
            output = {"code": "ok", "revision": result.revision}
    except CheckpointError as error:
        output = {"code": error.code}
    print(json.dumps(output))


async def run(evidence_dir, package_root=None):
    assert importlib.util.find_spec("medusa_ai.checkpoints.postgres") is not None, (
        "Missing PostgreSQL checkpoint storage"
    )
    from medusa_ai.checkpoints.authority import AuthorityIssuer, epoch_ms
    from medusa_ai.checkpoints.contracts import (
        CheckpointError,
        CheckpointProgress,
        ExecutionBinding,
        RunIntent,
        RunLimits,
    )
    from medusa_ai.checkpoints.postgres import CheckpointDatabase, PostgresCheckpointStore

    if package_root:
        assert Path(sys.modules[PostgresCheckpointStore.__module__].__file__).is_relative_to(
            package_root
        )

    evidence_dir.mkdir(parents=True, exist_ok=True)
    database = (
        "medusa_ai_checkpoint_test_"
        + datetime.now(UTC).strftime("%Y%m%d%H%M%S")
        + "_"
        + secrets.token_hex(4)
    )
    assert OWNED.fullmatch(database) and len(database) <= 63
    role = getpass.getuser()
    issuer = AuthorityIssuer(TEST_KEY)
    store = PostgresCheckpointStore(CheckpointDatabase(database=database, user=role), issuer)
    report = {
        "database": database,
        "tests": [],
        "ownedProcessIds": [],
        "ownedRunnerPid": os.getpid(),
        "packageRootVerified": str(package_root) if package_root else None,
        "created": False,
        "cleaned": False,
        "providerCalls": 0,
        "catalogSeeded": False,
    }

    async def connect(db):
        return await psycopg.AsyncConnection.connect(
            host="127.0.0.1",
            port=5432,
            dbname=db,
            user=role,
            password="",
            autocommit=True,
            connect_timeout=3,
        )

    async def query(statement, params=()):
        async with await connect(database) as conn:
            cursor = await conn.execute(statement, params)
            return await cursor.fetchall() if cursor.description else []

    def success(name):
        report["tests"].append(name)
        print("PASS", name, flush=True)

    async def denied(code, operation):
        try:
            await operation
        except CheckpointError as error:
            assert error.code == code, (code, error.code)
            assert str(error) == code
        else:
            raise AssertionError("Expected " + code)

    def scope(name, **changes):
        return ExecutionBinding.model_validate(
            {
                "sessionId": "session_" + name,
                "ownerDigest": digest("owner_" + name),
                "salesDigest": digest("sales_" + name),
                "sessionRevision": 0,
                "sessionExpiresAt": epoch_ms() + 7 * 86400000,
                "configurationId": "B1",
                "promptVersion": "prompt_v1",
                "runtimeVersion": "runtime_v1",
            }
            | changes
        )

    def proof(binding, duration=19000):
        return issuer.issue(binding, min(epoch_ms() + duration, binding.session_expires_at))

    def intent(name, content="input"):
        return RunIntent(request_key=digest(name), input_digest=digest(content))

    def progress(step="coordinator", branch=None):
        return CheckpointProgress(version="checkpoint-progress-v1", next_step=step, branch=branch)

    async def child(mode, binding, run_view):
        proc = await asyncio.create_subprocess_exec(
            sys.executable,
            str(Path(__file__).resolve()),
            "--worker",
            mode,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        report["ownedProcessIds"].append(proc.pid)
        payload = json.dumps(
            {
                "database": database,
                "binding": binding.wire(),
                "runId": run_view.run_id,
                "revision": run_view.revision,
                "packageRoot": str(package_root) if package_root else None,
            }
        ).encode()
        try:
            stdout, stderr = await asyncio.wait_for(proc.communicate(payload), timeout=10)
        except BaseException:
            if proc.returncode is None:
                proc.kill()
            await proc.wait()
            raise
        assert proc.returncode == 0, "CHECKPOINT_WORKER_FAILED"
        assert not stderr, "CHECKPOINT_WORKER_STDERR"
        return json.loads(stdout)

    try:
        async with await connect("postgres") as admin:
            current = await (
                await admin.execute(
                    "SELECT current_user, rolcreatedb OR rolsuper FROM pg_roles WHERE rolname=current_user"
                )
            ).fetchone()
            assert current == (role, True), "Unexpected PostgreSQL role"
            existing = await (
                await admin.execute("SELECT datname FROM pg_database WHERE datname=%s", (database,))
            ).fetchone()
            assert existing is None, "Database name is not fresh"
            await admin.execute(
                sql.SQL("CREATE DATABASE {} TEMPLATE template0").format(sql.Identifier(database))
            )
            report["created"] = True
        print("OWNED_DATABASE", database, flush=True)
        assert await query(
            "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'"
        ) == [(0,)]
        report["emptyPublicSchemaVerified"] = True
        success("fresh_database_and_role_verified")

        await asyncio.gather(store.migrate(), store.migrate())
        assert await query("SELECT version FROM ai_checkpoint.schema_version") == [(2,)]
        success("explicit_idempotent_concurrent_migration")

        binding = scope("replay")
        grant = proof(binding)
        initial = await store.open_run(grant, intent("request1"))
        assert uuid.UUID(initial.thread_id).version == uuid.UUID(initial.run_id).version == 4
        replay = await store.open_run(grant, intent("request1"))
        assert (
            replay.run_id == initial.run_id
            and replay.thread_id == initial.thread_id
            and replay.replayed
        )
        assert replay.deadline_at == initial.deadline_at and replay.usage.model_calls == 0
        await denied("conflict", store.open_run(grant, intent("request1", "changed")))
        await denied(
            "conflict", store.open_run(grant, intent("request1"), RunLimits(model_calls=2))
        )
        await denied(
            "conflict",
            store.open_run(
                proof(binding.model_copy(update={"session_revision": 1})), intent("request1")
            ),
        )
        await denied("conflict", store.open_run(grant, intent("request2")))
        success("minted_identity_replay_input_limits_revision_and_active_run_conflicts")

        for field, value in [
            ("owner_digest", digest("other")),
            ("sales_digest", digest("other")),
            ("prompt_version", "prompt_v2"),
            ("runtime_version", "runtime_v2"),
            ("configuration_id", "B2"),
        ]:
            other = proof(binding.model_copy(update={field: value}))
            await denied("unauthorized", store.open_run(other, intent("request1")))
            await denied("unauthorized", store.load_for_resume(other, initial.run_id))
            await denied("unauthorized", store.delete_session(other))
        await denied("unauthorized", store.load_for_resume(proof(scope("other")), initial.run_id))
        await denied("unauthorized", store.load_for_resume(grant, str(uuid.uuid4())))
        await denied(
            "unauthorized",
            store.load_for_resume(
                proof(binding.model_copy(update={"session_revision": 1})), initial.run_id
            ),
        )
        await denied(
            "unauthorized",
            store.open_run(replace(grant, expires_at=grant.expires_at + 1), intent("request1")),
        )
        success("owner_scope_revision_version_and_forged_authority_fail_closed")

        charged = await store.reserve_call(grant, initial.run_id, 0, "model")
        assert charged.usage.model_calls == 1 and charged.revision == 1
        first = await store.save(grant, charged.run_id, 1, progress("retrieve_product", "product"))
        second = await store.save(
            grant, charged.run_id, 2, progress("revalidate_advisor", "product")
        )
        assert first.checkpoint_id != second.checkpoint_id
        latest = await store.load_for_resume(grant, charged.run_id)
        assert latest.checkpoint_id == second.checkpoint_id and latest.run.revision == 3
        assert latest.progress.next_step == "revalidate_advisor" and latest.requires_revalidation
        assert await query(
            "SELECT count(*) FROM ai_checkpoint.checkpoints WHERE run_id=%s", (charged.run_id,)
        ) == [(2,)]
        replay = await store.open_run(grant, intent("request1"))
        assert replay.usage.model_calls == 1 and replay.deadline_at == initial.deadline_at
        await denied("conflict", store.save(grant, charged.run_id, 1, progress()))
        invalid = progress().model_copy(update={"credentials": "forbidden"})
        await denied("invalid_checkpoint", store.save(grant, charged.run_id, 3, invalid))
        success("latest_immutable_safe_checkpoint_and_cas_without_budget_reset")

        restarted = await child("restart", binding, latest.run)
        assert restarted == {
            "checkpointId": second.checkpoint_id,
            "usage": {"modelCalls": 1, "toolCalls": 0, "retries": 0},
            "revision": 3,
            "requiresRevalidation": True,
        }
        success("independent_process_restart_reads_same_checkpoint_and_consumed_budget")

        b = scope("parallel_open")
        opened = await asyncio.gather(
            store.open_run(proof(b), intent("parallel")),
            store.open_run(proof(b), intent("parallel")),
        )
        assert opened[0].run_id == opened[1].run_id and sum(r.replayed for r in opened) == 1
        success("concurrent_open_returns_one_run")

        run_view = opened[0]
        results = await asyncio.gather(child("reserve", b, run_view), child("reserve", b, run_view))
        assert sorted(r["code"] for r in results) == ["conflict", "ok"]
        saved = await store.save(proof(b), run_view.run_id, 1, progress())
        assert saved.run.usage.model_calls == 1
        success("cross_process_cas_reservation_charges_once")
        writers = await asyncio.gather(
            store.save(proof(b), run_view.run_id, 2, progress("retrieve_product", "product")),
            store.save(proof(b), run_view.run_id, 2, progress("retrieve_policy", "policy")),
            return_exceptions=True,
        )
        assert sum(isinstance(r, CheckpointError) and r.code == "conflict" for r in writers) == 1
        assert await query(
            "SELECT count(*) FROM ai_checkpoint.checkpoints WHERE run_id=%s", (run_view.run_id,)
        ) == [(2,)]
        success("concurrent_checkpoint_cas_has_one_winner")

        b = scope("ceilings")
        run_view = await store.open_run(proof(b), intent("ceiling"))
        for kind, count in [("model", 4), ("tool", 6), ("retry", 1)]:
            for _ in range(count):
                run_view = await store.reserve_call(
                    proof(b), run_view.run_id, run_view.revision, kind
                )
            await denied(
                "budget_exceeded",
                store.reserve_call(proof(b), run_view.run_id, run_view.revision, kind),
            )
        assert run_view.usage.wire() == {"modelCalls": 4, "toolCalls": 6, "retries": 1}
        assert (await store.open_run(proof(b), intent("ceiling"))).usage == run_view.usage
        closed = await store.close_run(proof(b), run_view.run_id, run_view.revision, "completed")
        await denied(
            "closed", store.reserve_call(proof(b), run_view.run_id, closed.revision, "model")
        )
        await denied("closed", store.open_run(proof(b), intent("ceiling")))
        next_run = await store.open_run(
            proof(b.model_copy(update={"session_revision": 1})), intent("next")
        )
        assert next_run.thread_id == closed.thread_id and next_run.run_id != closed.run_id
        await store.close_run(
            proof(b.model_copy(update={"session_revision": 1})), next_run.run_id, 0, "failed"
        )
        await denied("conflict", store.open_run(proof(b), intent("late_old_revision")))
        success("model_tool_retry_ceilings_terminal_replay_and_next_turn")

        b = scope("snapshots")
        run_view = await store.open_run(proof(b), intent("snapshots"))
        for _ in range(64):
            run_view = (
                await store.save(proof(b), run_view.run_id, run_view.revision, progress())
            ).run
        await denied(
            "budget_exceeded", store.save(proof(b), run_view.run_id, run_view.revision, progress())
        )
        success("checkpoint_count_is_bounded")

        b = scope("deadline")
        run_view = await store.open_run(proof(b), intent("deadline"), RunLimits(deadline_ms=300))
        saved = await store.save(proof(b), run_view.run_id, 0, progress())
        await asyncio.sleep(0.35)
        await denied("expired", store.load_for_resume(proof(b), run_view.run_id))
        await denied("expired", store.reserve_call(proof(b), run_view.run_id, 1, "model"))
        await denied(
            "expired", store.open_run(proof(b), intent("deadline"), RunLimits(deadline_ms=300))
        )
        success("fresh_authority_cannot_extend_original_deadline")

        b = scope("ttl")
        run_view = await store.open_run(proof(b), intent("ttl"), RunLimits(retention_ms=300))
        await store.save(proof(b), run_view.run_id, 0, progress())
        await asyncio.sleep(0.35)
        await denied("expired", store.load_for_resume(proof(b), run_view.run_id))
        assert await store.purge_expired() >= 1
        assert await query(
            "SELECT count(*) FROM ai_checkpoint.checkpoints WHERE run_id=%s", (run_view.run_id,)
        ) == [(0,)]
        assert await query(
            "SELECT count(*) FROM ai_checkpoint.runs WHERE id=%s", (run_view.run_id,)
        ) == [(1,)]
        await denied(
            "expired", store.open_run(proof(b), intent("ttl"), RunLimits(retention_ms=300))
        )
        success("ttl_purge_removes_payload_but_keeps_no_reset_ledger")

        b = scope("authority_expiry")
        grant = proof(b, 300)
        run_view = await store.open_run(grant, intent("expiry"))
        assert run_view.deadline_at <= grant.expires_at
        await asyncio.sleep(0.35)
        await denied("unauthorized", store.save(grant, run_view.run_id, 0, progress()))
        success("expired_proof_rejected_and_run_deadline_capped_by_original_authority")

        b = scope("delete")
        run_view = await store.open_run(proof(b), intent("delete"))
        await store.save(proof(b), run_view.run_id, 0, progress())
        await store.delete_session(proof(b))
        await store.delete_session(proof(b))
        for table, key in [("threads", "id"), ("runs", "thread_id"), ("checkpoints", "thread_id")]:
            assert await query(
                sql.SQL("SELECT count(*) FROM ai_checkpoint.{} WHERE {}=%s").format(
                    sql.Identifier(table), sql.Identifier(key)
                ),
                (run_view.thread_id,),
            ) == [(0,)]
        await denied("deleted", store.open_run(proof(b), intent("delete")))
        await denied("unauthorized", store.load_for_resume(proof(b), run_view.run_id))
        success("delete_cascades_and_tombstone_blocks_resurrection")

        b = scope("session_expiry", sessionExpiresAt=epoch_ms() + 800)
        run_view = await store.open_run(proof(b, 700), intent("session_expiry"))
        assert run_view.checkpoint_expires_at <= b.session_expires_at
        await store.save(proof(b, 600), run_view.run_id, 0, progress())
        await store.delete_session(proof(b, 500))
        await asyncio.sleep(0.85)
        await store.purge_expired()
        assert await query(
            "SELECT count(*) FROM ai_checkpoint.deleted_sessions WHERE session_digest=%s",
            (digest(b.session_id),),
        ) == [(0,)]
        success("session_expiry_bounds_retention_and_purges_tombstone")

        b = scope("corrupt")
        run_view = await store.open_run(proof(b), intent("corrupt"))
        saved = await store.save(proof(b), run_view.run_id, 0, progress())
        for value in [
            {"version": "checkpoint-progress-v2", "nextStep": "coordinator"},
            {"version": "checkpoint-progress-v1", "nextStep": "coordinator", "quotes": "stale"},
        ]:
            await query(
                "UPDATE ai_checkpoint.checkpoints SET progress=%s::jsonb WHERE id=%s",
                (json.dumps(value), saved.checkpoint_id),
            )
            await denied("incompatible", store.load_for_resume(proof(b), run_view.run_id))
        await query(
            "UPDATE ai_checkpoint.checkpoints SET progress=%s::jsonb WHERE id=%s",
            (json.dumps(progress().wire()), saved.checkpoint_id),
        )
        success("unknown_schema_and_corrupt_progress_never_resume")

        await query(
            "UPDATE ai_checkpoint.runs SET limits=%s::jsonb WHERE id=%s",
            (json.dumps({"modelCalls": 400}), run_view.run_id),
        )
        await denied("incompatible", store.open_run(proof(b), intent("corrupt")))
        await denied("incompatible", store.load_for_resume(proof(b), run_view.run_id))
        await query(
            "UPDATE ai_checkpoint.runs SET limits=%s::jsonb WHERE id=%s",
            (json.dumps(RunLimits().model_dump(by_alias=True)), run_view.run_id),
        )
        await query("UPDATE ai_checkpoint.schema_version SET version=999")
        await denied("incompatible", store.migrate())
        await query("UPDATE ai_checkpoint.schema_version SET version=2")
        success("corrupt_ledger_and_unknown_database_migration_fail_closed")

        b = scope("locked_expiry")
        grant = proof(b, 700)
        run_view = await store.open_run(grant, intent("locked_expiry"))
        async with await connect(database) as conn:
            await conn.execute("BEGIN")
            await conn.execute(
                "SELECT id FROM ai_checkpoint.threads WHERE id=%s FOR UPDATE", (run_view.thread_id,)
            )
            pending = asyncio.create_task(store.save(grant, run_view.run_id, 0, progress()))
            await asyncio.sleep(0.8)
            await conn.execute("COMMIT")
            await denied("unauthorized", pending)
        success("authority_rechecked_after_waiting_on_row_lock")

        b = scope("lock_timeout")
        run_view = await store.open_run(proof(b), intent("lock_timeout"))
        async with await connect(database) as conn:
            await conn.execute("BEGIN")
            await conn.execute(
                "SELECT id FROM ai_checkpoint.threads WHERE id=%s FOR UPDATE", (run_view.thread_id,)
            )
            await denied(
                "storage_unavailable", store.save(proof(b), run_view.run_id, 0, progress())
            )
            await conn.execute("COMMIT")
        recovered = await store.save(proof(b), run_view.run_id, 0, progress())
        assert recovered.run.revision == 1
        unavailable = PostgresCheckpointStore(
            CheckpointDatabase(database=database, user=role, port=1), issuer
        )
        await denied("storage_unavailable", unavailable.load_for_resume(proof(b), run_view.run_id))
        success("lock_timeout_and_db_failure_are_safe_atomic_and_recoverable")

        rows = await query("SELECT progress FROM ai_checkpoint.checkpoints")
        assert rows and all(set(row[0]) <= {"version", "nextStep", "branch"} for row in rows)
        all_rows = await query(
            "SELECT to_jsonb(t) FROM ai_checkpoint.threads t UNION ALL SELECT to_jsonb(r) FROM ai_checkpoint.runs r UNION ALL SELECT to_jsonb(c) FROM ai_checkpoint.checkpoints c UNION ALL SELECT to_jsonb(d) FROM ai_checkpoint.deleted_sessions d"
        )
        serialized = json.dumps(all_rows)
        assert TEST_KEY.decode() not in serialized and grant.signature not in serialized
        assert all(
            word not in serialized
            for word in [
                '"credentials"',
                '"capability"',
                '"history"',
                '"quotes"',
                '"facts"',
                '"trace"',
                '"answer"',
            ]
        )
        report["persistedProgressWhitelistVerified"] = True
        success("persisted_rows_have_no_credentials_transcript_commerce_or_raw_trace")
    finally:
        if report["created"]:
            async with await connect("postgres") as admin:
                await admin.execute(sql.SQL("DROP DATABASE {}").format(sql.Identifier(database)))
                remaining = await (
                    await admin.execute(
                        "SELECT datname FROM pg_database WHERE datname=%s", (database,)
                    )
                ).fetchone()
                assert remaining is None
                report["cleaned"] = True
                print("CLEANED_DATABASE", database, flush=True)
        serialized_report = json.dumps(report, indent=2) + "\n"
        (evidence_dir / (database + ".json")).write_text(serialized_report)
        (evidence_dir / "checkpoint-db-results.json").write_text(serialized_report)
    print("CHECKPOINT_DB_TESTS", len(report["tests"]), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--worker", choices=["restart", "reserve"])
    parser.add_argument("--evidence-dir", type=Path)
    parser.add_argument("--package-root", type=Path)
    args = parser.parse_args()
    if args.worker:
        asyncio.run(worker(args.worker))
    else:
        assert args.evidence_dir is not None
        asyncio.run(run(args.evidence_dir, args.package_root))


if __name__ == "__main__":
    main()
