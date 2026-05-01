import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PREVIEW_INITIAL_BOARD } from '../game/previewState';
import { MOCK_ROUND_EVENTS } from '../game/mockEvents';
import type { ExternalRoundPayload, SpinRequestInput } from '../game/roundProvider';
import { useGameRuntime } from './useGameRuntime';

const VALID_EXTERNAL_PAYLOAD: ExternalRoundPayload = {
  roundId: 'preview-round-001',
  events: MOCK_ROUND_EVENTS,
};

describe('useGameRuntime', () => {
  it('preview mode spin requests the provider and completes playback', async () => {
    vi.useFakeTimers();
    const requestSpin = vi.fn(async (input: SpinRequestInput) => ({
      roundId: 'preview-round-777',
      events: MOCK_ROUND_EVENTS.map((event) =>
        event.type === 'ROUND_START'
          ? {
              ...event,
              data: {
                ...event.data,
                roundId: 'preview-round-777',
                betAmount: input.betAmount,
              },
            }
          : event.type === 'ROUND_END'
            ? {
                ...event,
                data: {
                  ...event.data,
                  roundId: 'preview-round-777',
                },
              }
            : event,
      ),
    }));

    const { result } = renderHook(() =>
      useGameRuntime({
        mode: 'preview',
        speed: 'normal',
        betAmount: 200000,
        provider: { requestSpin },
      }),
    );

    await act(async () => {
      result.current.spin();
      await vi.runAllTimersAsync();
      await Promise.resolve();
    });

    expect(requestSpin).toHaveBeenCalledWith({
      betAmount: 200000,
      speed: 'normal',
    });
    expect(result.current.viewState.playbackStatus).toBe('complete');
    expect(result.current.viewState.betAmount).toBe(200000);
    vi.useRealTimers();
  });

  it('preview mode surfaces provider failures as playback errors', async () => {
    const requestSpin = vi.fn(async () => {
      throw new Error('Backend timeout');
    });

    const { result } = renderHook(() =>
      useGameRuntime({
        mode: 'preview',
        speed: 'normal',
        betAmount: 200000,
        provider: { requestSpin },
      }),
    );

    await act(async () => {
      result.current.spin();
      await Promise.resolve();
    });

    expect(requestSpin).toHaveBeenCalledTimes(1);
    expect(result.current.viewState.playbackStatus).toBe('error');
    expect(result.current.viewState.errorMessage).toBe('Backend timeout');
  });

  it('external mode spin emits intent without starting playback', () => {
    const onSpinRequested = vi.fn();

    const { result } = renderHook(() =>
      useGameRuntime({
        mode: 'external',
        speed: 'turbo',
        betAmount: 300000,
        onSpinRequested,
      }),
    );

    act(() => {
      result.current.spin();
    });

    expect(onSpinRequested).toHaveBeenCalledWith({
      betAmount: 300000,
      speed: 'turbo',
    });
    expect(result.current.viewState.playbackStatus).toBe('idle');
    expect(result.current.displayBoard).toEqual(PREVIEW_INITIAL_BOARD);
  });

  it('accepts a valid external payload and completes replay', async () => {
    vi.useFakeTimers();

    const { result } = renderHook(() =>
      useGameRuntime({
        mode: 'external',
        speed: 'super',
        betAmount: 100000,
      }),
    );

    let validationResult: Awaited<ReturnType<typeof result.current.submitExternalPayload>> | null =
      null;
    let playbackPromise: Promise<Awaited<ReturnType<typeof result.current.submitExternalPayload>>> | null =
      null;

    await act(async () => {
      playbackPromise = result.current.submitExternalPayload(VALID_EXTERNAL_PAYLOAD, {
        withLeadIn: false,
      });
      await vi.runAllTimersAsync();
      validationResult = await playbackPromise;
    });

    expect(validationResult).toEqual({ ok: true });
    expect(result.current.viewState.playbackStatus).toBe('complete');
    expect(result.current.viewState.roundId).toBe('preview-round-001');
    expect(result.current.viewState.totalWinAmount).toBe(450000);
    vi.useRealTimers();
  });

  it('rejects an invalid external payload and keeps the board stable', async () => {
    const invalidPayload: ExternalRoundPayload = {
      roundId: 'preview-round-001',
      events: MOCK_ROUND_EVENTS.map((event) =>
        event.type === 'VS_WILD_EXPAND'
          ? {
              ...event,
              data: {
                ...event.data,
                wildId: 'missing-wild',
              },
            }
          : event,
      ),
    };

    const { result } = renderHook(() =>
      useGameRuntime({
        mode: 'external',
        speed: 'normal',
        betAmount: 100000,
      }),
    );

    const boardBefore = result.current.displayBoard;

    let validationResult: Awaited<ReturnType<typeof result.current.submitExternalPayload>> | null =
      null;

    await act(async () => {
      validationResult = await result.current.submitExternalPayload(invalidPayload, {
        withLeadIn: false,
      });
    });

    expect(validationResult).toEqual({
      ok: false,
      message: 'VS_WILD_EXPAND at index 3 references missing wild "missing-wild".',
    });
    expect(result.current.viewState.playbackStatus).toBe('error');
    expect(result.current.viewState.errorMessage).toBe(
      'VS_WILD_EXPAND at index 3 references missing wild "missing-wild".',
    );
    expect(result.current.displayBoard).toEqual(boardBefore);
  });
});
