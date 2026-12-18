const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'go'] as const;
export type PadKey = (typeof KEYS)[number];

export function NumberPad({ onKey, hideGo }: { onKey: (k: PadKey) => void; hideGo?: boolean }) {
  return (
    <div className="pad">
      {KEYS.map((k) =>
        k === 'go' && hideGo ? (
          <span key={k} />
        ) : (
          <button
            key={k}
            type="button"
            className={k === 'go' ? 'go' : k === 'del' ? 'del' : undefined}
            aria-label={k === 'del' ? 'Delete' : k === 'go' ? 'Check' : k}
            onClick={() => onKey(k)}
          >
            {k === 'del' ? '⌫' : k === 'go' ? '✓' : k}
          </button>
        ),
      )}
    </div>
  );
}
