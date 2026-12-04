# 🌍 Earth Pulse

**Environmental telemetry, conservation guidance, and a personal carbon tracker — made easier to explore.**

Earth Pulse brings together live air-quality and weather readings, conservation tips, environmental articles, and a locally saved carbon footprint tracker.

## Highlights

- **Live environmental pulse:** Explore air quality and weather across sentinel stations or use your current location.
- **Article discovery:** Search dispatches, filter by topic, read in-app, and share stories.
- **Carbon tracker:** Estimate an annual footprint, record everyday actions, and share a progress card.
- **Conservation tips:** Find practical actions and track completed tips.
- **Installable and offline-friendly:** Use the progressive web app and receive article alerts when supported.
- **Quick navigation:** Press `1`–`4` to jump between sections, or press `?` for the shortcut guide. Keyboard shortcuts are paused while typing.

## Run locally

Requirements: Node.js 20+ (or a compatible Bun installation).

```bash
npm install
npm run dev
```

Open the local URL printed by the server. To create and serve a production build:

```bash
npm run build
npm start
```

## Configuration

Copy `.env.example` to `.env` to configure optional web-push keys. Without persistent VAPID keys, the server generates temporary keys at startup; push subscriptions will not remain valid across restarts. Environmental telemetry and articles use upstream services, so those live features require network access.

## Privacy notes

Carbon tracker entries and profile settings are stored in the browser's local storage. Location is requested only when you choose **Use My Location** and is used to request the corresponding environmental readings.

## Feedback

Please open a GitHub issue with a bug report or feature suggestion.
