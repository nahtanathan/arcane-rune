import type { ViewState } from './viewState';

type BigWinViewSlice = Pick<ViewState, 'lastEventType' | 'roundId' | 'betAmount' | 'totalWinAmount'>;

/**
 * When this returns non-null, the round has ended with a win at or above the big-win threshold.
 * Used for end-of-round splash only (not mid-cascade / bonus-step).
 */
export function roundEndBigWinGateKey(
  vs: BigWinViewSlice,
  minBetMultiple: number,
): string | null {
  if (vs.lastEventType !== 'ROUND_END' || !vs.roundId) {
    return null;
  }
  if (vs.betAmount <= 0 || vs.totalWinAmount < vs.betAmount * minBetMultiple) {
    return null;
  }
  return `${vs.roundId}:${vs.totalWinAmount}`;
}
