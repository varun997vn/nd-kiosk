---
name: ux-review
description: Get a prioritised UX and visual review of one kiosk page, several pages, or the whole journey from the ux-reviewer agent, then act on it. Use after building or changing any screen. Arguments - page names, or "all".
---

# UX review

1. Refresh screenshots with the `kiosk-shots` skill (normal and high-contrast). Leave the preview server running so the reviewer can walk the app live.
2. Launch the `ux-reviewer` agent. Give it: the pages in scope, the preview URL, the path to `shots/`, the storyboard for each page (`docs/storyboards/<chapter>.md`) so it knows the intent, and what changed since the last review (`docs/reviews/`). Do not tell it what you think is wrong; you want an independent read.
   - For "all", run one reviewer per chapter in parallel, plus one for the whole journey (attract, chapter rail, transitions, idle reset).
3. Read the review file it writes in `docs/reviews/`. Check each P1 and P2 finding against the screenshot yourself before acting; discard findings that are wrong and say why.
4. Fix the P1 and P2 findings. List P3 findings you are deferring.
5. Re-capture and confirm each fix in a screenshot. Report to the user: findings fixed, findings rejected with reasons, findings deferred.
6. Stop the preview server.
