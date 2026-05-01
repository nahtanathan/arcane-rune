import type { GameEvent } from '../eventTypes';
import { MockRoundEventProvider } from '../mockRoundEventProvider';
import type { MathProfileRuntime } from './loadMathProfile';

export interface RtpSimulationOptions {
  readonly spins: number;
  readonly betAmount: number;
  readonly profile?: MathProfileRuntime;
  /** Called after each completed chunk (e.g. for progress logging). */
  readonly progressEvery?: number;
  readonly onProgress?: (done: number, total: number) => void;
}

export interface RtpSimulationReport {
  readonly spins: number;
  readonly betAmount: number;
  readonly totalWagered: number;
  readonly totalReturned: number;
  /** totalReturned / totalWagered */
  readonly rtp: number;
  /** Share of spins with any win (ROUND_END totalWinAmount > 0). */
  readonly hitRate: number;
  /** Share of spins that entered bonus (BONUS_TRIGGER present). */
  readonly bonusFrequency: number;
  /** Mean count of BONUS_STEP events when bonus triggered (0 if never). */
  readonly avgBonusStepsWhenBonus: number;
  readonly maxWin: number;
  readonly elapsedMs: number;
}

function readRoundEndTotal(events: readonly GameEvent[]): number {
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i];
    if (event?.type === 'ROUND_END') {
      return event.data.totalWinAmount;
    }
  }
  return 0;
}

function countBonusSteps(events: readonly GameEvent[]): number {
  let n = 0;
  for (const event of events) {
    if (event.type === 'BONUS_STEP') {
      n += 1;
    }
  }
  return n;
}

function hasBonusTrigger(events: readonly GameEvent[]): boolean {
  return events.some((event) => event.type === 'BONUS_TRIGGER');
}

/**
 * Monte Carlo RTP / distribution stats using the same math as preview (`MockRoundEventProvider`).
 * Intended for offline tuning (not a certification tool).
 */
export async function runRtpSimulation(options: RtpSimulationOptions): Promise<RtpSimulationReport> {
  const spins = Math.max(1, Math.floor(options.spins));
  const betAmount = Math.max(1, Math.floor(options.betAmount));
  const progressEvery = Math.max(0, Math.floor(options.progressEvery ?? 0));

  const provider = new MockRoundEventProvider(options.profile);
  const started = performance.now();

  let totalReturned = 0;
  let winningSpins = 0;
  let bonusSpins = 0;
  let bonusStepSum = 0;
  let maxWin = 0;

  for (let i = 0; i < spins; i += 1) {
    const payload = await provider.requestSpin({
      betAmount,
      speed: 'normal',
    });

    const returned = readRoundEndTotal(payload.events);
    totalReturned += returned;
    if (returned > 0) {
      winningSpins += 1;
    }
    if (returned > maxWin) {
      maxWin = returned;
    }

    if (hasBonusTrigger(payload.events)) {
      bonusSpins += 1;
      bonusStepSum += countBonusSteps(payload.events);
    }

    const done = i + 1;
    if (options.onProgress && progressEvery > 0 && (done % progressEvery === 0 || done === spins)) {
      options.onProgress(done, spins);
    }
  }

  const totalWagered = spins * betAmount;
  const elapsedMs = Math.round(performance.now() - started);

  return {
    spins,
    betAmount,
    totalWagered,
    totalReturned,
    rtp: totalWagered > 0 ? totalReturned / totalWagered : 0,
    hitRate: spins > 0 ? winningSpins / spins : 0,
    bonusFrequency: spins > 0 ? bonusSpins / spins : 0,
    avgBonusStepsWhenBonus: bonusSpins > 0 ? bonusStepSum / bonusSpins : 0,
    maxWin,
    elapsedMs,
  };
}
