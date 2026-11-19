---
name: asset-ingest
description: Run the media pipeline - extract images from the PDF, catalogue and dedupe guruji_photos, build AVIF/WebP derivatives for selected assets and regenerate the manifest. Use when adding or replacing photos, or after editing content/assets.curation.yaml.
---

# Asset ingest

Originals never enter git. Only derivatives under `public/media/` and the generated manifest are committed. Run Python with `-I`.

1. **Extract from the book** (once, or when the PDF changes): `python -I scripts/assets/extract_pdf.py` writes page text, page renders and embedded images to `.cache/pdf/`.
2. **Catalogue the photo folder** (once, or when photos are added): `python -I scripts/assets/catalogue_photos.py` writes `.cache/photos/catalogue.json` (hash, size, format, duplicates, near-duplicates) and contact sheets to `.cache/photos/sheets/`.
3. **Curate**: edit `content/assets.curation.yaml` (usually via the `asset-curator` agent). An entry is built only when it names a `source` and its status is `draft` or `approved`.
4. **Build**: `python -I scripts/assets/build_derivatives.py` then `python -I scripts/assets/build_manifest.py`. Both are idempotent and keyed by content hash.
5. **Check**: `npm run content:build` and `npm test`; look at the report the build prints for images that would be upscaled for their slot, and for total committed size (budget about 120 MB).
6. Before committing, run `git status` and confirm nothing from `guruji_photos/`, `.cache/` or `data-src/` is staged.

If a script named here does not exist yet, it belongs to roadmap Phase 1 or 2 (`docs/ROADMAP.md`); build it there rather than improvising a one-off.
