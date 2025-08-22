# EaglerCraft Modern (Minecraft 1.20.1 Web Client)

Monorepo for a modern EaglerCraft-style project supporting Minecraft 1.20.1 in the browser.  
This project is split into two main workspaces:

- **client/**: Java project transpiled to JavaScript via TeaVM to run Minecraft logic in the browser.
- **server/**: Node.js/Express WebSocket proxy, handling world persistence and relaying protocol to a vanilla Minecraft backend.

---

## Architecture Overview

```
Root Monorepo
├── client/   # TeaVM Java→JS browser client, boots Minecraft 1.20.1 logic
└── server/   # Node.js WebSocket proxy/backend (Express + ws)
```

**Client**
- Java sources (decompiled Minecraft 1.20.1 code to be added)
- TeaVM plugin for Java→JS transpilation
- Entry point: `BrowserLauncher.java`
- Outputs static site to `client/dist/` for serving

**Server**
- Express static file server for `client/dist`
- WebSocket endpoint for browser <-> server comms
- TCP proxy to vanilla Minecraft server for real protocol bridging
- TODO: Add persistence and protocol translation logic

---

## Getting Started

**Install dependencies:**  
```bash
npm install
cd client && mvn package
cd ../server && npm install
```

**Build client:**  
```bash
npm run build:client
```

**Start server:**  
```bash
npm run start:server
```

Then open http://localhost:3000 in your browser.

---

## TODO

- [ ] Add decompiled Minecraft 1.20.1 sources to `client/minecraft-1.20.1/`
- [ ] Implement WebGL rendering pipeline for browser
- [ ] Implement protocol translation and world persistence in `server/`
- [ ] Wire up WebSocket comms and authentication