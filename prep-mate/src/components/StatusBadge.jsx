export default function StatusBadge({ status, className = '' }) {
  return (
    <div id="status" className={`status-badge status-${status} ${className}`}>
      {status?.replace('_', ' ').toUpperCase()}
    </div>
  );
}
