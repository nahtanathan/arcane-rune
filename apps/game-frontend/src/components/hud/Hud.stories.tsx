import type { Meta, StoryObj } from '@storybook/react';
import { action } from '@storybook/addon-actions';
import { Hud } from './Hud';

const baseState = {
  balance: 1_500_000_000,
  bet: 100_000_000,
  minBet: 10_000_000,
  maxBet: 500_000_000,
  stepBet: 10_000_000,
  isPlaying: false,
  volumeMuted: false,
  speed: 'normal' as const,
  autoplayActive: false,
};

const meta: Meta<typeof Hud> = {
  title: 'OriginalGame/HUD/Hud',
  component: Hud,
  args: {
    state: baseState,
    onOpenMenu: action('open-menu'),
    onToggleVolume: action('toggle-volume'),
    onDecreaseBet: action('decrease-bet'),
    onIncreaseBet: action('increase-bet'),
    onSpin: action('spin'),
    onSpeedChange: action('speed-change'),
  },
};

export default meta;

type Story = StoryObj<typeof Hud>;

export const Ready: Story = {};

export const Spinning: Story = {
  args: {
    state: {
      ...baseState,
      isPlaying: true,
      speed: 'turbo',
    },
  },
};
