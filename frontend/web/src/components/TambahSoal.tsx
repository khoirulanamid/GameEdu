import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type {
  Soal,
  KunciJawaban,
  TingkatKesulitan,
  LevelBloom,
  TipeSoal,
} from "@gameedu/types";
import { bacaKuis } from "../lib/storage";

interface TambahSoalProps {
  soalAwal?: Soal;
  kuisIdAwal?: string;
  daftarSoal?: Soal[];
  onSimpan?: (soal: Soal) => void;
}

const HURUF_OPSI: KunciJawaban[] = ["A", "B", "C", "D"];

const TIPE_SOAL: TipeSoal[] = [
  "Pilihan ganda",
  "Benar-salah",
  "Isian singkat",
];

const OPSI_BENAR_SALAH: { huruf: "A" | "B"; label: string }[] = [
  { huruf: "A", label: "Benar" },
  { huruf: "B", label: "Salah" },
];

const LEVEL_BLOOM: { kode: LevelBloom; label: string }[] = [
  { kode: "C1", label: "C1 · Mengingat" },
  { kode: "C2", label: "C2 · Memahami" },
  { kode: "C3", label: "C3 · Menerapkan" },
  { kode: "C4", label: "C4 · Menganalisis" },
  { kode: "C5", label: "C5 · Mengevaluasi" },
  { kode: "C6", label: "C6 · Mencipta" },
];

function ekstrakMateriDariBab(namaBab: string): string {
  const bagian = namaBab.split("·");
  if (bagian.length > 1) {
    return bagian.slice(1).join("·").trim() || namaBab;
  }
  return namaBab;
}

