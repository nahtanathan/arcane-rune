import type { Meta, StoryObj } from '@storybook/react';
import { ExternalIntegrationExample } from './ExternalIntegrationExample';

const meta: Meta<typeof ExternalIntegrationExample> = {
  title: 'OriginalGame/Flows/ExternalIntegration',
  component: ExternalIntegrationExample,
  args: {
    showPlacementGrid: false,
  },
};

export default meta;

type Story = StoryObj<typeof ExternalIntegrationExample>;

export const Default: Story = {};

export const WithPlacementGrid: Story = {
  args: {
    showPlacementGrid: true,
  },
};
