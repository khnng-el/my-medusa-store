#!/usr/bin/env python3
"""Download a small, balanced subset of the Kaggle "Fashion Product Images Dataset" (paramaggarwal, licence "MIT" on the
Kaggle listing; the photos originate from Myntra). Only the chosen products' metadata and images are fetched, not the
15.7 GB archive. Credentials come from ~/.kaggle/access_token (or kaggle.json) and are never printed. Standard library plus macOS `sips`.

Selection (owner's request, 24/10/2026): only adult apparel photographed on a model, so every product photo looks the
same; no footwear, bags, watches, jewellery or accessories (product-only shots), no underwear, nightwear, swimwear or
kidswear. A photo counts as "worn" when OpenCV finds a face, or, for bottomwear (often shot from the waist down), when
the garment area spans at least 80% of the image height and skin covers at least 3% of the non-white pixels; the rules
were calibrated on labelled contact sheets. Needs OpenCV,
Pillow and NumPy (system Python).

Usage: python3 scripts/catalog/prepare_fashion_product_images.py [--seed fpi-v2]
Output (git-ignored): data/catalog/fpi/{styles.csv, styles/<id>.json, raw-images/<id>.jpg, subset.jsonl}
"""
import argparse
import html
import re
import base64
import csv
import hashlib
import io
import json
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DATASET = "paramaggarwal/fashion-product-images-dataset"
PREFIX = "fashion-dataset/fashion-dataset"  # images/<id>.jpg and styles/<id>.json; styles.csv sits one level up
STYLES_CSV = "fashion-dataset/styles.csv"
# Fixed conversion for display only (prices are INR in the source); documented as "giá quy đổi", not a market rate.
INR_PER_USD = 83.0
ROOT = Path(__file__).resolve().parents[2]
# Images are served by Medusa from apps/backend/static (local file provider) during the demo.
IMAGE_BASE = "http://localhost:9000/static/catalog"
OUT = ROOT / "data" / "catalog" / "fpi"
KEEP = {"Apparel", "Footwear", "Accessories"}
DROP_SUB = {"Free Gifts", "Fragrance", "Lips", "Skin Care", "Makeup", "Nails", "Bath and Body", "Water Bottle", "Umbrellas",
            "Sports Equipment", "Home Furnishing", "Vouchers", "Perfumes", "Cufflinks", "Accessories"}


def auth_header() -> str:
    """New-style access token (~/.kaggle/access_token, "KGAT_...") as Bearer, or the legacy kaggle.json as Basic."""
    token = Path.home() / ".kaggle" / "access_token"
    if token.exists():
        return "Bearer " + token.read_text().strip()
    path = Path.home() / ".kaggle" / "kaggle.json"
    if not path.exists():
        sys.exit("missing ~/.kaggle/access_token or ~/.kaggle/kaggle.json (create an API token on kaggle.com > Settings > API)")
    creds = json.loads(path.read_text())
    return "Basic " + base64.b64encode(f"{creds['username']}:{creds['key']}".encode()).decode()


def download(file: str, auth: str, attempts: int = 12) -> bytes:
    # The file name is one path segment: its slashes must be encoded, otherwise the API answers 404.
    url = f"https://www.kaggle.com/api/v1/datasets/download/{DATASET}/{urllib.parse.quote(file, safe='')}"
    for attempt in range(attempts):
        try:
            req = urllib.request.Request(url, headers={"Authorization": auth, "User-Agent": "catalog-prep/1"})
            with urllib.request.urlopen(req, timeout=60) as response:  # noqa: S310 (fixed https host)
                data = response.read()
            if data[:2] == b"PK":  # single files may arrive zipped
                with zipfile.ZipFile(io.BytesIO(data)) as archive:
                    data = archive.read(archive.namelist()[0])
            return data
        except urllib.error.HTTPError as error:
            if error.code in {401, 403}:
                sys.exit(f"Kaggle refused the credentials (HTTP {error.code})")
            if error.code == 404:
                raise
            if error.code == 429:  # Kaggle rate limit: wait as long as it asks, then retry
                time.sleep(int(error.headers.get("Retry-After") or 60) + 1)
                continue
        except (urllib.error.URLError, TimeoutError):
            pass
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"download failed: {file}")


def cdn_image(url: str, attempts: int = 4) -> bytes:
    """Product photos come from the CDN links in the dataset's images.csv (Kaggle rate-limits per-file downloads)."""
    url = url.replace("http://", "https://", 1)
    if not url.startswith("https://assets.myntassets.com/"):
        raise RuntimeError("unexpected image host")
    for attempt in range(attempts):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "catalog-prep/1"}), timeout=60) as r:  # noqa: S310
                data = r.read()
            if data[:3] == b"\xff\xd8\xff":
                return data
        except (urllib.error.URLError, TimeoutError):
            pass
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"image download failed: {url}")


