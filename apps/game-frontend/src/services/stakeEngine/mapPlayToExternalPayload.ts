import type { ExternalRoundPayload } from '../../game/roundProvider';
import type { WalletPlayResponseBody } from './stakeWalletClient';
import { normalizeStakeRoundEvents } from './carrotToArcaneEvents';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractEventArray(round: Record<string, unknown>): readonly unknown[] | null {
  const direct = round.events;
  if (Array.isArray(direct) && direct.length > 0) {
    return direct;
  }
  const state = round.state;
  if (isRecord(state)) {
    const stEv = state.events;
    if (Array.isArray(stEv) && stEv.length > 0) {
      return stEv;
    }
    const frontend = state.frontend;
    if (isRecord(frontend)) {
      const fev = frontend.events;
      if (Array.isArray(fev) && fev.length > 0) {
        return fev;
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

export interface MapStakePlayToExternalOptions {
  /** Passed through when converting Carrot / math-sdk book streams into native events. */
  readonly betAmount?: number;
}

/**
 * Maps `/wallet/play` JSON into our `ExternalRoundPayload`.
 * Expects math publication / RGS to expose a linear event list under `round.events`
 * or nested under `round.state.events` / `round.state.frontend.events`.
 * Carrot-shaped streams from the math SDK are normalized into native `GameEvent` values.
 */
export function mapStakePlayResponseToExternalPayload(
  body: WalletPlayResponseBody,
  options?: MapStakePlayToExternalOptions,
): ExternalRoundPayload | null {
  const roundUnknown = body.round;
  if (!isRecord(roundUnknown)) {
    return null;
  }
  const rawEvents = extractEventArray(roundUnknown);
  if (!rawEvents || rawEvents.length === 0) {
    return null;
  }
  const roundId = resolveRoundId(roundUnknown);
  if (!roundId) {
    return null;
  }
  const betAmount = options?.betAmount ?? 0;
  const events = normalizeStakeRoundEvents(rawEvents, { roundId, betAmount });
  return {
    roundId,
    events,
  };
}
