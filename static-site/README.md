# PlexNetflix Static Site

A Netflix-style static web UI for your Plex library.  
(No backend required: runs entirely in your browser!)

---

## Features

- 🎬 Netflix-inspired UI: hero banner, carousels, hover posters, dark theme
- ⚡ Directly fetches data and streams from your Plex server (via browser fetch)
- 📺 Video.js player for smooth playback
- 📱 Responsive, fast, and easy to host anywhere (no Node.js needed)
- 🛠️ No build step, just static HTML/CSS/JS

---

## Setup

1. **Download or clone this folder.**

2. **Configure your Plex connection:**  
   Edit `config.js` and fill in:
   ```js
   const CONFIG = {
     PLEX_HOST: "your.plex.ip.or.hostname", // e.g. "192.168.1.10"
     PLEX_PORT: "32400",
     PLEX_TOKEN: "YOUR_PLEX_TOKEN"
   };
   ```
   How to get your Plex token:  
   https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/

3. **(Optional) Place your fallback poster image in `assets/fallback.jpg`.**

4. **Host the site:**  
   You can use any static file server, e.g.:
   - Python: `python3 -m http.server 8080`
   - Node: `npx serve`
   - Upload to Netlify, Vercel, S3, etc.

5. **Access from a browser on the same network as your Plex server.**

---

## Notes

- *CORS*: The Plex server must be accessible from your browser and allow requests (some setups may block cross-origin fetches).
- *Security*: Anyone with the token can access your Plex library—keep it safe!
- *Video.js*: Included via CDN, no install needed.

---

## File structure

```
index.html
watch.html
style.css
app.js
config.js
assets/
   fallback.jpg
README.md
```

---

Enjoy your personal Netflix!