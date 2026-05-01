import type { GameEvent } from './eventTypes';

export interface EventQueueSnapshot {
  readonly events: readonly GameEvent[];
  readonly cursor: number;
  readonly remaining: number;
  readonly isComplete: boolean;
}

export class EventQueue {
  private readonly events: readonly GameEvent[];
  private cursor = 0;

  constructor(events: readonly GameEvent[]) {
    this.events = [...events];
  }

  next(): GameEvent | null {
    if (this.cursor >= this.events.length) {
      return null;
    }

    const event = this.events[this.cursor];
    if (!event) {
      return null;
    }

    this.cursor += 1;
    return event;
  }

  peek(): GameEvent | null {
    return this.events[this.cursor] ?? null;
  }

  reset(): void {
    this.cursor = 0;
  }

  seek(cursor: number): void {
    if (!Number.isInteger(cursor) || cursor < 0 || cursor > this.events.length) {
      throw new Error(`Invalid event cursor: ${cursor}`);
    }

    this.cursor = cursor;
  }

  snapshot(): EventQueueSnapshot {
    return {
      events: this.events,
      cursor: this.cursor,
      remaining: Math.max(this.events.length - this.cursor, 0),
      isComplete: this.cursor >= this.events.length,
    };
  }
}
