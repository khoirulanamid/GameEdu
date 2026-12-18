export function ambilBulanMulaiTahunAjaran() {
  try {
    const preferensi = JSON.parse(localStorage.getItem('dolan-preferensi-lokal') ?? 'null');
    const bulan = Number(preferensi?.bulanMulaiTahunAjaran ?? 7);
    return bulan >= 1 && bulan <= 12 ? bulan : 7;
  } catch {
    return 7;
  }
}

function formatTanggal(tanggal) {
  return `${tanggal.getFullYear()}-${String(tanggal.getMonth() + 1).padStart(2, '0')}-01`;
}

function labelBulan(tanggal) {
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(tanggal);
}

export function pilihanPeriodeLaporan() {
  const bulanMulai = ambilBulanMulaiTahunAjaran();
  const sekarang = new Date();
  let tahunAjaran = sekarang.getFullYear();
  if (sekarang.getMonth() + 1 < bulanMulai) tahunAjaran -= 1;

  const awalTahunAjaran = new Date(tahunAjaran, bulanMulai - 1, 1);
  const awalGenap = new Date(tahunAjaran, bulanMulai + 5, 1);
  const awalTahunBerikutnya = new Date(tahunAjaran + 1, bulanMulai - 1, 1);
  const semesterIniGenap = sekarang >= awalGenap;
  const awalSemesterIni = semesterIniGenap ? awalGenap : awalTahunAjaran;
  const akhirSemesterIni = semesterIniGenap ? awalTahunBerikutnya : awalGenap;
  const awalSemesterSebelumnya = new Date(awalSemesterIni.getFullYear(), awalSemesterIni.getMonth() - 6, 1);
  const namaSemesterIni = semesterIniGenap ? 'Genap' : 'Ganjil';
  const namaSemesterSebelumnya = semesterIniGenap ? 'Ganjil' : 'Genap';
  const labelTahunAjaran = `${tahunAjaran}/${tahunAjaran + 1}`;

  const hasil = [
    { nilai: '', label: 'Semua periode', mulai: '', selesai: '' },
    {
      nilai: 'semester-ini',
      label: `Semester ${namaSemesterIni} ${labelTahunAjaran} (semester ini)`,
      mulai: formatTanggal(awalSemesterIni),
      selesai: formatTanggal(akhirSemesterIni),
    },
    {
      nilai: 'semester-sebelumnya',
      label: `Semester ${namaSemesterSebelumnya} (semester sebelumnya)`,
      mulai: formatTanggal(awalSemesterSebelumnya),
      selesai: formatTanggal(awalSemesterIni),
    },
    {
      nilai: 'tahun-ajaran-ini',
      label: `Tahun ajaran ${labelTahunAjaran}`,
      mulai: formatTanggal(awalTahunAjaran),
      selesai: formatTanggal(awalTahunBerikutnya),
    },
  ];

  for (let i = 0; i < 12; i += 1) {
    const awal = new Date(sekarang.getFullYear(), sekarang.getMonth() - i, 1);
    const akhir = new Date(awal.getFullYear(), awal.getMonth() + 1, 1);
    hasil.push({
      nilai: `bulan-${formatTanggal(awal).slice(0, 7)}`,
      label: labelBulan(awal),
      mulai: formatTanggal(awal),
      selesai: formatTanggal(akhir),
    });
  }
  return hasil;
}
