const RAW_BASE = import.meta.env?.VITE_API_URL || 'http://localhost:3000';
const BASE = String(RAW_BASE).replace(/\/+$/, '');

export const PAKAI_DUMMY = false;

export async function panggil(url, opsi = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...opsi.headers,
  };

  const res = await fetch(`${BASE}/api${url}`, {
    ...opsi,
    headers,
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    throw new Error('Respons server tidak valid');
  }

  if (!res.ok) {
    throw new Error(json?.pesan || `Permintaan gagal (${res.status})`);
  }

  return json.data;
}

export async function ambilDaftarKuis() {
  return panggil('/kuis');
}

export async function ambilDetailKuis(id) {
  return panggil(`/kuis/${id}`);
}

export async function buatKuis(payload) {
  return panggil('/kuis', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function ubahKuis(id, payload) {
  return panggil(`/kuis/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function hapusKuis(id) {
  return panggil(`/kuis/${id}`, {
    method: 'DELETE',
  });
}

export async function buatSoal(payload) {
  return panggil('/soal', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export const simpanSoal = buatSoal;

export async function ubahSoal(id, payload) {
  return panggil(`/soal/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function hapusSoal(id) {
  return panggil(`/soal/${id}`, {
    method: 'DELETE',
  });
}
