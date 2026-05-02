# Stake Engine math (Carrot) — Arcane Rune

This directory links the official [**StakeEngine/math-sdk**](https://github.com/StakeEngine/math-sdk) and tracks the `arcane_rune` game sources under `math/games/arcane_rune/`. The game is a 5×5 cluster template derived from the SDK’s `0_0_cluster` sample, sized to match the grid in `apps/game-frontend`.

## One-time setup

```powershell
# From the repository root
git submodule update --init --recursive math/vendor/math-sdk
```

## Sync game sources into the vendor tree

The math SDK runs from `math/vendor/math-sdk` and expects each game under `games/<name>/`. After editing files in `math/games/arcane_rune/`, copy them into the vendor clone (local only; re-run after each `git submodule update` if the folder was removed):

```powershell
.\math\scripts\Sync-ArcaneGame.ps1
```

## Python environment and run

From `math/vendor/math-sdk` (see upstream [quickstart](https://stakeengine.github.io/math-sdk/math_docs/quickstart/)):

```bash
# Linux / macOS
make setup
make run GAME=arcane_rune
```

On Windows, use the same `make` target if you have GNU Make, or run the game entrypoint directly with the project venv (see the math-sdk `README`).

Published artifacts used by the RGS live under `math/vendor/math-sdk/library/publish_files/` after a full run (simulation, optional optimization, etc.).

## Publication settings

`math/games/arcane_rune/run.py` defaults to **fast local verification** (hundreds of sims, no optimization). For Stake Engine upload, raise `num_sim_args`, enable `compression`, and set `run_optimization` / `run_analysis` / `run_format_checks` per operator requirements.
