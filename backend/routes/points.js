const express = require('express');
const router = express.Router();
const db = require('../db/database');

function getDateRange(type) {
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  if (type === 'today') return { from: todayStr, to: todayStr };

  if (type === 'week') {
    const dayOfWeek = today.getDay() === 0 ? 7 : today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek - 1));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return { from: monday.toISOString().split('T')[0], to: sunday.toISOString().split('T')[0] };
  }

  return { from: '2000-01-01', to: todayStr };
}

function computePoints(from, to) {
  const runPts = db.prepare(
    'SELECT COALESCE(SUM(points_earned), 0) as total FROM run_log WHERE date BETWEEN ? AND ?'
  ).get(from, to).total;

  return { runs: runPts, total: runPts };
}

function updateDailySummary(date) {
  const runPts = db.prepare('SELECT COALESCE(SUM(points_earned), 0) as total FROM run_log WHERE date = ?').get(date).total;

  db.prepare(`
    INSERT INTO daily_summary (date, run_points)
    VALUES (?, ?)
    ON CONFLICT(date) DO UPDATE SET run_points = excluded.run_points
  `).run(date, runPts);
}

function getRunStreak() {
  const today = new Date();
  let streak = 0;

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    const runLogged = db.prepare('SELECT COUNT(*) as cnt FROM run_log WHERE date = ?').get(dateStr).cnt;
    if (runLogged > 0) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

router.get('/summary', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  updateDailySummary(today);

  const { from: wFrom, to: wTo } = getDateRange('week');
  const { from: aFrom, to: aTo } = getDateRange('all');

  const todayPts = computePoints(today, today);
  const weekPts = computePoints(wFrom, wTo);
  const allPts = computePoints(aFrom, aTo);

  const runStreak = getRunStreak();

  const weekSessions = db.prepare(
    'SELECT COUNT(*) as total, SUM(completed) as done FROM training_sessions WHERE session_date BETWEEN ? AND ?'
  ).get(wFrom, wTo);

  res.json({
    today: todayPts,
    week: weekPts,
    all_time: allPts,
    streaks: {
      run: runStreak,
    },
    week_runs: {
      total: weekSessions.total || 0,
      completed: weekSessions.done || 0,
    },
  });
});

router.get('/history', (req, res) => {
  const rows = db.prepare(`
    SELECT date, run_points as total_points, run_points
    FROM daily_summary
    ORDER BY date DESC
    LIMIT 30
  `).all();
  res.json(rows);
});

module.exports = { router, updateDailySummary };
