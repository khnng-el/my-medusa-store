"""Runs inside a helper container on the TARGET stack's internal network (ai-service image, httpx).
Usage: qdrant_restore.py <backup-dir> [--delete name...]. Uploads every snapshot listed in manifest.json to the empty target Qdrant,
then reads all points back and prints per-collection point count and canonical checksum. With --delete it only removes the named collections."""
import hashlib, json, sys
from pathlib import Path
import httpx

BASE = "http://qdrant:6333"
src = Path(sys.argv[1])
with httpx.Client(base_url=BASE, timeout=120) as c:
    if "--delete" in sys.argv:
        for name in sys.argv[sys.argv.index("--delete") + 1:]:
            c.delete(f"/collections/{name}")
        print(json.dumps({"deleted": sys.argv[sys.argv.index("--delete") + 1:]}))
        sys.exit(0)
    manifest = json.loads((src / "manifest.json").read_text())
    result = {"qdrantVersion": c.get("/").json().get("version"), "collections": {}}
    for name, meta in manifest["qdrant"]["collections"].items():
        with (src / meta["file"]).open("rb") as f:
            r = c.post(f"/collections/{name}/snapshots/upload?wait=true&priority=snapshot", files={"snapshot": (meta["file"], f, "application/octet-stream")})
        if r.status_code != 200:
            print(json.dumps({"error": "upload failed", "collection": name, "status": r.status_code}))
            sys.exit(1)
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
        result["collections"][name] = {"pointsCount": len(points), "pointsChecksum": hashlib.sha256(canonical.encode()).hexdigest(),
                                       "vectors": info["config"]["params"]["vectors"]}
print(json.dumps(result))
