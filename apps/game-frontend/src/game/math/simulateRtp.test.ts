import { describe, expect, it } from 'vitest';
import { runRtpSimulation } from './simulateRtp';

describe('runRtpSimulation', () => {
  it('returns sane aggregates over many spins', async () => {
    const report = await runRtpSimulation({
      spins: 200,
      betAmount: 10_000,
    });

    expect(report.spins).toBe(200);
    expect(report.betAmount).toBe(10_000);
    expect(report.totalWagered).toBe(2_000_000);
    expect(report.totalReturned).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(report.rtp)).toBe(true);
    expect(report.rtp).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(report.maxWin)).toBe(true);
    expect(report.hitRate).toBeGreaterThanOrEqual(0);
    expect(report.hitRate).toBeLessThanOrEqual(1);
    expect(report.bonusFrequency).toBeGreaterThanOrEqual(0);
    expect(report.bonusFrequency).toBeLessThanOrEqual(1);
    expect(report.maxWin).toBeGreaterThanOrEqual(0);
    expect(report.elapsedMs).toBeGreaterThanOrEqual(0);
  });
});
