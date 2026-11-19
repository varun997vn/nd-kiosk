---
name: generate-asset
description: Generate illustrative artwork (ornament, textures, illustrated backgrounds, diagrams) for a placeholder media slot with the OpenAI image API, and register it in the manifest pending owner approval. Arguments - one or more slot ids.
---

# Generate an asset

## Hard limits

- Only ornament, texture, illustration, backgrounds and diagrams. Never Sri Swamiji, any real person, a deity, or a real place or building. If a slot calls for one of those, it needs a photograph: stop and say so.
- This sends the prompt to an external service and costs money. Confirm with the user before the first call in a session, stating how many images and at what size. Never put personal details or photo contents in a prompt.
- The key comes from the `OPENAI_API_KEY` environment variable. Never write it to a file or print it. If it is unset, stop and ask the user to set it.

## Steps

1. Read the slot in `content/assets.curation.yaml` and its prompt in `content/asset-prompts.yaml`. If there is no prompt, have the `asset-curator` agent write one from the storyboard and the theme in `docs/DESIGN.md` (palette as hex values, style, aspect ratio, areas to keep empty for text).
2. Check the current OpenAI image API documentation for the model name, sizes and parameters before calling; do not rely on memory.
3. Run `node scripts/assets/generate.mjs <slot-id>`. It writes the original and a sidecar (`prompt`, `model`, `createdAt`) to `data-src/generated/<slot-id>/`.
4. Look at the result. Reject and regenerate if it contains text, faces, religious figures, or anything off-theme.
5. Set the curation entry to `kind: generated`, `status: draft`, with `provenance`. Run the `asset-ingest` build steps.
6. Show the user the image in place (the `kiosk-shots` skill). It ships only after they approve, which is recorded as `approvedBy` and `status: approved`; the build fails on a generated asset without it.
