import { describe, expect, it } from 'vitest';
import { MockRoundEventProvider } from './mockRoundEventProvider';
import { validateExternalRoundPayload } from './roundPayloadValidation';

describe('MockRoundEventProvider', () => {
  it('generates a structurally valid round payload', async () => {
    const provider = new MockRoundEventProvider();
    const payload = await provider.requestSpin({
      betAmount: 100_000,
      speed: 'normal',
    });

    const validation = validateExternalRoundPayload(payload);
    expect(validation).toEqual({ ok: true });
    expect(payload.events[0]?.type).toBe('ROUND_START');
    expect(payload.events[payload.events.length - 1]?.type).toBe('ROUND_END');
  });
});
