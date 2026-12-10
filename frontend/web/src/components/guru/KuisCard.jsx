import StatusBadge from './StatusBadge';

const BADGE_PALETTES = [
  { background: '#FFEDD5', color: '#9A3412' },
  { background: '#E0E7FF', color: '#3730A3' },
  { background: '#CCFBF1', color: '#115E59' },
  { background: '#FFE4E6', color: '#9F1239' },
  { background: '#F3E8FF', color: '#6B21A8' },
];

function getKodeBadge(bab, mapel) {
  const cocokBab = String(bab || '').trim().match(/^bab\s*(\d+)/i);
  if (cocokBab) {
    return `B${cocokBab[1]}`;
  }
  return String(mapel || '').trim().slice(0, 3).toUpperCase() || 'KUI';
}

function formatKelasLabel(kelas) {
  const trimmed = String(kelas || '').trim();
  if (!trimmed) return 'Kelas -';
  return /^kelas\b/i.test(trimmed) ? trimmed : `Kelas ${trimmed}`;
}

function getBadgeStyle(seed) {
  let hash = 0;
  const text = String(seed || '');
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return BADGE_PALETTES[hash % BADGE_PALETTES.length];
}

export default function KuisCard({
  kuis,
  isSelected,
  onSelect,
  onEdit,
  onHapus,
}) {
  const totalSoal = Number(kuis.jumlah_soal ?? 0);
  const bloom = kuis.sebaran_bloom ?? { c1_c2: 0, c3: 0, c4_c6: 0 };
  const c1c2 = Number(bloom.c1_c2 ?? 0);
  const c3 = Number(bloom.c3 ?? 0);
  const c4c6 = Number(bloom.c4_c6 ?? 0);

  const persenC1C2 = totalSoal > 0 ? (c1c2 / totalSoal) * 100 : 0;
  const persenC3 = totalSoal > 0 ? (c3 / totalSoal) * 100 : 0;
  const persenC4C6 = totalSoal > 0 ? (c4c6 / totalSoal) * 100 : 0;

  return (
    <article
      className={`dolan-card dolan-quiz-card ${isSelected ? 'is-selected' : ''}`}
      onClick={() => onSelect(kuis.id)}
    >
      <div className="dolan-quiz-card-top">
        <div
          className="dolan-quiz-card-badge"
          style={getBadgeStyle(kuis.id || kuis.judul)}
          aria-hidden="true"
        >
          {getKodeBadge(kuis.bab, kuis.mapel)}
        </div>
        <div className="dolan-quiz-card-heading">
          <h2 className="dolan-quiz-card-title" title={kuis.judul}>
            {kuis.judul}
          </h2>
          <p className="dolan-quiz-card-meta">
            {kuis.mapel} · {kuis.bab} · {formatKelasLabel(kuis.kelas_sasaran)}
          </p>
        </div>
      </div>

      <div className="dolan-quiz-card-stats">
        <span className="dolan-quiz-card-count">{totalSoal} soal</span>
        <StatusBadge status={kuis.status} />
      </div>

      <div
        className="dolan-bloom-bar"
        aria-label={
          totalSoal > 0
            ? `Sebaran Bloom: C1-C2 ${c1c2} soal, C3 ${c3} soal, C4-C6 ${c4c6} soal`
            : 'Belum ada soal untuk distribusi Bloom'
        }
      >
        {totalSoal > 0 && (
          <>
            {c1c2 > 0 && (
              <div
                className="dolan-bloom-segment dolan-bloom-c1c2"
                style={{ width: `${persenC1C2}%` }}
                title={`C1–C2: ${c1c2} soal`}
              />
            )}
            {c3 > 0 && (
              <div
                className="dolan-bloom-segment dolan-bloom-c3"
                style={{ width: `${persenC3}%` }}
                title={`C3: ${c3} soal`}
              />
            )}
            {c4c6 > 0 && (
              <div
                className="dolan-bloom-segment dolan-bloom-c4c6"
                style={{ width: `${persenC4C6}%` }}
                title={`C4–C6 (HOTS): ${c4c6} soal`}
              />
            )}
          </>
        )}
      </div>

      <div className="dolan-quiz-card-actions">
        <button
          type="button"
          className={`dolan-btn-quiz-view ${isSelected ? 'is-active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(kuis.id);
          }}
        >
          Lihat soal
        </button>

        <button
          type="button"
          className="dolan-btn-quiz-edit"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(kuis);
          }}
        >
          Edit
        </button>

        <button
          type="button"
          className="dolan-btn-quiz-delete"
          onClick={(e) => {
            e.stopPropagation();
            onHapus(kuis);
          }}
          aria-label={`Hapus kuis ${kuis.judul}`}
          title="Hapus kuis"
        >
          Hapus
        </button>
      </div>
    </article>
  );
}
