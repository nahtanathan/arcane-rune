import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PREVIEW_INITIAL_BOARD } from '../game';
import { GameShell } from './GameShell';
import type { HudState } from './hud';

const HUD_STATE: HudState = {
  balance: 987654321,
  bet: 100000,
  minBet: 100000,
  maxBet: 1000000,
  stepBet: 100000,
  isPlaying: false,
  volumeMuted: false,
  speed: 'normal',
  autoplayActive: false,
};

describe('GameShell', () => {
  it('renders playback error messages without hiding the shell', () => {
    render(
      <GameShell
        hudState={HUD_STATE}
        board={PREVIEW_INITIAL_BOARD}
        highlightedPositions={[]}
        activeWilds={[]}
        playbackErrorMessage="Invalid payload from external provider."
        isSpinAnimating={false}
        spinningColumns={[]}
        droppingColumns={[]}
        tumblingPositions={[]}
        tumbleMotion={[]}
        spinDurationMs={720}
        hasBackgroundAsset={false}
        hasFrameAsset={false}
        onOpenMenu={() => {}}
        onToggleVolume={() => {}}
        onDecreaseBet={() => {}}
        onIncreaseBet={() => {}}
        onSpin={() => {}}
        onStartAutoplay={() => {}}
        onSpeedChange={() => {}}
      />,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Playback Error')).toBeTruthy();
    expect(screen.getByText('Invalid payload from external provider.')).toBeTruthy();
    expect(screen.getByLabelText('Slot grid')).toBeTruthy();
  });
});
