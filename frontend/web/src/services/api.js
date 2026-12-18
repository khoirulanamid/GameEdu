const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function ambilTokenGuru() {
  return localStorage.getItem('dolan-token-guru');
}

export function ambilGuru() {
  try {
    return JSON.parse(localStorage.getItem('dolan-guru') || 'null');
  } catch {
    return null;
  }
}

function simpanGuruLokal(guru) {
  if (!guru || typeof guru !== 'object') return;
  const aman = {
    id: guru.id,
    nama: guru.nama,
    email: guru.email,
    mapel: guru.mapel ?? '',
    sekolah: guru.sekolah ?? '',
    peran: guru.peran || 'guru',
    status: guru.status || 'aktif',
  };
  localStorage.setItem('dolan-guru', JSON.stringify(aman));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('dolan-guru-updated', { detail: aman }));
  }
}

export function keluarGuru() {
  localStorage.removeItem('dolan-token-guru');
  localStorage.removeItem('dolan-guru');
}

export function ambilTokenSmartboard() {
  return localStorage.getItem('dolan-token-smartboard');
}

export function ambilSmartboard() {
  try {
    return JSON.parse(localStorage.getItem('dolan-smartboard') || 'null');
  } catch {
    return null;
  }
}

export function keluarSmartboard() {
  localStorage.removeItem('dolan-token-smartboard');
  localStorage.removeItem('dolan-smartboard');
}

async function panggil(url, opsi = {}, token = ambilTokenGuru(), onUnauthorized = keluarGuru) {
  let response;
  try {
    response = await fetch(`${BASE}/api${url}`, {
      ...opsi,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opsi.headers || {}),
      },
    });
  } catch {
    throw new Error('API belum bisa dihubungi. Pastikan API berjalan di port 3000.');
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && typeof onUnauthorized === 'function') {
      onUnauthorized();
    }
    throw new Error(
      json?.pesan || json?.message || json?.error || 'Permintaan ke API gagal',
    );
  }
  return json?.data !== undefined ? json.data : json;
}

export async function loginGuru(email, password) {
  const data = await panggil(
    '/auth/login',
    { method: 'POST', body: JSON.stringify({ email, password }) },
    null,
  );
  localStorage.setItem('dolan-token-guru', data.token);
  simpanGuruLokal(data.guru);
  return data;
}

export async function ambilProfilGuru() {
  const data = await panggil('/auth/profil');
  simpanGuruLokal(data);
  return data;
}

export async function ubahProfilGuru(payload) {
  const data = await panggil('/auth/profil', {
    method: 'PUT',
    body: JSON.stringify({
      nama: payload.nama,
      mapel: payload.mapel,
      sekolah: payload.sekolah,
    }),
  });
  simpanGuruLokal(data);
  return data;
}

export async function gantiPasswordGuru(payload) {
  return panggil('/auth/ganti-password', {
    method: 'PUT',
    body: JSON.stringify({
      passwordLama: payload.passwordLama,
      passwordBaru: payload.passwordBaru,
      konfirmasiPassword: payload.konfirmasiPassword,
    }),
  });
}

export async function pairingSmartboard(kodePairing) {
  const data = await panggil(
    '/auth/pairing',
    { method: 'POST', body: JSON.stringify({ kodePairing }) },
    null,
  );
  localStorage.setItem('dolan-token-smartboard', data.token);
  localStorage.setItem('dolan-smartboard', JSON.stringify(data.smartboard));
  return data;
}

export function ambilDaftarSesi(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return panggil(`/sesi${query}`);
}

export function buatSesi(sesi) {
  return panggil('/sesi', { method: 'POST', body: JSON.stringify(sesi) });
}

export function ubahSesi(id, sesi) {
  return panggil(`/sesi/${id}`, { method: 'PUT', body: JSON.stringify(sesi) });
}

export function hapusSesi(id) {
  return panggil(`/sesi/${id}`, { method: 'DELETE' });
}

export function ambilSesiArena() {
  return panggil('/arena/sesi', {}, ambilTokenSmartboard(), keluarSmartboard);
}

export function ambilDetailSesiArena(kodeRoom) {
  return panggil(`/arena/sesi/${kodeRoom}`, {}, ambilTokenSmartboard(), keluarSmartboard);
}

export function ambilDaftarKuis() {
  return panggil('/kuis');
}

export function ambilDetailKuis(id) {
  return panggil('/kuis/' + id);
}

export function buatKuis(payload) {
  return panggil('/kuis', { method: 'POST', body: JSON.stringify(payload) });
}

export function ubahKuis(id, payload) {
  return panggil('/kuis/' + id, { method: 'PUT', body: JSON.stringify(payload) });
}

export function hapusKuis(id) {
  return panggil('/kuis/' + id, { method: 'DELETE' });
}

export function buatSoal(payload) {
  return panggil('/soal', { method: 'POST', body: JSON.stringify(payload) });
}

export const simpanSoal = buatSoal;

export function ubahSoal(id, payload) {
  return panggil('/soal/' + id, { method: 'PUT', body: JSON.stringify(payload) });
}

export function hapusSoal(id) {
  return panggil('/soal/' + id, { method: 'DELETE' });
}


export function ambilDaftarKelas() {
  return panggil('/kelas');
}

export function buatKelas(payload) {
  return panggil('/kelas', { method: 'POST', body: JSON.stringify(payload) });
}

export function ubahKelas(id, payload) {
  return panggil('/kelas/' + id, { method: 'PUT', body: JSON.stringify(payload) });
}

