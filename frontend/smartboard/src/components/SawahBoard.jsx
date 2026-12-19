import SawahPlot from './SawahPlot.jsx';

function petakTunas(petak, timGiliran) {
  if (!timGiliran) return new Set();
  const milik = new Set(petak.filter((p) => p.timPemilik === timGiliran).map((p) => `${p.baris},${p.kolom}`));
  const hasil = new Set();
  for (const p of petak) {
    if (p.timPemilik) continue;
    const tetangga = [[p.baris - 1, p.kolom], [p.baris + 1, p.kolom], [p.baris, p.kolom - 1], [p.baris, p.kolom + 1]];
    if (tetangga.some(([b, k]) => milik.has(`${b},${k}`))) hasil.add(`${p.baris},${p.kolom}`);
  }
  return hasil;
}

export default function SawahBoard({ petak = [], timGiliran = null }) {
  const tunas = petakTunas(petak, timGiliran);
  const urut = [...petak].sort((a, b) => a.baris - b.baris || a.kolom - b.kolom);
  return (
    <section className="sawah-papan">
      <div className="sawah-grid">
        {urut.map((item) => (
          <SawahPlot key={item.id || `${item.baris}-${item.kolom}`} petak={item} tunas={tunas.has(`${item.baris},${item.kolom}`)} />
        ))}
      </div>
    </section>
  );
}
