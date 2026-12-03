import { Link } from 'react-router-dom';
import type { Kuis, SoalDenganKuis } from '../data/kuis';

interface QuizCardProps {
  kuis: Kuis;
  soalList: SoalDenganKuis[];
  isSelected: boolean;
  onSelect: (kuisId: string) => void;
  onHapus: (kuis: Kuis) => void;
}

const BADGE_PALETTES = [
  { background: 'var(--peach-bg)', color: 'var(--peach-text)' },
  { background: 'var(--indigo-bg)', color: 'var(--indigo-text)' },
  { background: 'var(--mint-bg)', color: 'var(--mint-text)' },
  { background: 'var(--rose-bg)', color: 'var(--rose-text)' },
  { background: 'var(--lavender-bg)', color: 'var(--lavender-text)' },
];

export function getKodeBadgeKuis(nama: string, mapel: string): string {
  const cocokBab = nama.trim().match(/^bab\s*(\d+)/i);
  if (cocokBab) {
    return `B${cocokBab[1]}`;
  }
  return mapel.trim().slice(0, 3).toUpperCase() || 'KUI';
}

export function formatKelasLabel(kelas: string): string {
  const trimmed = kelas.trim();
  if (!trimmed) return 'Kelas -';
  return /^kelas\b/i.test(trimmed) ? trimmed : `Kelas ${trimmed}`;
}

function getBadgeStyle(key: string) {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return BADGE_PALETTES[hash % BADGE_PALETTES.length];
}

export default function QuizCard({
  kuis,
  soalList,
  isSelected,
  onSelect,
  onHapus,
}: QuizCardProps) {
  const kodeBadge = getKodeBadgeKuis(kuis.nama, kuis.mapel);
  const badgeStyle = getBadgeStyle(kuis.id || kuis.nama);
  const totalSoal = soalList.length;

  const jumlahC1C2 = soalList.filter(
    (s) => s.levelBloom === 'C1' || s.levelBloom === 'C2',
  ).length;
  const jumlahC3 = soalList.filter((s) => s.levelBloom === 'C3').length;
  const jumlahC4C6 = soalList.filter(
    (s) => s.levelBloom === 'C4' || s.levelBloom === 'C5' || s.levelBloom === 'C6',
  ).length;

  const persenC1C2 = totalSoal > 0 ? (jumlahC1C2 / totalSoal) * 100 : 0;
  const persenC3 = totalSoal > 0 ? (jumlahC3 / totalSoal) * 100 : 0;
  const persenC4C6 = totalSoal > 0 ? (jumlahC4C6 / totalSoal) * 100 : 0;

  return (
    <article
      className={`card quiz-card ${isSelected ? 'is-selected' : ''}`}
      onClick={() => onSelect(kuis.id)}
    >
      <div className="quiz-card-top">
        <div
          className="quiz-card-badge"
          style={badgeStyle}
          aria-hidden="true"
        >
          {kodeBadge}
        </div>
        <div className="quiz-card-heading">
          <h2 className="quiz-card-title" title={kuis.nama}>
            {kuis.nama}
          </h2>
          <p className="quiz-card-meta">
            {kuis.mapel} · {formatKelasLabel(kuis.kelas)}
          </p>
        </div>
      </div>

      <div className="quiz-card-stats">
        <span className="quiz-card-count">{totalSoal} soal</span>
        <span
          className={`badge ${
            kuis.status === 'Siap' ? 'badge-status-siap' : 'badge-status-draf'
          }`}
        >
          {kuis.status}
        </span>
      </div>

      <div
        className="bloom-bar"
        aria-label={
          totalSoal > 0
            ? `Sebaran Bloom: C1-C2 ${jumlahC1C2} soal, C3 ${jumlahC3} soal, C4-C6 ${jumlahC4C6} soal`
            : 'Belum ada soal untuk distribusi Bloom'
        }
      >
        {totalSoal > 0 && (
          <>
            {jumlahC1C2 > 0 && (
              <div
                className="bloom-segment bloom-c1c2"
                style={{ width: `${persenC1C2}%` }}
                title={`C1–C2: ${jumlahC1C2} soal`}
              />
            )}
            {jumlahC3 > 0 && (
              <div
                className="bloom-segment bloom-c3"
                style={{ width: `${persenC3}%` }}
                title={`C3: ${jumlahC3} soal`}
              />
            )}
            {jumlahC4C6 > 0 && (
              <div
                className="bloom-segment bloom-c4c6"
                style={{ width: `${persenC4C6}%` }}
                title={`C4–C6 (HOTS): ${jumlahC4C6} soal`}
              />
            )}
          </>
        )}
      </div>

      <div className="quiz-card-actions">
        <button
          type="button"
          className={`btn-quiz-view ${isSelected ? 'is-active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(kuis.id);
          }}
        >
          Lihat soal
        </button>

        <Link
          to={`/bank-soal/kuis-baru/${kuis.id}`}
          className="btn-quiz-edit"
          onClick={(e) => e.stopPropagation()}
        >
          Edit
        </Link>

        <button
          type="button"
          className="btn-quiz-delete"
          onClick={(e) => {
            e.stopPropagation();
            onHapus(kuis);
          }}
          aria-label={`Hapus kuis ${kuis.nama}`}
          title="Hapus kuis"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        </button>
      </div>
    </article>
  );
}
