import { describe, expect, it } from 'vitest';
import { roundEndBigWinGateKey } from './bigWinGate';

describe('roundEndBigWinGateKey', () => {
  it('returns null unless ROUND_END clears the threshold', () => {
    expect(
      roundEndBigWinGateKey(
        {
          lastEventType: 'WIN_CALC',
          roundId: 'r1',
          betAmount: 1_000_000,
          totalWinAmount: 50_000_000,
        },
        15,
      ),
    ).toBeNull();
    expect(
      roundEndBigWinGateKey(
        {
          lastEventType: 'ROUND_END',
          roundId: 'r1',
          betAmount: 1_000_000,
          totalWinAmount: 10_000_000,
        },
        15,
      ),
    ).toBeNull();
    expect(
      roundEndBigWinGateKey(
        {
          lastEventType: 'ROUND_END',
          roundId: 'r1',
          betAmount: 1_000_000,
          totalWinAmount: 15_000_000,
        },
        15,
      ),
    ).toBe('r1:15000000');
  });
});
