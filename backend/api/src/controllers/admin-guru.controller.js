import * as AdminGuru from '../models/admin-guru.model.js';
import { hashPassword } from '../utils/password.js';

function parseId(raw) {
  if (!/^\d+$/.test(String(raw ?? ''))) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function teks(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validasiPayload(body, { wajibPassword = false } = {}) {
  const data = {
    nama: teks(body?.nama),
    email: teks(body?.email).toLowerCase(),
    mapel: teks(body?.mapel ?? body?.mata_pelajaran),
    sekolah: teks(body?.sekolah),
    peran: teks(body?.peran) || 'guru',
    password: typeof body?.password === 'string' ? body.password : '',
  };

  if (!data.nama || !data.email) return { error: 'Nama dan email wajib diisi' };
  if (data.nama.length > 100) return { error: 'Nama maksimal 100 karakter' };
  if (data.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return { error: 'Format email tidak valid' };
  }
  if (data.mapel.length > 60) return { error: 'Mapel maksimal 60 karakter' };
  if (data.sekolah.length > 120) return { error: 'Sekolah maksimal 120 karakter' };
  if (!['admin', 'guru'].includes(data.peran)) {
    return { error: 'Peran harus admin atau guru' };
  }
  if (wajibPassword && data.password.length < 8) {
    return { error: 'Kata sandi minimal 8 karakter' };
  }
  return { data };
}

function kirimError(res, status, pesan) {
  return res.status(status).json({ data: null, pesan });
}

async function pastikanGuruAda(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    kirimError(res, 400, 'ID guru tidak valid');
    return null;
  }
  const guru = await AdminGuru.cariGuruAdminDariId(id);
  if (!guru) {
    kirimError(res, 404, 'Akun guru tidak ditemukan');
    return null;
  }
  return { id, guru };
}

export async function daftarGuruAdmin(req, res, next) {
  try {
    const daftar = await AdminGuru.daftarGuru();
    return res.json({ data: daftar, pesan: 'Daftar akun guru berhasil dimuat' });
  } catch (error) {
    return next(error);
  }
}

export async function riwayatGuruAdmin(req, res, next) {
  try {
    const riwayat = await AdminGuru.daftarRiwayatAdmin(req.query.limit);
    return res.json({ data: riwayat, pesan: 'Riwayat perubahan akun berhasil dimuat' });
  } catch (error) {
    return next(error);
  }
}

export async function tambahGuruAdmin(req, res, next) {
  try {
    const { data, error } = validasiPayload(req.body, { wajibPassword: true });
    if (error) return kirimError(res, 400, error);

    const emailDipakai = await AdminGuru.cariGuruAdminDariEmail(data.email);
    if (emailDipakai) return kirimError(res, 409, 'Email sudah digunakan akun lain');

    const guru = await AdminGuru.buatGuruAdmin({
      ...data,
      passwordHash: hashPassword(data.password),
    });
    await AdminGuru.catatRiwayatAdmin({
      adminId: req.admin.id,
      guruId: guru.id,
      aksi: 'tambah',
      detail: `Menambah akun ${guru.nama} (${guru.email})`,
    });
    return res.status(201).json({ data: guru, pesan: 'Akun guru berhasil dibuat' });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return kirimError(res, 409, 'Email sudah digunakan akun lain');
    }
    return next(error);
  }
}

export async function ubahGuruAdmin(req, res, next) {
  try {
    const target = await pastikanGuruAda(req, res);
    if (!target) return undefined;

    const { data, error } = validasiPayload(req.body);
    if (error) return kirimError(res, 400, error);

    if (target.id === req.admin.id && data.peran !== 'admin') {
      return kirimError(res, 400, 'Admin tidak dapat menurunkan peran akunnya sendiri');
    }

    const emailDipakai = await AdminGuru.cariGuruAdminDariEmail(data.email, target.id);
    if (emailDipakai) return kirimError(res, 409, 'Email sudah digunakan akun lain');

    const guru = await AdminGuru.ubahGuruAdmin(target.id, data);
    await AdminGuru.catatRiwayatAdmin({
      adminId: req.admin.id,
      guruId: guru.id,
      aksi: 'ubah',
      detail: `Mengubah akun ${guru.nama} (${guru.email})`,
    });
    return res.json({ data: guru, pesan: 'Akun guru berhasil diperbarui' });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return kirimError(res, 409, 'Email sudah digunakan akun lain');
    }
    return next(error);
  }
}

export async function ubahStatusGuruAdmin(req, res, next) {
  try {
    const target = await pastikanGuruAda(req, res);
    if (!target) return undefined;

    const status = teks(req.body?.status);
    if (!['aktif', 'nonaktif'].includes(status)) {
      return kirimError(res, 400, 'Status harus aktif atau nonaktif');
    }
    if (target.id === req.admin.id && status === 'nonaktif') {
      return kirimError(res, 400, 'Admin tidak dapat menonaktifkan akunnya sendiri');
    }

    const guru = await AdminGuru.ubahStatusGuruAdmin(target.id, status);
    await AdminGuru.catatRiwayatAdmin({
      adminId: req.admin.id,
      guruId: guru.id,
      aksi: status === 'aktif' ? 'aktifkan' : 'nonaktifkan',
      detail: `${status === 'aktif' ? 'Mengaktifkan' : 'Menonaktifkan'} akun ${guru.nama} (${guru.email})`,
    });
    return res.json({ data: guru, pesan: 'Status akun guru berhasil diperbarui' });
  } catch (error) {
    return next(error);
  }
}

export async function resetPasswordGuruAdmin(req, res, next) {
  try {
    const target = await pastikanGuruAda(req, res);
    if (!target) return undefined;

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) {
      return kirimError(res, 400, 'Kata sandi minimal 8 karakter');
    }

    const guru = await AdminGuru.resetPasswordGuruAdmin(
      target.id,
      hashPassword(password),
    );
    await AdminGuru.catatRiwayatAdmin({
      adminId: req.admin.id,
      guruId: guru.id,
      aksi: 'reset_password',
      detail: `Mereset kata sandi akun ${guru.nama} (${guru.email})`,
    });
    return res.json({ data: guru, pesan: 'Kata sandi akun guru berhasil direset' });
  } catch (error) {
    return next(error);
  }
}
