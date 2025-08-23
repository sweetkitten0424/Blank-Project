import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server as ColyseusServer } from 'colyseus';
import { monitor } from '@colyseus/monitor';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_, res) => res.send('OK'));

// Colyseus setup
const gameServer = new ColyseusServer({
  server: http.createServer(app),
});

app.use('/colyseus', monitor());

const port = process.env.PORT || 4000;
gameServer.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
});