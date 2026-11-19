"""Extract everything the kiosk needs from the source PDF into .cache/pdf/.

    python -I scripts/assets/extract_pdf.py [path/to/book.pdf]

Writes (all gitignored):

    .cache/pdf/text/page-NNN.txt     text in reading order, one file per page
    .cache/pdf/pages/page-NNN.png    page render, 1600 px wide, for looking at
    .cache/pdf/images/pNNN-xREF.ext  embedded images at native resolution
    .cache/pdf/index.json            per page: text length, image list with
                                     size, placement and content hash

Thirteen pages of the book carry their text inside images, and tables lose
their column alignment in text extraction, so the renders are the reference
for verification; the text files are for searching.

Idempotent: re-running overwrites the same files. Embedded images are
de-duplicated by content hash and tiny decorative images are skipped.
"""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

import fitz  # PyMuPDF

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ".cache" / "pdf"
RENDER_WIDTH = 1600
MIN_IMAGE_EDGE = 200  # px; anything smaller is ornament or an icon


def find_pdf() -> Path:
    if len(sys.argv) > 1:
        return Path(sys.argv[1])
    candidates = sorted(ROOT.glob("*.pdf"))
    if not candidates:
        sys.exit("No PDF found in the repo root. Pass its path as an argument.")
    if len(candidates) > 1:
        sys.exit(f"Several PDFs in the repo root; pass one: {[c.name for c in candidates]}")
    return candidates[0]


def save_image(doc: fitz.Document, xref: int, smask: int, dest_stem: Path) -> tuple[Path, int, int]:
    """Write one embedded image, compositing its soft mask when it has one."""
    if smask:
        pix = fitz.Pixmap(doc, xref)
        mask = fitz.Pixmap(doc, smask)
        if pix.alpha:
            pix = fitz.Pixmap(pix, 0)  # drop existing alpha before attaching the mask
        try:
            pix = fitz.Pixmap(pix, mask)
        except (RuntimeError, ValueError):
            pass  # mask of a different size: keep the image without it
        if pix.colorspace and pix.colorspace.n > 3:
            pix = fitz.Pixmap(fitz.csRGB, pix)
        path = dest_stem.with_suffix(".png")
        pix.save(path)
        return path, pix.width, pix.height

    info = doc.extract_image(xref)
    ext = info["ext"]
    if ext in ("jpeg", "jpg", "png"):
        path = dest_stem.with_suffix(".jpg" if ext in ("jpeg", "jpg") else ".png")
        path.write_bytes(info["image"])
        return path, info["width"], info["height"]

    # JPX, CMYK and other encodings: normalise to RGB PNG.
    pix = fitz.Pixmap(doc, xref)
    if pix.colorspace and pix.colorspace.n > 3:
        pix = fitz.Pixmap(fitz.csRGB, pix)
    path = dest_stem.with_suffix(".png")
    pix.save(path)
    return path, pix.width, pix.height


def main() -> None:
    pdf = find_pdf()
    fitz.TOOLS.mupdf_display_errors(False)  # the file logs harmless structure-tree warnings
    doc = fitz.open(pdf)

    for sub in ("text", "pages", "images"):
        (OUT / sub).mkdir(parents=True, exist_ok=True)

    seen: dict[str, str] = {}  # content hash -> first file written
    pages = []
    kept = skipped_small = duplicates = 0

    for page in doc:
        n = page.number + 1
        tag = f"{n:03d}"

        text = page.get_text("text", sort=True)
        (OUT / "text" / f"page-{tag}.txt").write_text(text, encoding="utf-8")

        zoom = RENDER_WIDTH / page.rect.width
        page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False).save(
            OUT / "pages" / f"page-{tag}.png"
        )

        images = []
        for img in page.get_images(full=True):
            xref, smask, width, height = img[0], img[1], img[2], img[3]
            if min(width, height) < MIN_IMAGE_EDGE:
                skipped_small += 1
                continue
            rects = page.get_image_rects(xref)
            bbox = [round(v, 1) for v in rects[0]] if rects else None
            digest = hashlib.sha256(doc.xref_stream_raw(xref)).hexdigest()[:16]
            if digest in seen:
                duplicates += 1
                images.append({"file": seen[digest], "duplicateOf": seen[digest], "bbox": bbox})
                continue
            path, w, h = save_image(doc, xref, smask, OUT / "images" / f"p{tag}-x{xref}")
            rel = path.relative_to(OUT).as_posix()
            seen[digest] = rel
            kept += 1
            images.append({"file": rel, "width": w, "height": h, "bbox": bbox, "hash": digest})

        pages.append(
            {
                "page": n,
                "textChars": len(text.strip()),
                "textInImagesOnly": len(text.strip()) == 0,
                "images": images,
            }
        )

    index = {
        "source": pdf.name,
        "pageCount": doc.page_count,
        "pageSizePt": [round(doc[0].rect.width), round(doc[0].rect.height)],
        "pages": pages,
    }
    (OUT / "index.json").write_text(json.dumps(index, indent=2), encoding="utf-8")

    no_text = [p["page"] for p in pages if p["textInImagesOnly"]]
    print(f"{doc.page_count} pages -> {OUT.relative_to(ROOT).as_posix()}/")
    print(f"images: {kept} written, {duplicates} duplicates, {skipped_small} under {MIN_IMAGE_EDGE}px skipped")
    print(f"pages with no extractable text ({len(no_text)}): {no_text}")


if __name__ == "__main__":
    main()
