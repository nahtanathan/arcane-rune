const VIEWPORT_WIDTH = 1920;
const VIEWPORT_HEIGHT = 1080;

const FRAME_WIDTH = 828;
const FRAME_HEIGHT = 808;
const FRAME_X = (VIEWPORT_WIDTH - FRAME_WIDTH) / 2;
const FRAME_Y = (VIEWPORT_HEIGHT - FRAME_HEIGHT) / 2;

const GRID_WIDTH = 500;
const GRID_HEIGHT = 500;
const GRID_INSET_X = 162;
const GRID_INSET_Y = 151;
const HUD_Y = 918;

/** Bottom-centered band inside the reel frame art, below the symbol grid. */
const WIN_TICKER_WIDTH = 420;
const WIN_TICKER_HEIGHT = 52;

export const GAME_LAYOUT = {
  viewport: {
    width: VIEWPORT_WIDTH,
    height: VIEWPORT_HEIGHT,
  },

  background: {
    size: '86%',
    position: 'center center',
  },

  backgroundFlames: {
    frameDurationMs: 150,
    placements: [
      {
        id: 'top-left',
        frameKeys: ['flame1', 'flame2', 'flame3', 'flame4', 'flame5', 'flame6', 'flame7'],
        phaseOffsetMs: 0,
        anchorX: 472,
        anchorY: 298,
        width: 84,
        height: 132,
      },
      {
        id: 'top-right',
        frameKeys: ['flame3', 'flame4', 'flame5', 'flame6', 'flame7', 'flame1', 'flame2'],
        phaseOffsetMs: 180,
        anchorX: 1446,
        anchorY: 293,
        width: 84,
        height: 136,
      },
      {
        id: 'bottom-left',
        frameKeys: ['flame2', 'flame3', 'flame4', 'flame5', 'flame6', 'flame7', 'flame1'],
        phaseOffsetMs: 320,
        anchorX: 320,
        anchorY: 731,
        width: 96,
        height: 148,
      },
      {
        id: 'bottom-right',
        frameKeys: ['flame5', 'flame6', 'flame7', 'flame1', 'flame2', 'flame3', 'flame4'],
        phaseOffsetMs: 470,
        anchorX: 1600,
        anchorY: 730,
        width: 96,
        height: 152,
      },
    ],
  },

  grid: {
    columns: 5,
    rows: 5,
    x: FRAME_X + GRID_INSET_X,
    y: FRAME_Y + GRID_INSET_Y,
    width: GRID_WIDTH,
    height: GRID_HEIGHT,
    cellSize: 100,
    cellBackgroundSize: 116,
    symbolSize: 95,
    gap: 0,
  },

  frame: {
    x: FRAME_X,
    y: FRAME_Y,
    width: FRAME_WIDTH,
    height: FRAME_HEIGHT,
  },

  stageFx: {
    multiplier: {
      x: 1432,
      y: 198,
      width: 116,
      height: 116,
    },
    bonusShell: {
      x: 660,
      y: 78,
      width: 356,
      height: 356,
    },
    winTicker: {
      x: FRAME_X + (FRAME_WIDTH - WIN_TICKER_WIDTH) / 2,
      y: FRAME_Y + FRAME_HEIGHT - WIN_TICKER_HEIGHT - 28,
      width: WIN_TICKER_WIDTH,
      height: WIN_TICKER_HEIGHT,
    },
  },

  hud: {
    menuButton: {
      x: 432,
      y: HUD_Y - 30,
      width: 64,
      height: 64,
    },
    volumeButton: {
      x: 432,
      y: HUD_Y + 42,
      width: 64,
      height: 64,
    },
    balancePanel: {
      x: 516,
      y: HUD_Y - 58,
      width: 212,
      height: 106,
    },
    betPanel: {
      x: 516,
      y: HUD_Y + 22,
      width: 212,
      height: 106,
    },
    /** Immediately right of `betPanel`; vertically centered on bet panel. */
    betMinus: {
      x: 738,
      y: HUD_Y + 22 + (106 - 72) / 2,
      width: 72,
      height: 72,
    },
    betPlus: {
      x: 820,
      y: HUD_Y + 22 + (106 - 72) / 2,
      width: 72,
      height: 72,
    },
    spinButton: {
      x: 1288,
      y: 836,
      width: 196,
      height: 196,
    },
    /** NORMAL / TURBO / SUPER — single row left of the spin column; same band as autoplay. */
    speedSelector: {
      x: 916,
      y: 1034,
      width: 270,
      height: 44,
      buttonWidth: 82,
      gap: 12,
    },
    /** Centered under spin button (`spinButton` midpoint minus half width). */
    autoplayButton: {
      x: 1288 + 196 / 2 - 136 / 2,
      y: 1034,
      width: 136,
      height: 44,
    },
    /** Centered; larger canvas so spin grid + toggles + CTA fit inside the art frame. */
    autoplayModal: {
      x: (VIEWPORT_WIDTH - 480) / 2,
      y: 548,
      width: 480,
      height: 332,
    },
  },

  animation: {
    columnDropDelayMs: 90,
    reelStopIntervalMs: 120,
    symbolDropMs: 260,
    winPulseMs: 420,
    tumbleFadeMs: 180,
    tumbleDropMs: 240,
    wildExpandMs: 240,
    multiplierTickMs: 300,
    bonusIntroMs: 900,
    /** Splash when running win total reaches at least this multiple of the round bet. */
    bigWinBetMultiple: 15,
    bigWinDismissMs: 2600,
    winStepLineDismissMs: 2200,
  },
} as const;

export type GameLayout = typeof GAME_LAYOUT;
