import { EventQueue } from './eventQueue';
import type { GameEvent } from './eventTypes';
import { applyGameEvent } from './eventHandlers';
import {
  type ViewState,
  INITIAL_VIEW_STATE,
  markPlaybackComplete,
  markPlaybackError,
  markPlaybackPlaying,
} from './viewState';

export type PlaybackGateKind = 'BONUS_INTRO';

export interface EventProcessorOptions {
  readonly onStateChange?: (state: ViewState) => void;
  readonly onEvent?: (event: GameEvent, state: ViewState) => Promise<void> | void;
  /** After `BONUS_TRIGGER` state is applied, before `onEvent` runs — wait for user (e.g. Continue). */
  readonly onGate?: (gate: PlaybackGateKind) => Promise<void> | void;
  readonly initialState?: ViewState;
}

export class EventProcessor {
  private queue: EventQueue | null = null;
  private state: ViewState;
  private isRunning = false;
  private readonly onStateChange?: (state: ViewState) => void;
  private readonly onEvent?: (event: GameEvent, state: ViewState) => Promise<void> | void;
  private readonly onGate?: (gate: PlaybackGateKind) => Promise<void> | void;

  constructor(options: EventProcessorOptions = {}) {
    this.state = options.initialState ?? INITIAL_VIEW_STATE;
    this.onStateChange = options.onStateChange;
    this.onEvent = options.onEvent;
    this.onGate = options.onGate;
  }

  load(events: readonly GameEvent[]): void {
    this.queue = new EventQueue(events);
    this.state = INITIAL_VIEW_STATE;
    this.emitState();
  }

  getState(): ViewState {
    return this.state;
  }

  getCursor(): number {
    return this.queue?.snapshot().cursor ?? 0;
  }

  async play(): Promise<ViewState> {
    if (!this.queue) {
      throw new Error('Cannot play before events are loaded.');
    }

    if (this.isRunning) {
      return this.state;
    }

    this.isRunning = true;
    this.state = markPlaybackPlaying(this.state);
    this.emitState();

    try {
      let event = this.queue.next();

      while (event) {
        this.state = applyGameEvent(this.state, event);
        this.emitState();

        if (event.type === 'BONUS_TRIGGER' && this.onGate) {
          await this.onGate('BONUS_INTRO');
        }

        await this.onEvent?.(event, this.state);

        event = this.queue.next();
      }

      this.state = markPlaybackComplete(this.state);
      this.emitState();
      return this.state;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown playback error';
      this.state = markPlaybackError(this.state, message);
      this.emitState();
      return this.state;
    } finally {
      this.isRunning = false;
    }
  }

  reset(): void {
    this.queue?.reset();
    this.state = INITIAL_VIEW_STATE;
    this.emitState();
  }

  private emitState(): void {
    this.onStateChange?.(this.state);
  }
}
