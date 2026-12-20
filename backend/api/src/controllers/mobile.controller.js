import * as Mobile from '../models/mobile.model.js';
import { HttpError } from '../utils/httpError.js';
import { buatToken, verifikasiToken } from '../utils/token.js';

const KEYAKINAN_VALID = ['ragu', 'cukup', 'yakin'];
const PERIODE_VALID = ['minggu', 'bulan', 'semua'];
const TIPE_ISIAN = ['isian'];
const NAMA_TIM = {
  A: 'Komering',
  B: 'Ogan',
  C: 'Lematang',
  D: 'Musi',
};

function angkaPositif(nilai, label) {
  const angka = Number(nilai);
  if (!Number.isInteger(angka) || angka <= 0) {
    throw new HttpError(400, `${label} tidak valid`);
  }
  return angka;
}

function formatSiswa(siswa) {
  return {
    id: siswa.id,
    nama: siswa.nama,
    nis: siswa.nis,
    kelasId: siswa.kelas_id,
    kelas: siswa.nama_kelas,
    tim: siswa.tim_default || 'A',
    fotoProfil: siswa.foto_profil || null,
  };
}

function formatSesiMobile(sesi) {
  return {
    id: sesi.id,
    nama: sesi.nama,
    template: sesi.template,
    mode: sesi.mode,
    kodeRoom: sesi.kode_room,
    status: sesi.status,
    jadwal: sesi.jadwal,
    mulaiAt: sesi.mulai_at,
    judulKuis: sesi.judul_kuis,
    mapel: sesi.mapel,
  };
}

export function periksaJawabanSoal(soal, { opsiId, isian }) {
  const tipe = String(soal.tipe || '').toLowerCase();
  const opsiKunci = soal.opsi.find((o) => Boolean(o.is_kunci)) || null;

  if (TIPE_ISIAN.includes(tipe)) {
    const teksIsian = String(isian ?? '').trim();
    if (!teksIsian) {
      throw new HttpError(400, 'Jawaban isian wajib diisi');
    }
    const teksKunci = String(opsiKunci?.teks ?? '').trim();
    const benar = teksKunci.length > 0 && teksIsian.toLowerCase() === teksKunci.toLowerCase();
    return {
      opsiId: null,
      isian: teksIsian,
      benar,
      kunci: opsiKunci ? { opsiId: opsiKunci.id, huruf: opsiKunci.huruf, teks: opsiKunci.teks } : null,
    };
  }

  const idOpsiDipilih = angkaPositif(opsiId, 'Opsi jawaban');
  const opsiDipilih = soal.opsi.find((o) => o.id === idOpsiDipilih);
  if (!opsiDipilih) {
    throw new HttpError(400, 'Opsi jawaban tidak ditemukan pada soal ini');
  }

  return {
    opsiId: opsiDipilih.id,
    isian: null,
    benar: Boolean(opsiDipilih.is_kunci),
    kunci: opsiKunci ? { opsiId: opsiKunci.id, huruf: opsiKunci.huruf, teks: opsiKunci.teks } : null,
  };
}

export function susunPeringkatTim(peringkatSiswa) {
  const petaTim = new Map(
    Object.entries(NAMA_TIM).map(([kode, nama]) => [
      kode,
      { tim: kode, namaTim: nama, jumlahSiswa: 0, totalPoin: 0, poinSesi: 0, poinLatihan: 0 },
    ]),
  );

  for (const s of peringkatSiswa) {
    const kode = petaTim.has(s.tim) ? s.tim : 'A';
    const item = petaTim.get(kode);
    item.jumlahSiswa += 1;
    item.totalPoin += s.totalPoin;
    item.poinSesi += s.poinSesi;
    item.poinLatihan += s.poinLatihan;
  }

  return Array.from(petaTim.values())
    .sort((a, b) => b.totalPoin - a.totalPoin || a.tim.localeCompare(b.tim))
    .map((item, idx, arr) => ({ ...item, peringkat: idx > 0 && item.totalPoin === arr[idx-1].totalPoin ? arr.slice(0, idx).filter((x,i,a) => i===0 || x.totalPoin !== a[i-1].totalPoin).length : idx + 1 }));
}

async function wajibSiswa(siswaId) {
  const siswa = await Mobile.cariSiswaDariId(siswaId);
  if (!siswa) throw new HttpError(404, 'Data siswa tidak ditemukan');
  return siswa;
}

