export const SOUND_ASSETS = {
  bgmMain: '/assets/audio/bgm_main.mp3',
  spinStart: '/assets/audio/spin_start.mp3',
  spinStop: '/assets/audio/spin_stop.mp3',
  reelLanding: '/assets/audio/reel_land_stones.mp3',
  winTick: '/assets/audio/win_tick.mp3',
  bonusTrigger: '/assets/audio/bonus_trigger.mp3',
  buttonTap: '/assets/audio/button_tap.mp3',
} as const;

export type SoundId = keyof typeof SOUND_ASSETS;
