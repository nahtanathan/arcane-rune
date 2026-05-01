import type { HudSpeedMode } from '../game';
import { useGameRuntime } from './useGameRuntime';

interface UseEventPlaybackPreviewOptions {
  readonly speed: HudSpeedMode;
  readonly betAmount: number;
}

export function useEventPlaybackPreview({
  speed,
  betAmount,
}: UseEventPlaybackPreviewOptions) {
  const previewRuntime = useGameRuntime({
    mode: 'preview',
    speed,
    betAmount,
  });

  return previewRuntime;
}
