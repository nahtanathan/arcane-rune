import { GAME_VISUAL_CONFIG } from '../config/gameVisualConfig';
import type { ActiveWild, GridPosition } from '../game';
import type { HudState } from './hud';
import { BigWinSplash } from './BigWinSplash';
import { BonusPopupBridge } from './BonusPopupBridge';
import { Hud } from './hud';
import { SlotGrid } from './SlotGrid';
import { WinTicker } from './WinTicker';
import './GameShell.css';

export interface GameShellWinOverlay {
  readonly roundId: string | null;
  readonly betAmount: number;
  readonly totalWinAmount: number;
  readonly winAmount: number;
  readonly bonusSpinIndex: number;
  readonly bonusSpinsRemaining: number;
  readonly lastEventType: string | null;
}

export interface GameShellProps {
  readonly hudState: HudState;
  readonly showPlacementGrid?: boolean;
  readonly board: readonly (readonly import('../config/symbols').SymbolId[])[];
  readonly highlightedPositions: readonly GridPosition[];
  readonly activeWilds: readonly ActiveWild[];
  readonly winningPositions?: readonly GridPosition[];
  readonly bonusTriggerPositions?: readonly GridPosition[];
  readonly showWildExpandFx?: boolean;
  readonly showMultiplierFx?: boolean;
  readonly multiplier?: number;
  readonly bonusShellState?: {
    readonly active: boolean;
    readonly awarded: number;
    readonly remaining: number;
    readonly spinIndex: number;
    readonly lastEventType: string | null;
  };
  readonly playbackErrorMessage: string | null;
  readonly isSpinAnimating: boolean;
  readonly spinningColumns: readonly number[];
  readonly droppingColumns: readonly number[];
  readonly tumblingPositions: readonly GridPosition[];
  readonly tumbleMotion: readonly {
    readonly row: number;
    readonly col: number;
    readonly translateYPx: number;
    readonly delayMs: number;
  }[];
  readonly spinDurationMs: number;
  readonly hasBackgroundAsset: boolean;
  readonly hasFrameAsset: boolean;
  readonly showMothFx?: boolean;
  readonly onOpenMenu: () => void;
  readonly onToggleVolume: () => void;
  readonly onDecreaseBet: () => void;
  readonly onIncreaseBet: () => void;
  readonly onSpin: () => void;
  readonly onStartAutoplay: (
    spins: number,
    options: { readonly stopOnWin: boolean; readonly stopOnBonus: boolean },
  ) => void;
  readonly onSpeedChange: (speed: HudState['speed']) => void;
  readonly onBonusIntroContinue?: () => void;
  readonly winOverlay?: GameShellWinOverlay;
  readonly runtimeNoticeMessage?: string | null;
}

