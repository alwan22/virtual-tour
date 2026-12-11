export function RecoveryMessage({ message, onRetry, retryLabel = 'Coba lagi', children }) {
  return <div className="resource-recovery" role="status">
    <p>{message}</p>
    <div className="resource-recovery-actions">
      {onRetry && <button type="button" onClick={onRetry}>{retryLabel}</button>}
      {children}
    </div>
  </div>;
}
