import { useEffect } from 'react';
import {
  resolveAppRuntimeMode,
  resolvePlacementGridEnabled,
  resolveSplashEnabled,
} from './appRuntime';
import { BootGate } from './components/boot/BootGate';
import { RuntimeErrorBoundary } from './components/boot/RuntimeErrorBoundary';
import { ExternalIntegrationExample } from './components/ExternalIntegrationExample';
import { GameSessionContainer } from './components/GameSessionContainer';
import { StakeEngineSession } from './components/stake/StakeEngineSession';
import { GameAudioProvider, useGameAudio } from './contexts/GameAudioContext';
import { PREVIEW_HUD_DEFAULTS } from './game';
import { initPerfBudgetObserver } from './services/perfBudget';
import { parseStakeLaunchParams } from './services/stakeEngine';

function AppContent() {
  const audio = useGameAudio();
  const runtimeMode = resolveAppRuntimeMode(window.location.search, import.meta.env.DEV);
  const stakeLaunch = parseStakeLaunchParams(window.location.search);
  const splashEnabled = resolveSplashEnabled(window.location.search, import.meta.env.DEV);
  const showPlacementGrid = resolvePlacementGridEnabled(
    window.location.search,
    import.meta.env.DEV,
  );

  useEffect(() => {
    initPerfBudgetObserver();
  }, []);

  useEffect(() => {
    const unlock = () => {
      audio.unlockAudio();
      audio.startBgm();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audio]);

  const handleToggleVolume = () => {
    audio.playUiTap();
    audio.toggleMuted();
  };

  if (runtimeMode === 'stake' && stakeLaunch) {
    return (
      <BootGate splashEnabled={splashEnabled}>
        <StakeEngineSession
          launch={stakeLaunch}
          showPlacementGrid={showPlacementGrid}
          volumeMuted={audio.muted}
          onToggleVolume={handleToggleVolume}
          onSpinStart={audio.playSpinStart}
          onSpinStop={audio.playSpinStop}
          onReelLanding={audio.playReelLanding}
          onWin={audio.playWinTick}
          onBonusTrigger={audio.playBonusTrigger}
        />
      </BootGate>
    );
  }

  if (runtimeMode === 'external') {
    return (
      <BootGate splashEnabled={splashEnabled}>
        <ExternalIntegrationExample
          showPlacementGrid={showPlacementGrid}
          volumeMuted={audio.muted}
          onToggleVolume={handleToggleVolume}
          onSpinStart={audio.playSpinStart}
          onSpinStop={audio.playSpinStop}
          onReelLanding={audio.playReelLanding}
          onWin={audio.playWinTick}
          onBonusTrigger={audio.playBonusTrigger}
        />
      </BootGate>
    );
  }

  return (
    <BootGate splashEnabled={splashEnabled}>
      <GameSessionContainer
        mode="preview"
        session={PREVIEW_HUD_DEFAULTS}
        showPlacementGrid={showPlacementGrid}
        volumeMuted={audio.muted}
        onToggleVolume={handleToggleVolume}
        onSpinStart={audio.playSpinStart}
        onSpinStop={audio.playSpinStop}
        onReelLanding={audio.playReelLanding}
        onWin={audio.playWinTick}
        onBonusTrigger={audio.playBonusTrigger}
      />
    </BootGate>
  );
}

export default function App() {
  return (
    <RuntimeErrorBoundary>
      <GameAudioProvider>
        <AppContent />
      </GameAudioProvider>
    </RuntimeErrorBoundary>
  );
}
