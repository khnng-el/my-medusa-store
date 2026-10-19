"""Explicit operational commands; never load env files or migrate during ASGI startup."""
import argparse
import asyncio
import os
import sys

from ..errors import AiError
from .config import CheckpointConfig
from .contracts import CheckpointError
from .fingerprint import runtime_fingerprint
from .postgres import PostgresCheckpointStore
from .wire import ExecutionIssuer


def main(args: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("command", choices=["fingerprint", "migrate"])
    command = parser.parse_args(args).command
    try:
        if command == "fingerprint":
            print(runtime_fingerprint())
            return 0
        config = CheckpointConfig.load(os.environ, os.environ.get("AI_SERVICE_TOKEN", ""), os.environ.get("AI_MEDUSA_TOOL_TOKEN", ""))
        if config is None:
            raise AiError("configuration")
        store = PostgresCheckpointStore(config.database, ExecutionIssuer(config.key).authority)
        asyncio.run(store.migrate())
        print("Checkpoint schema ready: 2")
        return 0
    except (AiError, CheckpointError) as error:
        print("Checkpoint CLI failed: " + (error.code if isinstance(error, AiError) else "storage"), file=sys.stderr)
        return 1
    except ValueError:
        print("Checkpoint CLI failed: configuration", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
