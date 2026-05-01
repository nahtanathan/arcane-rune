import type { Meta, StoryObj } from '@storybook/react';
import { PREVIEW_HUD_DEFAULTS, type ExternalRoundPayload } from '../game';
import { GameSessionContainer } from './GameSessionContainer';

const invalidPayload = {
  roundId: 'broken-round',
  events: [],
} as ExternalRoundPayload;

const meta: Meta<typeof GameSessionContainer> = {
  title: 'OriginalGame/ProductionStates/ExternalError',
  component: GameSessionContainer,
  args: {
    mode: 'external',
    session: PREVIEW_HUD_DEFAULTS,
    externalPayload: invalidPayload,
  },
};

export default meta;

type Story = StoryObj<typeof GameSessionContainer>;

export const InvalidPayloadError: Story = {};
