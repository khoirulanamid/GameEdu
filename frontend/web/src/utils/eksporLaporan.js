function labelYakin(kode) {
  return { ragu: 'Ragu', cukup: 'Cukup yakin', yakin: 'Yakin' }[kode] || kode || '-';
}

function tanggalTeks(nilai) {
  if (!nilai) return '';
  const tanggal = new Date(nilai);
  return Number.isNaN(tanggal.getTime()) ? String(nilai) : tanggal.toLocaleString('id-ID');
}

function namaFile(laporan, ekstensi) {
  const kelas = String(laporan.kelas?.nama || 'kelas').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const tanggal = new Date().toISOString().slice(0, 10);
  return `laporan-gameedu-${kelas}-${tanggal}.${ekstensi}`;
}

function aturSheet(ws, lebar) {
  ws['!cols'] = lebar.map((width) => ({ wch: width }));
  if (ws['!ref']) ws['!autofilter'] = { ref: ws['!ref'] };
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };
}

export async function eksporExcelLaporan(laporan, konteks) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const ringkasan = laporan.ringkasan || {};

  const sheetRingkasan = XLSX.utils.aoa_to_sheet([
    ['Laporan Capaian Kelas GameEdu', ''],
    ['Kelas', laporan.kelas?.nama || '-'],
    ['Tahun ajaran', laporan.kelas?.tahun_ajaran || '-'],
    ['Kuis', konteks.kuis || 'Semua kuis'],
    ['Periode', konteks.periode || 'Semua periode'],
    ['Tanggal ekspor', new Date().toLocaleString('id-ID')],
    [],
    ['Metrik', 'Nilai'],
    ['Total siswa', ringkasan.total_siswa ?? 0],
    ['Siswa aktif', ringkasan.siswa_aktif ?? 0],
    ['Partisipasi (%)', ringkasan.partisipasi_persen ?? 0],
    ['Sesi selesai', ringkasan.total_sesi ?? 0],
    ['Total jawaban', ringkasan.total_jawaban ?? 0],
    ['Akurasi rata-rata (%)', ringkasan.akurasi_persen ?? ''],
    ['Akurasi HOTS C4-C6 (%)', ringkasan.akurasi_hots ?? ''],
    ['Yakin tapi salah (miskonsepsi)', ringkasan.total_miskonsepsi ?? 0],
  ]);
  sheetRingkasan['!cols'] = [{ wch: 38 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, sheetRingkasan, 'Ringkasan');

  const perSiswa = (laporan.per_siswa || []).map((s) => ({
    NIS: s.nis, Nama: s.nama, Tim: s.tim, 'Jumlah jawaban': s.jumlah_jawaban,
    Benar: s.jumlah_benar, Salah: s.jumlah_salah, 'Akurasi (%)': s.akurasi_persen ?? '',
    'Poin latihan': s.poin_latihan, Ragu: s.jumlah_ragu, 'Cukup yakin': s.jumlah_cukup_yakin,
    Yakin: s.jumlah_yakin, 'Yakin tapi salah': s.jumlah_miskonsepsi, Keterangan: s.keterangan,
  }));
  const wsSiswa = XLSX.utils.json_to_sheet(perSiswa);
  aturSheet(wsSiswa, [16, 28, 14, 16, 10, 10, 13, 14, 10, 14, 10, 16, 20]);
  XLSX.utils.book_append_sheet(wb, wsSiswa, 'Per Siswa');

  const perSoal = (laporan.per_soal || []).map((s, index) => ({
    No: index + 1, Soal: s.teks, Kuis: s.judul_kuis, 'Mata pelajaran': s.mapel, Bab: s.bab,
    Bloom: s.bloom, Kesulitan: s.kesulitan, 'Jumlah jawaban': s.jumlah_jawaban,
    Benar: s.jumlah_benar, Salah: s.jumlah_salah, 'Persen benar (%)': s.persen_benar,
    'Yakin tapi salah': s.jumlah_miskonsepsi, 'Pengecoh terbanyak': s.pengecoh_terbanyak || '-',
    'Jumlah memilih pengecoh': s.jumlah_pengecoh_terbanyak, Kunci: s.kunci || '-', Pembahasan: s.pembahasan || '-',
  }));
  const wsSoal = XLSX.utils.json_to_sheet(perSoal);
  aturSheet(wsSoal, [7, 52, 24, 18, 12, 10, 12, 16, 10, 10, 16, 16, 30, 20, 24, 52]);
  XLSX.utils.book_append_sheet(wb, wsSoal, 'Per Soal');

  const perBloom = (laporan.per_bloom || []).map((b) => ({
    'Level Bloom': b.bloom, 'Jumlah jawaban': b.jumlah_jawaban, Benar: b.jumlah_benar,
    Salah: Math.max(0, b.jumlah_jawaban - b.jumlah_benar), 'Persen benar (%)': b.persen_benar ?? '',
    'Yakin tapi salah': b.jumlah_miskonsepsi,
  }));
  const wsBloom = XLSX.utils.json_to_sheet(perBloom);
  aturSheet(wsBloom, [16, 18, 12, 12, 18, 18]);
  XLSX.utils.book_append_sheet(wb, wsBloom, 'Per Level Bloom');

  const miskonsepsi = (laporan.miskonsepsi_detail || []).map((m) => ({
    NIS: m.nis, Nama: m.nama, Soal: m.soal, Bloom: m.bloom, 'Mata pelajaran': m.mapel, Bab: m.bab,
    'Jawaban siswa': m.jawaban_siswa || '-', Kunci: m.kunci || '-', Pembahasan: m.pembahasan || '-',
    Tanggal: tanggalTeks(m.created_at),
  }));
  const wsMiskonsepsi = XLSX.utils.json_to_sheet(miskonsepsi.length ? miskonsepsi : [{ Keterangan: 'Tidak ada jawaban yakin tapi salah pada filter ini.' }]);
  aturSheet(wsMiskonsepsi, [16, 28, 52, 10, 18, 12, 28, 28, 52, 22]);
  XLSX.utils.book_append_sheet(wb, wsMiskonsepsi, 'Miskonsepsi');

  const dataJawaban = (laporan.data_jawaban || []).map((j) => ({
    Tanggal: tanggalTeks(j.created_at), NIS: j.nis, Nama: j.nama, Kuis: j.judul_kuis,
    'Mata pelajaran': j.mapel, Bab: j.bab, 'ID soal': j.soal_id, Soal: j.soal, Bloom: j.bloom,
    Kesulitan: j.kesulitan, 'Jawaban siswa': j.jawaban_siswa || '-', Hasil: j.hasil,
    Keyakinan: labelYakin(j.yakin), 'Waktu menjawab (detik)': Math.round((j.waktu_ms || 0) / 1000),
  }));
  const wsJawaban = XLSX.utils.json_to_sheet(dataJawaban);
  aturSheet(wsJawaban, [22, 16, 28, 24, 18, 12, 10, 52, 10, 12, 30, 12, 16, 22]);
  XLSX.utils.book_append_sheet(wb, wsJawaban, 'Data Jawaban');

  XLSX.writeFile(wb, namaFile(laporan, 'xlsx'));
}

