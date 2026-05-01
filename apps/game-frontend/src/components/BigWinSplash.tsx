import { useEffect, useMemo, useState } from 'react';
import { roundEndBigWinGateKey } from '../game/bigWinGate';
import { formatMoneyUnits } from './hud/Hud';

export interface BigWinSplashProps {
  readonly roundId: string | null;
  readonly betAmount: number;
  readonly displayTotalWin: number;
  readonly lastEventType: string | null;
  readonly minBetMultiple: number;
  readonly dismissMs: number;
}

export function BigWinSplash({
  roundId,
  betAmount,
  displayTotalWin,
  lastEventType,
  minBetMultiple,
  dismissMs,
}: BigWinSplashProps) {
  const [visible, setVisible] = useState(false);
  const [amountShown, setAmountShown] = useState(0);

  const splashKey = useMemo(
    () =>
      roundEndBigWinGateKey(
        {
          lastEventType,
          roundId,
          betAmount,
          totalWinAmount: displayTotalWin,
        },
        minBetMultiple,
      ),
    [betAmount, displayTotalWin, lastEventType, minBetMultiple, roundId],
  );

  useEffect(() => {
    if (lastEventType === 'ROUND_START') {
      setVisible(false);
      return;
    }
    if (!splashKey) {
      return;
    }
    setAmountShown(displayTotalWin);
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), dismissMs);
    return () => {
      window.clearTimeout(t);
      setVisible(false);
    };
  }, [dismissMs, displayTotalWin, lastEventType, splashKey]);

  if (!visible) {
    return null;
  }

  return (
    <div className="stage-big-win" role="status" aria-live="polite">
      <div className="stage-big-win-backdrop" aria-hidden="true" />
      <div className="stage-big-win-card">
        <div className="stage-big-win-title">BIG WIN</div>
        <div className="stage-big-win-amount">{formatMoneyUnits(amountShown)}</div>
      </div>
    </div>
  );
}
