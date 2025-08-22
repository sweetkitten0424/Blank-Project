# Server Workspace (Node.js)

This is the backend for the EaglerCraft Modern project.

- Serves static client files
- WebSocket endpoint for browser <-> server comms
- TCP proxy to vanilla Minecraft server

## Scripts

- `npm start` - Launch Express app and WebSocket proxy

## TODO

- Implement network protocol translation (browser <-> vanilla server)
- Add world persistence logic