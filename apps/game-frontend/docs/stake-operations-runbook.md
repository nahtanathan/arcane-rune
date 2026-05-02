# Stake Operations Runbook

## Purpose
This runbook covers launch-time and incident-time operations for the Stake Engine integration path. For building and uploading Carrot math files, see [stake-math-handoff.md](./stake-math-handoff.md).

## Required Launch Inputs
- `sessionID` query param from host platform.
- `rgs_url` query param (normalized to `https://<host>`).
- Optional launch params:
  - `lang`/`language`
  - `currency`
  - `mode`
- `VITE_TELEMETRY_ENDPOINT` for production telemetry ingestion.

## Pre-Launch Gate
Run from `apps/game-frontend`:

```bash
pnpm release:gate
```

This gate runs:
- typecheck
- full unit/integration tests
- payload contract tests
- production build + bundle budget

## Runtime Lifecycle (Stake Path)
1. `wallet/authenticate` initializes session and bet bounds.
2. Player spin triggers `wallet/play`.
3. Play response maps to external payload and validates.
4. Payload playback completes/fails in frontend runtime.
5. `wallet/end-round` settles server-side wallet state.
6. New spin remains blocked until settlement succeeds.

## Top 5 Failure Signatures and Mitigation

### 1) Authenticate fails (`stake_authenticate_failed`)
- Symptom: startup fatal panel.
- Immediate action: verify `sessionID` and `rgs_url`; retry authenticate.
- Escalate when: repeated failure across sessions.

### 2) Play request fails (`stake_play_failed`)
- Symptom: spin request does nothing / warning panel.
- Immediate action: inspect `reason`, `sessionId`, network status, and operator wallet service.
- Escalate when: failure rate > 5% over 5 minutes.

### 3) Payload mapping/validation failure
- Symptom: round rejected before playback, `spin_failed` or stake play failure reason indicates payload contract issue.
- Immediate action: compare live payload against `roundPayloadValidation` contract.
- Escalate when: any regression after backend deploy.

### 4) End-round settlement failure (`stake_end_round_failed`)
- Symptom: spin remains blocked with retry action.
- Immediate action: click retry end-round; verify backend availability.
- Escalate when: two retries fail consecutively for same session.

### 5) Telemetry drop/no visibility
- Symptom: events missing in dashboard.
- Immediate action: verify `VITE_TELEMETRY_ENDPOINT`, browser network calls, and ingestion status.
- Escalate when: no stake lifecycle events for >10 minutes in prod traffic.

## Rollback Triggers
Rollback or disable Stake runtime path when any are true:
- `stake_play_failed` > 5% sustained for 10 minutes.
- `stake_end_round_failed` > 1% sustained for 10 minutes.
- Payload validation errors observed for newly deployed backend version.
- Stuck-spin incidents reported where settlement cannot be retried successfully.

## On-Call Incident Checklist
1. Capture `sessionId`, `roundId`, event timeline, and error reason.
2. Confirm whether issue is auth, play, payload, or settlement.
3. Attempt safe retry (authenticate or end-round as appropriate).
4. If unresolved, apply rollback trigger policy.
5. Record post-incident action items and affected versions.
