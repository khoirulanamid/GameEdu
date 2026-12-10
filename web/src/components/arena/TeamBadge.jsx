import { TIM } from '../../theme/tokens.js';

export default function TeamBadge({ tim, ukuran = 'md' }) {
  const kode = String(tim || 'A').toUpperCase();
  const info = TIM[kode] || TIM.A;

  return (
    <span
      className={`arena-team-badge ${ukuran}`}
      style={{ backgroundColor: info.bg, color: info.fg }}
    >
      Tim {kode} · {info.nama}
    </span>
  );
}
