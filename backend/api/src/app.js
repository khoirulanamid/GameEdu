import cors from 'cors';
import express from 'express';
import { errorHandler, tidakDitemukan } from './middleware/errorHandler.js';
import adminGuruRoutes from './routes/admin-guru.routes.js';
import arenaRoutes from './routes/arena.routes.js';
import authRoutes from './routes/auth.routes.js';
import kelasRoutes from './routes/kelas.routes.js';
import kuisRoutes from './routes/kuis.routes.js';
import laporanRoutes from './routes/laporan.routes.js';
import mobileRoutes from './routes/mobile.routes.js';
import sesiRoutes from './routes/sesi.routes.js';
import siswaRoutes from './routes/siswa.routes.js';
import smartboardRoutes from './routes/smartboard.routes.js';
import soalRoutes from './routes/soal.routes.js';

const app = express();
// Backend hanya menerima lalu lintas dari nginx lokal; satu lapis proxy
// dipercaya supaya req.ip membaca IP asli dari X-Forwarded-For.
app.set('trust proxy', 1);
const asalDiizinkan = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((asal) => asal.trim())
  .filter(Boolean);

function originLokal(origin) {
  try {
    const url = new URL(origin);
    return ['localhost', '127.0.0.1'].includes(url.hostname);
  } catch {
    return false;
  }
}

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        asalDiizinkan.includes('*') ||
        asalDiizinkan.includes(origin) ||
        originLokal(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Origin tidak diizinkan oleh CORS'));
    },
  }),
);
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ data: { status: 'ok' }, pesan: 'API GameEdu berjalan' });
});
app.use('/api/auth', authRoutes);
app.use('/api/admin/guru', adminGuruRoutes);
app.use('/api/sesi', sesiRoutes);
app.use('/api/kuis', kuisRoutes);
app.use('/api/soal', soalRoutes);
app.use('/api/kelas', kelasRoutes);
app.use('/api/siswa', siswaRoutes);
app.use('/api/laporan', laporanRoutes);
app.use('/api/smartboard', smartboardRoutes);
app.use('/api/mobile', mobileRoutes);
app.use('/api/arena', arenaRoutes);

app.use(tidakDitemukan);
app.use(errorHandler);

export default app;
