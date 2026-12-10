import { TIM } from '../../theme/tokens.js';

export default function SawahPlot({ petak, sorot = false }) {
  const pemilik = petak?.timPemilik ? TIM[petak.timPemilik] : null;
  const style = pemilik
    ? { backgroundColor: pemilik.bg, color: pemilik.fg, borderColor: pemilik.fg }
    : undefined;

  return (
    <div
      className={sorot ? 'sawah-plot sorot' : 'sawah-plot'}
      style={style}
      title={`Baris ${petak.baris}, Kolom ${petak.kolom} (${petak.nilai} poin)`}
    >
      <span className="sawah-coord">
        {petak.baris},{petak.kolom}
      </span>
      <strong className="sawah-value">{petak.nilai}</strong>
      <span className="sawah-owner">
        {petak.timPemilik ? `Tim ${petak.timPemilik}` : 'Kosong'}
      </span>
    </div>
  );
}
