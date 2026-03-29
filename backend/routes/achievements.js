const express = require('express');
const router = express.Router();
const db = require('../db/database');

const DEFINITIONS = [
  // Streak
  { key: 'logging_streak_3',  title: 'Hat Trick',         description: '3-day running streak',              hint: 'Log a run on 3 consecutive days. Any rest day resets the streak back to zero.',                                       icon: '✅' },
  { key: 'logging_streak_7',  title: 'Week of Miles',     description: '7-day running streak',              hint: 'Run every single day for a full week without a rest day. Takes real commitment.',                                     icon: '🔥' },
  { key: 'logging_streak_14', title: 'Unstoppable',       description: '14-day running streak',             hint: 'Two solid weeks of consecutive running — no days off allowed. Impressive dedication.',                                 icon: '⚡' },
  { key: 'logging_streak_30', title: 'Iron Legs',         description: '30-day running streak',             hint: 'A full month of daily running. Elite-level consistency that most runners never achieve.',                             icon: '💪' },
  // Lifetime distance
  { key: 'distance_100',      title: 'Century Club',      description: '100 km total distance',             hint: 'Accumulate 100 km of running distance across all your logged runs combined.',                                          icon: '🏅' },
  { key: 'distance_250',      title: 'Quarter Thousand',  description: '250 km total distance',             hint: 'Reach 250 km total — roughly the equivalent of running 6 half marathons.',                                            icon: '🌟' },
  { key: 'distance_500',      title: 'Half Thousand',     description: '500 km total distance',             hint: 'Log 500 km in total across all your runs — that\'s about 12 marathons worth of mileage.',                             icon: '🏆' },
  { key: 'distance_1000',     title: 'Four Figures',      description: '1,000 km total distance',           hint: 'Reach 1,000 km of total mileage. You\'ve covered the length of Britain and back!',                                    icon: '🦅' },
  { key: 'distance_2000',     title: 'Two Thousand Club', description: '2,000 km total distance',           hint: 'An extraordinary 2,000 km total. You could have run from London to Moscow.',                                          icon: '🌍' },
  // Long run milestones
  { key: 'longest_10k',       title: '10K Done',          description: 'Ran 10 km in a single run',         hint: 'Complete a single continuous run of 10 km or more. Distance is based on Strava activity data.',                        icon: '🎯' },
  { key: 'longest_half',      title: 'Half Marathon',     description: 'Ran 21.1 km in a single run',       hint: 'Cover the full half marathon distance (21.1 km or more) in one run. A serious long-run achievement.',                  icon: '🥈' },
  { key: 'longest_marathon',  title: 'Marathon Finisher', description: 'Ran 42.2 km in a single run',       hint: 'Run 42.2 km or more in a single effort — the full marathon distance. The ultimate endurance achievement.',            icon: '🥇' },
  // Plan
  { key: 'week_complete',     title: 'Week Warrior',      description: 'Completed a full training week',    hint: 'Finish every planned session in a training plan week without missing a single run.',                                   icon: '📅' },
  { key: 'plan_halfway',      title: 'Half Way There',    description: '50% of training plan done',         hint: 'Complete at least half of all sessions in your current training plan. Keep pushing!',                                  icon: '📍' },
  { key: 'plan_complete',     title: 'Race Ready',        description: 'Completed the full training plan',  hint: 'Tick off every single session in a training plan. You\'re fully prepared for race day!',                             icon: '🎖️' },
  // Pace
  { key: 'sub6_pace',         title: 'Sub-6 Pace',        description: 'Averaged faster than 6:00/km',     hint: 'Log a run where your average pace is faster than 6 minutes per kilometre. Run must be at least 1 km.',               icon: '💨' },
  { key: 'sub5_pace',         title: 'Sub-5 Pace',        description: 'Averaged faster than 5:00/km',     hint: 'Average faster than 5 min/km across a whole run. That\'s a seriously quick pace — sub-20 minute 5K territory.',      icon: '🚀' },
];

function award(key) {
  const def = DEFINITIONS.find(d => d.key === key);
  if (!def) return;
  const existing = db.prepare('SELECT id FROM achievements WHERE achievement_key = ?').get(key);
  if (existing) return;
  db.prepare(`
    INSERT OR IGNORE INTO achievements (achievement_key, earned_at, title, description, icon)
    VALUES (?, datetime('now'), ?, ?, ?)
  `).run(key, def.title, def.description, def.icon);
}

function checkAll() {
  // Total distance
  const totalKm = db.prepare('SELECT COALESCE(SUM(distance_km), 0) as total FROM run_log').get().total;
  if (totalKm >= 100)  award('distance_100');
  if (totalKm >= 250)  award('distance_250');
  if (totalKm >= 500)  award('distance_500');
  if (totalKm >= 1000) award('distance_1000');
  if (totalKm >= 2000) award('distance_2000');

  // Longest single run
  const longestKm = db.prepare('SELECT COALESCE(MAX(distance_km), 0) as m FROM run_log').get().m;
  if (longestKm >= 10)   award('longest_10k');
  if (longestKm >= 21.1) award('longest_half');
  if (longestKm >= 42.2) award('longest_marathon');

  // Best pace
  const bestPace = db.prepare(
    'SELECT MIN(duration_min / NULLIF(distance_km, 0)) as p FROM run_log WHERE distance_km >= 1'
  ).get().p;
  if (bestPace && bestPace < 6) award('sub6_pace');
  if (bestPace && bestPace < 5) award('sub5_pace');

  // Run streak
  let runStreak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const rl = db.prepare('SELECT COUNT(*) as c FROM run_log WHERE date = ?').get(ds).c;
    if (rl > 0) runStreak++;
    else break;
  }
  if (runStreak >= 3) award('logging_streak_3');
  if (runStreak >= 7) award('logging_streak_7');
  if (runStreak >= 14) award('logging_streak_14');
  if (runStreak >= 30) award('logging_streak_30');

  // Week warrior - any week where all sessions completed
  const weeks = db.prepare(`
    SELECT week_number, COUNT(*) as total, SUM(completed) as done
    FROM training_sessions GROUP BY week_number
  `).all();
  const anyWeekComplete = weeks.some(w => w.total > 0 && w.total === w.done);
  if (anyWeekComplete) award('week_complete');

  // Plan halfway / complete
  const totalSessions = db.prepare('SELECT COUNT(*) as cnt FROM training_sessions').get().cnt;
  const doneSessions = db.prepare('SELECT COUNT(*) as cnt FROM training_sessions WHERE completed = 1').get().cnt;
  if (totalSessions > 0) {
    if (doneSessions >= Math.ceil(totalSessions / 2)) award('plan_halfway');
    if (doneSessions === totalSessions) award('plan_complete');
  }
}

router.get('/', (req, res) => {
  checkAll();
  const earned = db.prepare('SELECT * FROM achievements ORDER BY earned_at DESC').all()
    .map(a => ({ ...a, hint: DEFINITIONS.find(d => d.key === a.achievement_key)?.hint }));
  const allKeys = earned.map(a => a.achievement_key);
  const locked = DEFINITIONS.filter(d => !allKeys.includes(d.key));
  res.json({ earned, locked });
});

router.post('/check', (req, res) => {
  checkAll();
  res.json({ success: true });
});

module.exports = router;
