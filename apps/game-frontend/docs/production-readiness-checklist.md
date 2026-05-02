# Production Readiness Checklist

## Boot and Loading
- [ ] Boot preloader reaches `ready` on a cold load.
- [ ] Missing asset path transitions to failure UI and retry works.
- [ ] Game shell never renders partially before boot completes.

## Splash
- [ ] Splash displays on production defaults.
- [ ] `?splash=false` bypasses splash.
- [ ] Skip action (click/tap/key) works after minimum hold.

## Audio
- [ ] Audio unlocks only after first user interaction.
- [ ] Volume toggle mutes and unmutes all channels.
- [ ] Mute state persists across refresh.
- [ ] Spin, win, bonus, and button sounds trigger correctly.

## Runtime Hardening
- [ ] Runtime error boundary fallback appears on uncaught render crash.
- [ ] Boot and spin telemetry logs/events are emitted.
- [ ] `VITE_TELEMETRY_ENDPOINT` is configured for the target environment.
- [ ] Performance budget warnings are visible in console when exceeded.

## Stake Math Publication
- [ ] `math/games/arcane_rune` is synced into `math/vendor/math-sdk` and a full math run produces `library/publish_files/` (see [stake-math-handoff.md](./stake-math-handoff.md)).

## Stake Session Lifecycle
- [ ] `wallet/authenticate` succeeds and HUD values map correctly.
- [ ] Exactly one round is in-flight at any time (no overlapping `wallet/play`).
- [ ] Every accepted play leads to exactly one end-round settlement flow.
- [ ] `wallet/end-round` retry path is visible and recoverable when first attempt fails.
- [ ] Spin input stays blocked while settlement is in progress or failed.

## Stake Telemetry Contract
- [ ] `stake_authenticate_*`, `stake_play_*`, `stake_end_round_*` include `sessionId`.
- [ ] Round events include `roundId`, `phase`, and `latencyMs` when available.
- [ ] Failed settlement emits reason and attempt count.
- [ ] Telemetry stream allows correlating one spin from request through round close.

## Release Gate
- [ ] `pnpm release:gate` passes.
- [ ] `pnpm build:prod` passes bundle budget.
- [ ] Storybook production-state stories render:
  - Boot loading
  - Boot failure
  - Splash
  - Audio muted
  - External error

## Go/No-Go Signoff
- [ ] Operator runbook reviewed by on-call engineer.
- [ ] Rollback trigger thresholds are agreed and documented.
- [ ] Top 5 failure signatures are validated against telemetry dashboards/logs.