export async function masuk(req, res, next) {
  try {
    const kodeKelas = String(req.body?.kodeKelas || '').trim().toUpperCase();
    const nis = String(req.body?.nis || '').trim();
    if (!kodeKelas || !nis) {
      throw new HttpError(400, 'Kode kelas dan NIS wajib diisi');
    }

    const siswa = await Mobile.cariSiswaDariKodeKelasDanNis(kodeKelas, nis);
    if (!siswa) {
      throw new HttpError(404, 'Kode kelas atau NIS tidak ditemukan');
    }

    await Mobile.catatLoginSiswa(siswa.id);
    const token = buatToken(
      { sub: siswa.id, peran: 'siswa', kelasId: siswa.kelas_id },
      12 * 60 * 60,
    );

    return res.json({
      data: {
        token,
        siswa: formatSiswa(siswa),
      },
      pesan: 'Berhasil masuk',
    });
  } catch (error) {
    return next(error);
  }
}

export async function daftar(req, res, next) {
  try {
    const kodeKelas = String(req.body?.kodeKelas || '').trim().toUpperCase();
    const nama = String(req.body?.nama || '').trim().replace(/\s+/g, ' ');
    const nis = String(req.body?.nis || '').trim();
    if (!kodeKelas || nama.length < 2 || !/^\d{4,20}$/.test(nis)) {
      throw new HttpError(400, 'Isi kode kelas, nama lengkap, dan NIS yang benar');
    }
    const kelas = await Mobile.cariKelasDariKode(kodeKelas);
    if (!kelas) throw new HttpError(404, 'Kode kelas tidak ditemukan');
    let isiToken;
    try {
      isiToken = verifikasiToken(String(req.body?.tokenQr || ''));
    } catch {
      throw new HttpError(401, 'QR sudah kedaluwarsa. Minta guru menampilkan QR baru.');
    }
    if (isiToken.peran !== 'qr-gabung' || Number(isiToken.kelasId) !== Number(kelas.id)) {
      throw new HttpError(401, 'QR tidak berlaku untuk kelas ini. Minta guru menampilkan QR baru.');
    }
    const sudahAda = await Mobile.cariSiswaDariKodeKelasDanNis(kodeKelas, nis);
    if (sudahAda) throw new HttpError(409, 'NIS ini sudah terdaftar di kelas ini. Masuk saja pakai NIS itu.');
    const tim = await Mobile.timPalingSedikit(kelas.id);
    const siswaId = await Mobile.buatSiswaBaru(kelas.id, nama, nis, tim);
    const siswa = await Mobile.cariSiswaDariId(siswaId);
    const token = buatToken({ sub: siswa.id, peran: 'siswa', kelasId: siswa.kelas_id }, 12 * 60 * 60);
    return res.status(201).json({ data: { token, siswa: formatSiswa(siswa) }, pesan: 'Berhasil bergabung ke kelas' });
  } catch (error) {
    return next(error);
  }
}

export async function cekQrGabung(req, res, next) {
  try {
    const kodeKelas = String(req.query?.kelas || '').trim().toUpperCase();
    const kelas = kodeKelas ? await Mobile.cariKelasDariKode(kodeKelas) : null;
    let isiToken;
    try {
      isiToken = verifikasiToken(String(req.query?.t || ''));
    } catch {
      throw new HttpError(401, 'Link pendaftaran sudah kedaluwarsa. Minta guru menampilkan QR baru.');
    }
    if (isiToken.peran !== 'qr-gabung' || !kelas || Number(isiToken.kelasId) !== Number(kelas.id)) {
      throw new HttpError(401, 'Link pendaftaran tidak berlaku. Minta guru menampilkan QR baru.');
    }
    return res.json({ data: { berlaku: true, kodeKelas }, pesan: 'Link pendaftaran berlaku' });
  } catch (error) {
    return next(error);
  }
}

