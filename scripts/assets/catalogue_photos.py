"""Catalogue the original photo folder into .cache/photos/.

    python -I scripts/assets/catalogue_photos.py [folder]

Writes (all gitignored):

    .cache/photos/catalogue.json      one record per file: hash, size, format,
                                      dimensions, duplicate and near-duplicate
                                      groups, the id used on the contact sheets
    .cache/photos/previews/<id>.jpg   1280 px preview of each unique image,
                                      upright and in sRGB, for looking at
    .cache/photos/sheets/sheet-NN.jpg contact sheets of unique images, labelled
                                      with their id

Originals are only read. Byte-identical files are grouped by SHA-256 and the
largest-named-first copy is kept as the representative. Near-duplicates
(resized or re-saved copies) are grouped by a difference hash; the highest
resolution member represents the group. Non-image files are listed and skipped.
"""

from __future__ import annotations

import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

Image.MAX_IMAGE_PIXELS = None  # trusted local originals, some over 30 MP

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ".cache" / "photos"
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp", ".bmp"}
PREVIEW_EDGE = 1280
SHEET_COLS, SHEET_ROWS, CELL, LABEL_H = 6, 5, 320, 28
NEAR_DUP_BITS = 4  # max differing bits (of 64) to call two images the same picture


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def to_rgb(img: Image.Image) -> Image.Image:
    """Upright 8-bit RGB, whatever the original encoding."""
    img = ImageOps.exif_transpose(img)
    if img.mode in ("I;16", "I;16B", "I;16L", "I"):
        img = img.point(lambda v: v / 256).convert("L")
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
        backdrop = Image.new("RGBA", img.size, (255, 255, 255, 255))
        img = Image.alpha_composite(backdrop, img)
    return img.convert("RGB")


def dhash(img: Image.Image) -> int:
    small = img.convert("L").resize((9, 8), Image.Resampling.LANCZOS)
    px = small.tobytes()
    bits = 0
    for row in range(8):
        for col in range(8):
            bits = (bits << 1) | (px[row * 9 + col] > px[row * 9 + col + 1])
    return bits


def main() -> None:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "guruji_photos"
    if not folder.is_dir():
        sys.exit(f"Photo folder not found: {folder}")
    for sub in ("previews", "sheets"):
        (OUT / sub).mkdir(parents=True, exist_ok=True)

    files = sorted(p for p in folder.rglob("*") if p.is_file())
    records, skipped = [], []
    by_hash: dict[str, list[dict]] = defaultdict(list)

    for path in files:
        rel = path.relative_to(folder).as_posix()
        if path.suffix.lower() not in IMAGE_EXT:
            skipped.append({"file": rel, "bytes": path.stat().st_size, "reason": "not an image"})
            continue
        rec = {"file": rel, "bytes": path.stat().st_size, "sha256": sha256(path)}
        by_hash[rec["sha256"]].append(rec)
        records.append(rec)

    # One representative per byte-identical group: shortest name, then alphabetical.
    unique = []
    for group in by_hash.values():
        group.sort(key=lambda r: (len(r["file"]), r["file"]))
        keeper = group[0]
        for dup in group[1:]:
            dup["duplicateOf"] = keeper["file"]
        unique.append(keeper)
    unique.sort(key=lambda r: r["file"].lower())

    opened = []
    for rec in unique:
        try:
            with Image.open(folder / rec["file"]) as raw:
                rec["format"], rec["mode"] = raw.format, raw.mode
                img = to_rgb(raw)
        except Exception as exc:  # unreadable or exotic encoding: record and move on
            rec["error"] = f"{type(exc).__name__}: {exc}"
            continue
        rec["width"], rec["height"] = img.size
        rec["megapixels"] = round(img.width * img.height / 1e6, 1)
        rec["dhash"] = f"{dhash(img):016x}"
        opened.append((rec, img))

    # Near-duplicate groups: highest resolution wins.
    opened.sort(key=lambda t: -(t[0]["width"] * t[0]["height"]))
    leaders: list[tuple[int, dict]] = []
    for rec, _ in opened:
        bits = int(rec["dhash"], 16)
        match = next((l for h, l in leaders if (h ^ bits).bit_count() <= NEAR_DUP_BITS), None)
        if match:
            rec["nearDuplicateOf"] = match["file"]
        else:
            leaders.append((bits, rec))

    # Ids, previews and contact sheets for the pictures worth looking at.
    keep = sorted(
        ((r, i) for r, i in opened if "nearDuplicateOf" not in r),
        key=lambda t: t[0]["file"].lower(),
    )
    try:
        font = ImageFont.truetype("arial.ttf", 18)
    except OSError:
        font = ImageFont.load_default()

    per_sheet = SHEET_COLS * SHEET_ROWS
    for n, (rec, img) in enumerate(keep, 1):
        rec["id"] = f"g{n:03d}"
        preview = img.copy()
        preview.thumbnail((PREVIEW_EDGE, PREVIEW_EDGE), Image.Resampling.LANCZOS)
        preview.save(OUT / "previews" / f"{rec['id']}.jpg", quality=85)

    for s in range(0, len(keep), per_sheet):
        sheet = Image.new("RGB", (SHEET_COLS * CELL, SHEET_ROWS * (CELL + LABEL_H)), (24, 20, 16))
        draw = ImageDraw.Draw(sheet)
        for k, (rec, img) in enumerate(keep[s : s + per_sheet]):
            thumb = img.copy()
            thumb.thumbnail((CELL - 8, CELL - 8), Image.Resampling.LANCZOS)
            x = (k % SHEET_COLS) * CELL
            y = (k // SHEET_COLS) * (CELL + LABEL_H)
            sheet.paste(thumb, (x + (CELL - thumb.width) // 2, y + (CELL - thumb.height) // 2))
            draw.text((x + 8, y + CELL + 2), f"{rec['id']}  {rec['width']}x{rec['height']}", fill=(240, 225, 200), font=font)
        number = s // per_sheet + 1
        sheet.save(OUT / "sheets" / f"sheet-{number:02d}.jpg", quality=82)
        rec_ids = [r["id"] for r, _ in keep[s : s + per_sheet]]
        print(f"sheet-{number:02d}: {rec_ids[0]}..{rec_ids[-1]}")

    catalogue = {
        "folder": folder.name,
        "files": len(files),
        "images": len(records),
        "byteDuplicates": sum(1 for r in records if "duplicateOf" in r),
        "nearDuplicates": sum(1 for r in records if "nearDuplicateOf" in r),
        "unreadable": sum(1 for r in records if "error" in r),
        "unique": len(keep),
        "records": sorted(records, key=lambda r: r["file"].lower()),
        "skipped": skipped,
    }
    (OUT / "catalogue.json").write_text(json.dumps(catalogue, indent=1), encoding="utf-8")
    summary = {k: v for k, v in catalogue.items() if k not in ("records", "skipped")}
    print(json.dumps(summary))
    for r in records:
        if "error" in r:
            print(f"unreadable: {r['file']}: {r['error']}")


if __name__ == "__main__":
    main()
