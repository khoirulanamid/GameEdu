export function tidakDitemukan(req, res) {
  return res.status(404).json({
    data: null,
    pesan: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`,
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const status = error.status || 500;
  if (status >= 500) console.error(error);

  return res.status(status).json({
    data: null,
    pesan: status >= 500 ? 'Terjadi kesalahan pada server' : error.pesan || error.message,
  });
}
