const express = require('express');
const router = express.Router();
const axios = require('axios');
const db = require('../db/database');

const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
const STRAVA_API = 'https://www.strava.com/api/v3';
const REDIRECT_URI = 'http://localhost:3001/api/strava/callback';

function getAuth() {
  return db.prepare('SELECT * FROM strava_auth WHERE id = 1').get();
}

async function getValidToken() {
  const auth = getAuth();
  if (!auth?.refresh_token) throw new Error('Strava not connected');

  // Refresh if expired (with 60s buffer)
  if (!auth.access_token || Date.now() / 1000 > auth.expires_at - 60) {
    const { data } = await axios.post(STRAVA_TOKEN_URL, {
      client_id: auth.client_id,
      client_secret: auth.client_secret,
      refresh_token: auth.refresh_token,
      grant_type: 'refresh_token',
    });
    db.prepare(`
      UPDATE strava_auth SET
        access_token = ?,
        refresh_token = ?,
        expires_at = ?
      WHERE id = 1
    `).run(data.access_token, data.refresh_token, data.expires_at);
    return data.access_token;
  }

  return auth.access_token;
}

// GET /api/strava/status
router.get('/status', (req, res) => {
  const auth = getAuth();
  if (!auth || !auth.refresh_token) {
    return res.json({ connected: false });
  }
  res.json({
    connected: true,
    athlete_name: auth.athlete_name,
    last_sync_at: auth.last_sync_at,
  });
});

// GET /api/strava/auth-url — build the Strava OAuth URL
router.get('/auth-url', (req, res) => {
  const { client_id, client_secret } = req.query;
  if (!client_id || !client_secret) {
    return res.status(400).json({ error: 'client_id and client_secret are required' });
  }

  // Persist credentials before redirecting so callback can use them
  const existing = getAuth();
  if (existing) {
    db.prepare('UPDATE strava_auth SET client_id = ?, client_secret = ? WHERE id = 1')
      .run(client_id, client_secret);
  } else {
    db.prepare('INSERT INTO strava_auth (id, client_id, client_secret) VALUES (1, ?, ?)')
      .run(client_id, client_secret);
  }

  const url = `https://www.strava.com/oauth/authorize?client_id=${client_id}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=activity:read_all`;
  res.json({ url });
});

// GET /api/strava/callback — Strava redirects here after user authorises
router.get('/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error || !code) {
    return res.redirect('http://localhost:5173/strava-callback?error=access_denied');
  }

  try {
    const auth = getAuth();
    if (!auth) throw new Error('No credentials stored');

    const { data } = await axios.post(STRAVA_TOKEN_URL, {
      client_id: auth.client_id,
      client_secret: auth.client_secret,
      code,
      grant_type: 'authorization_code',
    });

    db.prepare(`
      UPDATE strava_auth SET
        access_token = ?,
        refresh_token = ?,
        expires_at = ?,
        athlete_id = ?,
        athlete_name = ?
      WHERE id = 1
    `).run(
      data.access_token,
      data.refresh_token,
      data.expires_at,
      data.athlete?.id,
      `${data.athlete?.firstname ?? ''} ${data.athlete?.lastname ?? ''}`.trim(),
    );

    res.redirect('http://localhost:5173/strava-callback?success=1');
  } catch (err) {
    console.error('Strava callback error:', err.message);
    res.redirect('http://localhost:5173/strava-callback?error=token_exchange_failed');
  }
});

