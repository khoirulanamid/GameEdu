export default function Timer({ sisaDetik, totalDetik = 30 }) {
  const aman = Math.max(0, Number(sisaDetik ?? 0));
  const total = Math.max(1, Number(totalDetik || 30));
  const persen = Math.min(100, Math.round((aman / total) * 100));
  const kritis = aman > 0 && aman <= 5;

  return (
    <div className={kritis ? 'arena-timer kritis' : 'arena-timer'}>
      <div className="arena-timer-head">
        <span>Waktu</span>
        <strong>{aman}d</strong>
      </div>
      <div className="arena-timer-track">
        <div className="arena-timer-fill" style={{ width: `${persen}%` }} />
      </div>
    </div>
  );
}
