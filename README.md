# KOP Discord Bot Dashboard

A self-hosted Discord bot and web management console built with React, Vite, Express, and `discord.js`.

## Environment Variables

Copy `.env.example` to `.env` for local development, or configure these variables directly in your host's Secrets / Environment Variables panel (and in your GitHub repository secrets if deploying via CI/CD). Never commit real tokens to Git.

| Variable | Required | Description |
| --- | --- | --- |
| `DISCORD_BOT_TOKEN` | Yes | Bot token from the Discord Developer Portal (`Bot` tab). |
| `APP_URL` | Optional | Public URL of your deployed instance (used for `/api/keepalive` pings). |
| `KEEPALIVE_URLS` | Optional | Comma-separated extra URLs to ping every 2 minutes. |
| `DISCORD_CLIENT_ID` | Optional | Override the OAuth client ID used in invite links when the bot is offline. |
| `DISCORD_LOG_CHANNEL_ID` | Optional | Channel ID for audit logs and member join/leave logs. |
| `DISCORD_HONEYPOT_CHANNEL_ID` | Optional | Channel ID monitored by the honeypot anti-spam trap. |
| `DISCORD_VERIFIED_ROLE_ID` | Optional | Role ID granted after passing verification. |
| `DISCORD_AUTO_ROLE_ID` | Optional | Role ID automatically assigned to new members. |
| `DISCORD_VERIFY_CHANNEL_ID` | Optional | Default channel ID for the verification embed. |
| `DISCORD_HELP_CHANNEL_ID` | Optional | Default channel ID for the help/ticket embed. |
| `DISCORD_WELCOME_CHANNEL_ID` | Optional | Default channel ID for welcome messages. |
| `DISCORD_PRODUCTION_CHANNEL_ID` | Optional | Default channel ID for production team recruitment. |
| `YOUTUBE_CHANNEL_HANDLE` | Optional | YouTube handle to watch (e.g. `@yourchannel`). |
| `YOUTUBE_ANNOUNCE_CHANNEL_ID` | Optional | Discord channel ID for YouTube upload announcements. |
| `GEMINI_API_KEY` | Optional | Only needed if you enable AI features. |

## Scripts

```bash
npm install
npm run dev         # Start dev server (Express + Vite on port 3000)
npm run build       # Build client and server bundle
npm run build:pages # Build static frontend with relative paths for GitHub Pages
npm start           # Run production build
```

## GitHub Pages

GitHub Pages only serves static files, so the live Discord bot and `/api/*` endpoints must still run on Render.

- **Static page (no build step or workflow file needed):** In GitHub → **Settings → Pages**, set **Source** to **Deploy from a branch**, pick `main` and folder `/docs` (serves `docs/index.html`).

