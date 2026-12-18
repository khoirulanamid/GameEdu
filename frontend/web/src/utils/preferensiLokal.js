export function ambilPreferensiLokal() {
  try {
    return JSON.parse(localStorage.getItem('dolan-preferensi-lokal') ?? 'null') ?? {};
  } catch {
    return {};
  }
}
