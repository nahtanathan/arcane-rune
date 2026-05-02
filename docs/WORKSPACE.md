# Workspace layout

## Canonical root

All application work should happen in **`arcane-rune`** (this repository). Open this path in Cursor so edits apply to the tree you run with `Start-Arcane-Rune.cmd`.

## `frontend-config` (legacy duplicate)

A separate folder named `frontend-config` may exist alongside this repo (e.g. under Downloads). It was used as a Cursor workspace before this repo was aligned as canonical. **Do not treat it as source of truth.**

Reconciliation notes:

- A directory diff of `apps/game-frontend/src` shows diverged files (including HUD shells, layout/CSS, and math profile JSON). **Arcane Rune intentionally differs** (game-specific math/assets). Do not bulk-copy from `frontend-config` without review.
- Shared bugfixes (e.g. autoplay stop) were applied in **arcane-rune** first for local play.

Recommended disposition for `frontend-config`:

1. Confirm you no longer need unique content there.
2. Close any app using that folder (e.g. switch Cursor to **File → Open Folder** on `arcane-rune` first), then rename it to `frontend-config-archive` or delete it. If rename fails, a `_DEPRECATED_USE_ARCANE_RUNE_INSTEAD.txt` marker may be present inside the old folder.

## New chat stub (optional paste)

When starting a fresh agent chat:

> Workspace root: `c:\Users\stream\Downloads\arcane-rune`. Game client is `apps/game-frontend`. Dev: `Start-Arcane-Rune.cmd`. Canonical repo—not `frontend-config`.
