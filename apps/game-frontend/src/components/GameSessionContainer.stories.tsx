import type { Meta, StoryObj } from '@storybook/react';
import { PREVIEW_HUD_DEFAULTS } from '../game';
import { GameSessionContainer } from './GameSessionContainer';

const meta: Meta<typeof GameSessionContainer> = {
  title: 'OriginalGame/Flows/GameSessionContainer',
  component: GameSessionContainer,
  args: {
    mode: 'preview',
    session: PREVIEW_HUD_DEFAULTS,
    showPlacementGrid: false,
  },
};

export default meta;

type Story = StoryObj<typeof GameSessionContainer>;

export const PreviewDefault: Story = {};

export const PreviewWithPlacementGrid: Story = {
  args: {
    showPlacementGrid: true,
  },
};

export const AudioMuted: Story = {
  args: {
    volumeMuted: true,
  },
};
