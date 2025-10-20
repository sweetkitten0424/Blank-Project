Genie OS — Windows-inspired Web Desktop

What this is
- A front-end, Windows-style "OS" that runs in the browser (no system-level privileges).
- Features a desktop, taskbar, start menu, draggable/resizable windows, and simple built-in apps (Explorer/Notes/Browser).
- Visuals mimic modern Windows elements: acrylic/mica-like surfaces, rounded corners, blur, and soft shadows.

Quick start
1) Open index.html in a modern browser (Chrome, Edge, Safari, Firefox).
2) Double-click desktop icons or use Start to launch apps.
3) Try:
   - Explorer: grid of mock files/folders.
   - Notes: rich-text editor with local save.
   - Browser: minimal URL bar and sandboxed iframe.
4) Toggle theme with the sun icon in the tray.

Structure
- index.html: Desktop, taskbar, start menu scaffolding and window template.
- css/styles.css: Theme, effects, layout, and component styling.
- js/app.js: Window manager, start menu logic, clock, app mounting.

Notes and limits
- This is a UI simulation, not a kernel or real operating system.
- The iframe browser is sandboxed and subject to CORS/content restrictions.
- The design can be tuned: colors, radii, shadows, and blur strengths are in CSS variables.

Customization ideas
- Add more apps (e.g., Terminal mock, Settings, Media player).
- Persist layout and open windows to localStorage.
- Add window snapping and multi-desktop views.

License
- MIT. Use freely, attribution appreciated.