export async function beranda(req, res, next) {
  try {
    const siswa = await wajibSiswa(req.siswa.id);
    const [sesiList, statistik, latihanTerakhir] = await Promise.all([
      Mobile.daftarSesiKelasSiswa(siswa.kelas_id),
      Mobile.statistikSiswa(siswa.id),
      Mobile.latihanTerakhirSiswa(siswa.id, 5),
    ]);

    return res.json({
      data: {
        siswa: formatSiswa(siswa),
        sesiBerlangsung: sesiList.map(formatSesiMobile),
        statistik,
        latihanTerakhir: latihanTerakhir.map((l) => ({
          id: l.id,
          kuisId: l.kuis_id,
          judul: l.judul,
          mapel: l.mapel,
          bab: l.bab,
          skor: Number(l.skor || 0),
          mulaiAt: l.mulai_at,
          selesaiAt: l.selesai_at,
        })),
      },
      pesan: 'Beranda siswa berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function gabungSesi(req, res, next) {
  try {
    const kodeRoom = String(req.body?.kodeRoom || '').trim().toUpperCase();
    if (!kodeRoom) {
      throw new HttpError(400, 'Kode room wajib diisi');
    }

    const siswa = await wajibSiswa(req.siswa.id);
    const sesi = await Mobile.cariSesiDariKodeRoom(kodeRoom);
    if (!sesi) {
      throw new HttpError(404, 'Kode room tidak ditemukan');
    }
    if (sesi.status === 'draf' || sesi.status === 'selesai') {
      throw new HttpError(400, 'Sesi tidak tersedia atau sudah selesai');
    }
    if (sesi.kelas_id !== siswa.kelas_id) {
      throw new HttpError(403, 'Sesi ini bukan untuk kelas kamu');
    }

    const { peserta, baruBergabung } = await Mobile.cariAtauGabungPesertaSesi({
      sesiId: sesi.id,
      siswaId: siswa.id,
      tim: siswa.tim_default || 'A',
    });

    return res.status(baruBergabung ? 201 : 200).json({
      data: {
        sesi: formatSesiMobile(sesi),
        peserta: {
          id: peserta.id,
          sesiId: peserta.sesi_id,
          siswaId: peserta.siswa_id,
          tim: peserta.tim,
          namaTim: NAMA_TIM[peserta.tim] || peserta.tim,
          poin: Number(peserta.poin || 0),
          tereliminasi: Boolean(peserta.tereliminasi),
        },
      },
      pesan: baruBergabung ? 'Berhasil bergabung ke room' : 'Sudah terdaftar di room ini',
    });
  } catch (error) {
    return next(error);
  }
}

export async function daftarLatihan(req, res, next) {
  try {
    const siswa = await wajibSiswa(req.siswa.id);
    const kuisList = await Mobile.daftarLatihanUntukKelas(siswa.guru_id, siswa.id);

    return res.json({
      data: kuisList.map((k) => ({
        id: k.id,
        judul: k.judul,
        mapel: k.mapel,
        bab: k.bab,
        kelasSasaran: k.kelas_sasaran,
        jumlahSoal: Number(k.jumlah_soal || 0),
        skorTerakhir: k.skor_terakhir !== null ? Number(k.skor_terakhir) : null,
        terakhirDikerjakan: k.terakhir_dikerjakan,
        bloomAwal: k.bloom_awal,
        bloomAkhir: k.bloom_akhir,
        kesulitan: k.kesulitan,
        progresTerjawab: Number(k.progres_terjawab || 0),
      })),
      pesan: 'Daftar latihan berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function mulaiLatihan(req, res, next) {
  try {
    const kuisId = angkaPositif(req.params.kuisId, 'Kuis');
    const siswa = await wajibSiswa(req.siswa.id);

    const kuis = await Mobile.cariKuisLatihan(siswa.guru_id, kuisId);
    if (!kuis) {
      throw new HttpError(404, 'Kuis latihan tidak ditemukan atau belum siap');
    }

    const soal = await Mobile.daftarSoalTanpaKunci(kuis.id);
    if (soal.length === 0) {
      throw new HttpError(400, 'Kuis ini belum memiliki soal');
    }

    const percobaanLama = await Mobile.cariPercobaanBelumSelesai(siswa.id, kuis.id);
    const percobaan = percobaanLama || await Mobile.buatPercobaanLatihan({
      siswaId: siswa.id,
      kuisId: kuis.id,
    });

    return res.status(201).json({
      data: {
        percobaan: {
          id: percobaan.id,
          kuisId: percobaan.kuis_id,
          skor: Number(percobaan.skor || 0),
          mulaiAt: percobaan.mulai_at,
        },
        kuis: {
          id: kuis.id,
          judul: kuis.judul,
          mapel: kuis.mapel,
          bab: kuis.bab,
        },
        soal,
        terjawabSoalIds: (percobaan.terjawabSoalIds || []).map(Number),
        hasilTerjawab: percobaan.hasilTerjawab || [],
      },
      pesan: percobaanLama ? 'Latihan dilanjutkan' : 'Percobaan latihan dimulai',
    });
  } catch (error) {
    return next(error);
  }
}

export async function jawabLatihan(req, res, next) {
  try {
    const percobaanId = angkaPositif(req.params.id, 'Percobaan latihan');
    const soalId = angkaPositif(req.body?.soalId, 'Soal');
    const yakin = String(req.body?.yakin || '').trim().toLowerCase();
    if (!KEYAKINAN_VALID.includes(yakin)) {
      throw new HttpError(400, 'Tingkat keyakinan harus ragu, cukup, atau yakin');
    }

    const waktuMsRaw = req.body?.waktuMs ?? 0;
    const waktuMs = Number(waktuMsRaw);
    if (!Number.isFinite(waktuMs) || waktuMs < 0) {
      throw new HttpError(400, 'waktuMs tidak valid');
    }

    const percobaan = await Mobile.cariPercobaanLatihan(percobaanId, req.siswa.id);
    if (!percobaan) {
      throw new HttpError(404, 'Percobaan latihan tidak ditemukan');
    }
    if (percobaan.selesai_at) {
      throw new HttpError(400, 'Percobaan latihan sudah selesai');
    }

    const soal = await Mobile.cariSoalUntukJawaban(percobaan.kuis_id, soalId);
    if (!soal) {
      throw new HttpError(404, 'Soal tidak ditemukan pada kuis latihan ini');
    }

    const sudahDijawab = await Mobile.cariJawabanLatihanSoal(percobaan.id, soal.id);
    if (sudahDijawab) {
      throw new HttpError(409, 'Soal ini sudah dijawab pada percobaan ini');
    }

    const hasilPeriksa = periksaJawabanSoal(soal, {
      opsiId: req.body?.opsiId,
      isian: req.body?.isian,
    });

    const jawabanId = await Mobile.simpanJawabanLatihan({
      siswaId: req.siswa.id,
      soalId: soal.id,
      opsiId: hasilPeriksa.opsiId,
      latihanId: percobaan.id,
      isian: hasilPeriksa.isian,
      benar: hasilPeriksa.benar,
      waktuMs: Math.round(waktuMs),
      yakin,
    });

    const ringkasan = await Mobile.perbaruiSkorLatihan(percobaan.id, percobaan.kuis_id);

    return res.status(201).json({
      data: {
        jawabanId,
        soalId: soal.id,
        benar: hasilPeriksa.benar,
        kunci: hasilPeriksa.kunci,
        pembahasan: soal.pembahasan || null,
        ...ringkasan,
      },
      pesan: hasilPeriksa.benar ? 'Jawaban benar' : 'Jawaban tersimpan',
    });
  } catch (error) {
    return next(error);
  }
}

export async function hasilLatihan(req, res, next) {
  try {
    const percobaanId = angkaPositif(req.params.id, 'Percobaan latihan');
    const percobaan = await Mobile.cariPercobaanLatihan(percobaanId, req.siswa.id);
    if (!percobaan) {
      throw new HttpError(404, 'Percobaan latihan tidak ditemukan');
    }

    const { soalRows, bloomRows } = await Mobile.detailHasilLatihan(
      percobaan.id,
      percobaan.kuis_id,
    );

    const totalSoal = soalRows.length;
    const terjawab = soalRows.filter((r) => r.jawaban_id !== null).length;
    const jumlahBenar = soalRows.filter((r) => Boolean(r.benar)).length;
    const jumlahSalah = totalSoal - jumlahBenar;
    const nilai = totalSoal > 0 ? Math.round((jumlahBenar / totalSoal) * 100) : 0;

    await Mobile.selesaikanLatihan(percobaan.id, nilai);

    const akurasiBloom = bloomRows.map((b) => {
      const total = Number(b.total || 0);
      const benar = Number(b.benar || 0);
      return {
        bloom: b.bloom,
        total,
        benar,
        persenBenar: total > 0 ? Math.round((benar / total) * 100) : 0,
      };
    });

    const nomorSalah = [];
    const miskonsepsi = [];

    soalRows.forEach((row, index) => {
      const nomor = index + 1;
      const terjawabItem = row.jawaban_id !== null;
      const benar = Boolean(row.benar);

      if (!terjawabItem || !benar) {
        nomorSalah.push({
          nomor,
          soalId: row.soal_id,
          teks: row.teks,
          bloom: row.bloom,
          yakin: row.yakin || null,
          jawabanSiswa: row.isian || (row.huruf_dipilih ? `${row.huruf_dipilih}. ${row.teks_dipilih}` : null),
          kunci: row.kunci_huruf ? `${row.kunci_huruf}. ${row.kunci_teks}` : row.kunci_teks || null,
          kunciOpsiId: row.kunci_opsi_id || null,
          kunciTeks: row.kunci_teks || null,
          pembahasan: row.pembahasan || null,
        });
      }

      if (terjawabItem && !benar && row.yakin === 'yakin') {
        miskonsepsi.push({ nomor, soalId: row.soal_id, bloom: row.bloom });
      }
    });

    return res.json({
      data: {
        percobaan: {
          id: percobaan.id,
          kuisId: percobaan.kuis_id,
          judulKuis: percobaan.judul_kuis,
          mapel: percobaan.mapel,
          bab: percobaan.bab,
          mulaiAt: percobaan.mulai_at,
          selesaiAt: percobaan.selesai_at || new Date(),
        },
        nilai,
        poin: jumlahBenar * 20,
        durasiDetik: Math.max(0, Math.round((new Date(percobaan.selesai_at || Date.now()) - new Date(percobaan.mulai_at)) / 1000)),
        semuaJawaban: soalRows.map((row, index) => ({ nomor: index + 1, soalId: row.soal_id, benar: Boolean(row.benar) })),
        totalSoal,
        terjawab,
        jumlahBenar,
        jumlahSalah,
        akurasiBloom,
        nomorSalah,
        miskonsepsi,
      },
      pesan: 'Hasil latihan berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function peringkat(req, res, next) {
  try {
    const periode = String(req.query?.periode || 'minggu').trim().toLowerCase();
    if (!PERIODE_VALID.includes(periode)) {
      throw new HttpError(400, 'Filter periode harus minggu, bulan, atau semua');
    }

    const siswa = await wajibSiswa(req.siswa.id);
    const barisSiswa = await Mobile.peringkatKelas({
      kelasId: siswa.kelas_id,
      periode,
    });

    const menangTim = await Mobile.menangSesiTim({ kelasId: siswa.kelas_id, periode });
    let peringkatTerakhir = 0; let poinTerakhir = null;
    const peringkatSiswa = barisSiswa.map((s, idx) => {
      if (Number(s.total_poin || 0) !== poinTerakhir) { peringkatTerakhir = idx + 1; poinTerakhir = Number(s.total_poin || 0); }
      return {
      peringkat: peringkatTerakhir,
      id: s.id,
      nama: s.nama,
      nis: s.nis,
      tim: s.tim_default || 'A',
      namaTim: NAMA_TIM[s.tim_default] || NAMA_TIM.A,
      poinSesi: Number(s.poin_sesi || 0),
      poinLatihan: Number(s.poin_latihan || 0),
      totalPoin: Number(s.total_poin || 0),
      adalahSaya: s.id === siswa.id,
      };
    });

    return res.json({
      data: {
        periode,
        kelas: {
          id: siswa.kelas_id,
          nama: siswa.nama_kelas,
        },
        peringkatSiswa,
        peringkatTim: susunPeringkatTim(peringkatSiswa).map((item) => ({
          ...item,
          menangSesi: menangTim[item.tim] || 0,
          adalahTimSaya: item.tim === (siswa.tim_default || 'A'),
        })),
      },
      pesan: 'Peringkat berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function ubahFoto(req, res, next) {
  try {
    const siswa = await wajibSiswa(req.siswa.id);
    const foto = String(req.body?.fotoProfil || '');
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(foto) || foto.length > 1400000) {
      throw new HttpError(400, 'Foto harus gambar PNG, JPG, atau WebP maksimal 1 MB');
    }
    await Mobile.ubahFotoSiswa(siswa.id, foto);
    return res.json({ data: { fotoProfil: foto }, pesan: 'Foto profil berhasil diganti' });
  } catch (error) {
    return next(error);
  }
}
