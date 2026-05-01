import type { Meta, StoryObj } from '@storybook/react';
import App from './App';

const meta: Meta<typeof App> = {
  title: 'OriginalGame/App',
  component: App,
};

export default meta;

type Story = StoryObj<typeof App>;

export const Preview: Story = {};
export const ExternalMode: Story = {
  parameters: {
    docs: {
      description: {
        story: 'Use URL `?runtime=external` in browser to drive external integration mode.',
      },
    },
  },
};
