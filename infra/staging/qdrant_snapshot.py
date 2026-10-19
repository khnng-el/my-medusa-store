"""Runs inside a helper container on the stack's internal network (ai-service image, httpx).
Usage: qdrant_snapshot.py <out-dir> [collection...]. Snapshots every owned collection (or the named ones), downloads the
snapshot, and prints one JSON document: per collection config, points_count, sha256 of the snapshot file and a canonical
checksum of all points (id, payload, vector). Never prints credentials."""
import hashlib, json, sys
from pathlib import Path
import httpx

BASE = "http://qdrant:6333"
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
wanted = sys.argv[2:]
with httpx.Client(base_url=BASE, timeout=60) as c:
    version = c.get("/").json().get("version")
    names = [x["name"] for x in c.get("/collections").json()["result"]["collections"]]
    result = {"qdrantVersion": version, "collections": {}}
    for name in sorted(names):
        if wanted and name not in wanted:
            continue
        info = c.get(f"/collections/{name}").json()["result"]
        points, offset = [], None
        while True:
            body = {"limit": 256, "with_payload": True, "with_vector": True}
            if offset is not None:
                body["offset"] = offset
            page = c.post(f"/collections/{name}/points/scroll", json=body).json()["result"]
            points += page["points"]
            offset = page.get("next_page_offset")
            if offset is None:
                break
        canonical = json.dumps(sorted(points, key=lambda p: str(p["id"])), sort_keys=True, separators=(",", ":"), ensure_ascii=False)
        snap = c.post(f"/collections/{name}/snapshots?wait=true").json()["result"]
        file = out / f"qdrant-{name}.snapshot"
        h = hashlib.sha256()
        with c.stream("GET", f"/collections/{name}/snapshots/{snap['name']}") as r:
            r.raise_for_status()
            with file.open("wb") as fh:
                for chunk in r.iter_bytes():
                    h.update(chunk); fh.write(chunk)
        c.delete(f"/collections/{name}/snapshots/{snap['name']}")  # server-side copy no longer needed
        result["collections"][name] = {
            "file": file.name, "sha256": h.hexdigest(), "bytes": file.stat().st_size,
            "pointsCount": len(points), "pointsChecksum": hashlib.sha256(canonical.encode()).hexdigest(),
            "vectors": info["config"]["params"]["vectors"],
        }
print(json.dumps(result))