export default function TambahSoal({
  soalAwal,
  kuisIdAwal,
  daftarSoal,
  onSimpan,
}: TambahSoalProps) {
  const daftarKuis = useMemo(() => bacaKuis(), []);

  const kuisAwal = useMemo(() => {
    if (soalAwal) {
      return (
        daftarKuis.find((k) => k.id === soalAwal.kuisId) ??
        daftarKuis.find((k) => k.nama === soalAwal.bab)
      );
    }
    if (kuisIdAwal) {
      return daftarKuis.find((k) => k.id === kuisIdAwal);
    }
    return undefined;
  }, [daftarKuis, soalAwal, kuisIdAwal]);

  const daftarMapel = useMemo(() => {
    const mapelSet = new Set<string>();
    daftarKuis.forEach((k) => {
      if (k.mapel.trim()) mapelSet.add(k.mapel.trim());
    });
    daftarSoal?.forEach((s) => {
      if (s.mapel.trim()) mapelSet.add(s.mapel.trim());
    });
    if (soalAwal?.mapel.trim()) {
      mapelSet.add(soalAwal.mapel.trim());
    }
    return [...mapelSet].sort((a, b) => a.localeCompare(b, "id"));
  }, [daftarKuis, daftarSoal, soalAwal]);

  const tipeAwal: TipeSoal = soalAwal?.tipeSoal ?? "Pilihan ganda";

  const [mapel, setMapel] = useState(
    soalAwal?.mapel ?? kuisAwal?.mapel ?? "",
  );
  const [kuisId, setKuisId] = useState(kuisAwal?.id ?? "");
  const [tipeSoal, setTipeSoal] = useState<TipeSoal>(tipeAwal);
  const [levelBloom, setLevelBloom] = useState<LevelBloom>(
    soalAwal?.levelBloom ?? "C3",
  );
  const [tingkat, setTingkat] = useState<TingkatKesulitan>(
    soalAwal?.tingkat ?? "Mudah",
  );
  const [durasi, setDurasi] = useState(String(soalAwal?.durasiDetik ?? 30));

  const [pertanyaan, setPertanyaan] = useState(soalAwal?.pertanyaan ?? "");
  const [pilihan, setPilihan] = useState(
    soalAwal && tipeAwal === "Pilihan ganda"
      ? [
          soalAwal.pilihan.A,
          soalAwal.pilihan.B,
          soalAwal.pilihan.C,
          soalAwal.pilihan.D,
        ]
      : ["", "", "", ""],
  );
  const [jawabanBenar, setJawabanBenar] = useState<KunciJawaban | "">(() => {
    if (!soalAwal) return "";
    if (tipeAwal === "Benar-salah") {
      return soalAwal.kunciJawaban === "A" || soalAwal.kunciJawaban === "B"
        ? soalAwal.kunciJawaban
        : "";
    }
    if (tipeAwal === "Pilihan ganda") {
      return soalAwal.kunciJawaban;
    }
    return "";
  });
  const [jawabanTeks, setJawabanTeks] = useState(soalAwal?.jawabanTeks ?? "");
  const [pembahasan, setPembahasan] = useState(soalAwal?.pembahasan ?? "");
  const [error, setError] = useState("");

  const handlePilihan = (index: number, value: string) => {
    setPilihan((prev) =>
      prev.map((item, i) => (i === index ? value : item)),
    );
    setError("");
  };

  const handleKuisChange = (nextKuisId: string) => {
    setKuisId(nextKuisId);
    if (!mapel.trim()) {
      const kuisDipilih = daftarKuis.find((k) => k.id === nextKuisId);
      if (kuisDipilih?.mapel) {
        setMapel(kuisDipilih.mapel);
      }
    }
    setError("");
  };

  const handleTipeSoalChange = (nextTipe: TipeSoal) => {
    setTipeSoal(nextTipe);
    if (
      nextTipe === "Benar-salah" &&
      jawabanBenar !== "A" &&
      jawabanBenar !== "B"
    ) {
      setJawabanBenar("");
    }
    setError("");
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!mapel.trim()) {
      setError("Mapel wajib dipilih!");
      return;
    }

    const kuisTerpilih = daftarKuis.find((k) => k.id === kuisId);
    if (!kuisId || !kuisTerpilih) {
      setError("Bab wajib dipilih!");
      return;
    }

    if (!pertanyaan.trim()) {
      setError("Teks soal wajib diisi!");
      return;
    }

    if (tipeSoal === "Pilihan ganda") {
      const indeksBenar = jawabanBenar ? HURUF_OPSI.indexOf(jawabanBenar) : -1;
      if (
        pilihan.some((p) => !p.trim()) ||
        !jawabanBenar ||
        indeksBenar < 0 ||
        !pilihan[indeksBenar].trim()
      ) {
        setError(
          "Untuk tipe Pilihan ganda, keempat opsi jawaban dan kunci jawaban wajib diisi!",
        );
        return;
      }
    } else if (tipeSoal === "Benar-salah") {
      if (jawabanBenar !== "A" && jawabanBenar !== "B") {
        setError(
          "Untuk tipe Benar-salah, pilih salah satu kunci jawaban (Benar atau Salah)!",
        );
        return;
      }
    } else if (!jawabanTeks.trim()) {
      setError("Untuk tipe Isian singkat, jawaban benar wajib diisi!");
      return;
    }

    const pilihanTersimpan =
      tipeSoal === "Pilihan ganda"
        ? {
            A: pilihan[0].trim(),
            B: pilihan[1].trim(),
            C: pilihan[2].trim(),
            D: pilihan[3].trim(),
          }
        : tipeSoal === "Benar-salah"
          ? { A: "Benar", B: "Salah", C: "", D: "" }
          : { A: "", B: "", C: "", D: "" };

    const kunciJawabanTersimpan: KunciJawaban =
      tipeSoal === "Isian singkat" ? "A" : (jawabanBenar as KunciJawaban);

    const soalBaru: Soal = {
      id: soalAwal?.id ?? Date.now().toString(),
      kuisId: kuisTerpilih.id,
      tipeSoal,
      pertanyaan: pertanyaan.trim(),
      pilihan: pilihanTersimpan,
      kunciJawaban: kunciJawabanTersimpan,
      jawabanTeks: tipeSoal === "Isian singkat" ? jawabanTeks.trim() : "",
      mapel: mapel.trim(),
      bab: kuisTerpilih.nama,
      materi: soalAwal?.materi || ekstrakMateriDariBab(kuisTerpilih.nama),
      kelas: kuisTerpilih.kelas || soalAwal?.kelas || "VII",
      tingkat,
      levelBloom,
      durasiDetik: Math.max(5, Number(durasi) || 30),
      pembahasan: pembahasan.trim() || undefined,
    };

    onSimpan?.(soalBaru);

    // Mode edit langsung pindah halaman; tidak perlu mengosongkan form.
    if (soalAwal) return;

    setError("");
    setPertanyaan("");
    setPilihan(["", "", "", ""]);
    setJawabanBenar("");
    setJawabanTeks("");
    setMapel("");
    setKuisId("");
    setTipeSoal("Pilihan ganda");
    setTingkat("Mudah");
    setLevelBloom("C3");
    setDurasi("30");
    setPembahasan("");
  };

  return (
    <div className="form-page">
      <div className="form-page-header">
        <Link to="/bank-soal" className="back-link">
          ← Kembali ke bank soal
        </Link>
        <div className="form-page-title-row">
          <h1 className="page-title">
            {soalAwal ? "Edit soal" : "Tambah soal"}
          </h1>
          <span className="ai-badge-disabled" aria-disabled="true">
            Generator AI · semester depan
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="form-stack">
        <section className="card form-card">
          <h2 className="form-section-title">Identitas soal</h2>
          <div className="form-grid-3">
            <div className="form-field">
              <label className="form-label" htmlFor="mapel">
                Mapel
              </label>
              <select
                id="mapel"
                className="form-input"
                value={mapel}
                onChange={(e) => {
                  setMapel(e.target.value);
                  setError("");
                }}
              >
                <option value="">Pilih mapel</option>
                {daftarMapel.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="bab">
                Bab
              </label>
              <select
                id="bab"
                className="form-input"
                value={kuisId}
                onChange={(e) => handleKuisChange(e.target.value)}
              >
                <option value="">Pilih kuis / bab</option>
                {daftarKuis.map((kuis) => (
                  <option key={kuis.id} value={kuis.id}>
                    {kuis.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="tipeSoal">
                Tipe soal
              </label>
              <select
                id="tipeSoal"
                className="form-input"
                value={tipeSoal}
                onChange={(e) =>
                  handleTipeSoalChange(e.target.value as TipeSoal)
                }
              >
                {TIPE_SOAL.map((tipe) => (
                  <option key={tipe} value={tipe}>
                    {tipe}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="levelBloom">
                Level Bloom
              </label>
              <select
                id="levelBloom"
                className="form-input"
                value={levelBloom}
                onChange={(e) => {
                  setLevelBloom(e.target.value as LevelBloom);
                  setError("");
                }}
              >
                {LEVEL_BLOOM.map((level) => (
                  <option key={level.kode} value={level.kode}>
                    {level.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="tingkat">
                Kesulitan
              </label>
              <select
                id="tingkat"
                className="form-input"
                value={tingkat}
                onChange={(e) => {
                  setTingkat(e.target.value as TingkatKesulitan);
                  setError("");
                }}
              >
                <option value="Mudah">Mudah</option>
                <option value="Sedang">Sedang</option>
                <option value="Sulit">Sulit</option>
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="durasi">
                Durasi (detik)
              </label>
              <input
                id="durasi"
                type="number"
                min={5}
                max={300}
                className="form-input"
                value={durasi}
                onChange={(e) => setDurasi(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="card form-card">
          <h2 className="form-section-title">Isi soal</h2>

          <div className="form-field">
            <label className="form-label" htmlFor="pertanyaan">
              Teks soal
            </label>
            <textarea
              id="pertanyaan"
              className="form-input form-textarea"
              value={pertanyaan}
              onChange={(e) => {
                setPertanyaan(e.target.value);
                setError("");
              }}
              placeholder="Masukkan teks soal"
            />
          </div>

          {tipeSoal === "Pilihan ganda" && (
            <div className="form-field">
              <span className="form-label">
                Opsi jawaban — pilih satu sebagai kunci
              </span>
              <div className="option-list">
                {pilihan.map((item, index) => (
                  <label
                    key={HURUF_OPSI[index]}
                    className={`option-row ${
                      jawabanBenar === HURUF_OPSI[index] ? "is-answer" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="jawabanBenar"
                      value={HURUF_OPSI[index]}
                      checked={jawabanBenar === HURUF_OPSI[index]}
                      disabled={!item.trim()}
                      onChange={() => {
                        setJawabanBenar(HURUF_OPSI[index]);
                        setError("");
                      }}
                      className="option-radio"
                      aria-label={`Jawaban benar: pilihan ${HURUF_OPSI[index]}`}
                    />
                    <span className="option-letter">{HURUF_OPSI[index]}</span>
                    <input
                      className="option-input"
                      value={item}
                      onChange={(e) => handlePilihan(index, e.target.value)}
                      placeholder={`Jawaban ${HURUF_OPSI[index]}`}
                      aria-label={`Pilihan ${HURUF_OPSI[index]}`}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {tipeSoal === "Benar-salah" && (
            <div className="form-field">
              <span className="form-label">
                Opsi jawaban — pilih satu sebagai kunci
              </span>
              <div className="option-list">
                {OPSI_BENAR_SALAH.map((opsi) => (
                  <label
                    key={opsi.huruf}
                    className={`option-row ${
                      jawabanBenar === opsi.huruf ? "is-answer" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="jawabanBenar"
                      value={opsi.huruf}
                      checked={jawabanBenar === opsi.huruf}
                      onChange={() => {
                        setJawabanBenar(opsi.huruf);
                        setError("");
                      }}
                      className="option-radio"
                      aria-label={`Jawaban benar: ${opsi.label}`}
                    />
                    <span className="option-letter">{opsi.huruf}</span>
                    <span className="option-text">{opsi.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {tipeSoal === "Isian singkat" && (
            <div className="form-field">
              <label className="form-label" htmlFor="jawabanTeks">
                Jawaban benar (teks singkat)
              </label>
              <input
                id="jawabanTeks"
                className="form-input"
                value={jawabanTeks}
                onChange={(e) => {
                  setJawabanTeks(e.target.value);
                  setError("");
                }}
                placeholder="Masukkan jawaban singkat yang benar"
              />
            </div>
          )}

          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="pembahasan">
              Pembahasan (tampil setelah jawaban dibuka)
            </label>
            <textarea
              id="pembahasan"
              className="form-input form-textarea"
              value={pembahasan}
              onChange={(e) => setPembahasan(e.target.value)}
              placeholder="Penjelasan jawaban benar (opsional)"
            />
          </div>

          {error && (
            <p className="form-error" role="alert" style={{ marginTop: "14px", marginBottom: 0 }}>
              {error}
            </p>
          )}
        </section>

        <div className="form-actions">
          <Link to="/bank-soal" className="btn-secondary">
            Batal
          </Link>
          <button type="submit" className="btn-primary">
            {soalAwal ? "Simpan perubahan" : "Simpan soal"}
          </button>
        </div>
      </form>
    </div>
  );
}
