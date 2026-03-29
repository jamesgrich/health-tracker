# Running Health Tracker

A full-stack personal running and training tracker with deep Strava integration. Built as a self-hosted alternative to premium training platforms.

## Features

- **Strava Sync** — automatically imports all runs with full metrics (HR, cadence, elevation, pace zones, splits)
- **Training Plans** — 8 plans from 5K to marathon, with plan suggestion based on current fitness
- **Fitness Trends** — CTL, ATL, and TSB (form) metrics displayed on a live chart
- **Run Insights Dashboard** — 9 draggable, resizable widgets including fitness trend, weekly volume, pace distribution, and more
- **Deep Run Analytics** — per-run breakdown of pace zones, HR zones, splits table, and interactive route map (Leaflet)
- **Personal Bests** — automatically tracked across all distances
- **Race Calendar** — log upcoming and completed races
- **Parkrun Tracker** — dedicated parkrun history and stats
- **Shoe Rotation** — CRUD shoe management with per-run assignment and mileage tracking
- **Achievements** — points system with unlockable badges
- **Training Compliance** — visual dots showing planned vs completed sessions
- **Dark Mode** — persisted to localStorage

## Stack

**Backend**
- Node.js + Express
- SQLite via `better-sqlite3`
- Strava OAuth2 API

**Frontend**
- React + Vite
- Material UI (teal/orange theme)
- Leaflet — route maps
- Recharts — data visualisation

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Set up Strava API
- Create an app at [strava.com/settings/api](https://strava.com/settings/api)
- Set the authorisation callback domain to `localhost`
- Add your `client_id` and `client_secret` via the Profile page in the app

### 3. Run
```bash
npm run dev
```

- Frontend: [http://localhost:5173/running-tracker/](http://localhost:5173/running-tracker/)
- Backend API: [http://localhost:3001](http://localhost:3001)

## Database

SQLite database is created automatically at `backend/data/health.db` on first run. The `.gitignore` excludes this file so your personal data is never committed.
