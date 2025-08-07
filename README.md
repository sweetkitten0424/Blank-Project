# PlexNetflix

A Netflix-style streaming web app for your personal media, powered by Plex.

---

## Features

- 🎬 Netflix-inspired UI (dark theme, hero banner, carousels, hover posters)
- 🔥 Streams your Movies & TV from a Plex Media Server (direct play)
- 🧰 Full-stack monorepo (Next.js 13 + Tailwind, Express + TypeScript)
- ⚡ Easy setup: `yarn install && yarn dev` (starts BOTH frontend and backend)
- 🔒 Secure, env-configurable, and production-ready

---

## Quick Start

### 1. Prerequisites

- Node.js 18+ and Yarn
- Access to a running Plex Media Server

### 2. Get your Plex Token

- Log in to your Plex Web app.
- Open browser dev tools, go to **Network** tab.
- Reload the page and look for any API request.
- Find the `X-Plex-Token=...` in the request URL or headers.
- Copy your Plex token.

More details: https://support.plex.tv/articles/204059436-finding-an-authentication-token-x-plex-token/

### 3. Configure Environment

Copy `.env.sample` to `.env` and fill in your details:

```bash
cp .env.sample .env
# Edit .env with your Plex server info
```

### 4. Install & Start

```bash
yarn install
yarn dev
```
- API runs on [http://localhost:5000](http://localhost:5000)
- Web runs on [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
root/
  api/        # Express + TypeScript backend (Plex proxy)
  web/        # Next.js + Tailwind frontend (Netflix UI)
  .env.sample # Example env vars
  README.md
```

- API endpoints: `/api/sections`, `/api/sections/:key/items`, `/api/items/:ratingKey`, `/api/items/:ratingKey/stream`
- Frontend auto-detects movies/shows and streams video via `<video>` player.

---

## Customization

- Adjust theme (colors, fonts) in `web/tailwind.config.js` and `web/styles/globals.css`
- Fallback poster: `web/public/fallback.jpg`
- Change API URL via `NEXT_PUBLIC_API_URL` in `.env`

---

## License

MIT

---

## Roadmap / Next steps

- Authentication (login/signup)
- User profiles
- Personalized Watch list
- Continue watching / Resume playback
- Ratings & reviews
- Admin dashboard
- Multi-user support
- Improved search & filtering
- Mobile/responsive enhancements
- Subtitles & audio tracks
- Integration with additional media servers