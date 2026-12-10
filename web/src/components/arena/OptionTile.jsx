export default function OptionTile({ huruf, teks, terbuka = false, adalahKunci = false }) {
  const kelas = [
    'arena-option-tile',
    terbuka && adalahKunci ? 'kunci' : '',
    terbuka && !adalahKunci ? 'redup' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={kelas}>
      <span className="arena-option-letter">{huruf}</span>
      <span className="arena-option-text">{teks}</span>
    </div>
  );
}
