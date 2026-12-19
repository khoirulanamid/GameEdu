import { TIM } from '../theme/tokens.js';

export default function SawahPlot({ petak, tunas = false }) {
  const pemilik = petak?.timPemilik ? TIM[petak.timPemilik] : null;
  const lumbung = petak.baris === 2 && petak.kolom === 2;
  const kelas = [
    'sawah-plot',
    pemilik ? 'dimiliki' : 'kosong',
    tunas && !pemilik ? 'tunas' : '',
    lumbung ? 'lumbung' : '',
  ].join(' ');
  const style = pemilik ? { borderColor: pemilik.bg } : undefined;

  return (
    <div className={kelas} style={style} title={`Baris ${petak.baris + 1}, Kolom ${petak.kolom + 1} (${petak.nilai} poin)`}>
      {lumbung && !pemilik ? (
        <>
          <span className="sawah-lumbung-ikon">⌂</span>
          <span className="sawah-lumbung-teks">Lumbung {petak.nilai}</span>
        </>
      ) : pemilik ? (
        <>
          <span className="sawah-lingkaran" style={{ backgroundColor: pemilik.bg, color: pemilik.fg }}>{petak.timPemilik}</span>
          <span className="sawah-nilai">{petak.nilai}</span>
        </>
      ) : (
        <>
          {tunas && <span className="sawah-tunas">🌱</span>}
          <span className="sawah-nilai">{petak.nilai}</span>
        </>
      )}
    </div>
  );
}
