import { useCallback, useState } from 'react';
import {
  PREVIEW_HUD_DEFAULTS,
  mockRoundEventProvider,
  type ExternalRoundPayload,
  type SpinRequestInput,
  validateExternalRoundPayload,
} from '../game';
import './GameShell.css';
import { ExternalDebugPanel } from './ExternalDebugPanel';
import { GameSessionContainer } from './GameSessionContainer';

export interface ExternalIntegrationExampleProps {
  readonly showPlacementGrid?: boolean;
  readonly volumeMuted?: boolean;
  readonly onToggleVolume?: () => void;
  readonly onSpinStart?: () => void;
  readonly onSpinStop?: () => void;
  readonly onReelLanding?: () => void;
  readonly onWin?: () => void;
  readonly onBonusTrigger?: () => void;
}

export function ExternalIntegrationExample({
  showPlacementGrid = false,
  volumeMuted,
  onToggleVolume,
  onSpinStart,
  onSpinStop,
  onReelLanding,
  onWin,
  onBonusTrigger,
}: ExternalIntegrationExampleProps) {
  const [lastSpinRequest, setLastSpinRequest] = useState<SpinRequestInput | null>(null);
  const [lastAcceptedPayload, setLastAcceptedPayload] = useState<ExternalRoundPayload | null>(null);
  const [lastPayloadStatus, setLastPayloadStatus] =
    useState<'idle' | 'accepted' | 'rejected'>('idle');
  const [lastPayloadMessage, setLastPayloadMessage] = useState('No external payload submitted yet.');

  const handleSpinRequested = useCallback((input: SpinRequestInput) => {
    setLastSpinRequest(input);

    void mockRoundEventProvider.requestSpin(input).then((payload) => {
      const validation = validateExternalRoundPayload(payload);
      setLastPayloadStatus(validation.ok ? 'accepted' : 'rejected');
      setLastPayloadMessage(
        validation.ok
          ? `Accepted ${payload.roundId} with ${payload.events.length} events.`
          : validation.message,
      );
      setLastAcceptedPayload(payload);
    });
  }, []);

  const handleInjectInvalidPayload = useCallback(() => {
    const invalidPayload: ExternalRoundPayload = {
      roundId: 'invalid-preview-round',
      events:
        lastAcceptedPayload?.events.map((event) =>
          event.type === 'VS_WILD_EXPAND'
            ? {
                ...event,
                data: {
                  ...event.data,
                  wildId: 'missing-wild',
                },
              }
            : event.type === 'ROUND_START'
              ? {
                  ...event,
                  data: {
                    ...event.data,
                    roundId: 'invalid-preview-round',
                  },
                }
              : event.type === 'ROUND_END'
                ? {
                    ...event,
                    data: {
                      ...event.data,
                      roundId: 'invalid-preview-round',
                    },
                  }
                : event,
        ) ?? [],
    };

    const validation = validateExternalRoundPayload(invalidPayload);
    setLastPayloadStatus(validation.ok ? 'accepted' : 'rejected');
    setLastPayloadMessage(
      validation.ok
        ? `Accepted ${invalidPayload.roundId} with ${invalidPayload.events.length} events.`
        : validation.message,
    );
    setLastAcceptedPayload(invalidPayload);
  }, [lastAcceptedPayload]);

  return (
    <>
      <GameSessionContainer
        mode="external"
        session={PREVIEW_HUD_DEFAULTS}
        showPlacementGrid={showPlacementGrid}
        externalPayload={lastAcceptedPayload}
        onSpinRequested={handleSpinRequested}
        volumeMuted={volumeMuted}
        onToggleVolume={onToggleVolume}
        onSpinStart={onSpinStart}
        onSpinStop={onSpinStop}
        onReelLanding={onReelLanding}
        onWin={onWin}
        onBonusTrigger={onBonusTrigger}
      />

      <ExternalDebugPanel
        runtimeMode="external"
        lastSpinRequest={lastSpinRequest}
        lastPayload={lastAcceptedPayload}
        lastPayloadStatus={lastPayloadStatus}
        lastPayloadMessage={lastPayloadMessage}
        onInjectInvalidPayload={handleInjectInvalidPayload}
      />
    </>
  );
}
