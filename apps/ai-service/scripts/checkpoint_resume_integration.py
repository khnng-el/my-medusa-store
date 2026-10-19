"""Real owned PostgreSQL migration, fencing and original-budget tests; no pytest network bypass."""
import argparse
import asyncio
import getpass
import json
import os
import re
import secrets
from datetime import UTC, datetime
from importlib.resources import files
from pathlib import Path

import psycopg
from psycopg import sql

from medusa_ai.checkpoints.authority import AuthorityIssuer, epoch_ms
from medusa_ai.checkpoints.contracts import (
    CheckpointError,
    CheckpointProgress,
    ExecutionBinding,
    RunIntent,
)
from medusa_ai.checkpoints.postgres import CheckpointDatabase, PostgresCheckpointStore


async def run(output):
    output.mkdir(parents=True, exist_ok=True)
    database = "medusa_ai_checkpoint_test_" + datetime.now(UTC).strftime("%Y%m%d%H%M%S") + "_" + secrets.token_hex(4)
    assert re.fullmatch(r"medusa_ai_checkpoint_test_\d{14}_[a-f0-9]{8}", database)
    role = getpass.getuser()
    report = {"database": database, "ownedRunnerPid": os.getpid(), "created": False, "cleaned": False,
              "level": "real-owned-PostgreSQL", "tests": [], "catalogSeeded": False, "providerCalls": 0}
    async def connect(name):
        return await psycopg.AsyncConnection.connect(host="127.0.0.1", port=5432, user=role, password="",
                     dbname=name, autocommit=True, connect_timeout=3)
    async def query(statement, params=()):
        async with await connect(database) as conn:
            cursor = await conn.execute(statement, params)
            return await cursor.fetchall() if cursor.description else []
    def ok(label):
        report["tests"].append(label)
        print("PASS", label, flush=True)
    async def denied(code, operation):
        try:
            await operation
        except CheckpointError as error:
            assert error.code == code, (code, error.code)
        else:
            raise AssertionError("Expected " + code)
    try:
        async with await connect("postgres") as conn:
            assert (await (await conn.execute("SELECT current_user")).fetchone())[0] == role
            assert not await (await conn.execute("SELECT 1 FROM pg_database WHERE datname=%s", (database,))).fetchone()
            await conn.execute(sql.SQL("CREATE DATABASE {}").format(sql.Identifier(database)))
            report["created"] = True
        await query("CREATE SCHEMA ai_checkpoint")
        await query("CREATE TABLE ai_checkpoint.schema_version(singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton), version integer NOT NULL)")
        await query(files("medusa_ai.checkpoints").joinpath("migrations/001_checkpoint.sql").read_text())
        await query("INSERT INTO ai_checkpoint.schema_version(version) VALUES(1)")
        issuer = AuthorityIssuer(b"checkpoint-resume-test-signing-key")
        store = PostgresCheckpointStore(CheckpointDatabase(database, role), issuer)
        await store.migrate()
        assert await query("SELECT version FROM ai_checkpoint.schema_version") == [(2,)]
        await store.assert_ready()
        await store.migrate()
        ok("upgrade-v1-to-v2-idempotent-readiness")
        now = epoch_ms()
        binding = ExecutionBinding(session_id="session", owner_digest="a" * 64, sales_digest="b" * 64,
            session_revision=0, session_expires_at=now + 100000, configuration_id="B1", prompt_version="test", runtime_version="runtime_v1")
        proof = issuer.issue(binding, now + 19000)
        intent = RunIntent(request_key="c" * 64, input_digest="d" * 64)
        run = await store.open_run(proof, intent)
        await denied("conflict", store.renew_execution(proof, run.run_id, 0))
        await denied("conflict", store.reserve_call(proof, run.run_id, run.revision, "model", fence=1))
        claim = await store.claim_execution(proof, run.run_id, run.revision)
        assert claim.started_at == proof.issued_at and claim.lease_until <= epoch_ms() + 2000
        await denied("conflict", store.claim_execution(proof, run.run_id, claim.run.revision))
        await denied("conflict", store.reserve_call(proof, run.run_id, claim.run.revision, "model"))
        charged = await store.reserve_call(proof, run.run_id, claim.run.revision, "model", fence=claim.fence)
        assert charged.usage.model_calls == 1
        await store.renew_execution(proof, run.run_id, claim.fence)
        ok("one-owner-no-unfenced-charge")
        await query("UPDATE ai_checkpoint.runs SET execution_until=1 WHERE id=%s", (run.run_id,))
        reopened = await store.open_run(issuer.issue(binding, epoch_ms() + 19000), intent)
        next_claim = await store.claim_execution(proof, run.run_id, reopened.revision)
        assert next_claim.fence == claim.fence + 1 and next_claim.started_at == claim.started_at
        assert next_claim.run.deadline_at == run.deadline_at and next_claim.run.usage.model_calls == 1
        await denied("conflict", store.reserve_call(proof, run.run_id, next_claim.run.revision, "model", fence=claim.fence))
        await denied("conflict", store.close_run(proof, run.run_id, next_claim.run.revision, "failed", fence=claim.fence))
        await denied("conflict", store.renew_execution(proof, run.run_id, claim.fence))
        ok("expired-owner-takeover-monotonic-fence-original-budget")
        from test_checkpoint_wire import cursor

        from medusa_ai.checkpoints.native import NativeSnapshot
        progress = CheckpointProgress(version="checkpoint-progress-v1", next_step="retrieve_policy", branch="policy")
        snapshot = NativeSnapshot.model_validate({"checkpoint": cursor(), "metadata": {"source": "loop", "step": 1, "parents": {}}})
        saved = await store.save_native(proof, run.run_id, next_claim.run.revision, progress, snapshot, fence=next_claim.fence)
        assert await store.load_native(proof, run.run_id, fence=next_claim.fence) == snapshot
        await denied("conflict", store.load_native(proof, run.run_id, fence=claim.fence))
        for _ in range(3):
            saved_run = await store.reserve_call(proof, run.run_id, saved.run.revision, "model", fence=next_claim.fence)
            saved = saved.model_copy(update={"run": saved_run})
        await denied("budget_exceeded", store.reserve_call(proof, run.run_id, saved.run.revision, "model", fence=next_claim.fence))
        ok("native-cursor-latest-only-cumulative-cap")
        await query("UPDATE ai_checkpoint.runs SET deadline_at=1 WHERE id=%s", (run.run_id,))
        await denied("expired", store.renew_execution(proof, run.run_id, next_claim.fence))
        await denied("expired", store.open_run(proof, intent))
        await store.delete_session(proof)
        assert await query("SELECT count(*) FROM ai_checkpoint.threads") == [(0,)]
        assert await query("SELECT count(*) FROM ai_checkpoint.checkpoints") == [(0,)]
        await denied("deleted", store.open_run(proof, intent))
        ok("deadline-delete-cascade-tombstone")
    finally:
        if report["created"]:
            async with await connect("postgres") as conn:
                await conn.execute(sql.SQL("DROP DATABASE {} WITH (FORCE)").format(sql.Identifier(database)))
                report["cleaned"] = not await (await conn.execute("SELECT 1 FROM pg_database WHERE datname=%s", (database,))).fetchone()
        payload = json.dumps(report, indent=2) + "\n"
        (output / "resume-postgres-results.json").write_text(payload)
        (output / ("resume-postgres-" + database + ".json")).write_text(payload)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--evidence-dir", type=Path, required=True)
    asyncio.run(run(parser.parse_args().evidence_dir))
