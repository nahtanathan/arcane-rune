export const ASSET_BASE_PATH = '/assets/art';

export const ART_ASSETS = {
  background: {
    main: `${ASSET_BASE_PATH}/background/background_main.png`,
  },

  grid: {
    frame: `${ASSET_BASE_PATH}/background/reel_frame.png`,
    cell: `${ASSET_BASE_PATH}/symbols/cell_bg.png`,
  },

  symbols: {
    symbol_L1: `${ASSET_BASE_PATH}/symbols/symbol_L1.png`,
    symbol_L2: `${ASSET_BASE_PATH}/symbols/symbol_L2.png`,
    symbol_L3: `${ASSET_BASE_PATH}/symbols/symbol_L3.png`,
    symbol_L4: `${ASSET_BASE_PATH}/symbols/symbol_L4.png`,
    symbol_L5: `${ASSET_BASE_PATH}/symbols/symbol_L5.png`,

    symbol_H1: `${ASSET_BASE_PATH}/symbols/symbol_H1.png`,
    symbol_H2: `${ASSET_BASE_PATH}/symbols/symbol_H2.png`,
    symbol_H3: `${ASSET_BASE_PATH}/symbols/symbol_H3.png`,
    symbol_H4: `${ASSET_BASE_PATH}/symbols/symbol_H4.png`,

    symbol_WH: `${ASSET_BASE_PATH}/symbols/symbol_WH.png`,
    symbol_WV: `${ASSET_BASE_PATH}/symbols/symbol_WV.png`,
    symbol_S: `${ASSET_BASE_PATH}/symbols/symbol_S.png`,
  },

  ui: {
    menu: `${ASSET_BASE_PATH}/ui/btn_menu.png`,
    volume: `${ASSET_BASE_PATH}/ui/btn_volume.png`,
    volumeMuted: `${ASSET_BASE_PATH}/ui/btn_volume_muted.png`,
    spin: `${ASSET_BASE_PATH}/ui/btn_spin.png`,
    /** Drop-in art for autoplay stop (same slot as spin); falls back to `spin` until the file exists. */
    spinStop: `${ASSET_BASE_PATH}/ui/btn_spin_stop.png`,
    spinDisabled: `${ASSET_BASE_PATH}/ui/btn_spin_disabled.png`,
    spinPressed: `${ASSET_BASE_PATH}/ui/btn_spin_pressed.png`,
    betPlus: `${ASSET_BASE_PATH}/ui/btn_bet_plus.png`,
    betMinus: `${ASSET_BASE_PATH}/ui/btn_bet_minus.png`,
    betPanel: `${ASSET_BASE_PATH}/ui/panel_bet.png`,
    betAmountPanel: `${ASSET_BASE_PATH}/ui/panel_bet_amount.png`,
    speedNormal: `${ASSET_BASE_PATH}/ui/btn_speed_normal.png`,
    speedTurbo: `${ASSET_BASE_PATH}/ui/btn_speed_turbo.png`,
    speedSuper: `${ASSET_BASE_PATH}/ui/btn_speed_super.png`,
    autoplay: `${ASSET_BASE_PATH}/ui/btn_autoplay.png`,
    autoplayModal: `${ASSET_BASE_PATH}/ui/modal_autoplay.png`,
    auto: `${ASSET_BASE_PATH}/ui/btn_autoplay.png`,
    bonusBuy: `${ASSET_BASE_PATH}/ui/btn_modal_option.png`,

    bottomPanel: `${ASSET_BASE_PATH}/ui/panel_bet.png`,
    balancePanel: `${ASSET_BASE_PATH}/ui/panel_balance.png`,
    winPanel: `${ASSET_BASE_PATH}/ui/panel_balance.png`,
  },

  fx: {
    flame1: `${ASSET_BASE_PATH}/fx/flame_1.png`,
    flame2: `${ASSET_BASE_PATH}/fx/flame_2.png`,
    flame3: `${ASSET_BASE_PATH}/fx/flame_3.png`,
    flame4: `${ASSET_BASE_PATH}/fx/flame_4.png`,
    flame5: `${ASSET_BASE_PATH}/fx/flame_5.png`,
    flame6: `${ASSET_BASE_PATH}/fx/flame_6.png`,
    flame7: `${ASSET_BASE_PATH}/fx/flame_7.png`,
    wildExpandH: `${ASSET_BASE_PATH}/fx/fx_wild_expand_h.png`,
    wildExpandV: `${ASSET_BASE_PATH}/fx/fx_wild_expand_v.png`,
    winHighlight: `${ASSET_BASE_PATH}/fx/fx_win_highlight.png`,
    tumbleBreak: `${ASSET_BASE_PATH}/fx/fx_tumble_break.png`,
    multiplierTick: `${ASSET_BASE_PATH}/fx/fx_multiplier_tick.png`,
    bonusTrigger: `${ASSET_BASE_PATH}/fx/fx_bonus_trigger.png`,
  },

  bonus: {
    background: `${ASSET_BASE_PATH}/bonus/bonus_bg.png`,
    intro: `${ASSET_BASE_PATH}/bonus/bonus_bg.png`,
  },
} as const;

export type ArtAssets = typeof ART_ASSETS;
