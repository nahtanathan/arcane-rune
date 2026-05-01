import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GAME_VISUAL_CONFIG } from '../config/gameVisualConfig';
import type { SymbolId } from '../config/symbols';
import { EventProcessor, INITIAL_VIEW_STATE, type GameEvent, type ViewState } from '../game';
import type { PlaybackGateKind } from '../game/eventProcessor';
import type { HudSpeedMode } from '../game/hudTypes';
import type { ExternalRoundPayload, RoundEventProvider, SpinRequestInput } from '../game/roundProvider';
import { markPlaybackError } from '../game/viewState';

export interface TumbleMotion {
  readonly row: number;
  readonly col: number;
  readonly translateYPx: number;
  readonly delayMs: number;
}

export interface RoundPlaybackAnimationState {
  readonly displayBoard: readonly (readonly SymbolId[])[];
  readonly isSpinAnimating: boolean;
  readonly spinningColumns: readonly number[];
  readonly droppingColumns: readonly number[];
  readonly tumblingPositions: readonly { readonly row: number; readonly col: number }[];
  readonly tumbleMotion: readonly TumbleMotion[];
  readonly spinDurationMs: number;
}

export interface RoundPlaybackResult extends RoundPlaybackAnimationState {
  readonly viewState: ViewState;
  readonly playPayload: (
    payload: ExternalRoundPayload,
    options?: { readonly withLeadIn?: boolean },
  ) => Promise<void>;
  readonly requestSpin: (
    provider: RoundEventProvider,
    input: SpinRequestInput,
  ) => Promise<void>;
  readonly setPlaybackError: (errorMessage: string) => void;
  readonly reset: () => void;
  /** Resume round playback after `BONUS_TRIGGER` (user pressed Continue on bonus modal). */
  readonly continueBonusIntro: () => void;
}

interface UseRoundPlaybackOptions {
  readonly speed: HudSpeedMode;
  readonly initialBoard: readonly (readonly SymbolId[])[];
}

