# Arcane Rune

## Development

- **Canonical repo**: use this directory (`arcane-rune`) as your Cursor workspace root (**File → Open Folder**). Do not maintain a parallel copy under `frontend-config` for day-to-day work.
- **Local dev server**: run [`Start-Arcane-Rune.cmd`](./Start-Arcane-Rune.cmd) from this folder, or:

```bash
pnpm -C apps/game-frontend dev
```

The playable client lives under [`apps/game-frontend`](./apps/game-frontend).

See [`docs/WORKSPACE.md`](./docs/WORKSPACE.md) for how this repo relates to any legacy `frontend-config` folder.
