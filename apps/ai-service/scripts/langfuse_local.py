"""Owned local PL09 Langfuse harness. Generated credentials never printed or copied from env files."""

import argparse
import json
import os
import secrets
import shutil
import socket
import subprocess
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
PROFILE = ROOT / "infra/observability/compose.json"
EVIDENCE = ROOT / "docs/evidence/logs/2026-10-13-pl09-s1"
STATE_POINTER = EVIDENCE / "langfuse-owned-path.txt"


def docker(args, env=None):
    p = subprocess.run(["docker", *args], env=env, capture_output=True, text=True, timeout=600)
    if p.returncode:
        raise RuntimeError("Docker operation failed: " + args[0] + " (see sanitized log)")
    return p.stdout


def state():
    path = Path(STATE_POINTER.read_text().strip())
    if (
        not path.is_absolute()
        or not path.parent.name.startswith("medusa-pl09-s1-langfuse-")
        or path.name != "state.json"
    ):
        raise RuntimeError("Invalid owned state path")
    return path, json.loads(path.read_text())


def config(st):
    env = {"PATH": os.environ["PATH"], **st["env"]}
    return ["compose", "--env-file", "/dev/null", "-p", st["project"], "-f", str(PROFILE)], env


def compose(st, args):
    command, env = config(st)
    p = subprocess.run(
        ["docker", *command, *args], env=env, capture_output=True, text=True, timeout=600
    )
    raw = p.stdout + p.stderr
    for value in st["env"].values():
        if value != st["project"]:
            raw = raw.replace(value, "[generated-test-secret]")
    (EVIDENCE / ("langfuse-" + args[0] + "-" + str(time.time_ns()) + ".log")).write_text(raw)
    if p.returncode:
        raise RuntimeError("Owned compose " + args[0] + " failed; sanitized log retained")
    return p.stdout


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["start", "status", "stop", "run"])
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if args.action == "start":
        if STATE_POINTER.exists() and Path(STATE_POINTER.read_text().strip()).exists():
            raise RuntimeError("Owned run already exists")
        if shutil.disk_usage(ROOT).free < 10 * 1024**3:
            raise RuntimeError("Host free disk <10GiB: real dashboard gate pending; no image pull")
        project = "medusa-pl09-s1-" + secrets.token_hex(4)
        containers = docker(["ps", "-a", "--format", "{{.Names}}"])
        networks = docker(["network", "ls", "--format", "{{.Name}}"])
        volumes = docker(["volume", "ls", "--format", "{{.Name}}"])
        assert project not in containers + networks + volumes
        with socket.socket() as s:
            s.bind(("127.0.0.1", 13090))
        info = json.loads(docker(["info", "--format", "{{json .}}"]))
        if info["MemTotal"] < 6 * 1024**3:
            raise RuntimeError("Docker memory <6GiB: dashboard gate pending")
        env = {
            k: secrets.token_hex(24)
            for k in [
                "PL09_PG_PASSWORD",
                "PL09_SALT",
                "PL09_CH_PASSWORD",
                "PL09_MINIO_PASSWORD",
                "PL09_REDIS_PASSWORD",
                "PL09_AUTH_SECRET",
                "PL09_USER_PASSWORD",
            ]
        }
        env.update(
            PL09_ENCRYPTION_KEY=secrets.token_hex(32),
            PL09_PROJECT=project,
            PL09_PUBLIC_KEY="pk-lf-" + secrets.token_hex(16),
            PL09_SECRET_KEY="sk-lf-" + secrets.token_hex(24),
        )
        directory = Path(tempfile.mkdtemp(prefix="medusa-pl09-s1-langfuse-", dir="/private/tmp"))
        os.chmod(directory, 0o700)
        path = directory / "state.json"
        path.write_text(json.dumps({"project": project, "env": env, "createdAt": time.time()}))
        os.chmod(path, 0o600)
        STATE_POINTER.write_text(str(path) + "\n")
        st = json.loads(path.read_text())
        (EVIDENCE / "docker-preflight.json").write_text(
            json.dumps(
                {
                    "project": project,
                    "webPort": 13090,
                    "memoryBytes": info["MemTotal"],
                    "beforeContainers": containers.splitlines(),
                    "beforeNetworks": networks.splitlines(),
                    "beforeVolumes": volumes.splitlines(),
                },
                indent=2,
            )
            + "\n"
        )
        compose(st, ["config", "--quiet"])
        compose(st, ["pull"])
        compose(st, ["up", "-d", "--wait", "--wait-timeout", "240"])
        # Real web readiness, authenticated trace API.
        import httpx

        with httpx.Client(trust_env=False, timeout=5) as client:
            for _ in range(120):
                try:
                    r = client.get("http://127.0.0.1:13090/api/public/health")
                    if r.status_code == 200:
                        break
                except httpx.HTTPError:
                    pass
                time.sleep(1)
            else:
                raise RuntimeError("Langfuse web readiness unavailable")
            r = client.get(
                "http://127.0.0.1:13090/api/public/traces",
                auth=(env["PL09_PUBLIC_KEY"], env["PL09_SECRET_KEY"]),
            )
            assert r.status_code == 200, "Project API auth readiness"
        ids = docker(
            ["ps", "-a", "-q", "--filter", "label=com.docker.compose.project=" + project]
        ).splitlines()
        rows = []
        for identifier in ids:
            inspected = json.loads(docker(["inspect", identifier]))[0]
            image = json.loads(docker(["image", "inspect", inspected["Image"]]))[0]
            rows.append(
                {
                    "id": identifier,
                    "name": inspected["Name"],
                    "imageId": inspected["Image"],
                    "image": inspected["Config"]["Image"],
                    "digests": image.get("RepoDigests"),
                    "health": inspected["State"].get("Health", {}).get("Status"),
                    "status": inspected["State"]["Status"],
                }
            )
        (EVIDENCE / "langfuse-readiness.json").write_text(
            json.dumps(
                {
                    "project": project,
                    "healthHTTP": 200,
                    "authenticatedTraceAPI": 200,
                    "images": rows,
                },
                indent=2,
            )
            + "\n"
        )
        print(
            "Owned Langfuse ready at http://127.0.0.1:13090; credentials remain in owned temporary state"
        )
    elif args.action == "status":
        _, st = state()
        print(compose(st, ["ps", "--format", "json"]))
    elif args.action == "run":
        _, st = state()
        env = {
            **os.environ,
            "AI_TELEMETRY_MODE": "metadata",
            "AI_LANGFUSE_URL": "http://127.0.0.1:13090",
            "AI_LANGFUSE_PUBLIC_KEY": st["env"]["PL09_PUBLIC_KEY"],
            "AI_LANGFUSE_SECRET_KEY": st["env"]["PL09_SECRET_KEY"],
        }
        command = args.command[1:] if args.command[:1] == ["--"] else args.command
        if not command:
            raise RuntimeError("Command required")
        raise SystemExit(subprocess.run(command, env=env).returncode)
    elif args.action == "stop":
        path, st = state()
        ids = docker(
            ["ps", "-a", "-q", "--filter", "label=com.docker.compose.project=" + st["project"]]
        ).splitlines()
        for identifier in ids:
            labels = json.loads(docker(["inspect", identifier]))[0]["Config"]["Labels"]
            assert labels.get("ai.owner") == st["project"] and labels.get("ai.phase") == "pl09-s1"
        compose(st, ["down", "--volumes", "--remove-orphans"])
        checks = {
            "containers": docker(
                [
                    "ps",
                    "-a",
                    "--filter",
                    "label=com.docker.compose.project=" + st["project"],
                    "--format",
                    "{{.Names}}",
                ]
            ).splitlines(),
            "volumes": docker(
                [
                    "volume",
                    "ls",
                    "--filter",
                    "label=com.docker.compose.project=" + st["project"],
                    "--format",
                    "{{.Name}}",
                ]
            ).splitlines(),
            "networks": docker(
                [
                    "network",
                    "ls",
                    "--filter",
                    "label=com.docker.compose.project=" + st["project"],
                    "--format",
                    "{{.Name}}",
                ]
            ).splitlines(),
        }
        assert not any(checks.values())
        path.unlink()
        path.parent.rmdir()
        (EVIDENCE / "langfuse-cleanup.json").write_text(
            json.dumps(
                {"project": st["project"], "residual": checks, "ownedStateRemoved": True}, indent=2
            )
            + "\n"
        )
        print("Owned Langfuse containers/network/volumes/state cleaned")


if __name__ == "__main__":
    main()
