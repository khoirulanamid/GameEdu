const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function ambilTokenSmartboard() { return localStorage.getItem('dolan-token-smartboard'); }
export function ambilSmartboard() { try { return JSON.parse(localStorage.getItem('dolan-smartboard') || 'null'); } catch { return null; } }
export function keluarSmartboard() { localStorage.removeItem('dolan-token-smartboard'); localStorage.removeItem('dolan-smartboard'); }
async function panggil(url, opsi = {}, token = ambilTokenSmartboard()) {
  let response;
  try { response = await fetch(`${BASE}/api${url}`, { ...opsi, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opsi.headers || {}) } }); }
  catch { throw new Error('API belum bisa dihubungi. Pastikan API berjalan di port 3000.'); }
  const json = await response.json().catch(() => null);
  if (!response.ok) { if (response.status === 401) keluarSmartboard(); throw new Error(json?.pesan || 'Permintaan ke API gagal'); }
  return json?.data !== undefined ? json.data : json;
}
function simpanSmartboard(data) { localStorage.setItem('dolan-token-smartboard', data.token); localStorage.setItem('dolan-smartboard', JSON.stringify(data.smartboard)); return data; }
export async function pairingSmartboard(kodePairing) { return simpanSmartboard(await panggil('/auth/pairing', { method: 'POST', body: JSON.stringify({ kodePairing }) }, null)); }
export function buatKodePairingSementara() { return panggil('/auth/pairing-sementara', { method: 'POST', body: JSON.stringify({}) }, null); }
export async function statusKodePairingSementara(kode) { const data = await panggil(`/auth/pairing-sementara/${encodeURIComponent(kode)}`, {}, null); if (data?.terhubung && data.token) simpanSmartboard(data); return data; }
export async function loginGuruSmartboard(email, password) { return simpanSmartboard(await panggil('/auth/login-smartboard', { method: 'POST', body: JSON.stringify({ email, password }) }, null)); }
export function ambilSesiArena() { return panggil('/arena/sesi'); }
export function ambilDetailSesiArena(kodeRoom) { return panggil(`/arena/sesi/${kodeRoom}`); }

export function ambilPengaturanSmartboard() { return panggil('/auth/pengaturan-smartboard'); }
