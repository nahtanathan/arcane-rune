/** Parsed Stake Engine CDN launch query (see RGS URL structure). */

export interface StakeLaunchContext {
  readonly sessionId: string;
  /** Normalized origin, e.g. `https://operator-rgs.example.com` (no trailing slash). */
  readonly rgsBaseUrl: string;
  /** ISO 639-1 language sent to `/wallet/authenticate` as `language`. */
  readonly language: string;
  readonly device: string | null;
  /** Optional currency hint forwarded to `/wallet/play` when present. */
  readonly currency: string | null;
  /** Bet mode for `/wallet/play` (default `BASE`). */
  readonly playMode: string;
  readonly isLaunchReady: true;
}

export function normalizeRgsBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Stake Engine rgs_url is empty.');
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withScheme.replace(/\/+$/, '');
}

/**
 * Returns launch context when both `sessionID` and `rgs_url` query params are present.
 * Matches Stake docs + official simple example (`language` alias from `lang`).
 */
export function parseStakeLaunchParams(search: string): StakeLaunchContext | null {
  const normalized = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(normalized);
  const sessionId = params.get('sessionID')?.trim();
  const rgsRaw = params.get('rgs_url')?.trim();
  if (!sessionId || !rgsRaw) {
    return null;
  }

  const langParam = params.get('lang') ?? params.get('language');
  const language = (langParam?.trim() || 'en').slice(0, 8);

  return {
    sessionId,
    rgsBaseUrl: normalizeRgsBaseUrl(rgsRaw),
    language,
    device: params.get('device'),
    currency: params.get('currency'),
    playMode: params.get('mode')?.trim() || 'BASE',
    isLaunchReady: true,
  };
}
