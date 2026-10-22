"""PL09 loopback harness: actual production observer, safe payload receipts, scripted provider."""

import importlib
import json
import os
from pathlib import Path

from medusa_ai import production
from medusa_ai.observability import Observability

OUTPUT = Path(os.environ["AI_TEST_TRACE_PATH"]).parent


class RecordedObserver(Observability):
    def submit(self, spans):
        # Only the already-built explicit metadata payload, never headers/auth/request or result.
        with (OUTPUT / "python-otel-spans.jsonl").open("a") as stream:
            stream.write(json.dumps({"spans": spans}, allow_nan=False) + "\n")
        super().submit(spans)

    async def aclose(self):
        await super().aclose()
        (OUTPUT / "python-exporter-snapshot.json").write_text(json.dumps(self.snapshot()) + "\n")


production.Observability = RecordedObserver
app = importlib.import_module("policy_test_server").app
