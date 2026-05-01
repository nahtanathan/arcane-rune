import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { AudioManager } from '../services/audioManager';
import { trackEvent } from '../services/telemetry';

interface GameAudioContextValue {
  readonly muted: boolean;
  readonly unlockAudio: () => void;
  readonly toggleMuted: () => void;
  readonly playUiTap: () => void;
  readonly playSpinStart: () => void;
  readonly playSpinStop: () => void;
  readonly playReelLanding: () => void;
  readonly playWinTick: () => void;
  readonly playBonusTrigger: () => void;
  readonly startBgm: () => void;
}

const GameAudioContext = createContext<GameAudioContextValue | null>(null);

export function GameAudioProvider({ children }: { readonly children: ReactNode }) {
  const [manager] = useState(() => new AudioManager());
  const [muted, setMuted] = useState(manager.getPreferences().muted);

  const value = useMemo<GameAudioContextValue>(
    () => ({
      muted,
      unlockAudio: () => {
        manager.unlock();
        manager.startBgm();
      },
      toggleMuted: () => {
        const next = !manager.getPreferences().muted;
        manager.setMuted(next);
        setMuted(next);
        trackEvent(next ? 'audio_muted' : 'audio_unmuted');
        if (!next) {
          manager.startBgm();
        }
      },
      playUiTap: () => manager.play('buttonTap'),
      playSpinStart: () => manager.play('spinStart'),
      playSpinStop: () => manager.play('spinStop'),
      playReelLanding: () => manager.play('reelLanding'),
      playWinTick: () => manager.play('winTick'),
      playBonusTrigger: () => manager.play('bonusTrigger'),
      startBgm: () => manager.startBgm(),
    }),
    [manager, muted],
  );

  return <GameAudioContext.Provider value={value}>{children}</GameAudioContext.Provider>;
}

export function useGameAudio(): GameAudioContextValue {
  const context = useContext(GameAudioContext);
  if (!context) {
    throw new Error('useGameAudio must be used inside GameAudioProvider');
  }
  return context;
}