# Article type -> number of products. Allowlist: anything not listed (underwear, nightwear, swimwear, footwear,
# accessories, track pants that rarely show skin) is never selected.
QUOTAS = {"Tshirts": 25, "Shirts": 25, "Tops": 20, "Tunics": 10, "Sweatshirts": 15, "Jackets": 15,
          "Jeans": 20, "Trousers": 20, "Shorts": 15, "Dresses": 25, "Skirts": 15, "Kurtas": 20, "Sarees": 15}
BOTTOMWEAR = {"Jeans", "Trousers", "Shorts", "Skirts"}
ADULT = {"Men", "Women", "Unisex"}


def candidates(rows: list[dict], seed: str, links: dict) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    for article in QUOTAS:
        pool = [r for r in rows if r["articleType"] == article and r["masterCategory"] == "Apparel" and r["gender"] in ADULT
                and r["productDisplayName"].strip() and r["id"] in links]
        # Products whose metadata is already here come first: fewer rate-limited Kaggle requests and titles already translated.
        pool.sort(key=lambda r: (not (OUT / "styles" / f"{r['id']}.json").exists(), hashlib.sha256(f"{seed}|{r['id']}".encode()).hexdigest()))
        out[article] = pool[: QUOTAS[article] * 3]
    return out


def worn(path: Path, article: str) -> bool:
    import cv2  # local import: only this step needs OpenCV
    import numpy as np
    from PIL import Image
    image = cv2.imread(str(path))
    if image is None:
        return False
    gray = cv2.cvtColor(cv2.resize(image, (300, int(300 * image.shape[0] / image.shape[1]))), cv2.COLOR_BGR2GRAY)
    detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    if len(detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(20, 20))):
        return True
    if article not in BOTTOMWEAR:
        return False
    a = np.asarray(Image.open(path).convert("YCbCr").resize((150, 200))).astype(int)
    y, cb, cr = a[..., 0], a[..., 1], a[..., 2]
    nonwhite = y < 235
    # Waist-down shots run from the top edge to the feet; flat lays sit in a small box
    # (beige garments otherwise pass the skin test).
    rows = np.where(nonwhite.sum(1) > 2)[0]
    if not len(rows) or (rows.max() - rows.min() + 1) / nonwhite.shape[0] < 0.8:
        return False
    skin = (cb >= 77) & (cb <= 127) & (cr >= 138) & (cr <= 173) & (y > 60) & nonwhite
    return skin.sum() / max(1, nonwhite.sum()) >= 0.03


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(text or ""))).strip()


def category_of(master: str, sub: str) -> str:
    if master == "Apparel":
        return "clothing"
    if master == "Footwear":
        return "shoes"
    return {"Bags": "bags", "Wallets": "bags", "Watches": "watches", "Jewellery": "jewelry"}.get(sub, "accessories")


def department(gender: str) -> str:
    return {"Men": "mens", "Women": "womens", "Boys": "boys", "Girls": "girls", "Unisex": "unisex"}.get(gender, "")


