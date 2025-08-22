/**
 * EaglerCraft Modern WebSocket proxy/server
 * 
 * - Serves static files from ../client/dist
 * - WebSocket endpoint for browser <-> server
 * - Proxies data to vanilla Minecraft server via TCP
 * - TODO: Implement protocol translation, world persistence, authentication, etc.
 */

const express = require('express');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');
const net = require('net');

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

wss.on('connection', (ws, req) => {
  console.log('WebSocket client connected');

  // Connect to vanilla Minecraft server via TCP
  const mcSocket = net.createConnection(MC_PORT, MC_HOST, () => {
    console.log('Connected to vanilla Minecraft server');
  });

  // Forward data from browser to Minecraft server
  ws.on('message', (data) => {
    // TODO: Handle protocol translation (browser <-> vanilla MC)
    mcSocket.write(data);
  });

  // Forward data from Minecraft server to browser
  mcSocket.on('data', (data) => {
    // TODO: Handle protocol translation (vanilla MC <-> browser)
    ws.send(data);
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

// Start server
server.listen(PORT, () => {
  console.log(`Express/WebSocket server running on http://localhost:${PORT}`);
  console.log(`Serving static files from: ${CLIENT_DIST}`);
  console.log(`Proxying to vanilla MC at ${MC_HOST}:${MC_PORT}`);
});

/**
 * TODO:
 *  - Add WebSocket authentication/session logic
 *  - Protocol translation (Minecraft <-> browser wire formats)
 *  - World persistence for browser-only worlds
 *  - Rate limiting and security hardening
 */