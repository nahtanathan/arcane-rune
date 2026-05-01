import type { ExternalRoundPayload, SpinRequestInput } from '../game';

interface ExternalDebugPanelProps {
  readonly runtimeMode: 'external';
  readonly lastSpinRequest: SpinRequestInput | null;
  readonly lastPayload: ExternalRoundPayload | null;
  readonly lastPayloadStatus: 'idle' | 'accepted' | 'rejected';
  readonly lastPayloadMessage: string;
  readonly onInjectInvalidPayload: () => void;
}

function formatMoneyUnits(amount: number): string {
  return (amount / 1_000_000).toFixed(2);
}

export function ExternalDebugPanel({
  runtimeMode,
  lastSpinRequest,
  lastPayload,
  lastPayloadStatus,
  lastPayloadMessage,
  onInjectInvalidPayload,
}: ExternalDebugPanelProps) {
  return (
    <aside className="external-debug-panel" aria-label="External runtime debug panel">
      <div className="external-debug-title">External Debug</div>

      <div className="external-debug-row">
        <span className="external-debug-label">Runtime</span>
        <span className="external-debug-value">{runtimeMode}</span>
      </div>

      <div className="external-debug-row">
        <span className="external-debug-label">Last Request</span>
        <span className="external-debug-value">
          {lastSpinRequest
            ? `${formatMoneyUnits(lastSpinRequest.betAmount)} @ ${lastSpinRequest.speed}`
            : 'none'}
        </span>
      </div>

      <div className="external-debug-row">
        <span className="external-debug-label">Last Payload</span>
        <span className="external-debug-value">{lastPayload?.roundId ?? 'none'}</span>
      </div>

      <div className="external-debug-row">
        <span className="external-debug-label">Last Result</span>
        <span
          className={`external-debug-status external-debug-status-${lastPayloadStatus}`}
        >
          {lastPayloadStatus}
        </span>
      </div>

      <div className="external-debug-message">{lastPayloadMessage}</div>

      <button
        className="external-debug-button"
        type="button"
        onClick={onInjectInvalidPayload}
      >
        Inject Invalid Payload
      </button>
    </aside>
  );
}
