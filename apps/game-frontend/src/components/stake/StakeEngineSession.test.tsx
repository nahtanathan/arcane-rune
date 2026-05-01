import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MOCK_ROUND_EVENTS } from '../../game/mockEvents';
import { StakeEngineSession } from './StakeEngineSession';

const mockClient = {
  authenticate: vi.fn(),
  play: vi.fn(),
  endRound: vi.fn(),
};

const latestContainerPropsRef: { current: Record<string, unknown> | null } = {
  current: null,
};

vi.mock('../../services/stakeEngine', () => {
  class MockStakeWalletError extends Error {
    readonly code: string;

    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  }

  return {
    StakeWalletClient: vi.fn().mockImplementation(() => mockClient),
    StakeWalletError: MockStakeWalletError,
    buildGameSessionFromWallet: vi.fn(() => ({
      balance: 2_000_000,
      minBet: 100_000,
      maxBet: 1_000_000,
      stepBet: 100_000,
      initialBet: 100_000,
      initialSpeed: 'normal',
      autoplayActive: false,
    })),
    mapStakePlayResponseToExternalPayload: vi.fn(() => ({
      roundId: 'preview-round-001',
      events: MOCK_ROUND_EVENTS,
    })),
  };
});

vi.mock('../GameSessionContainer', () => ({
  GameSessionContainer: (props: Record<string, unknown>) => {
    latestContainerPropsRef.current = props;
    return (
      <div>
        <button
          type="button"
          onClick={() =>
            void (props.onSpinRequested as ((input: { betAmount: number; speed: 'normal' }) => void))?.({
              betAmount: 100_000,
              speed: 'normal',
            })
          }
        >
          trigger spin
        </button>
        <button
          type="button"
          onClick={() => void (props.onRoundPlaybackSettled as (() => void | Promise<void>))?.()}
        >
          playback settled
        </button>
        <button
          type="button"
          onClick={() => void (props.onRoundPlaybackFailed as (() => void | Promise<void>))?.()}
        >
          playback failed
        </button>
        <span data-testid="spin-blocked-flag">{String(Boolean(props.spinBlocked))}</span>
      </div>
    );
  },
}));

const launch = {
  sessionId: 'stake-session-1',
  rgsBaseUrl: 'https://rgs.example.com',
  language: 'en',
  device: 'desktop',
  currency: 'USD',
  playMode: 'BASE',
  isLaunchReady: true as const,
};

describe('StakeEngineSession', () => {
  beforeEach(() => {
    latestContainerPropsRef.current = null;
    mockClient.authenticate.mockReset();
    mockClient.play.mockReset();
    mockClient.endRound.mockReset();
    mockClient.authenticate.mockResolvedValue({
      balance: { amount: 2_000_000, currency: 'USD' },
      config: {
        minBet: 100_000,
        maxBet: 1_000_000,
        stepBet: 100_000,
      },
    });
    mockClient.play.mockResolvedValue({
      balance: { amount: 1_900_000, currency: 'USD' },
      round: {},
    });
    mockClient.endRound.mockResolvedValue({
      balance: { amount: 2_100_000, currency: 'USD' },
    });
  });

  it('attempts end-round exactly once for one accepted round', async () => {
    render(<StakeEngineSession launch={launch} />);

    await waitFor(() => {
      expect(screen.getByText('trigger spin')).toBeTruthy();
    });

    fireEvent.click(screen.getByText('trigger spin'));
    await waitFor(() => {
      expect(mockClient.play).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('spin-blocked-flag').textContent).toBe('true');
    });

    fireEvent.click(screen.getByText('playback settled'));
    fireEvent.click(screen.getByText('playback failed'));
    await waitFor(() => {
      expect(mockClient.endRound).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('spin-blocked-flag').textContent).toBe('false');
    });
  });

  it('shows retry action after repeated end-round failures', async () => {
    mockClient.endRound
      .mockRejectedValueOnce(new Error('503'))
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValueOnce({
        balance: { amount: 2_100_000, currency: 'USD' },
      });

    render(<StakeEngineSession launch={launch} />);
    await waitFor(() => {
      expect(screen.getByText('trigger spin')).toBeTruthy();
    });

    fireEvent.click(screen.getByText('trigger spin'));
    await waitFor(() => {
      expect(mockClient.play).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByText('playback settled'));
    await waitFor(() => {
      expect(mockClient.endRound).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Retry end-round')).toBeTruthy();
      expect(screen.getByTestId('spin-blocked-flag').textContent).toBe('true');
    });

    fireEvent.click(screen.getByText('Retry end-round'));
    await waitFor(() => {
      expect(mockClient.endRound).toHaveBeenCalledTimes(3);
      expect(screen.getByTestId('spin-blocked-flag').textContent).toBe('false');
    });
  });
});