def record(row: dict, meta: dict, seed: str) -> dict:
    """Same shape as the Amazon subset records, so import, RAG, translation and the agent work unchanged."""
    d = meta["data"]
    attributes = {k: str(v) for k, v in (d.get("articleAttributes") or {}).items()
                  if v and len(str(v)) <= 60 and k not in {"Body or Garment Size", "Product Body Measurement"}}
    features = [f"{k}: {v}" for k, v in attributes.items()][:6] + [f"Colour: {row['baseColour']}", f"Usage: {row['usage']}"]
    description = clean((d.get("productDescriptors") or {}).get("description", {}).get("value", ""))
    if len(description) < 40:
        description = (f"{row['productDisplayName']} by {d.get('brandName', '')}. {row['articleType']} in {row['baseColour'].lower()} "
                       f"for {row['gender'].lower()}, {row['usage'].lower()} wear, {row['season'].lower()} season.")
    price_inr = d.get("discountedPrice") or d.get("price")
    h = int(hashlib.sha256(f"{seed}|{row['id']}".encode()).hexdigest(), 16)
    sizes = [o for o in (d.get("styleOptions") or []) if o.get("name") == "Size" and o.get("value")][:8]
    # Sizes are real; stock is synthetic. The source availability is a 2019 snapshot (most sizes sold out), so it is not
    # used: each size gets 3-20 units, and about one in seven is out of stock.
    variants = [{"size": str(o["value"])[:12], "stock": 0 if (h >> (i * 7)) % 7 == 0 else 3 + (h >> (i * 5)) % 18} for i, o in enumerate(sizes)]
    if not variants:
        variants = [{"size": "one-size", "stock": 3 + h % 18}]
    return {
        "sourceId": f"FPI{int(row['id']):06d}", "title": row["productDisplayName"].strip()[:200], "description": description[:1400],
        "features": [f[:300] for f in features if f.strip()][:8], "priceUsd": round(float(price_inr) / INR_PER_USD, 2),
        "store": str(d.get("brandName", ""))[:80], "image": f"{IMAGE_BASE}/{row['id']}.jpg",
        "details": {k: v for k, v in {"Department": department(row["gender"]), "Color": row["baseColour"], "Brand": d.get("brandName", ""),
                                       "Style": row["usage"], "Season": row["season"]}.items() if v},
        "category": category_of(row["masterCategory"], row["subCategory"]), "sizeKind": "onesize" if variants[0]["size"] == "one-size" else "clothing",
        "inventory": {"kind": "onesize" if variants[0]["size"] == "one-size" else "clothing", "variants": variants, "synthetic": True},
        "taxonomy": {"master": row["masterCategory"], "sub": row["subCategory"], "article": row["articleType"]},
        "source": "fashion-product-images", "priceInr": float(price_inr),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0, help="ignored; quotas per article type decide the size")
    parser.add_argument("--seed", default="fpi-v2")
    args = parser.parse_args()
    auth = auth_header()
    for d in ("styles", "raw-images", "images"):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    styles_csv = OUT / "styles.csv"
    if not styles_csv.exists():
        styles_csv.write_bytes(download(STYLES_CSV, auth))
    text = styles_csv.read_text("utf-8", errors="replace")
    rows = list(csv.DictReader(io.StringIO(text), restkey="extra"))
    links_csv = OUT / "images.csv"
    if not links_csv.exists():
        links_csv.write_bytes(download("fashion-dataset/images.csv", auth))
    links = {row["filename"].split(".")[0]: row["link"] for row in csv.DictReader(io.StringIO(links_csv.read_text("utf-8")))}
    pools = candidates(rows, args.seed, links)

    def image(row: dict) -> bool:
        raw = OUT / "raw-images" / f"{row['id']}.jpg"
        try:
            if not raw.exists():
                raw.write_bytes(cdn_image(links[row["id"]]))
        except (KeyError, RuntimeError):
            return False
        return True

    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(image, [r for rs in pools.values() for r in rs]))
    chosen, rejected = [], 0
    for article, rs in pools.items():
        kept = [r for r in rs if (OUT / "raw-images" / f"{r['id']}.jpg").exists() and worn(OUT / "raw-images" / f"{r['id']}.jpg", article)]
        rejected += len(rs) - len(kept)
        chosen.extend(kept[: QUOTAS[article]])
    for row in chosen:
        small = OUT / "images" / f"{row['id']}.jpg"
        if not small.exists() and shutil.which("sips"):
            subprocess.run(["sips", "-Z", "1000", str(OUT / "raw-images" / f"{row['id']}.jpg"), "--out", str(small)], check=True, capture_output=True)
    # Metadata stays on Kaggle: one request at a time, honouring its Retry-After.
    missing = 0
    for i, row in enumerate(chosen, 1):
        meta = OUT / "styles" / f"{row['id']}.json"
        if not meta.exists():
            try:
                meta.write_bytes(download(f"{PREFIX}/styles/{row['id']}.json", auth))
            except (urllib.error.HTTPError, RuntimeError):
                missing += 1
        if i % 50 == 0:
            print(f"metadata {i}/{len(chosen)}", flush=True)
    records = []
    for row in chosen:
        meta = OUT / "styles" / f"{row['id']}.json"
        if meta.exists() and (OUT / "images" / f"{row['id']}.jpg").exists():
            records.append(record(row, json.loads(meta.read_text()), args.seed))
    (OUT / "subset.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in records), encoding="utf-8")
    static = ROOT / "apps" / "backend" / "static" / "catalog"
    if static.exists():
        shutil.rmtree(static)  # only images of the current subset are served
    static.mkdir(parents=True, exist_ok=True)
    for r in records:
        pid = str(int(r["sourceId"][3:]))
        shutil.copyfile(OUT / "images" / f"{pid}.jpg", static / f"{pid}.jpg")
    (OUT / "chosen.json").write_text(json.dumps([r["id"] for r in chosen]))
    print(json.dumps({"rows": len(rows), "chosen": len(chosen), "records": len(records), "missing": missing, "rejectedNotWorn": rejected,
                      "types": sorted({r["articleType"] for r in chosen})}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