export function hapusKelas(id) {
  return panggil('/kelas/' + id, { method: 'DELETE' });
}

export function ambilDaftarSiswa(kelasId) {
  return panggil('/kelas/' + kelasId + '/siswa');
}

export function tambahSiswa(kelasId, payload) {
  return panggil('/kelas/' + kelasId + '/siswa', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function ubahSiswa(id, payload) {
  return panggil('/siswa/' + id, { method: 'PUT', body: JSON.stringify(payload) });
}

export function hapusSiswa(id) {
  return panggil('/siswa/' + id, { method: 'DELETE' });
}

export function ambilLaporanKelas(kelasId, pilihan = {}) {
  const params = new URLSearchParams();
  const kuisId = typeof pilihan === 'object' ? pilihan.kuisId : pilihan;
  const mulai = typeof pilihan === 'object' ? pilihan.mulai : '';
  const selesai = typeof pilihan === 'object' ? pilihan.selesai : '';
  if (kuisId) params.set('kuisId', kuisId);
  if (mulai) params.set('mulai', mulai);
  if (selesai) params.set('selesai', selesai);
  const query = params.toString() ? '?' + params.toString() : '';
  return panggil('/laporan/kelas/' + kelasId + query);
}

function normalisasiGuruAdmin(item) {
  if (!item || typeof item !== 'object') return null;
  return {
    id: item.id,
    nama: item.nama ?? '',
    email: item.email ?? '',
    mapel: item.mapel ?? item.mata_pelajaran ?? item.mataPelajaran ?? '',
    sekolah: item.sekolah ?? '',
    peran: item.peran === 'admin' ? 'admin' : 'guru',
    status: item.status === 'nonaktif' ? 'nonaktif' : 'aktif',
    created_at: item.created_at ?? item.createdAt ?? null,
  };
}

function payloadGuruAdmin(payload) {
  const mapel = String(payload?.mapel ?? payload?.mata_pelajaran ?? '').trim();
  const data = {
    nama: String(payload?.nama ?? '').trim(),
    email: String(payload?.email ?? '').trim(),
    mapel,
    mata_pelajaran: mapel,
    sekolah: String(payload?.sekolah ?? '').trim(),
    peran: payload?.peran === 'admin' ? 'admin' : 'guru',
  };
  if (payload?.password !== undefined) {
    data.password = String(payload.password);
  }
  return data;
}

export async function ambilDaftarGuruAdmin() {
  const hasil = await panggil('/admin/guru');
  const daftar = Array.isArray(hasil)
    ? hasil
    : Array.isArray(hasil?.guru)
      ? hasil.guru
      : [];
  return daftar.map(normalisasiGuruAdmin).filter(Boolean);
}

export async function tambahGuruAdmin(payload) {
  const hasil = await panggil('/admin/guru', {
    method: 'POST',
    body: JSON.stringify(payloadGuruAdmin(payload)),
  });
  return normalisasiGuruAdmin(hasil?.guru ?? hasil);
}

export async function ubahGuruAdmin(id, payload) {
  const { password: _abaikan, ...tanpaPassword } = payloadGuruAdmin(payload);
  const hasil = await panggil(`/admin/guru/${id}`, {
    method: 'PUT',
    body: JSON.stringify(tanpaPassword),
  });
  return normalisasiGuruAdmin(hasil?.guru ?? hasil);
}

export async function ubahStatusGuruAdmin(id, status) {
  const hasil = await panggil(`/admin/guru/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
  return normalisasiGuruAdmin(hasil?.guru ?? hasil);
}

export function resetPasswordGuruAdmin(id, password) {
  return panggil(`/admin/guru/${id}/reset-password`, {
    method: 'PUT',
    body: JSON.stringify({ password }),
  });
}

export async function ambilRiwayatGuruAdmin() {
  const hasil = await panggil('/admin/guru/riwayat?limit=20');
  return Array.isArray(hasil) ? hasil : [];
}


export function ambilDaftarSmartboard() {
  return panggil('/smartboard');
}

export function tambahSmartboard(kodePairing) {
  return panggil('/smartboard', { method: 'POST', body: JSON.stringify({ kodePairing }) });
}

export function putuskanSmartboard(id) {
  return panggil('/smartboard/' + id, { method: 'DELETE' });
}

export function hapusAkunGuru(password) {
  return panggil('/auth/akun', { method: 'DELETE', body: JSON.stringify({ password }) });
}


export function ubahFotoProfilGuru(fotoProfil) {
  return panggil('/auth/foto-profil', { method: 'PUT', body: JSON.stringify({ fotoProfil }) });
}


export function ubahAcakOpsiGuru(aktif) {
  return panggil('/auth/acak-opsi', { method: 'PUT', body: JSON.stringify({ aktif }) });
}


export function buatKodePairingSementara() {
  return panggil('/auth/pairing-sementara', { method: 'POST' }, null);
}

export async function statusKodePairingSementara(kode) {
  const data = await panggil('/auth/pairing-sementara/' + encodeURIComponent(kode), {}, null);
  if (data.terhubung && data.token) {
    localStorage.setItem('dolan-token-smartboard', data.token);
    localStorage.setItem('dolan-smartboard', JSON.stringify(data.smartboard));
  }
  return data;
}

export async function loginGuruSmartboard(email, password) {
  const data = await panggil('/auth/login-smartboard', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }, null);
  localStorage.setItem('dolan-token-smartboard', data.token);
  localStorage.setItem('dolan-smartboard', JSON.stringify(data.smartboard));
  return data;
}
