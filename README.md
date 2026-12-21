# Daylog PWA

A zero-dependency, offline-ready **Progressive Web App** for tracking daily activities, focus sessions, streaks, and weekly balance.

## Structure
- `index.html` — Responsive shell with mobile bottom tab bar, floating `+` action button, bottom-sheet modal, and safe-area padding
- `styles.css` — Standalone Light & Dark design system (follows system theme + manual toggle)
- `app.js` — Activity tracker logic, timestamp-backed focus timer, install prompt handler, shortcut routing, and `localStorage` persistence
- `manifest.webmanifest` — Web App Manifest with standalone display, maskable icon, and home-screen shortcuts (`Log Activity`, `Start Focus Timer`, `Weekly Insights`)
- `sw.js` — Cache-first offline Service Worker
- `icons/` — High-resolution app icons (`192px`, `512px`, `maskable 512px`, `apple-touch-icon 180px`, and vector `icon.svg`)

## Run Locally
Serve this folder over `http://localhost` (Service Workers require `localhost` or HTTPS):

```bash
cd daylog-pwa
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Install on Your Phone
1. Host this folder on any static HTTPS host (GitHub Pages, Netlify, Cloudflare Pages, Firebase Hosting, etc.).
2. **Android (Chrome)**: Open the link and tap **Install app** (or menu → *Add to Home screen*).
3. **iPhone / iPad (Safari)**: Open the link, tap **Share** → **Add to Home Screen**.

Once installed, Daylog opens full-screen without browser bars and works offline. Your activity logs are stored locally on the device (use **Goals & Data → Export JSON / CSV** to back up or move data between devices).
