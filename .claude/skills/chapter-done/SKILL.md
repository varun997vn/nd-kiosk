---
name: chapter-done
description: Definition-of-done checklist for a kiosk chapter or page. Use before reporting a chapter, page or the map as finished.
---

# Chapter done

Work through every item and report each as done, failed, or not applicable with the evidence (command output, screenshot path). Do not report the chapter finished with a failed item unless the user accepts it.

**Story**
- [ ] A storyboard exists in `docs/storyboards/` and the build matches it, or the storyboard was updated.
- [ ] A visitor who only swipes forward gets the chapter's "one thing". Each beat has one focal point.
- [ ] The idle behaviour works and the chapter resets cleanly after the inactivity timeout.

**Content**
- [ ] All copy comes from `content/`; no user-facing string or number hardcoded in a component.
- [ ] `content-verify` for this chapter: no mismatches, no unsourced facts. Flags and `needsReview` items are listed for the owner.

**Media**
- [ ] Every image is a `<Media id>` from the manifest with a caption and focal point. No image is upscaled beyond about 1.3 times. Subjects match captions.
- [ ] Remaining placeholders are listed, each with what it is waiting for.

**Design and touch**
- [ ] Tokens only: no literal colours, shadows or easing in the chapter's files.
- [ ] `node scripts/audit.mjs` passes for this chapter's screens (64 px targets, 18 px text, contrast), in normal and high-contrast modes.
- [ ] `npm run e2e` passes (ways through the journey, the map's way back, idle, no curator's note or mention of "the book" on any screen, the portrait of Sri Swamiji at the top-left corner of every screen). Add a check there for any new door, overlay or wording decision.
- [ ] No hover-dependent behaviour; every press gives feedback; Back and Home behave as everywhere else.
- [ ] Reduced motion has been checked.

**Review**
- [ ] `ux-review` run on the chapter; P1 and P2 findings fixed or explicitly rejected with a reason.
- [ ] `scripts/shots.mjs` walks every new screen.

**Engineering**
- [ ] `npm run lint`, `npm test`, `npm run build` pass.
- [ ] Offline: no new network requests (the audit's offline pass is green).
- [ ] `docs/ROADMAP.md` task ticked and anything learned that changes later tasks is noted there.
