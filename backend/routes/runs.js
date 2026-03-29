const express = require('express');
const router = express.Router();
const db = require('../db/database');

function calcRunPoints(distance_km, isPlanned) {
  const base = isPlanned ? 20 : 10;
  const distanceBonus = Math.floor(distance_km * 2);
  return base + distanceBonus;
}

router.get('/log', (req, res) => {
  const { date, week } = req.query;
  if (week === 'true') {
    const today = new Date();
    const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek - 1));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const from = monday.toISOString().split('T')[0];
    const to = sunday.toISOString().split('T')[0];
    const rows = db.prepare('SELECT * FROM run_log WHERE date BETWEEN ? AND ? ORDER BY date ASC').all(from, to);
    return res.json(rows);
  }
  const logDate = date || new Date().toISOString().split('T')[0];
  const rows = db.prepare('SELECT * FROM run_log WHERE date = ? ORDER BY created_at ASC').all(logDate);
  res.json(rows);
});

router.post('/log', (req, res) => {
  const { date, distance_km, duration_min, effort, notes, plan_session_id } = req.body;
  const logDate = date || new Date().toISOString().split('T')[0];
  const points = calcRunPoints(distance_km, !!plan_session_id);

  const result = db.prepare(`
    INSERT INTO run_log (date, distance_km, duration_min, effort, notes, plan_session_id, points_earned)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(logDate, distance_km, duration_min, effort || null, notes || null, plan_session_id || null, points);

  if (plan_session_id) {
    db.prepare('UPDATE training_sessions SET completed = 1, run_log_id = ? WHERE id = ?')
      .run(result.lastInsertRowid, plan_session_id);
  }

  const entry = db.prepare('SELECT * FROM run_log WHERE id = ?').get(result.lastInsertRowid);
  res.json(entry);
});

router.delete('/log/:id', (req, res) => {
  const run = db.prepare('SELECT * FROM run_log WHERE id = ?').get(req.params.id);
  if (run?.plan_session_id) {
    db.prepare('UPDATE training_sessions SET completed = 0, run_log_id = NULL WHERE id = ?')
      .run(run.plan_session_id);
  }
  db.prepare('DELETE FROM run_log WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// GET /runs/recent — last 15 runs with rich data
router.get('/recent', (req, res) => {
  const rows = db.prepare(`
    SELECT id, date, distance_km, duration_min, effort, notes, strava_activity_id, strava_name,
      avg_heart_rate, elevation_gain,
      ROUND(duration_min / NULLIF(distance_km, 0), 2) AS pace_min_per_km
    FROM run_log ORDER BY date DESC, created_at DESC LIMIT 15
  `).all();
  res.json(rows);
});

router.get('/stats', (req, res) => {
  // Period filter for personal bests: 'week' = Mon this week, 'year' = Jan 1 this year, 'all'
  const period = req.query.period || 'all';
  // Monday of current ISO week: subtract (dow+6)%7 days (0=Sun→6, 1=Mon→0, etc.)
  const weekClause  = "AND date >= date('now', '-' || cast((strftime('%w', 'now') + 6) % 7 as integer) || ' days')";
  const yearClause  = "AND date >= date(strftime('%Y', 'now') || '-01-01')";
  const periodClause = period === 'week' ? weekClause : period === 'year' ? yearClause : '';

  // Monday of the current ISO week (reused for week chart + this_week stats)
  const todayJs = new Date();
  const todayDow = todayJs.getDay() === 0 ? 7 : todayJs.getDay();
  const mondayJs = new Date(todayJs);
  mondayJs.setDate(todayJs.getDate() - (todayDow - 1));
  const weekStart = mondayJs.toISOString().split('T')[0];

  // Chart data — granularity and date range vary by period
  const chartSelect = `
    ROUND(SUM(distance_km), 2)      AS distance_km,
    COUNT(*)                        AS run_count,
    ROUND(SUM(duration_min), 1)     AS total_min,
    ROUND(
      SUM(CASE WHEN distance_km > 0 THEN duration_min / distance_km ELSE NULL END)
      / NULLIF(COUNT(CASE WHEN distance_km > 0 THEN 1 END), 0)
    , 2)                            AS avg_pace_min_per_km,
    ROUND(AVG(CASE WHEN avg_heart_rate > 0 THEN avg_heart_rate ELSE NULL END), 0) AS avg_hr,
    ROUND(SUM(COALESCE(elevation_gain, 0)), 0) AS total_elevation
  `;

  let weekly;
  if (period === 'week') {
    // Daily breakdown Mon→today, label = 'Mon', 'Tue', etc.
    weekly = db.prepare(`
      SELECT date AS week_key, strftime('%a', date) AS label, ${chartSelect}
      FROM run_log WHERE date >= ? GROUP BY date ORDER BY date ASC
    `).all(weekStart);
  } else if (period === 'year') {
    // Weekly from Jan 1 this year, label = 'MM-DD'
    weekly = db.prepare(`
      SELECT strftime('%Y-W%W', date) AS week_key, substr(MIN(date), 6) AS label, ${chartSelect}
      FROM run_log WHERE date >= date(strftime('%Y', 'now') || '-01-01')
      GROUP BY week_key ORDER BY week_key ASC
    `).all();
  } else {
    // All time: grouped by month, label = 'YYYY-MM' (formatted in frontend)
    weekly = db.prepare(`
      SELECT strftime('%Y-%m', date) AS week_key, substr(MIN(date), 1, 7) AS label, ${chartSelect}
      FROM run_log
      GROUP BY week_key ORDER BY week_key ASC
    `).all();
  }

  // Heatmap — last 365 days, one row per day that had a run
  const heatmap = db.prepare(`
    SELECT date, ROUND(SUM(distance_km), 2) AS distance_km
    FROM run_log
    WHERE date >= date('now', '-365 days')
    GROUP BY date
    ORDER BY date ASC
  `).all();

  // Personal bests / totals (filtered by period)
  const totals = db.prepare(`
    SELECT
      COUNT(*)                                         AS total_runs,
      ROUND(SUM(distance_km), 2)                       AS total_distance_km,
      ROUND(SUM(duration_min), 1)                      AS total_min,
      ROUND(MAX(distance_km), 2)                       AS longest_run_km,
      ROUND(
        MIN(CASE WHEN distance_km >= 1 THEN duration_min / distance_km END)
      , 2)                                             AS best_pace_min_per_km
    FROM run_log WHERE 1=1 ${periodClause}
  `).get();

  // Average weekly km (filtered by period)
  const avgWeekly = db.prepare(`
    SELECT ROUND(AVG(weekly_km), 2) AS avg_weekly_km FROM (
      SELECT strftime('%Y-W%W', date) AS wk, SUM(distance_km) AS weekly_km
      FROM run_log WHERE 1=1 ${periodClause} GROUP BY wk
    )
  `).get();

  // Current week stats (Mon–today), split by activity type
  const thisWeek = db.prepare(`
    SELECT
      ROUND(SUM(distance_km), 2) AS distance_km,
      ROUND(SUM(CASE WHEN activity_type = 'walk' THEN distance_km ELSE 0 END), 2) AS walk_km,
      ROUND(SUM(CASE WHEN activity_type != 'walk' THEN distance_km ELSE 0 END), 2) AS run_km,
      COUNT(*) AS run_count,
      SUM(CASE WHEN activity_type = 'walk' THEN 1 ELSE 0 END) AS walk_count
    FROM run_log WHERE date >= ?
  `).get(weekStart);

  // Run streak — consecutive days ending today
  let run_streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const c = db.prepare('SELECT COUNT(*) AS c FROM run_log WHERE date = ?').get(ds).c;
    if (c > 0) run_streak++;
    else break;
  }

  // Longest ever streak
  const allRunDates = db.prepare('SELECT DISTINCT date FROM run_log ORDER BY date ASC').all().map(r => r.date);
  let longest_streak = 0, cur = 0, prevDate = null;
  for (const ds of allRunDates) {
    if (prevDate) {
      const diff = (new Date(ds) - new Date(prevDate)) / 86400000;
      if (diff === 1) { cur++; } else { cur = 1; }
    } else { cur = 1; }
    if (cur > longest_streak) longest_streak = cur;
    prevDate = ds;
  }

  res.json({
    weekly,
    heatmap,
    personal_bests: {
      ...totals,
      avg_weekly_km: avgWeekly?.avg_weekly_km ?? 0,
    },
    this_week: {
      distance_km: thisWeek?.distance_km ?? 0,
      run_count: thisWeek?.run_count ?? 0,
    },
    run_streak,
    longest_streak,
    period,
  });
});

// GET /runs/pbs — personal bests per standard distance
router.get('/pbs', (req, res) => {
  const brackets = [
    { label: '5K',          min: 4.8,  max: 5.2  },
    { label: '10K',         min: 9.5,  max: 10.5 },
    { label: 'Half Marathon', min: 20.5, max: 21.7 },
    { label: 'Marathon',    min: 41.5, max: 42.9 },
  ];

  const results = brackets.map(b => {
    const row = db.prepare(`
      SELECT id, date, distance_km, duration_min, strava_name,
        ROUND(duration_min / NULLIF(distance_km, 0), 3) AS pace_min_per_km
      FROM run_log
      WHERE distance_km BETWEEN ? AND ?
      ORDER BY duration_min / NULLIF(distance_km, 0) ASC
      LIMIT 1
    `).get(b.min, b.max);
    return { ...b, pb: row || null };
  });

  const allTime = db.prepare(`
    SELECT
      id AS fastest_id, date AS fastest_date,
      ROUND(MIN(duration_min / NULLIF(distance_km, 0)), 3) AS fastest_pace,
      distance_km AS fastest_dist
    FROM run_log WHERE distance_km >= 1
  `).get();

  const longest = db.prepare(`
    SELECT id, date, distance_km, duration_min
    FROM run_log ORDER BY distance_km DESC LIMIT 1
  `).get();

  const mostElevation = db.prepare(`
    SELECT id, date, distance_km, elevation_gain
    FROM run_log WHERE elevation_gain IS NOT NULL
    ORDER BY elevation_gain DESC LIMIT 1
  `).get();

  res.json({ distances: results, all_time: { fastest_pace: allTime, longest, most_elevation: mostElevation } });
});

// GET /runs/fitness — CTL/ATL/TSB training load (last 90 days)
router.get('/fitness', (req, res) => {
  const allRuns = db.prepare('SELECT date, distance_km, suffer_score, effort FROM run_log ORDER BY date ASC').all();

  // Build a daily load map
  const loadByDay = {};
  for (const r of allRuns) {
    const load = r.suffer_score
      ? r.suffer_score
      : r.distance_km * (r.effort || 5) * 10;
    loadByDay[r.date] = (loadByDay[r.date] || 0) + load;
  }

  // Walk through last 90 days computing EMA
  const kATL = 2 / 8;   // 7-day
  const kCTL = 2 / 43;  // 42-day

  let atl = 0, ctl = 0;
  // Prime with all data before 90-day window
  const today = new Date();
  const windowStart = new Date(today);
  windowStart.setDate(today.getDate() - 89);

  // First, run through all history up to windowStart to warm up ATL/CTL
  const sortedDates = Object.keys(loadByDay).sort();
  for (const d of sortedDates) {
    if (d >= windowStart.toISOString().split('T')[0]) break;
    const load = loadByDay[d] || 0;
    atl = atl + kATL * (load - atl);
    ctl = ctl + kCTL * (load - ctl);
  }

  const output = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const load = loadByDay[ds] || 0;
    atl = atl + kATL * (load - atl);
    ctl = ctl + kCTL * (load - ctl);
    output.push({
      date: ds,
      atl: Math.round(atl * 10) / 10,
      ctl: Math.round(ctl * 10) / 10,
      tsb: Math.round((ctl - atl) * 10) / 10,
      load: Math.round(load),
    });
  }

  res.json(output);
});

// GET /runs/heatmap — last 53 weeks daily data
router.get('/heatmap', (req, res) => {
  const rows = db.prepare(`
    SELECT date, ROUND(SUM(distance_km), 2) AS distance_km, COUNT(*) AS run_count
    FROM run_log
    WHERE date >= date('now', '-371 days')
    GROUP BY date ORDER BY date ASC
  `).all();
  res.json(rows);
});

// GET /runs/:id — full run detail with comparison data
router.get('/:id', (req, res) => {
  const run = db.prepare('SELECT * FROM run_log WHERE id = ?').get(req.params.id);
  if (!run) return res.status(404).json({ error: 'Not found' });

  const pace = run.distance_km > 0 ? run.duration_min / run.distance_km : null;

  // Similar runs: within ±25% distance, excluding this run
  const lo = run.distance_km * 0.75;
  const hi = run.distance_km * 1.25;
  const similar = db.prepare(`
    SELECT id, date, distance_km, duration_min, avg_heart_rate, elevation_gain,
      ROUND(duration_min / NULLIF(distance_km, 0), 3) AS pace_min_per_km
    FROM run_log
    WHERE distance_km BETWEEN ? AND ? AND id != ?
    ORDER BY date ASC
  `).all(lo, hi, run.id);

  // Pace rank among similar runs (lower = faster)
  const allPaces = similar
    .map(r => r.pace_min_per_km)
    .filter(p => p > 0)
    .concat(pace ? [pace] : [])
    .sort((a, b) => a - b);
  const rank = pace ? allPaces.indexOf(pace) + 1 : null;

  // Personal bests
  const pb = db.prepare(`
    SELECT
      MIN(CASE WHEN distance_km >= 1 THEN ROUND(duration_min / distance_km, 3) END) AS best_pace,
      MAX(distance_km) AS longest_km,
      COUNT(*) AS total_runs,
      ROUND(AVG(duration_min / NULLIF(distance_km, 0)), 3) AS avg_pace
    FROM run_log WHERE distance_km > 0
  `).get();

  // HR zones (Karvonen estimate; zones 1-5 based on % of max HR)
  let hrZones = null;
  if (run.avg_heart_rate && run.max_heart_rate) {
    hrZones = {
      avg: run.avg_heart_rate,
      max: run.max_heart_rate,
      zone: run.avg_heart_rate < run.max_heart_rate * 0.6 ? 1
          : run.avg_heart_rate < run.max_heart_rate * 0.7 ? 2
          : run.avg_heart_rate < run.max_heart_rate * 0.8 ? 3
          : run.avg_heart_rate < run.max_heart_rate * 0.9 ? 4 : 5,
    };
  }

  // Related training session
  const session = run.plan_session_id
    ? db.prepare('SELECT * FROM training_sessions WHERE id = ?').get(run.plan_session_id)
    : null;

  res.json({
    run,
    pace_min_per_km: pace,
    similar_runs: similar,
    rank_among_similar: rank,
    total_similar: allPaces.length,
    personal_bests: pb,
    hr_zones: hrZones,
    training_session: session,
    splits: run.splits_json ? JSON.parse(run.splits_json) : null,
  });
});

// PUT /runs/:id/shoe — assign a shoe to a run
router.put('/:id/shoe', (req, res) => {
  const { shoe_id } = req.body;
  db.prepare('UPDATE run_log SET shoe_id = ? WHERE id = ?').run(shoe_id || null, req.params.id);
  res.json({ success: true });
});

module.exports = router;
