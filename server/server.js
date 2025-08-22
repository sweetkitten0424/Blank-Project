/**
 * EaglerCraft Modern WebSocket proxy/server
 * 
 * - Serves static files from ../client/dist
 * - WebSocket endpoint for browser <-> server (with JWT auth)
 * - Proxies data to vanilla Minecraft server via TCP
 * - Basic mod support to be added in future iterations
 */
require('dotenv').config();
const express = require('express');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');
const net = require('net');
const jwt = require('jsonwebtoken');

// JWT authentication helper
function authenticate(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    console.error('JWT authentication failed:', e.message);
    return null;
  }
}

require('dotenv').config();
const express = require('express');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');
const net = require('net');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

// Path to client build output
const CLIENT_DIST = path.resolve(__dirname, '../client/dist');

// Serve static files (browser client)
app.use(express.static(CLIENT_DIST));

// Basic health check
app.get('/health', (req, res) => res.send('OK'));

// Create HTTP server and attach WebSocket
const server = http.createServer(app);
const wss = new WebSocket.Server({ server, path: '/ws' });

// Configuration for vanilla Minecraft backend
const MC_HOST = process.env.MC_HOST || 'localhost';
const MC_PORT = process.env.MC_PORT || 25565;

// TODO: Add authentication/session management

// WebSocket connection handling with JWT auth
wss.on('connection', (ws, req) => {
  const params = new URL(req.url, `http://${req.headers.host}`).searchParams;
  const token = params.get('token');
  const user = authenticate(token);
  if (!user) {
    ws.close(401, 'Unauthorized');
    return;
  }
  console.log('WebSocket client connected (user:', user.id, ')');

  // Connect to vanilla Minecraft server via TCP
  const mcSocket = net.createConnection(MC_PORT, MC_HOST, () => {
    console.log('Connected to vanilla Minecraft server');
  });

  // Forward binary data from browser to Minecraft server
  ws.on('message', (data, isBinary) => {
    if (isBinary) {
      mcSocket.write(data);
      console.log(`[WS→TCP] Forwarded ${data.length} bytes to MC server`);
    } else {
      console.log('Ignored non-binary message from WS client');
    }
  });

  // Forward data from Minecraft server to browser as binary
  mcSocket.on('data', (data) => {
    ws.send(data, { binary: true });
    console.log(`[TCP→WS] Forwarded ${data.length} bytes to WS client`);
  });

  ws.on('close', () => {
    mcSocket.end();
  });

  mcSocket.on('close', () => {
    ws.close();
  });

  mcSocket.on('error', (err) => {
    console.error('MC server error:', err);
    ws.close();
  });
});

/**
 * TODO:
 *  - Add WebSocket authentication/session logic
 *  - Protocol translation (Minecraft <-> browser wire formats)
 *  - World persistence for browser-only worlds
 *  - Rate limiting and security hardening
 */

// Start server
server.listen(PORT, () => {
  console.log(`Express/WebSocket server running on http://localhost:${PORT}`);
  console.log(`Serving static files from: ${CLIENT_DIST}`);
  console.log(`Proxying to vanilla MC at ${MC_HOST}:${MC_PORT}`);
});