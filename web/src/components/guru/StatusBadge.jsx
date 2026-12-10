export default function StatusBadge({ status }) {
  const normalized = String(status || 'draf').toLowerCase();
  const isSiap = normalized === 'siap';

  return (
    <span
      className={`dolan-badge ${
        isSiap ? 'dolan-badge-siap' : 'dolan-badge-draf'
      }`}
    >
      {isSiap ? 'Siap' : 'Draf'}
    </span>
  );
}
