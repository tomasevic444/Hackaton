# Community Day Copilot

Your AI-powered guide for Community Day. Find the best sessions and people to meet.

## Local development

```bash
# Install all dependencies
npm run install:all

# Run client and server together
npm run dev
```

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:4000

## Production build and start

```bash
# Install dependencies (if not done)
npm run install:all

# Build the frontend
npm run build

# Start the server (serves API + static frontend)
npm run start
```

The server uses `process.env.PORT` or 4000. After building, the server serves the React app from `client/dist` and handles React Router client-side routes.

## Deploy to Render

1. Create a new **Web Service**
2. Connect your repository
3. Configure:
   - **Build Command**: `npm run install:all && npm run build`
   - **Start Command**: `npm run start`
   - **Environment**: Add `NODE_ENV=production` (optional; Render sets this by default)
4. Deploy

Render will set `PORT` automatically. The app runs as a single service (API + frontend).

## Demo credentials

For development and demo, use these attendee accounts (email / private access code):

| Email | Access code |
|-------|-------------|
| alex@communityday.demo | PULSE-4821 |
| maria@communityday.demo | NOVA-7514 |
| ivan@communityday.demo | SYNC-3308 |
| sophie@communityday.demo | FUSION-6192 |
| david@communityday.demo | CORE-2847 |

Access codes are stored as SHA-256 hashes only. Plain codes appear here for testing only.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 4000). Render sets this automatically. |

## Project structure

```
community-day-copilot/
├── client/          # React + Vite frontend
├── server/          # Express + SQLite backend
├── package.json     # Root scripts
└── README.md
```
