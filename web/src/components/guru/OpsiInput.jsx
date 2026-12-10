export default function OpsiInput({
  tipe,
  opsi,
  onChangeTeks,
  onPilihKunci,
}) {
  const isBenarSalah = tipe === 'benar_salah';

  return (
    <div className="dolan-form-field">
      <span className="dolan-form-label">
        Opsi jawaban — pilih tepat satu sebagai kunci jawaban
      </span>
      <div className="dolan-option-list">
        {opsi.map((item) => {
          const tidakBisaPilih = !isBenarSalah && !String(item.teks || '').trim();
          return (
            <label
              key={item.huruf}
              className={`dolan-option-row ${
                item.is_kunci ? 'is-answer' : ''
              }`}
            >
              <input
                type="radio"
                name="kunciJawaban"
                value={item.huruf}
                checked={Boolean(item.is_kunci)}
                disabled={tidakBisaPilih}
                onChange={() => onPilihKunci(item.huruf)}
                className="dolan-option-radio"
                aria-label={`Kunci jawaban ${item.huruf}`}
              />
              <span className="dolan-option-letter">{item.huruf}</span>
              {isBenarSalah ? (
                <span className="dolan-option-text">{item.teks}</span>
              ) : (
                <input
                  type="text"
                  className="dolan-option-input"
                  value={item.teks}
                  maxLength={255}
                  onChange={(e) => onChangeTeks(item.huruf, e.target.value)}
                  placeholder={`Jawaban ${item.huruf}`}
                  aria-label={`Pilihan ${item.huruf}`}
                />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}
