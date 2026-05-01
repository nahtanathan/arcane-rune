import type { GameSessionConfig } from '../../components/GameSessionContainer';
import type { WalletAuthenticateResponse } from './stakeWalletClient';

export function buildGameSessionFromWallet(auth: WalletAuthenticateResponse): GameSessionConfig {
  const { balance, config } = auth;
  let initialBet = config.minBet;
  if (
    typeof config.defaultBetLevel === 'number' &&
    config.defaultBetLevel >= config.minBet &&
    config.defaultBetLevel <= config.maxBet
  ) {
    initialBet = config.defaultBetLevel;
  } else if (Array.isArray(config.betLevels) && config.betLevels.length > 0) {
    const first = config.betLevels[0];
    if (typeof first === 'number' && first >= config.minBet && first <= config.maxBet) {
      initialBet = first;
    }
  }

  return {
    balance: balance.amount,
    minBet: config.minBet,
    maxBet: config.maxBet,
    stepBet: config.stepBet,
    initialBet,
  };
}
