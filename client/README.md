# Client Workspace (TeaVM/Web)

This is the Java→JavaScript transpiled browser client for EaglerCraft Modern.

- **TeaVM** compiles Java (including decompiled Minecraft 1.20.1) to JavaScript
- Entry: `src/main/java/org/eaglercraftmodern/client/BrowserLauncher.java`
- Outputs static site to `dist/` for serving

## Development

- Place decompiled Minecraft 1.20.1 sources or jar in `minecraft-1.20.1/`
- Edit `pom.xml` to add as dependency (see TODO)
- Use `mvn package` to build (`dist/` folder created)

## TODO

- Add WebGL adapter for rendering
- Connect to WebSocket server for multiplayer