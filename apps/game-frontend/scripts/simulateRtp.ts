/**
 * Offline RTP / distribution estimate for the bundled math profile.
 *
 * Usage (from apps/game-frontend):
 *   pnpm sim:rtp
 *   pnpm sim:rtp -- --spins 1000000 --bet 100000 --progress 100000
 */
import { runRtpSimulation } from '../src/game/math/simulateRtp';

function parseArgs(argv: string[]): { spins: number; bet: number; progress: number } {
  let spins = 100_000;
  let bet = 100_000;
  let progress = 0;

  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--spins' || arg === '-n') {
      spins = Math.max(1, Math.floor(Number(argv[i + 1])));
      i += 1;
      continue;
    }
    if (arg === '--bet' || arg === '-b') {
      bet = Math.max(1, Math.floor(Number(argv[i + 1])));
      i += 1;
      continue;
    }
    if (arg === '--progress' || arg === '-p') {
      progress = Math.max(0, Math.floor(Number(argv[i + 1])));
      i += 1;
      continue;
    }
    if (arg.startsWith('--spins=')) {
      spins = Math.max(1, Math.floor(Number(arg.split('=')[1])));
      continue;
    }
    if (arg.startsWith('--bet=')) {
      bet = Math.max(1, Math.floor(Number(arg.split('=')[1])));
      continue;
    }
    if (arg.startsWith('--progress=')) {
      progress = Math.max(0, Math.floor(Number(arg.split('=')[1])));
      continue;
    }
  }

  if (!Number.isFinite(spins) || !Number.isFinite(bet)) {
    throw new Error('Invalid --spins or --bet');
  }

  return { spins, bet, progress };
}

function formatPct(x: number, digits: number): string {
  return `${(x * 100).toFixed(digits)}%`;
}

async function main(): Promise<void> {
  const { spins, bet, progress } = parseArgs(process.argv);

  // eslint-disable-next-line no-console
  console.error(
    `[sim:rtp] spins=${spins.toLocaleString()} bet=${bet.toLocaleString()} progress=${progress || 'off'}`,
  );

  const report = await runRtpSimulation({
    spins,
    betAmount: bet,
    progressEvery: progress,
    onProgress: (done, total) => {
      // eslint-disable-next-line no-console
      console.error(`[sim:rtp] progress ${done.toLocaleString()}/${total.toLocaleString()}`);
    },
  });

  const lines = [
    '--- RTP simulation (mock math, not certified) ---',
    `spins:           ${report.spins.toLocaleString()}`,
    `bet per spin:    ${report.betAmount.toLocaleString()}`,
    `total wagered:   ${report.totalWagered.toLocaleString()}`,
    `total returned:  ${report.totalReturned.toLocaleString()}`,
    `RTP:             ${formatPct(report.rtp, 4)}`,
    `hit rate:        ${formatPct(report.hitRate, 2)}`,
    `bonus frequency: ${formatPct(report.bonusFrequency, 4)}`,
    `avg bonus steps: ${report.avgBonusStepsWhenBonus.toFixed(2)} (when bonus hit)`,
    `max single win:  ${report.maxWin.toLocaleString()}`,
    `elapsed:         ${report.elapsedMs} ms`,
  ];

  // eslint-disable-next-line no-console
  console.log(lines.join('\n'));
}

main().catch((error: unknown) => {
  // eslint-disable-next-line no-console
  console.error('[sim:rtp] failed', error);
  process.exitCode = 1;
});