// POST /api/strava/sync — fetch new runs and import them
router.post('/sync', async (req, res) => {
  try {
    const token = await getValidToken();
    const auth = getAuth();

    // Only fetch activities since last sync (or last 5 years on first sync)
    const after = auth.last_sync_at
      ? auth.last_sync_at
      : Math.floor(Date.now() / 1000) - 5 * 365 * 24 * 60 * 60;

    // Paginate through all activities since `after`
    let page = 1;
    let allActivities = [];
    while (true) {
      const { data: batch } = await axios.get(`${STRAVA_API}/athlete/activities`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { per_page: 100, after, page },
      });
      if (!batch.length) break;
      allActivities = allActivities.concat(batch);
      if (batch.length < 100) break; // last page
      page++;
    }

    const RUN_TYPES  = new Set(['Run', 'VirtualRun', 'TrailRun']);
    const WALK_TYPES = new Set(['Walk', 'Hike']);
    const runs = allActivities.filter(a => {
      const t = a.sport_type || a.type;
      return RUN_TYPES.has(t) || WALK_TYPES.has(t);
    });

    let imported = 0;
    let skipped = 0;

    for (const run of runs) {
      // Skip if already imported
      const exists = db.prepare('SELECT id FROM run_log WHERE strava_activity_id = ?')
        .get(String(run.id));
      if (exists) { skipped++; continue; }

      const date = run.start_date_local.split('T')[0];
      const distance_km = parseFloat((run.distance / 1000).toFixed(2));
      const duration_min = parseFloat((run.moving_time / 60).toFixed(1));
      const points = 10 + Math.floor(distance_km * 2);
      const activityType = WALK_TYPES.has(run.sport_type || run.type) ? 'walk' : 'run';

      const result = db.prepare(`
        INSERT INTO run_log
          (date, distance_km, duration_min, effort, notes, points_earned, strava_activity_id, source,
           avg_heart_rate, max_heart_rate, avg_cadence, elevation_gain, suffer_score, strava_name, activity_type)
        VALUES (?, ?, ?, NULL, ?, ?, ?, 'strava', ?, ?, ?, ?, ?, ?, ?)
      `).run(
        date, distance_km, duration_min,
        run.name || 'Strava run', points, String(run.id),
        run.average_heartrate ?? null,
        run.max_heartrate ?? null,
        run.average_cadence ? parseFloat((run.average_cadence * 2).toFixed(0)) : null, // convert to spm
        run.total_elevation_gain ?? null,
        run.suffer_score ?? null,
        run.name ?? null,
        activityType,
      );

      // Auto-match to the closest incomplete training session on this date
      const session = db.prepare(`
        SELECT id FROM training_sessions
        WHERE session_date = ? AND completed = 0
        ORDER BY ABS(target_distance_km - ?) ASC
        LIMIT 1
      `).get(date, distance_km);

      if (session) {
        db.prepare('UPDATE training_sessions SET completed = 1, run_log_id = ? WHERE id = ?')
          .run(result.lastInsertRowid, session.id);
        db.prepare('UPDATE run_log SET plan_session_id = ? WHERE id = ?')
          .run(session.id, result.lastInsertRowid);
      }

      imported++;
    }

    // Update last sync timestamp
    db.prepare('UPDATE strava_auth SET last_sync_at = ? WHERE id = 1')
      .run(Math.floor(Date.now() / 1000));

    // Backfill missing metadata for activities synced before these columns existed
    const needsBackfill = db.prepare(`
      SELECT id, strava_activity_id FROM run_log
      WHERE strava_activity_id IS NOT NULL
        AND strava_name IS NULL AND avg_heart_rate IS NULL AND elevation_gain IS NULL
    `).all();

    let backfilled = 0;
    for (const row of needsBackfill) {
      try {
        const { data: activity } = await axios.get(`${STRAVA_API}/activities/${row.strava_activity_id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        db.prepare(`
          UPDATE run_log SET
            strava_name    = ?,
            avg_heart_rate = ?,
            max_heart_rate = ?,
            elevation_gain = ?,
            suffer_score   = ?
          WHERE id = ?
        `).run(
          activity.name ?? null,
          activity.average_heartrate ?? null,
          activity.max_heartrate ?? null,
          activity.total_elevation_gain ?? null,
          activity.suffer_score ?? null,
          row.id,
        );
        backfilled++;
      } catch (e) {
        console.warn(`Backfill activity ${row.strava_activity_id}: ${e.message}`);
      }
    }

    res.json({ imported, skipped, total: runs.length, backfilled });
  } catch (err) {
    console.error('Strava sync error:', err.message);
    const status = err.message === 'Strava not connected' ? 400 : 502;
    res.status(status).json({ error: err.message });
  }
});

// GET /api/strava/activity/:activityId/splits — fetch + cache per-km splits
router.get('/activity/:activityId/splits', async (req, res) => {
  try {
    // Check if already cached
    const run = db.prepare('SELECT id, splits_json FROM run_log WHERE strava_activity_id = ?')
      .get(req.params.activityId);

    if (run?.splits_json) {
      return res.json(JSON.parse(run.splits_json));
    }

    const token = await getValidToken();
    const { data } = await axios.get(`${STRAVA_API}/activities/${req.params.activityId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const splits = (data.splits_metric || []).map(s => ({
      km: s.split,
      distance_m: s.distance,
      elapsed_sec: s.elapsed_time,
      moving_sec: s.moving_time,
      pace_min_per_km: s.moving_time > 0 ? parseFloat(((s.elapsed_time / 60) / (s.distance / 1000)).toFixed(2)) : null,
      avg_heart_rate: s.average_heartrate ?? null,
      elevation_diff: s.elevation_difference ?? null,
    }));

    // Cache in run_log
    if (run) {
      db.prepare('UPDATE run_log SET splits_json = ? WHERE id = ?')
        .run(JSON.stringify(splits), run.id);
    }

    res.json(splits);
  } catch (err) {
    console.error('Splits fetch error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// GET /api/strava/activity/:activityId/route — fetch + cache encoded polyline
router.get('/activity/:activityId/route', async (req, res) => {
  try {
    const run = db.prepare('SELECT id, route_polyline FROM run_log WHERE strava_activity_id = ?')
      .get(req.params.activityId);

    if (run?.route_polyline) {
      return res.json({ polyline: run.route_polyline });
    }

    const token = await getValidToken();
    const { data } = await axios.get(`${STRAVA_API}/activities/${req.params.activityId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const polyline = data.map?.summary_polyline || null;

    if (run && polyline) {
      db.prepare('UPDATE run_log SET route_polyline = ? WHERE id = ?').run(polyline, run.id);
    }

    res.json({ polyline });
  } catch (err) {
    console.error('Route fetch error:', err.message);
    res.status(502).json({ error: err.message });
  }
});

// DELETE /api/strava/disconnect
router.delete('/disconnect', (req, res) => {
  db.prepare('DELETE FROM strava_auth WHERE id = 1').run();
  res.json({ success: true });
});

module.exports = router;
