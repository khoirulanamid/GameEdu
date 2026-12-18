import 'dotenv/config';
import { createServer } from 'node:http';
import app from './app.js';
import { pasangRealtime } from './realtime/index.js';

const port = Number(process.env.PORT || 3000);
const server = createServer(app);
pasangRealtime(server);

server.listen(port, () => {
  console.log(`API DOLAN berjalan di http://localhost:${port}`);
});
