import { useEffect, useRef, useState } from 'react';
import { formatMoneyUnits } from './hud/Hud';

export interface WinTickerProps {
  readonly layoutRect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly roundId: string | null;
  readonly lastEventType: string | null;
  readonly displayTotalWin: number;
  readonly winAmount: number;
  readonly bonusSpinIndex: number;
  readonly stepLineDismissMs: number;
}

interface WinLine {
  readonly id: number;
  readonly amount: number;
}

export function WinTicker({
  layoutRect,
  roundId,
  lastEventType,
  displayTotalWin,
  winAmount,
  bonusSpinIndex,
  stepLineDismissMs,
}: WinTickerProps) {
  const [lines, setLines] = useState<readonly WinLine[]>([]);
  const lineIdRef = useRef(0);
  const lastPushedStepKeyRef = useRef<string>('');

  useEffect(() => {
    if (lastEventType === 'ROUND_START') {
      setLines([]);
      lastPushedStepKeyRef.current = '';
    }
  }, [lastEventType]);

  useEffect(() => {
    if (roundId === null) {
      return;
    }
    if (lastEventType !== 'WIN_CALC' && lastEventType !== 'BONUS_STEP') {
      return;
    }
    if (winAmount <= 0) {
      return;
    }
    const stepKey = `${roundId}|${lastEventType}|${winAmount}|${displayTotalWin}|${bonusSpinIndex}`;
    if (lastPushedStepKeyRef.current === stepKey) {
      return;
    }
    lastPushedStepKeyRef.current = stepKey;
    const id = lineIdRef.current + 1;
    lineIdRef.current = id;
    const next: WinLine = { id, amount: winAmount };
    setLines((prev) => [...prev, next]);
    const t = window.setTimeout(() => {
      setLines((prev) => prev.filter((l) => l.id !== id));
    }, stepLineDismissMs);
    return () => window.clearTimeout(t);
  }, [
    bonusSpinIndex,
    displayTotalWin,
    lastEventType,
    roundId,
    stepLineDismissMs,
    winAmount,
  ]);

  const showMain = displayTotalWin > 0 || lines.length > 0;

  if (!showMain) {
    return null;
  }

  return (
    <div
      className="stage-win-ticker"
      style={{
        left: layoutRect.x,
        top: layoutRect.y,
        width: layoutRect.width,
        minHeight: layoutRect.height,
      }}
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="stage-win-ticker-main">
        <span className="stage-win-ticker-label">WIN</span>
        <span className="stage-win-ticker-total">{formatMoneyUnits(displayTotalWin)}</span>
      </div>
      {lines.length > 0 ? (
        <div className="stage-win-ticker-steps" aria-hidden="true">
          {lines.map((line) => (
            <div key={line.id} className="stage-win-ticker-step">
              +{formatMoneyUnits(line.amount)}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
