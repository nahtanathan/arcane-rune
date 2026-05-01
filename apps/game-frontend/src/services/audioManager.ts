import { SOUND_ASSETS, type SoundId } from '../config/sounds';

const STORAGE_KEY = 'arcane-rune-audio';
const SOUND_MIX_MULTIPLIERS: Record<SoundId, number> = {
  bgmMain: 0.58,
  spinStart: 0.62,
  spinStop: 0.56,
  reelLanding: 0.6,
  winTick: 0.52,
  bonusTrigger: 0.64,
  buttonTap: 0.3,
};

export interface AudioPreferences {
  readonly muted: boolean;
  readonly masterVolume: number;
}

function clampVolume(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function loadPreferences(): AudioPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { muted: false, masterVolume: 0.7 };
    }
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
    return {
      muted: Boolean(parsed.muted),
      masterVolume: clampVolume(typeof parsed.masterVolume === 'number' ? parsed.masterVolume : 0.7),
    };
  } catch {
    return { muted: false, masterVolume: 0.7 };
  }
}

export class AudioManager {
  private readonly sounds = new Map<SoundId, HTMLAudioElement>();
  private preferences: AudioPreferences;
  private unlocked = false;
  private bgmLoopIntervalId: ReturnType<typeof globalThis.setInterval> | null = null;
  private previousBgmTime = 0;
  private bgmFadeInSeconds = 2.4;
  private bgmFadeOutSeconds = 2.0;

  public constructor() {
    this.preferences = loadPreferences();
    for (const [soundId, src] of Object.entries(SOUND_ASSETS) as [SoundId, string][]) {
      const audio = new Audio(src);
      audio.preload = 'auto';
      audio.volume = this.getTargetVolume(soundId);
      if (soundId === 'bgmMain') {
        audio.loop = true;
      }
      this.sounds.set(soundId, audio);
    }
  }

  public getPreferences(): AudioPreferences {
    return this.preferences;
  }

  public unlock(): void {
    this.unlocked = true;
  }

  public setMuted(muted: boolean): void {
    this.preferences = { ...this.preferences, muted };
    this.persist();
    if (muted) {
      this.stopBgmLoopSmoothing();
      for (const audio of this.sounds.values()) {
        audio.pause();
      }
      return;
    }
    this.startBgm();
  }

  public setMasterVolume(volume: number): void {
    const clamped = clampVolume(volume);
    this.preferences = { ...this.preferences, masterVolume: clamped };
    this.persist();
    this.applyMixVolumes();
  }

  public play(soundId: SoundId): void {
    if (!this.unlocked || this.preferences.muted) {
      return;
    }
    const audio = this.sounds.get(soundId);
    if (!audio) {
      return;
    }
    audio.volume = this.getTargetVolume(soundId);
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  }

  public startBgm(): void {
    if (!this.unlocked || this.preferences.muted) {
      return;
    }
    const bgm = this.sounds.get('bgmMain');
    if (!bgm) {
      return;
    }
    if (bgm.paused) {
      bgm.currentTime = 0;
      bgm.volume = 0;
      void bgm.play().catch(() => undefined);
    }
    this.startBgmLoopSmoothing();
  }

  private stopBgmLoopSmoothing(): void {
    if (this.bgmLoopIntervalId !== null) {
      globalThis.clearInterval(this.bgmLoopIntervalId);
      this.bgmLoopIntervalId = null;
    }
    this.previousBgmTime = 0;
  }

  private startBgmLoopSmoothing(): void {
    if (this.bgmLoopIntervalId !== null) {
      return;
    }
    const bgm = this.sounds.get('bgmMain');
    if (!bgm) {
      return;
    }

    this.bgmLoopIntervalId = globalThis.setInterval(() => {
      if (this.preferences.muted || bgm.paused) {
        return;
      }

      const duration = Number.isFinite(bgm.duration) ? bgm.duration : 0;
      if (duration <= 0) {
        return;
      }

      const currentTime = bgm.currentTime;
      // Detect loop wrap and force early fade-in region.
      if (currentTime < this.previousBgmTime) {
        bgm.currentTime = 0;
      }
      this.previousBgmTime = currentTime;

      const fadeInProgress = Math.min(1, currentTime / this.bgmFadeInSeconds);
      const timeToEnd = duration - currentTime;
      const fadeOutProgress = Math.min(1, timeToEnd / this.bgmFadeOutSeconds);
      const blend = Math.min(fadeInProgress, fadeOutProgress);
      bgm.volume = this.getTargetVolume('bgmMain') * blend;
    }, 50);
  }

  private getTargetVolume(soundId: SoundId): number {
    return this.preferences.masterVolume * SOUND_MIX_MULTIPLIERS[soundId];
  }

  private applyMixVolumes(): void {
    for (const [soundId, audio] of this.sounds.entries()) {
      audio.volume = this.getTargetVolume(soundId);
    }
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.preferences));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }
}
