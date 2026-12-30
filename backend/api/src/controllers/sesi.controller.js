import { randomInt } from 'node:crypto';
import * as Sesi from '../models/sesi.model.js';
import { HttpError } from '../utils/httpError.js';

const TEMPLATE = ['speed_clash', 'rebut_sawah'];
const MODE = ['latihan', 'arena'];
const STATUS = ['draf', 'terjadwal', 'berlangsung', 'selesai'];

function tanggalMysql(value) {
  if (value === null || value === undefined || value === '') return null;
  const tanggal = new Date(value);
  if (Number.isNaN(tanggal.getTime())) {
    throw new HttpError(400, 'Jadwal harus berupa tanggal dan waktu yang valid');
  }
  return tanggal.toISOString().slice(0, 19).replace('T', ' ');
}

function angkaPositif(value, nama) {
  const angka = Number(value);
  if (!Number.isInteger(angka) || angka < 1) {
    throw new HttpError(400, `${nama} wajib berupa ID angka yang valid`);
  }
  return angka;
}

function validasiSesi(body, sesiLama = {}) {
  const data = {
    nama: String(body.nama ?? sesiLama.nama ?? '').trim(),
    kuisId: angkaPositif(body.kuisId ?? sesiLama.kuis_id, 'Kuis'),
    kelasId: angkaPositif(body.kelasId ?? sesiLama.kelas_id, 'Kelas'),
    template: body.template ?? sesiLama.template ?? 'speed_clash',
    mode: body.mode ?? sesiLama.mode ?? 'latihan',
    batasSalah: Number(body.batasSalah ?? sesiLama.batas_salah ?? 3),
    durasiSoalDetik: body.durasiSoalDetik === undefined ? (sesiLama.durasi_soal_detik ?? null) : (body.durasiSoalDetik === null || body.durasiSoalDetik === '' ? null : Number(body.durasiSoalDetik)),
    status: body.status ?? sesiLama.status ?? 'draf',
    jadwal: tanggalMysql(body.jadwal === undefined ? sesiLama.jadwal : body.jadwal),
  };

  if (!data.nama) throw new HttpError(400, 'Nama sesi wajib diisi');
  if (!TEMPLATE.includes(data.template)) {
    throw new HttpError(400, 'Template harus speed_clash atau rebut_sawah');
  }
  if (!Number.isInteger(data.batasSalah) || data.batasSalah < 0 || data.batasSalah > 5) {
    throw new HttpError(400, 'Batas salah harus 0 (mati) sampai 5');
  }
  if (data.durasiSoalDetik !== null && (!Number.isInteger(data.durasiSoalDetik) || data.durasiSoalDetik < 5 || data.durasiSoalDetik > 600)) {
    throw new HttpError(400, 'Waktu menjawab tiap soal harus 5 sampai 600 detik');
  }
  if (!MODE.includes(data.mode)) {
    throw new HttpError(400, 'Mode harus latihan atau arena');
  }
  if (!STATUS.includes(data.status)) {
    throw new HttpError(400, 'Status sesi tidak valid');
  }
  return data;
}

async function pastikanMilikGuru(guruId, data) {
  const { kuisAda, kelasAda } = await Sesi.kuisDanKelasMilikGuru(
    guruId,
    data.kuisId,
    data.kelasId,
  );
  if (!kuisAda) throw new HttpError(404, 'Kuis tidak ditemukan atau bukan milik guru ini');
  if (!kelasAda) throw new HttpError(404, 'Kelas tidak ditemukan atau bukan milik guru ini');
}

function formatSesi(sesi) {
  return {
    id: sesi.id,
    guruId: sesi.guru_id,
    kuisId: sesi.kuis_id,
    kelasId: sesi.kelas_id,
    nama: sesi.nama,
    template: sesi.template,
    mode: sesi.mode,
    batasSalah: Number(sesi.batas_salah ?? 3),
    durasiSoalDetik: sesi.durasi_soal_detik ?? null,
    kodeRoom: sesi.kode_room,
    status: sesi.status,
    jadwal: sesi.jadwal,
    mulaiAt: sesi.mulai_at,
    selesaiAt: sesi.selesai_at,
    namaKuis: sesi.nama_kuis,
    namaKelas: sesi.nama_kelas,
  };
}

export async function daftarSesi(req, res, next) {
  try {
    const status = req.query.status || undefined;
    if (status && !STATUS.includes(status)) {
      throw new HttpError(400, 'Filter status sesi tidak valid');
    }
    const sesi = await Sesi.daftarSesi(req.guru.id, status);
    return res.json({ data: sesi.map(formatSesi), pesan: 'Daftar sesi berhasil diambil' });
  } catch (error) {
    return next(error);
  }
}

export async function buatSesi(req, res, next) {
  try {
    const data = validasiSesi(req.body || {});
    await pastikanMilikGuru(req.guru.id, data);

    let kodeRoom;
    for (let percobaan = 0; percobaan < 20; percobaan += 1) {
      kodeRoom = String(randomInt(100000, 1000000));
      if (!(await Sesi.kodeRoomDipakai(kodeRoom))) break;
      kodeRoom = null;
    }
    if (!kodeRoom) throw new HttpError(500, 'Gagal membuat kode room unik');

    const sesi = await Sesi.buatSesi({ ...data, guruId: req.guru.id, kodeRoom });
    return res.status(201).json({ data: formatSesi(sesi), pesan: 'Sesi berhasil dibuat' });
  } catch (error) {
    return next(error);
  }
}

export async function ubahSesi(req, res, next) {
  try {
    const id = angkaPositif(req.params.id, 'Sesi');
    const sesiLama = await Sesi.cariSesi(req.guru.id, id);
    if (!sesiLama) throw new HttpError(404, 'Sesi tidak ditemukan');

    const data = validasiSesi(req.body || {}, sesiLama);
    await pastikanMilikGuru(req.guru.id, data);
    const sesi = await Sesi.ubahSesi(req.guru.id, id, data);
    return res.json({ data: formatSesi(sesi), pesan: 'Sesi berhasil diubah' });
  } catch (error) {
    return next(error);
  }
}

export async function hapusSesi(req, res, next) {
  try {
    const id = angkaPositif(req.params.id, 'Sesi');
    const terhapus = await Sesi.hapusSesi(req.guru.id, id);
    if (!terhapus) throw new HttpError(404, 'Sesi tidak ditemukan');
    return res.json({ data: { id }, pesan: 'Sesi berhasil dihapus' });
  } catch (error) {
    return next(error);
  }
}