const SPEED_MULTIPLIER_BY_MODE: Readonly<Record<HudSpeedMode, number>> = {
  normal: 1,
  turbo: 0.55,
  super: 0.35,
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function getSpeedMultiplier(speed: HudSpeedMode): number {
  return SPEED_MULTIPLIER_BY_MODE[speed];
}

function getPreviewDelayMs(event: GameEvent, speed: HudSpeedMode): number {
  const speedMultiplier = SPEED_MULTIPLIER_BY_MODE[speed];

  switch (event.type) {
    case 'BOARD_REVEAL':
      return Math.max(
        Math.round(GAME_VISUAL_CONFIG.layout.animation.symbolDropMs * speedMultiplier),
        90,
      );
    case 'VS_WILD_EXPAND':
      return Math.max(
        Math.round(GAME_VISUAL_CONFIG.layout.animation.wildExpandMs * speedMultiplier),
        90,
      );
    case 'WIN_CALC':
      return Math.max(
        Math.round(GAME_VISUAL_CONFIG.layout.animation.winPulseMs * speedMultiplier),
        100,
      );
    case 'TUMBLE':
      return Math.max(
        Math.round(GAME_VISUAL_CONFIG.layout.animation.tumbleFadeMs * speedMultiplier),
        80,
      );
    case 'MULTIPLIER_UPDATE':
      return Math.max(
        Math.round(GAME_VISUAL_CONFIG.layout.animation.multiplierTickMs * speedMultiplier),
        100,
      );
    case 'BONUS_TRIGGER':
      return Math.max(
        Math.round(GAME_VISUAL_CONFIG.layout.animation.bonusIntroMs * speedMultiplier),
        180,
      );
    default:
      return Math.max(Math.round(160 * speedMultiplier), 70);
  }
}

function getSpinLeadInMs(speed: HudSpeedMode): number {
  switch (speed) {
    case 'turbo':
      return 480;
    case 'super':
      return 300;
    default:
      return 900;
  }
}

function getSpinAnimationDurationMs(speed: HudSpeedMode): number {
  switch (speed) {
    case 'turbo':
      return 480;
    case 'super':
      return 300;
    default:
      return 720;
  }
}

function getReelStopIntervalMs(speed: HudSpeedMode): number {
  return Math.max(
    Math.round(GAME_VISUAL_CONFIG.layout.animation.reelStopIntervalMs * getSpeedMultiplier(speed)),
    60,
  );
}

function getTumbleDropMs(speed: HudSpeedMode): number {
  return Math.max(
    Math.round(GAME_VISUAL_CONFIG.layout.animation.tumbleDropMs * getSpeedMultiplier(speed)),
    110,
  );
}

function computeTumbleMotion(
  currentBoard: readonly (readonly SymbolId[])[],
  removedPositions: readonly { readonly row: number; readonly col: number }[],
): readonly TumbleMotion[] {
  const cellSize = GAME_VISUAL_CONFIG.layout.grid.cellSize;
  const motions: TumbleMotion[] = [];
  const removedByColumn = new Map<number, Set<number>>();

  for (const position of removedPositions) {
    const rows = removedByColumn.get(position.col) ?? new Set<number>();
    rows.add(position.row);
    removedByColumn.set(position.col, rows);
  }

  for (let columnIndex = 0; columnIndex < GAME_VISUAL_CONFIG.layout.grid.columns; columnIndex += 1) {
    const removedRows = removedByColumn.get(columnIndex);
    if (!removedRows || removedRows.size === 0) {
      continue;
    }

    const currentColumn = currentBoard.map((row, rowIndex) => ({
      rowIndex,
      symbolId: row[columnIndex],
    }));
    const survivorSourceRows = currentColumn
      .filter(
        (entry): entry is { rowIndex: number; symbolId: SymbolId } =>
          !!entry.symbolId && !removedRows.has(entry.rowIndex),
      )
      .map((entry) => entry.rowIndex);
    const spawnCount = removedRows.size;
    const survivorDestinationStart = GAME_VISUAL_CONFIG.layout.grid.rows - survivorSourceRows.length;

    survivorSourceRows.forEach((sourceRow, survivorIndex) => {
      const destinationRow = survivorDestinationStart + survivorIndex;
      if (destinationRow === sourceRow) {
        return;
      }

      motions.push({
        row: destinationRow,
        col: columnIndex,
        translateYPx: (sourceRow - destinationRow) * cellSize,
        delayMs: columnIndex * 28 + survivorIndex * 18,
      });
    });

    for (let destinationRow = 0; destinationRow < spawnCount; destinationRow += 1) {
      motions.push({
        row: destinationRow,
        col: columnIndex,
        translateYPx: -(spawnCount - destinationRow + 1) * cellSize,
        delayMs: columnIndex * 28 + destinationRow * 14,
      });
    }
  }

  return motions;
}

export function useRoundPlayback({
  speed,
  initialBoard,
}: UseRoundPlaybackOptions): RoundPlaybackResult {
  const [viewState, setViewState] = useState<ViewState>(INITIAL_VIEW_STATE);
  const [isSpinAnimating, setIsSpinAnimating] = useState(false);
  const [spinningColumns, setSpinningColumns] = useState<readonly number[]>([]);
  const [droppingColumns, setDroppingColumns] = useState<readonly number[]>([]);
  const [tumblingPositions, setTumblingPositions] =
    useState<readonly { readonly row: number; readonly col: number }[]>([]);
  const [tumbleMotion, setTumbleMotion] = useState<readonly TumbleMotion[]>([]);
  const [displayBoard, setDisplayBoard] = useState<readonly (readonly SymbolId[])[]>(initialBoard);
  const isMountedRef = useRef(true);
  const speedRef = useRef<HudSpeedMode>(speed);
  const spinTokenRef = useRef(0);
  const isBusyRef = useRef(false);
  const displayBoardRef = useRef<readonly (readonly SymbolId[])[]>(initialBoard);
  const bonusIntroReleaseRef = useRef<(() => void) | null>(null);

  const processor = useMemo(
    () =>
      new EventProcessor({
        onGate: async (gate: PlaybackGateKind) => {
          if (gate !== 'BONUS_INTRO') {
            return;
          }
          await new Promise<void>((resolve) => {
            bonusIntroReleaseRef.current = () => {
              bonusIntroReleaseRef.current = null;
              resolve();
            };
          });
        },
        onStateChange: (nextState) => {
          if (!isMountedRef.current) {
            return;
          }

          setViewState(nextState);

          if (
            nextState.board.some((row) => row.length > 0) &&
            nextState.lastEventType !== 'BOARD_REVEAL' &&
            nextState.lastEventType !== 'TUMBLE'
          ) {
            setDisplayBoard(nextState.board);
            displayBoardRef.current = nextState.board;
          }

          if (nextState.playbackStatus === 'complete' || nextState.playbackStatus === 'error') {
            setIsSpinAnimating(false);
            setSpinningColumns([]);
            setDroppingColumns([]);
            setTumblingPositions([]);
            setTumbleMotion([]);
            isBusyRef.current = false;
          }
        },
        onEvent: async (event, state) => {
          if (!isMountedRef.current) {
            return;
          }

          if (event.type === 'BOARD_REVEAL') {
            const board = event.data.board;
            const columns = Array.from(
              { length: GAME_VISUAL_CONFIG.layout.grid.columns },
              (_, columnIndex) => columnIndex,
            );

            for (const [index, columnIndex] of columns.entries()) {
              if (!isMountedRef.current) {
                return;
              }

              setDisplayBoard((currentBoard) =>
                currentBoard.map((row, rowIndex) =>
                  row.map((symbolId, innerColumnIndex) =>
                    innerColumnIndex === columnIndex
                      ? board[rowIndex]?.[innerColumnIndex] ?? symbolId
                      : symbolId,
                  ),
                ),
              );
              const remainingColumns = columns.slice(index + 1);
              setSpinningColumns(remainingColumns);
              setDroppingColumns((currentColumns) =>
                currentColumns.includes(columnIndex)
                  ? currentColumns
                  : [...currentColumns, columnIndex],
              );
              await delay(getReelStopIntervalMs(speedRef.current));
            }

            setDisplayBoard(board);
            displayBoardRef.current = board;
            setSpinningColumns([]);
            setIsSpinAnimating(false);
            await delay(
              Math.max(
                getPreviewDelayMs(event, speedRef.current),
                GAME_VISUAL_CONFIG.layout.animation.symbolDropMs,
              ),
            );
            setDroppingColumns([]);
            return;
          }

          if (event.type === 'TUMBLE') {
            setTumblingPositions(event.data.removedPositions);
            await delay(getPreviewDelayMs(event, speedRef.current));
            const nextMotion = computeTumbleMotion(
              displayBoardRef.current,
              event.data.removedPositions,
            );
            setDisplayBoard(event.data.boardAfterTumble);
            displayBoardRef.current = event.data.boardAfterTumble;
            setTumblingPositions([]);
            setTumbleMotion(nextMotion);
            await delay(getTumbleDropMs(speedRef.current));
            setTumbleMotion([]);
            return;
          }

          if (event.type === 'WIN_CALC' && state.winningClusters.length > 0) {
            await delay(
              getPreviewDelayMs(event, speedRef.current) +
                getReelStopIntervalMs(speedRef.current),
            );
            return;
          }

          await delay(getPreviewDelayMs(event, speedRef.current));
        },
      }),
    [],
  );

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    displayBoardRef.current = initialBoard;
    setDisplayBoard(initialBoard);
  }, [initialBoard]);

  const continueBonusIntro = useCallback(() => {
    const release = bonusIntroReleaseRef.current;
    if (release) {
      bonusIntroReleaseRef.current = null;
      release();
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      isBusyRef.current = false;
      spinTokenRef.current += 1;
      continueBonusIntro();
    };
  }, [continueBonusIntro]);

  const playPayload = useCallback(
    async (
      payload: ExternalRoundPayload,
      options: { readonly withLeadIn?: boolean } = {},
    ): Promise<void> => {
      if (isBusyRef.current || !isMountedRef.current) {
        return;
      }

      isBusyRef.current = true;
      const spinToken = spinTokenRef.current + 1;
      spinTokenRef.current = spinToken;
      const allColumns = Array.from(
        { length: GAME_VISUAL_CONFIG.layout.grid.columns },
        (_, index) => index,
      );

      setIsSpinAnimating(true);
      setSpinningColumns(allColumns);
      setDroppingColumns([]);
      setTumblingPositions([]);
      setTumbleMotion([]);
      setViewState((currentState) => ({
        ...currentState,
        playbackStatus: 'playing',
        errorMessage: null,
      }));

      if (options.withLeadIn !== false) {
        await delay(getSpinLeadInMs(speedRef.current));
      }

      if (!isMountedRef.current || spinTokenRef.current !== spinToken) {
        isBusyRef.current = false;
        return;
      }

      processor.load(payload.events);
      await processor.play();
    },
    [processor],
  );

  const requestSpin = useCallback(
    async (provider: RoundEventProvider, input: SpinRequestInput): Promise<void> => {
      if (isBusyRef.current || !isMountedRef.current) {
        return;
      }

      const payload = await provider.requestSpin(input);
      await playPayload(payload);
    },
    [playPayload],
  );

  const setPlaybackError = useCallback((errorMessage: string) => {
    setIsSpinAnimating(false);
    setSpinningColumns([]);
    setDroppingColumns([]);
    setTumblingPositions([]);
    setTumbleMotion([]);
    isBusyRef.current = false;
    spinTokenRef.current += 1;
    setViewState((currentState) => markPlaybackError(currentState, errorMessage));
  }, []);

  const reset = useCallback(() => {
    processor.reset();
    setDisplayBoard(initialBoard);
    displayBoardRef.current = initialBoard;
    setIsSpinAnimating(false);
    setSpinningColumns([]);
    setDroppingColumns([]);
    setTumblingPositions([]);
    setTumbleMotion([]);
    isBusyRef.current = false;
    spinTokenRef.current += 1;
  }, [initialBoard, processor]);

  return {
    viewState,
    displayBoard,
    isSpinAnimating,
    spinningColumns,
    droppingColumns,
    tumblingPositions,
    tumbleMotion,
    spinDurationMs: getSpinAnimationDurationMs(speed),
    playPayload,
    requestSpin,
    setPlaybackError,
    reset,
    continueBonusIntro,
  };
}
