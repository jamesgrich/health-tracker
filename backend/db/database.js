const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'data', 'health.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY DEFAULT 1,
    race_goal TEXT,
    race_name TEXT,
    plan_start_date TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS run_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    distance_km REAL NOT NULL,
    duration_min REAL NOT NULL,
    effort INTEGER,
    notes TEXT,
    plan_session_id INTEGER,
    points_earned INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS training_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    week_number INTEGER NOT NULL,
    day_of_week INTEGER NOT NULL,
    session_date TEXT NOT NULL,
    session_type TEXT NOT NULL,
    target_distance_km REAL NOT NULL,
    completed INTEGER DEFAULT 0,
    run_log_id INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    achievement_key TEXT UNIQUE NOT NULL,
    earned_at TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    icon TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS daily_summary (
    date TEXT PRIMARY KEY,
    run_points INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS strava_auth (
    id INTEGER PRIMARY KEY DEFAULT 1,
    client_id TEXT NOT NULL,
    client_secret TEXT NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    expires_at INTEGER,
    athlete_id INTEGER,
    athlete_name TEXT,
    last_sync_at INTEGER
  );
`);

// Migrations for existing databases
try { db.exec('ALTER TABLE run_log ADD COLUMN strava_activity_id TEXT'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN source TEXT DEFAULT \'manual\''); } catch (_) {}
try { db.exec("ALTER TABLE profile ADD COLUMN plan_level TEXT DEFAULT 'beginner'"); } catch (_) {}
try { db.exec('ALTER TABLE training_sessions ADD COLUMN description TEXT'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN avg_heart_rate REAL'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN max_heart_rate REAL'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN avg_cadence REAL'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN elevation_gain REAL'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN suffer_score INTEGER'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN splits_json TEXT'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN strava_name TEXT'); } catch (_) {}
try { db.exec('ALTER TABLE races ADD COLUMN elevation_gain INTEGER'); } catch (_) {}

// New migrations for 10-feature update
try { db.exec("ALTER TABLE profile ADD COLUMN weekly_goal_km REAL DEFAULT 0"); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN shoe_id INTEGER REFERENCES shoes(id)'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN route_polyline TEXT'); } catch (_) {}
try { db.exec('ALTER TABLE run_log ADD COLUMN gear_id TEXT'); } catch (_) {}
try { db.exec("ALTER TABLE run_log ADD COLUMN activity_type TEXT DEFAULT 'run'"); } catch (_) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS shoes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    brand TEXT,
    max_km REAL DEFAULT 800,
    retired INTEGER DEFAULT 0,
    notes TEXT,
    strava_gear_id TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS races (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    date TEXT NOT NULL,
    location TEXT,
    distance TEXT,
    url TEXT,
    notes TEXT,
    source TEXT DEFAULT 'manual',
    external_id TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

module.exports = db;
