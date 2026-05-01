import { useCallback } from 'react';
import type { SymbolId } from '../config/symbols';
import {
  PREVIEW_INITIAL_BOARD,
  mockRoundEventProvider,
  type ExternalRoundPayload,
  type GameRuntimeMode,
  type HudSpeedMode,
  type RoundPayloadValidationResult,
  type RoundEventProvider,
  type SpinRequestInput,
  validateExternalRoundPayload,
} from '../game';
import { useRoundPlayback } from './useRoundPlayback';

interface BaseGameRuntimeOptions {
  readonly speed: HudSpeedMode;
  readonly betAmount: number;
  readonly initialBoard?: readonly (readonly SymbolId[])[];
}

interface PreviewGameRuntimeOptions extends BaseGameRuntimeOptions {
  readonly mode: 'preview';
  readonly provider?: RoundEventProvider;
}

interface ExternalGameRuntimeOptions extends BaseGameRuntimeOptions {
  readonly mode: 'external' | 'stake';
  readonly onSpinRequested?: (input: SpinRequestInput) => void;
}

export type UseGameRuntimeOptions =
  | PreviewGameRuntimeOptions
  | ExternalGameRuntimeOptions;

export interface GameRuntimeResult {
  readonly runtimeMode: GameRuntimeMode;
  readonly spin: () => void;
  readonly submitExternalPayload: (
    payload: ExternalRoundPayload,
    options?: { readonly withLeadIn?: boolean },
  ) => Promise<RoundPayloadValidationResult>;
  readonly viewState: ReturnType<typeof useRoundPlayback>['viewState'];
  readonly displayBoard: ReturnType<typeof useRoundPlayback>['displayBoard'];
  readonly isSpinAnimating: ReturnType<typeof useRoundPlayback>['isSpinAnimating'];
  readonly spinningColumns: ReturnType<typeof useRoundPlayback>['spinningColumns'];
  readonly droppingColumns: ReturnType<typeof useRoundPlayback>['droppingColumns'];
  readonly tumblingPositions: ReturnType<typeof useRoundPlayback>['tumblingPositions'];
  readonly tumbleMotion: ReturnType<typeof useRoundPlayback>['tumbleMotion'];
  readonly spinDurationMs: ReturnType<typeof useRoundPlayback>['spinDurationMs'];
  readonly isPlaying: boolean;
  readonly reset: () => void;
  readonly continueBonusIntro: () => void;
}

function toRuntimeErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Failed to play round payload.';
}

export function useGameRuntime(options: UseGameRuntimeOptions): GameRuntimeResult {
  const playback = useRoundPlayback({
    speed: options.speed,
    initialBoard: options.initialBoard ?? PREVIEW_INITIAL_BOARD,
  });
  const {
    viewState,
    displayBoard,
    isSpinAnimating,
    spinningColumns,
    droppingColumns,
    tumblingPositions,
    tumbleMotion,
    spinDurationMs,
    playPayload,
    requestSpin,
    setPlaybackError,
    reset,
    continueBonusIntro,
  } = playback;

  const spin = useCallback(() => {
    const input: SpinRequestInput = {
      betAmount: options.betAmount,
      speed: options.speed,
    };

    if (options.mode === 'preview') {
      void requestSpin(options.provider ?? mockRoundEventProvider, input).catch((error: unknown) => {
        setPlaybackError(toRuntimeErrorMessage(error));
      });
      return;
    }

    options.onSpinRequested?.(input);
  }, [options, requestSpin, setPlaybackError]);

  const submitExternalPayload = useCallback(
    async (
      payload: ExternalRoundPayload,
      runtimeOptions?: { readonly withLeadIn?: boolean },
    ) => {
      const validation = validateExternalRoundPayload(payload);
      if (!validation.ok) {
        setPlaybackError(validation.message);
        return validation;
      }

      try {
        await playPayload(payload, runtimeOptions);
        return { ok: true } satisfies RoundPayloadValidationResult;
      } catch (error: unknown) {
        const message = toRuntimeErrorMessage(error);
        setPlaybackError(message);
        return { ok: false, message } satisfies RoundPayloadValidationResult;
      }
    },
    [playPayload, setPlaybackError],
  );

  return {
    runtimeMode: options.mode,
    spin,
    submitExternalPayload,
    viewState,
    displayBoard,
    isSpinAnimating,
    spinningColumns,
    droppingColumns,
    tumblingPositions,
    tumbleMotion,
    spinDurationMs,
    isPlaying: viewState.playbackStatus === 'playing',
    reset,
    continueBonusIntro,
  };
}
