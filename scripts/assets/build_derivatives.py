"""Build committed web derivatives for every filled media slot.

    npm run content:build                       (writes .cache/assets.curation.json)
    python -I scripts/assets/build_derivatives.py [slot-id ...]

For each slot in content/assets.curation.yaml that has a `source` and is not a
placeholder, writes to public/media/<slot-id>/:

    <width>.avif, <width>.webp   at 480, 960, 1920 and 2880 px wide, never
                                 wider than the original
    meta.json                    size, variants, a 24 px blur placeholder as a
                                 data URI, the dominant colour, the source hash;
                                 cut-outs keep their transparency instead

A slot's `erase` boxes (fractions of the original) are made transparent in a
cut-out before it is scaled, and are part of the source hash.

Sources: `pdf:<file>` in .cache/pdf/images, `photos:<id>` from the catalogue,
`generated:<slot id>` in data-src/generated/<slot id>/. Originals are only
read. A slot is rebuilt only when its source file changes. Folders under
public/media/ whose slot no longer has a source are removed.
"""

from __future__ import annotations

import base64
import hashlib
import io
import json
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None  # trusted local originals

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache"
OUT = ROOT / "public" / "media"
WIDTHS = (480, 960, 1920, 2880)
AVIF_QUALITY, WEBP_QUALITY = 58, 80
# Bump to rebuild every slot after changing how derivatives are made.
BUILD_VERSION = b"2"
GENERATED_NAMES = ("original.png", "original.jpg", "original.webp")


def resolve(source: str, catalogue: dict[str, str]) -> Path:
    kind, _, ref = source.partition(":")
    if kind == "pdf":
        return CACHE / "pdf" / "images" / ref
    if kind == "photos":
        if ref not in catalogue:
            raise FileNotFoundError(f"no photo with id {ref} in the catalogue")
        return ROOT / "guruji_photos" / catalogue[ref]
    if kind == "generated":
        for name in GENERATED_NAMES:
            path = ROOT / "data-src" / "generated" / ref / name
            if path.exists():
                return path
        raise FileNotFoundError(f"no generated original for {ref}")
    raise ValueError(f"unknown source kind: {source}")


def normalise(img: Image.Image) -> Image.Image:
    """Upright 8-bit RGB, or RGBA when the original is a cut-out with transparency."""
    img = ImageOps.exif_transpose(img)
    if img.mode in ("I;16", "I;16B", "I;16L", "I"):
        img = img.point(lambda v: v / 256).convert("L")
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        rgba = img.convert("RGBA")
        if rgba.getchannel("A").getextrema()[0] < 250:
            return rgba  # really transparent somewhere: keep the cut-out
        return rgba.convert("RGB")
    return img.convert("RGB")


def blur_uri(img: Image.Image) -> str:
    tiny = img.copy()
    tiny.thumbnail((24, 24), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    tiny.save(buf, "WEBP", quality=50)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()


def dominant(img: Image.Image) -> str:
    r, g, b = img.resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    return f"#{r:02x}{g:02x}{b:02x}"


def erase(img: Image.Image, boxes: list[dict]) -> Image.Image:
    """Make the given boxes (fractions of the image) fully transparent in a cut-out."""
    if img.mode != "RGBA" or not boxes:
        return img
    alpha = img.getchannel("A")
    for b in boxes:
        box = (round(b["x0"] * img.width), round(b["y0"] * img.height), round(b["x1"] * img.width), round(b["y1"] * img.height))
        alpha.paste(0, box)
    img.putalpha(alpha)
    return img


def build(slot: dict, catalogue: dict[str, str]) -> str:
    src = resolve(slot["source"], catalogue)
    boxes = slot.get("erase") or []
    # The edits are part of what is built: changing them rebuilds the slot.
    edits = json.dumps(boxes, sort_keys=True).encode() if boxes else b""
    digest = hashlib.sha256(BUILD_VERSION + src.read_bytes() + edits).hexdigest()[:16]
    dest = OUT / slot["id"]
    meta_file = dest / "meta.json"
    if meta_file.exists() and json.loads(meta_file.read_text())["sourceHash"] == digest:
        return "unchanged"

    with Image.open(src) as raw:
        img = erase(normalise(raw), boxes)
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True)

    widths = [w for w in WIDTHS if w < img.width] + [min(img.width, WIDTHS[-1])]
    variants = []
    for w in sorted(set(widths)):
        h = round(img.height * w / img.width)
        scaled = img if w == img.width else img.resize((w, h), Image.Resampling.LANCZOS)
        scaled.save(dest / f"{w}.avif", "AVIF", quality=AVIF_QUALITY)
        scaled.save(dest / f"{w}.webp", "WEBP", quality=WEBP_QUALITY, method=6)
        variants.append({"width": w, "height": h})

    alpha = img.mode == "RGBA"
    meta = {
        "width": img.width,
        "height": img.height,
        "variants": variants,
        # A cut-out sits on whatever is behind it: no blur or colour underlay.
        "alpha": alpha,
        "blur": None if alpha else blur_uri(img),
        "dominant": None if alpha else dominant(img),
        "sourceHash": digest,
    }
    meta_file.write_text(json.dumps(meta, indent=1) + "\n", encoding="utf-8")
    return f"built {len(variants)} sizes from {img.width}x{img.height}"


def main() -> None:
    curation = CACHE / "assets.curation.json"
    if not curation.exists():
        sys.exit("Run `npm run content:build` first (it writes .cache/assets.curation.json).")
    slots = json.loads(curation.read_text(encoding="utf-8"))
    only = set(sys.argv[1:])

    catalogue_file = CACHE / "photos" / "catalogue.json"
    catalogue = {}
    if catalogue_file.exists():
        records = json.loads(catalogue_file.read_text(encoding="utf-8"))["records"]
        catalogue = {r["id"]: r["file"] for r in records if "id" in r}

    wanted = {s["id"]: s for s in slots if s.get("source") and s["status"] != "placeholder"}
    failed = 0
    for slot_id, slot in wanted.items():
        if only and slot_id not in only:
            continue
        try:
            print(f"{slot_id}: {build(slot, catalogue)}")
        except Exception as exc:  # report every broken slot, then fail
            failed += 1
            print(f"{slot_id}: FAILED: {type(exc).__name__}: {exc}")

    if OUT.exists() and not only:
        for folder in OUT.iterdir():
            if folder.is_dir() and folder.name not in wanted:
                shutil.rmtree(folder)
                print(f"{folder.name}: removed (slot no longer has a source)")

    total = sum(f.stat().st_size for f in OUT.rglob("*") if f.is_file()) if OUT.exists() else 0
    print(f"public/media: {total / 1e6:.1f} MB for {len(wanted)} filled slot(s)")
    if failed:
        sys.exit(f"{failed} slot(s) failed")


if __name__ == "__main__":
    main()
