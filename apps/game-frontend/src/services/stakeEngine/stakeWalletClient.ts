import { StakeWalletError } from './stakeWalletError';

export interface WalletBalance {
  readonly amount: number;
  readonly currency: string;
}

export interface WalletAuthenticateConfig {
  readonly minBet: number;
  readonly maxBet: number;
  readonly stepBet: number;
  readonly defaultBetLevel?: number;
  readonly betLevels?: readonly number[];
  readonly jurisdiction?: Record<string, unknown>;
}

export interface WalletAuthenticateResponse {
  readonly balance: WalletBalance;
  readonly config: WalletAuthenticateConfig;
  readonly round?: unknown;
}

export interface WalletPlayParams {
  readonly sessionID: string;
  readonly amount: number;
  readonly mode: string;
  readonly currency?: string;
}

export interface WalletPlayResponseBody {
  readonly balance: WalletBalance;
  readonly round: unknown;
}

export interface WalletEndRoundResponseBody {
  readonly balance: WalletBalance;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export class StakeWalletClient {
  constructor(private readonly rgsBaseUrl: string) {}

  async authenticate(body: { readonly sessionID: string; readonly language: string }): Promise<WalletAuthenticateResponse> {
    const json = await this.postUnknown('/wallet/authenticate', body);
    if (!isRecord(json)) {
      throw new StakeWalletError('ERR_VAL', 'Authenticate response was not a JSON object.');
    }
    const balance = json.balance;
    const config = json.config;
    if (!isRecord(balance) || typeof balance.amount !== 'number' || typeof balance.currency !== 'string') {
      throw new StakeWalletError('ERR_VAL', 'Authenticate response missing balance.');
    }
    if (!isRecord(config)) {
      throw new StakeWalletError('ERR_VAL', 'Authenticate response missing config.');
    }
    const minBet = config.minBet;
    const maxBet = config.maxBet;
    const stepBet = config.stepBet;
    if (typeof minBet !== 'number' || typeof maxBet !== 'number' || typeof stepBet !== 'number') {
      throw new StakeWalletError('ERR_VAL', 'Authenticate config missing bet bounds.');
    }

    const walletConfig: WalletAuthenticateConfig = {
      minBet,
      maxBet,
      stepBet,
      defaultBetLevel: typeof config.defaultBetLevel === 'number' ? config.defaultBetLevel : undefined,
      betLevels: Array.isArray(config.betLevels)
        ? config.betLevels.filter((v): v is number => typeof v === 'number')
        : undefined,
      jurisdiction: isRecord(config.jurisdiction) ? config.jurisdiction : undefined,
    };

    return {
      balance: { amount: balance.amount, currency: balance.currency },
      config: walletConfig,
      round: json.round,
    };
  }

  async balance(body: { readonly sessionID: string }): Promise<WalletAuthenticateResponse['balance']> {
    const json = await this.postUnknown('/wallet/balance', body);
    if (!isRecord(json) || !isRecord(json.balance)) {
      throw new StakeWalletError('ERR_VAL', 'Balance response malformed.');
    }
    const amount = json.balance.amount;
    const currency = json.balance.currency;
    if (typeof amount !== 'number' || typeof currency !== 'string') {
      throw new StakeWalletError('ERR_VAL', 'Balance response missing fields.');
    }
    return { amount, currency };
  }

  async play(params: WalletPlayParams): Promise<WalletPlayResponseBody> {
    const body: Record<string, unknown> = {
      sessionID: params.sessionID,
      amount: params.amount,
      mode: params.mode,
    };
    if (params.currency) {
      body.currency = params.currency;
    }
    const json = await this.postUnknown('/wallet/play', body);
    if (!isRecord(json) || !isRecord(json.balance)) {
      throw new StakeWalletError('ERR_VAL', 'Play response malformed.');
    }
    if (typeof json.balance.amount !== 'number' || typeof json.balance.currency !== 'string') {
      throw new StakeWalletError('ERR_VAL', 'Play response missing balance.');
    }
    return {
      balance: {
        amount: json.balance.amount,
        currency: json.balance.currency,
      },
      round: json.round,
    };
  }

  async endRound(body: { readonly sessionID: string }): Promise<WalletEndRoundResponseBody> {
    const json = await this.postUnknown('/wallet/end-round', body);
    if (!isRecord(json) || !isRecord(json.balance)) {
      throw new StakeWalletError('ERR_VAL', 'End-round response malformed.');
    }
    if (typeof json.balance.amount !== 'number' || typeof json.balance.currency !== 'string') {
      throw new StakeWalletError('ERR_VAL', 'End-round response missing balance.');
    }
    return {
      balance: {
        amount: json.balance.amount,
        currency: json.balance.currency,
      },
    };
  }

  async betEvent(body: { readonly sessionID: string; readonly event: string }): Promise<{ readonly event: string }> {
    const json = await this.postUnknown('/bet/event', body);
    if (!isRecord(json) || typeof json.event !== 'string') {
      throw new StakeWalletError('ERR_VAL', 'Bet event response malformed.');
    }
    return { event: json.event };
  }

  private async postUnknown(path: string, body: unknown): Promise<unknown> {
    const url = `${this.rgsBaseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    } catch (cause: unknown) {
      const message = cause instanceof Error ? cause.message : 'Network error calling RGS.';
      throw new StakeWalletError('ERR_NET', message, undefined, cause);
    }

    let payload: unknown = null;
    const text = await response.text();
    if (text.trim()) {
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        throw new StakeWalletError(
          'ERR_VAL',
          `RGS returned non-JSON (${response.status}).`,
          response.status,
          text.slice(0, 500),
        );
      }
    }

    if (!response.ok) {
      const code =
        isRecord(payload) && typeof payload.code === 'string'
          ? payload.code
          : `HTTP_${response.status}`;
      const message =
        isRecord(payload) && typeof payload.message === 'string'
          ? payload.message
          : response.statusText || 'RGS request failed.';
      throw new StakeWalletError(code, message, response.status, payload);
    }

    return payload;
  }
}
