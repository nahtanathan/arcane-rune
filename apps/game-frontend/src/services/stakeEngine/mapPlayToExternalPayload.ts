import type { GameEvent } from '../../game/eventTypes';
import type { ExternalRoundPayload } from '../../game/roundProvider';
import type { WalletPlayResponseBody } from './stakeWalletClient';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractEventArray(round: Record<string, unknown>): readonly GameEvent[] | null {
  const direct = round.events;
  if (Array.isArray(direct) && direct.length > 0) {
    return direct as GameEvent[];
  }
  const state = round.state;
  if (isRecord(state)) {
    const stEv = state.events;
    if (Array.isArray(stEv) && stEv.length > 0) {
      return stEv as GameEvent[];
    }
    const frontend = state.frontend;
    if (isRecord(frontend)) {
      const fev = frontend.events;
      if (Array.isArray(fev) && fev.length > 0) {
        return fev as GameEvent[];
      }
    }
  }
  return null;
}

function resolveRoundId(round: Record<string, unknown>): string {
  const candidates = [round.id, round.roundId, round.uuid, round.round_id];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return '';
}

/**
 * Maps `/wallet/play` JSON into our `ExternalRoundPayload`.
 * Expects math publication / RGS to expose a linear `GameEvent[]` under `round.events`
 * or nested under `round.state.events` / `round.state.frontend.events`.
 */
export function mapStakePlayResponseToExternalPayload(body: WalletPlayResponseBody): ExternalRoundPayload | null {
  const roundUnknown = body.round;
  if (!isRecord(roundUnknown)) {
    return null;
  }
  const events = extractEventArray(roundUnknown);
  if (!events || events.length === 0) {
    return null;
  }
  const roundId = resolveRoundId(roundUnknown);
  if (!roundId) {
    return null;
  }
  return {
    roundId,
    events,
  };
}
