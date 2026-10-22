#!/usr/bin/env python3
"""Download Amazon Reviews 2023 `Amazon_Fashion` item metadata and build a small, deterministic catalog subset.

Source: McAuley Lab, UCSD (https://amazon-reviews-2023.github.io/). The page states no license and asks for research
collaborations by email, so the raw file and the subset stay in `data/catalog/` (git-ignored); only this script and the
manifest it writes are committed. Standard library only.

Usage: python3 -I scripts/catalog/prepare_amazon_fashion.py [--limit 600] [--seed pl-catalog-v1]
"""
import argparse
import gzip
import hashlib
import json
import re
import sys
import urllib.request
from pathlib import Path

URL = "https://mcauleylab.ucsd.edu/public_datasets/data/amazon_2023/raw/meta_categories/meta_Amazon_Fashion.jsonl.gz"
ROOT = Path(__file__).resolve().parents[2] / "data" / "catalog"
RAW = ROOT / "raw" / "meta_Amazon_Fashion.jsonl.gz"
SIZES = {"clothing": ["S", "M", "L", "XL"], "shoes": ["38", "39", "40", "41", "42", "43"], "onesize": ["one-size"]}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download() -> None:
    if RAW.exists():
        return
    RAW.parent.mkdir(parents=True, exist_ok=True)
    tmp = RAW.with_suffix(".part")
    with urllib.request.urlopen(URL, timeout=60) as response, tmp.open("wb") as out:  # noqa: S310 (fixed https URL)
        while chunk := response.read(1 << 20):
            out.write(chunk)
    tmp.rename(RAW)


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", text)).strip()


def usable(item: dict) -> dict | None:
    title = clean(item.get("title") or "")
    description = clean(" ".join(item.get("description") or []))
    features = [clean(f) for f in (item.get("features") or []) if clean(f)]
    price = item.get("price")
    images = item.get("images") or []
    if not (title and len(description) >= 80 and len(features) >= 2 and isinstance(price, (int, float)) and price > 0 and images):
        return None
    if not (5 <= price <= 500):
        return None
    image = next((i.get("hi_res") or i.get("large") for i in images if i.get("variant") == "MAIN"), None) or images[0].get("large")
    details = item.get("details") or {}
    return {
        "sourceId": item["parent_asin"], "title": title[:200], "description": description[:1400].strip(), "features": [f[:300].strip() for f in features[:8]],
        "priceUsd": round(float(price), 2), "store": clean(item.get("store") or "")[:80], "image": image,
        "details": {k: clean(str(v))[:120] for k, v in details.items()
                    if k in {"Department", "Material", "Fabric type", "Color", "Brand", "Style", "Closure type", "Care instructions"}},
    }


# Category rules (first match wins) and quotas for a balanced fashion store; items matching none are dropped.
CATEGORIES = [
    ("shoes", r"\b(shoe|sandal|boot|sneaker|slipper|loafer|flip flop|heel|pump|oxford)s?\b", "shoes", 100),
    ("bags", r"\b(backpack|handbag|purse|wallet|tote|satchel|clutch|crossbody)s?\b", "onesize", 60),
    ("watches", r"\bwatch(es)?\b", "onesize", 40),
    ("jewelry", r"\b(necklace|bracelet|earring|pendant|anklet)s?\b", "onesize", 60),
    ("accessories", r"\b(hat|cap|beanie|scarf|belt|sunglasses|glove|tie|bandana)s?\b", "onesize", 60),
    ("clothing", r"\b(shirt|dress|jacket|pants|jeans|shorts|hoodie|sweater|skirt|top|tee|t-shirt|coat|legging|bra|sock|underwear|pajama|blouse|cardigan|vest|swimsuit|bikini)s?\b", "clothing", 280),
]
DENY = re.compile(r"\b(costume|mask|shot glass|football|keychain|sticker|poster|toy|game|decor|candle|mug|yarmulke|horn|cleaner|polish|insole|shoelace)s?\b", re.I)


def categorize(product: dict) -> tuple[str, str] | None:
    text = (product["title"] + " " + " ".join(product["features"][:2])).lower()
    if DENY.search(text):
        return None
    for name, pattern, size_kind, _ in CATEGORIES:
        if re.search(pattern, product["title"].lower()) or re.search(pattern, text):
            return name, size_kind
    return None


def synthetic(product: dict, seed: str) -> dict:
    h = int(hashlib.sha256(f"{seed}|{product['sourceId']}".encode()).hexdigest(), 16)
    sizes = SIZES[product["sizeKind"]]
    return {"kind": product["sizeKind"], "variants": [{"size": size, "stock": (h >> (i * 5)) % 23 if (h >> (i * 9)) % 7 else 0}
                                               for i, size in enumerate(sizes)], "synthetic": True}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=600)
    parser.add_argument("--seed", default="pl-catalog-v1")
    args = parser.parse_args()
    download()
    seen, kept, scanned = set(), [], 0
    with gzip.open(RAW, "rt", encoding="utf-8") as handle:
        for line in handle:
            scanned += 1
            item = json.loads(line)
            product = usable(item)
            if product and product["sourceId"] not in seen:
                seen.add(product["sourceId"])
                kept.append(product)
    kept.sort(key=lambda p: hashlib.sha256(f"{args.seed}|{p['sourceId']}".encode()).hexdigest())
    quotas = {name: max(1, round(quota * args.limit / 600)) for name, _, _, quota in CATEGORIES}
    counts = {name: 0 for name in quotas}
    subset = []
    for product in kept:
        category = categorize(product)
        if not category or counts[category[0]] >= quotas[category[0]]:
            continue
        counts[category[0]] += 1
        product["category"], product["sizeKind"] = category
        subset.append(product)
    for product in subset:
        product["inventory"] = synthetic(product, args.seed)
    out = ROOT / "amazon-fashion-subset.jsonl"
    out.write_text("".join(json.dumps(p, ensure_ascii=False) + "\n" for p in subset), encoding="utf-8")
    manifest = {
        "source": "Amazon Reviews 2023, Amazon_Fashion item metadata (McAuley Lab, UCSD)", "url": URL,
        "licenseNote": "no license stated by the source; research use; raw data and subset are not committed",
        "rawSha256": sha256_file(RAW), "scanned": scanned, "usable": len(kept), "selected": len(subset), "seed": args.seed,
        "filter": "title, description >= 80 chars, >= 2 features, price 5-500 USD, image; fashion category by title keywords with a deny list; per-category quotas",
        "categories": counts,
        "syntheticFields": ["inventory.variants.size", "inventory.variants.stock"],
        "subsetSha256": sha256_file(out),
    }
    (Path(__file__).parent / "amazon-fashion-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    json.dump(manifest, sys.stdout, indent=2)
    print()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
