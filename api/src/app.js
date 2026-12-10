import cors from 'cors';
import express from 'express';
import { errorHandler, tidakDitemukan } from './middleware/errorHandler.js';
import arenaRoutes from './routes/arena.routes.js';
import authRoutes from './routes/auth.routes.js';
import mobileRoutes from './routes/mobile.routes.js';
import sesiRoutes from './routes/sesi.routes.js';

const app = express();
const asalDiizinkan = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((asal) => asal.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || asalDiizinkan.includes('*') || asalDiizinkan.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin tidak diizinkan oleh CORS'));
    },
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ data: { status: 'ok' }, pesan: 'API DOLAN berjalan' });
});
app.use('/api/auth', authRoutes);
app.use('/api/sesi', sesiRoutes);
app.use('/api/mobile', mobileRoutes);
app.use('/api/arena', arenaRoutes);

app.use(tidakDitemukan);
app.use(errorHandler);

export default app;
