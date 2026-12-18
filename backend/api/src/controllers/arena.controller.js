import * as Arena from '../models/arena.model.js';
import { HttpError } from '../utils/httpError.js';

const NILAI_PETAK_DEFAULT = [
  [100, 200, 300, 200, 100],
  [200, 300, 500, 300, 200],
  [300, 500, 500, 500, 300],
  [200, 300, 500, 300, 200],
  [100, 200, 300, 200, 100],
];

export function buatPetakSawahDefault() {
  const petak = [];
  for (let baris = 0; baris < 5; baris += 1) {
    for (let kolom = 0; kolom < 5; kolom += 1) {
      petak.push({
        id: baris * 5 + kolom + 1,
        baris: baris + 1,
        kolom: kolom + 1,
        nilai: NILAI_PETAK_DEFAULT[baris][kolom],
        timPemilik: null,
      });
    }
  }
  return petak;
}

function formatSesiArena(sesi) {
  return {
    id: sesi.id,
    kuisId: sesi.kuis_id,
    kelasId: sesi.kelas_id,
    nama: sesi.nama,
    template: sesi.template,
    mode: sesi.mode,
    kodeRoom: sesi.kode_room,
    status: sesi.status,
    jadwal: sesi.jadwal,
    mulaiAt: sesi.mulai_at,
    selesaiAt: sesi.selesai_at,
    namaKuis: sesi.nama_kuis,
    mapel: sesi.mapel,
    bab: sesi.bab || null,
    namaKelas: sesi.nama_kelas,
    namaGuru: sesi.nama_guru,
    mapelGuru: sesi.mapel_guru,
    jumlahSiswaKelas: sesi.jumlah_siswa_kelas !== undefined ? Number(sesi.jumlah_siswa_kelas) : undefined,
    jumlahPeserta: sesi.jumlah_peserta !== undefined ? Number(sesi.jumlah_peserta) : undefined,
    jumlahSoal: sesi.jumlah_soal !== undefined ? Number(sesi.jumlah_soal) : undefined,
  };
}

export async function daftarSesiArena(req, res, next) {
  try {
    const guruId = Number(req.auth?.guruId);
    if (!Number.isInteger(guruId) || guruId <= 0) {
      throw new HttpError(403, 'Token smartboard tidak memiliki guruId');
    }

    const sesi = await Arena.daftarSesiSmartboard(guruId);
    return res.json({
      data: sesi.map(formatSesiArena),
      pesan: 'Daftar sesi arena berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function detailSesiArena(req, res, next) {
  try {
    const guruId = Number(req.auth?.guruId);
    if (!Number.isInteger(guruId) || guruId <= 0) {
      throw new HttpError(403, 'Token smartboard tidak memiliki guruId');
    }

    const sesiId = String(req.params.id || "").trim();
    if (!sesiId) {
      throw new HttpError(400, 'ID sesi tidak valid');
    }

    const hasil = await Arena.cariSesiArena(guruId, sesiId);
    if (!hasil) {
      throw new HttpError(404, 'Sesi arena tidak ditemukan');
    }

    const petakSawah =
      hasil.petakSawah.length > 0
        ? hasil.petakSawah.map((p) => ({
            id: p.id,
            baris: p.baris,
            kolom: p.kolom,
            nilai: Number(p.nilai),
            timPemilik: p.tim_pemilik || null,
          }))
        : hasil.sesi.template === 'rebut_sawah'
          ? buatPetakSawahDefault()
          : [];

    return res.json({
      data: {
        sesi: formatSesiArena(hasil.sesi),
        peserta: hasil.peserta.map((p) => ({
          id: p.id,
          siswaId: p.siswa_id,
          nama: p.nama,
          nis: p.nis,
          tim: p.tim,
          poin: Number(p.poin || 0),
          tereliminasi: Boolean(p.tereliminasi),
        })),
        soal: hasil.soal,
        petakSawah,
      },
      pesan: 'Detail sesi arena berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}
