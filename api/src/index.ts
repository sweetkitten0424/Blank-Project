import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import libraryRoutes from './routes/library';

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

app.use('/api', libraryRoutes);

app.get('/', (_req, res) => {
  res.json({ status: 'ok', message: 'PlexNetflix API' });
});

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});