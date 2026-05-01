type TelemetryEventName =
  | 'boot_start'
  | 'boot_ready'
  | 'boot_fail'
  | 'spin_requested'
  | 'spin_failed'
  | 'round_accepted'
  | 'splash_skipped'
  | 'audio_muted'
  | 'audio_unmuted'
  | 'stake_authenticate_ok'
  | 'stake_authenticate_failed'
  | 'stake_play_ok'
  | 'stake_play_failed'
  | 'stake_end_round_ok'
  | 'stake_end_round_failed'
  | 'autoplay_stopped';

interface TelemetryPayload {
  readonly [key: string]: string | number | boolean | null | undefined;
}

export interface RoundTelemetryFields {
  readonly sessionId?: string;
  readonly roundId?: string | null;
  readonly phase?: string;
  readonly errorCode?: string;
  readonly latencyMs?: number;
}

interface TelemetryEnvelope {
  readonly gameId: string;
  readonly event: TelemetryEventName;
  readonly timestamp: string;
  readonly payload: TelemetryPayload;
}

function resolveTelemetryEndpoint(): string | null {
  const endpoint = import.meta.env.VITE_TELEMETRY_ENDPOINT;
  if (typeof endpoint === 'string' && endpoint.length > 0) {
    return endpoint;
  }
  return null;
}

function publishTelemetry(envelope: TelemetryEnvelope): void {
  const endpoint = resolveTelemetryEndpoint();
  if (!endpoint) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.info(`[telemetry] ${envelope.event}`, envelope.payload);
    }
    return;
  }

  const body = JSON.stringify(envelope);
  if (navigator.sendBeacon) {
    const sent = navigator.sendBeacon(endpoint, body);
    if (sent) {
      return;
    }
  }

  void fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body,
    keepalive: true,
  }).catch(() => {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.warn('[telemetry] failed to publish', envelope.event);
    }
  });
}

export function trackEvent(name: TelemetryEventName, payload: TelemetryPayload = {}): void {
  publishTelemetry({
    gameId: 'arcane-rune-vs-wilds',
    event: name,
    timestamp: new Date().toISOString(),
    payload,
  });
}

export function trackRoundEvent(
  name: TelemetryEventName,
  payload: TelemetryPayload & RoundTelemetryFields = {},
): void {
  trackEvent(name, payload);
}