export async function eksporPdfLaporan(laporan, konteks, saran) {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ringkasan = laporan.ringkasan || {};
  let y = 16;

  doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(15, 23, 42);
  doc.text('Laporan Capaian Kelas GameEdu', 14, y); y += 8;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(71, 85, 105);
  doc.text(`Kelas: ${laporan.kelas?.nama || '-'}  |  Kuis: ${konteks.kuis || 'Semua kuis'}  |  Periode: ${konteks.periode || 'Semua periode'}`, 14, y); y += 6;
  doc.text(`Tanggal ekspor: ${new Date().toLocaleString('id-ID')}`, 14, y); y += 8;

  autoTable(doc, {
    startY: y,
    head: [['Siswa aktif', 'Akurasi rata-rata', 'Akurasi HOTS C4-C6', 'Yakin tapi salah']],
    body: [[`${ringkasan.siswa_aktif ?? 0}/${ringkasan.total_siswa ?? 0}`, ringkasan.akurasi_persen === null ? '-' : `${ringkasan.akurasi_persen}%`, ringkasan.akurasi_hots === null ? '-' : `${ringkasan.akurasi_hots}%`, ringkasan.total_miskonsepsi ?? 0]],
    theme: 'grid', headStyles: { fillColor: [47, 99, 237] }, styles: { halign: 'center', fontSize: 10 },
  });
  y = doc.lastAutoTable.finalY + 10;

  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(15, 23, 42);
  doc.text('Akurasi per level Bloom', 14, y); y += 6;
  (laporan.per_bloom || []).filter((b) => b.jumlah_jawaban > 0).forEach((b) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text(b.bloom, 14, y + 3);
    doc.setFillColor(226, 232, 240); doc.roundedRect(28, y, 130, 4, 2, 2, 'F');
    doc.setFillColor(47, 99, 237); doc.roundedRect(28, y, Math.max(2, 130 * (b.persen_benar || 0) / 100), 4, 2, 2, 'F');
    doc.text(`${b.persen_benar ?? 0}% (${b.jumlah_benar}/${b.jumlah_jawaban})`, 163, y + 3);
    y += 8;
  });
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Keyakinan siswa', 'Benar', 'Salah', 'Total', 'Persen benar']],
    body: (laporan.per_keyakinan || []).map((k) => [k.label, k.benar, k.salah, k.total, k.persen_benar === null ? '-' : `${k.persen_benar}%`]),
    theme: 'striped', headStyles: { fillColor: [20, 184, 166] }, styles: { fontSize: 9 },
  });
  y = doc.lastAutoTable.finalY + 10;

  const tambahTabel = (judul, head, body) => {
    if (y > 245) { doc.addPage(); y = 16; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(15, 23, 42);
    doc.text(judul, 14, y); y += 4;
    autoTable(doc, { startY: y, head: [head], body: body.length ? body : [['Tidak ada data pada filter ini.']], theme: 'striped', headStyles: { fillColor: [47, 99, 237] }, styles: { fontSize: 8.5, cellPadding: 2 } });
    y = doc.lastAutoTable.finalY + 10;
  };

  tambahTabel('Lima soal paling sulit', ['Soal', 'Bloom', 'Benar', 'Yakin tapi salah', 'Pengecoh terbanyak'],
    (laporan.soal_sulit || []).slice(0, 5).map((s) => [s.teks, s.bloom, `${s.persen_benar}%`, s.jumlah_miskonsepsi, s.pengecoh_terbanyak || '-']));
  tambahTabel('Miskonsepsi terbanyak', ['Soal', 'Bloom', 'Jumlah yakin tapi salah'],
    (laporan.miskonsepsi || []).slice(0, 5).map((s) => [s.teks, s.bloom, s.jumlah_miskonsepsi]));
  tambahTabel('Siswa perlu perhatian', ['Nama', 'NIS', 'Jawaban', 'Akurasi', 'Yakin tapi salah'],
    (laporan.siswa_perhatian || []).map((s) => [s.nama, s.nis, s.jumlah_jawaban, s.akurasi_persen === null ? '-' : `${s.akurasi_persen}%`, s.jumlah_miskonsepsi ?? 0]));

  if (y > 255) { doc.addPage(); y = 16; }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('Kesimpulan dan saran', 14, y); y += 7;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(51, 65, 85);
  const kesimpulan = [
    `Akurasi kelas ${ringkasan.akurasi_persen ?? '-'}% dari ${ringkasan.total_jawaban ?? 0} jawaban, dengan ${ringkasan.total_miskonsepsi ?? 0} jawaban yakin tapi salah.`,
    saran || '',
    'Prioritaskan pembahasan ulang soal pada tabel miskonsepsi, lalu beri latihan penguatan pada level Bloom dengan akurasi terendah.',
  ].filter(Boolean).join(' ');
  doc.text(doc.splitTextToSize(kesimpulan, 182), 14, y);

  doc.save(namaFile(laporan, 'pdf'));
}
