import type { Meta, StoryObj } from '@storybook/react';
import { SplashScreen } from './SplashScreen';

const meta: Meta<typeof SplashScreen> = {
  title: 'OriginalGame/ProductionStates/SplashScreen',
  component: SplashScreen,
  args: {
    enabled: true,
    onDone: () => undefined,
  },
};

export default meta;

type Story = StoryObj<typeof SplashScreen>;

export const Default: Story = {};
