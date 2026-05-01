import { useEffect, useRef, useState } from 'react';

export interface BonusPopupApi {
  readonly show: (patch: {
    readonly totalSpins: number;
    readonly multiplier: number;
    readonly currentSpin: number;
  }) => void;
  readonly hide: () => void;
  readonly isVisible: () => boolean;
  readonly update: (
    patch: { readonly currentSpin?: number; readonly totalSpins?: number; readonly multiplier?: number },
    opts?: { readonly animate?: boolean },
  ) => void;
  readonly configure: (cfg: { readonly onStartBonus?: () => void }) => void;
}

declare global {
  interface Window {
    BonusPopup?: BonusPopupApi;
  }
}

export interface BonusShellStateForPopup {
  readonly active: boolean;
  readonly awarded: number;
  readonly remaining: number;
  readonly spinIndex: number;
  readonly lastEventType: string | null;
}

interface BonusPopupBridgeProps {
  readonly multiplier: number;
  readonly bonusShellState: BonusShellStateForPopup;
  readonly onBonusIntroContinue?: () => void;
}

let loadPromise: Promise<void> | null = null;

function loadBonusPopup(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.BonusPopup) {
    return Promise.resolve();
  }
  if (loadPromise) {
    return loadPromise;
  }

  const base = import.meta.env.BASE_URL;
  const cssHref = `${base}ui/BonusPopup.css`;
  const jsSrc = `${base}ui/BonusPopup.js`;

  loadPromise = new Promise<void>((resolve, reject) => {
    if (!document.querySelector('link[data-bonus-popup-css="1"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = cssHref;
      link.setAttribute('data-bonus-popup-css', '1');
      document.head.appendChild(link);
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = jsSrc;
    script.setAttribute('data-bonus-popup-js', '1');
    script.onload = () => resolve();
    script.onerror = () => {
      loadPromise = null;
      reject(new Error(`Failed to load BonusPopup: ${jsSrc}`));
    };
    document.body.appendChild(script);
  });

  return loadPromise;
}

/**
 * Loads `/ui/BonusPopup.*` from `public/` and syncs the bonus intro modal.
 * Replaces the old on-grid bonus shell so reels stay visible.
 */
export function BonusPopupBridge({
  multiplier,
  bonusShellState,
  onBonusIntroContinue,
}: BonusPopupBridgeProps) {
  const [ready, setReady] = useState(false);
  const prevLastEventRef = useRef<string | null>(null);
  const onBonusIntroContinueRef = useRef(onBonusIntroContinue);
  onBonusIntroContinueRef.current = onBonusIntroContinue;

  useEffect(() => {
    let cancelled = false;
    void loadBonusPopup()
      .then(() => {
        if (cancelled) return;
        const BP = window.BonusPopup;
        if (!BP) return;
        BP.configure({
          onStartBonus: () => {
            onBonusIntroContinueRef.current?.();
            BP.hide();
          },
        });
        setReady(true);
      })
      .catch(() => {
        loadPromise = null;
        if (import.meta.env.DEV) {
          // eslint-disable-next-line no-console
          console.warn('[BonusPopupBridge] Could not load BonusPopup assets.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const BP = window.BonusPopup;
    if (!BP) return;

    const { active, awarded, lastEventType } = bonusShellState;

    if (!active || awarded <= 0) {
      BP.hide();
      prevLastEventRef.current = lastEventType;
      return;
    }

    const prev = prevLastEventRef.current;
    const triggerEdge = lastEventType === 'BONUS_TRIGGER' && prev !== 'BONUS_TRIGGER';

    if (triggerEdge) {
      BP.show({
        totalSpins: awarded,
        multiplier: Math.max(1, Math.floor(multiplier)),
        currentSpin: 0,
      });
    }

    prevLastEventRef.current = lastEventType;
  }, [bonusShellState, multiplier, ready]);

  return null;
}
