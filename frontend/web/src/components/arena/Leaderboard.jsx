import TeamBadge from './TeamBadge.jsx';

export default function Leaderboard({ daftar = [], judul = 'Papan Skor' }) {
  return (
    <section className="arena-panel">
      <div className="arena-panel-head">
        <h3>{judul}</h3>
        <span>{daftar.length} peserta</span>
      </div>
      {daftar.length === 0 ? (
        <p className="arena-muted">Belum ada peserta bergabung ke room ini.</p>
      ) : (
        <ol className="arena-leaderboard">
          {daftar.map((item, idx) => (
            <li key={item.id || `${item.nama}-${idx}`} className={item.tereliminasi ? 'tereliminasi' : ''}>
              <span className="arena-rank">#{idx + 1}</span>
              <div className="arena-player-meta">
                <strong>{item.nama}</strong>
                {item.tim && <TeamBadge tim={item.tim} ukuran="sm" />}
              </div>
              <strong className="arena-points">{item.poin ?? 0}</strong>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
