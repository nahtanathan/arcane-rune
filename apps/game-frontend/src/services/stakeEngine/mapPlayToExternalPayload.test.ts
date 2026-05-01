import { describe, expect, it } from 'vitest';
import type { WalletPlayResponseBody } from './stakeWalletClient';
import { mapStakePlayResponseToExternalPayload } from './mapPlayToExternalPayload';

describe('mapStakePlayResponseToExternalPayload', () => {
  const balance = { amount: 100, currency: 'USD' };

  it('maps round.events', () => {
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        id: 'round-1',
        events: [{ type: 'ROUND_START', data: { roundId: 'round-1', betAmount: 1 } }],
      },
    };
    const mapped = mapStakePlayResponseToExternalPayload(body);
    expect(mapped).not.toBeNull();
    expect(mapped!.roundId).toBe('round-1');
    expect(mapped!.events).toHaveLength(1);
  });

  it('maps round.state.events', () => {
    const events = [{ type: 'ROUND_START', data: { roundId: 'r2', betAmount: 2 } }];
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        roundId: 'r2',
        state: { events },
      },
    };
    expect(mapStakePlayResponseToExternalPayload(body)).toEqual({
      roundId: 'r2',
      events,
    });
  });

  it('maps round.state.frontend.events', () => {
    const events = [{ type: 'ROUND_START', data: { roundId: 'r3', betAmount: 1 } }];
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        uuid: 'r3',
        state: { frontend: { events } },
      },
    };
    expect(mapStakePlayResponseToExternalPayload(body)).toEqual({
      roundId: 'r3',
      events,
    });
  });

  it('returns null when round id cannot be resolved', () => {
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        events: [{ type: 'ROUND_START', data: { roundId: 'x', betAmount: 1 } }],
      },
    };
    expect(mapStakePlayResponseToExternalPayload(body)).toBeNull();
  });
});