export function GameShell({
  hudState,
  showPlacementGrid = false,
  board,
  highlightedPositions,
  activeWilds,
  winningPositions = [],
  bonusTriggerPositions = [],
  showWildExpandFx = false,
  showMultiplierFx = false,
  multiplier = 1,
  bonusShellState = {
    active: false,
    awarded: 0,
    remaining: 0,
    spinIndex: 0,
    lastEventType: null,
  },
  playbackErrorMessage,
  isSpinAnimating,
  spinningColumns,
  droppingColumns,
  tumblingPositions,
  tumbleMotion,
  spinDurationMs,
  hasBackgroundAsset,
  hasFrameAsset,
  showMothFx = false,
  onOpenMenu,
  onToggleVolume,
  onDecreaseBet,
  onIncreaseBet,
  onSpin,
  onStartAutoplay,
  onSpeedChange,
  onBonusIntroContinue,
  winOverlay,
  runtimeNoticeMessage = null,
}: GameShellProps) {
  const { assets, layout, title } = GAME_VISUAL_CONFIG;
  const displayTotalWin = winOverlay?.totalWinAmount ?? 0;

  return (
    <main
      className={hasBackgroundAsset ? 'game-shell game-shell-has-background' : 'game-shell'}
      aria-label={title}
    >
      <div className="game-stage">
        {hasBackgroundAsset ? (
          <img
            className="stage-background"
            src={assets.background.main}
            alt=""
            aria-hidden="true"
            draggable={false}
            style={{
              width: layout.background.size,
              objectPosition: layout.background.position,
            }}
          />
        ) : null}

        {playbackErrorMessage ? (
          <div
            className="game-shell-error"
            role="alert"
            aria-live="assertive"
          >
            <div className="game-shell-error-title">Playback Error</div>
            <div className="game-shell-error-message">{playbackErrorMessage}</div>
          </div>
        ) : null}
        {!playbackErrorMessage && runtimeNoticeMessage ? (
          <div className="game-shell-notice" role="status" aria-live="polite">
            <div className="game-shell-notice-message">{runtimeNoticeMessage}</div>
          </div>
        ) : null}

        {showPlacementGrid ? (
          <>
            <div className="placement-grid placement-grid-minor" aria-hidden="true" />
            <div className="placement-grid placement-grid-major" aria-hidden="true" />
            {layout.backgroundFlames.placements.map((flame) => (
              <div
                key={`${flame.id}-anchor`}
                className="placement-anchor"
                aria-hidden="true"
                style={{
                  left: flame.anchorX,
                  top: flame.anchorY,
                }}
              >
                <div className="placement-anchor-dot" />
                <div className="placement-anchor-cross placement-anchor-cross-horizontal" />
                <div className="placement-anchor-cross placement-anchor-cross-vertical" />
                <div className="placement-anchor-label">
                  {flame.id} {flame.anchorX},{flame.anchorY}
                </div>
              </div>
            ))}
          </>
        ) : null}

        {layout.backgroundFlames.placements.map((flame) => {
          const cycleDurationMs = layout.backgroundFlames.frameDurationMs * flame.frameKeys.length;

          return (
            <div
              key={flame.id}
              className={`pedestal-flame pedestal-flame-${flame.id}`}
              aria-hidden="true"
              style={{
                left: flame.anchorX,
                top: flame.anchorY,
                width: flame.width,
                height: flame.height,
              }}
            >
              {flame.frameKeys.map((frameKey, frameIndex) => (
                <img
                  key={`${flame.id}-${frameKey}-${frameIndex}`}
                  className="pedestal-flame-frame"
                  src={assets.fx[frameKey]}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  style={{
                    animationDuration: `${cycleDurationMs}ms`,
                    animationDelay: `${-flame.phaseOffsetMs - frameIndex * layout.backgroundFlames.frameDurationMs}ms`,
                  }}
                />
              ))}
            </div>
          );
        })}

        <div
          className={showMothFx ? 'stage-moth-layer stage-moth-layer-active' : 'stage-moth-layer'}
          aria-hidden="true"
        >
          {[
            { id: 'm1', x: 438, y: 278, durationMs: 4200, delayMs: -900 },
            { id: 'm2', x: 1476, y: 288, durationMs: 4800, delayMs: -2200 },
            { id: 'm3', x: 336, y: 738, durationMs: 4600, delayMs: -1500 },
            { id: 'm4', x: 1588, y: 742, durationMs: 5000, delayMs: -3000 },
          ].map((moth) => (
            <span
              key={moth.id}
              className="stage-moth"
              style={{
                left: moth.x,
                top: moth.y,
                animationDuration: `${moth.durationMs}ms`,
                animationDelay: `${moth.delayMs}ms`,
              }}
            />
          ))}
        </div>

        {showMultiplierFx && multiplier > 1 ? (
          <div
            className="stage-multiplier"
            style={{
              left: layout.stageFx.multiplier.x,
              top: layout.stageFx.multiplier.y,
              width: layout.stageFx.multiplier.width,
              height: layout.stageFx.multiplier.height,
            }}
          >
            <img
              className="stage-multiplier-fx"
              src={assets.fx.multiplierTick}
              alt=""
              aria-hidden="true"
              draggable={false}
            />
            <div className="stage-multiplier-label">x{multiplier}</div>
          </div>
        ) : null}

        {hasFrameAsset ? (
          <img
            className="reel-frame"
            src={assets.grid.frame}
            alt=""
            draggable={false}
            style={{
              left: layout.frame.x,
              top: layout.frame.y,
              width: layout.frame.width,
              height: layout.frame.height,
            }}
          />
        ) : (
          <div
            className="reel-frame reel-frame-fallback"
            aria-hidden="true"
            style={{
              left: layout.frame.x,
              top: layout.frame.y,
              width: layout.frame.width,
              height: layout.frame.height,
            }}
          />
        )}

        <SlotGrid
          board={board}
          highlightedPositions={highlightedPositions}
          activeWilds={activeWilds}
          winningPositions={winningPositions}
          bonusTriggerPositions={bonusTriggerPositions}
          showWildExpandFx={showWildExpandFx}
          isSpinning={isSpinAnimating}
          spinningColumns={spinningColumns}
          droppingColumns={droppingColumns}
          tumblingPositions={tumblingPositions}
          tumbleMotion={tumbleMotion}
          spinDurationMs={spinDurationMs}
        />

        {winOverlay ? (
          <>
            <WinTicker
              layoutRect={layout.stageFx.winTicker}
              roundId={winOverlay.roundId}
              lastEventType={winOverlay.lastEventType}
              displayTotalWin={displayTotalWin}
              winAmount={winOverlay.winAmount}
              bonusSpinIndex={winOverlay.bonusSpinIndex}
              stepLineDismissMs={layout.animation.winStepLineDismissMs}
            />
            <BigWinSplash
              roundId={winOverlay.roundId}
              betAmount={winOverlay.betAmount}
              displayTotalWin={displayTotalWin}
              lastEventType={winOverlay.lastEventType}
              minBetMultiple={layout.animation.bigWinBetMultiple}
              dismissMs={layout.animation.bigWinDismissMs}
            />
          </>
        ) : null}

        <Hud
          state={hudState}
          onOpenMenu={onOpenMenu}
          onToggleVolume={onToggleVolume}
          onDecreaseBet={onDecreaseBet}
          onIncreaseBet={onIncreaseBet}
          onSpin={onSpin}
          onStartAutoplay={onStartAutoplay}
          onSpeedChange={onSpeedChange}
        />

        <BonusPopupBridge
          multiplier={multiplier}
          bonusShellState={bonusShellState}
          onBonusIntroContinue={onBonusIntroContinue}
        />
      </div>
    </main>
  );
}
