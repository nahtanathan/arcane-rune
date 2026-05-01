import type { GameEvent } from './eventTypes';
import type { HudSpeedMode } from './hudTypes';

export interface SpinRequestInput {
  readonly betAmount: number;
  readonly speed: HudSpeedMode;
}

export interface ExternalRoundPayload {
  readonly roundId: string;
  readonly events: readonly GameEvent[];
}

export interface RoundEventProvider {
  requestSpin(input: SpinRequestInput): Promise<ExternalRoundPayload>;
}
