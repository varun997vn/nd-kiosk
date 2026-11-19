"""Render every roughly square image placement on a PDF page as a padded,
high-resolution clip, ready for QR decoding.

    python -I scripts/assets/render_qr_clips.py 91

Clips go to .cache/pdf/qr/pNNN-K.png with a clips.json listing their position.
Rendering the page (rather than saving the embedded image) keeps logos that
are layered over a code exactly as printed.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import fitz

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ".cache" / "pdf" / "qr"
ZOOM = 6
PAD = 6  # pt of quiet zone around each clip


def main() -> None:
    page_no = int(sys.argv[1]) if len(sys.argv) > 1 else 91
    pdfs = sorted(ROOT.glob("*.pdf"))
    if len(pdfs) != 1:
        sys.exit("Expected exactly one PDF in the repo root.")
    fitz.TOOLS.mupdf_display_errors(False)
    page = fitz.open(pdfs[0])[page_no - 1]
    OUT.mkdir(parents=True, exist_ok=True)

    rects = []
    for img in page.get_images(full=True):
        for r in page.get_image_rects(img[0]):
            if r.width < 80 or abs(r.width - r.height) > 0.08 * r.width:
                continue
            if any(abs(r.x0 - o.x0) < 2 and abs(r.y0 - o.y0) < 2 for o in rects):
                continue
            rects.append(r)
    rects.sort(key=lambda r: (round(r.y0 / 50), r.x0))

    clips = []
    for k, r in enumerate(rects, 1):
        clip = fitz.Rect(r.x0 - PAD, r.y0 - PAD, r.x1 + PAD, r.y1 + PAD) & page.rect
        name = f"p{page_no:03d}-{k}.png"
        page.get_pixmap(matrix=fitz.Matrix(ZOOM, ZOOM), clip=clip, alpha=False).save(OUT / name)
        clips.append({"file": name, "page": page_no, "bboxPt": [round(v, 1) for v in r]})
    (OUT / "clips.json").write_text(json.dumps(clips, indent=2), encoding="utf-8")
    print(f"{len(clips)} clips -> {OUT.relative_to(ROOT).as_posix()}/")


if __name__ == "__main__":
    main()
