---
name: content-verify
description: Check kiosk content against the source PDF - schema validation, sourced-fact checks and an independent page-by-page comparison by the content-verifier agent. Use after content edits and before a chapter is done. Arguments - a chapter name, or "all".
---

# Content verification

1. Make sure the PDF cache exists: `.cache/pdf/text/` and `.cache/pdf/pages/`. If not, run `python -I scripts/assets/extract_pdf.py` (needs the PDF in the repo root; if it is absent, stop and tell the user).
2. Mechanical checks: `npm run content:build` (zod schema: every fact sourced, asset ids exist, dates parse) and `npm test`. Fix failures first.
3. Launch the `content-verifier` agent for the scope. For "all", run one per chapter in parallel so each reads its pages carefully. Give each the chapter's content paths and its PDF page range (see the page map in `docs/ROADMAP.md` and `content/README.md`).
4. For every mismatch, not-found and omission in its report, open the page render yourself and decide:
   - content is wrong: fix the content;
   - the PDF itself is inconsistent or looks wrong: keep the printed value, add a `flag`, and list it for the owner;
   - the verifier misread: note why.
5. Save the consolidated result to `docs/reviews/content-<YYYY-MM-DD>.md` with counts, fixes made, flags for the owner and the list of `needsReview` items still awaiting approval.
