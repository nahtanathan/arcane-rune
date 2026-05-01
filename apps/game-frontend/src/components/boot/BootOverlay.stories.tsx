import type { Meta, StoryObj } from '@storybook/react';
import { BootOverlay } from './BootOverlay';

const meta: Meta<typeof BootOverlay> = {
  title: 'OriginalGame/ProductionStates/BootOverlay',
  component: BootOverlay,
  args: {
    loaded: 42,
    total: 100,
    phase: 'preloading',
    failedAssets: [],
    onRetry: () => undefined,
  },
};

export default meta;

type Story = StoryObj<typeof BootOverlay>;

export const Loading: Story = {};

export const Failed: Story = {
  args: {
    phase: 'failed',
    loaded: 100,
    total: 100,
    failedAssets: ['/assets/art/background/background_main.png'],
  },
};
