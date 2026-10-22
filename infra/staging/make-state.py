#!/usr/bin/env python3
"""Create a fresh state dir (outside the repo) for one owned staging stack: new project name, new secrets, optional policy copy.
Usage: make-state.py <state-dir> <project-prefix pl10s1|pl10s2...> <gateway-port> <subnet-prefix> <backend-image> <ai-image> [policy-file]
Prints the project name. Secrets are never printed."""
import secrets, shutil, sys, time
from pathlib import Path

state, prefix, port, subnet, backend, ai = Path(sys.argv[1]), sys.argv[2], sys.argv[3], sys.argv[4], sys.argv[5], sys.argv[6]
policy_src = Path(sys.argv[7]) if len(sys.argv) > 7 else None
project = f"{prefix}{time.strftime('%H%M%S')}"
state.mkdir(parents=True, exist_ok=True, mode=0o700)
state.chmod(0o700)
if (state / "staging.env").exists():
    sys.exit("state dir already holds a staging.env")
policy = state / "policy.json"
if policy_src:
    shutil.copyfile(policy_src, policy)
lines = [f"PL10_PROJECT={project}", f"PL10_GATEWAY_PORT={port}", f"PL10_BACKEND_IMAGE={backend}", f"PL10_AI_IMAGE={ai}", f"PL10_SUBNET_PREFIX={subnet}"]
for key in ["PG_PASSWORD", "REDIS_PASSWORD", "JWT_SECRET", "COOKIE_SECRET", "AI_SERVICE_TOKEN", "AI_TOOL_TOKEN", "PROVIDER_KEY"]:
    lines.append(f"PL10_{key}={secrets.token_hex(24)}")
lines.append(f"PL10_POLICY_FILE={policy}")
(state / "staging.env").write_text("\n".join(lines) + "\n")
(state / "staging.env").chmod(0o600)
(state / "project.txt").write_text(project + "\n")
print(project)
