# Stake Engine — math publication and go-live handoff

This document ties together the **Carrot math-sdk** pipeline, the **operator upload** path, and this client’s **contract tests**. It complements [stake-operations-runbook.md](./stake-operations-runbook.md) and [production-readiness-checklist.md](./production-readiness-checklist.md).

## 1. Build math (Python)

- Initialize the submodule: `git submodule update --init --recursive math/vendor/math-sdk`
- Copy the Arcane game into the vendor tree: `.\math\scripts\Sync-ArcaneGame.ps1` (from repo root on Windows) or mirror `math/games/arcane_rune` into `math/vendor/math-sdk/games/arcane_rune` on other platforms
- Create the venv and install the SDK: from `math/vendor/math-sdk`, follow the upstream `README` / `make setup`
- Run `make run GAME=arcane_rune` (or `python games/arcane_rune/run.py` with the venv activated)
- For production, increase simulation counts, enable zstd compression, and turn on **optimization** and **analysis** in `run.py` as required by Stake

Outputs to hand to the operator live under `library/publish_files/` (books, lookup tables, index) — see the [math-sdk quickstart](https://stakeengine.github.io/math-sdk/math_docs/quickstart/).

## 2. Map Carrot book events in the client

`apps/game-frontend` normalizes **Carrot** `reveal` / `winInfo` / `tumbleBoard` (and related) streams from `/wallet/play` into native `GameEvent` values in `mapStakePlayResponseToExternalPayload`, using `carrotToArcaneEvents.ts`. Native Arcane books pass through unchanged.

**Contract tests** (part of `pnpm release:gate`):

- `src/services/stakeEngine/carrotToArcaneEvents.test.ts`
- `src/services/stakeEngine/mapPlayToExternalPayload.test.ts`
- `src/game/roundPayloadValidation.test.ts`

## 3. Staging and ACP

- Upload the **compressed math bundle** and follow Stake’s Admin Control Panel checklist for the target environment
- Launch the game with a real `sessionID` and `rgs_url`; confirm `wallet/authenticate`, `wallet/play`, and `wallet/end-round` per the runbook
- Verify telemetry events include `sessionId` and round correlation fields

## 4. Go / no-go

Complete the items in [production-readiness-checklist.md](./production-readiness-checklist.md) and run `pnpm -C apps/game-frontend release:gate` from a clean working tree
