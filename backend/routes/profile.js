const express = require('express');
const router = express.Router();
const db = require('../db/database');

router.get('/', (req, res) => {
  const profile = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  res.json(profile || null);
});

router.put('/', (req, res) => {
  const { race_goal, race_name, plan_start_date, plan_level, weekly_goal_km } = req.body;
  const existing = db.prepare('SELECT id FROM profile WHERE id = 1').get();

  if (existing) {
    db.prepare(`
      UPDATE profile SET
        race_goal = ?,
        race_name = ?,
        plan_start_date = ?,
        plan_level = ?,
        weekly_goal_km = ?
      WHERE id = 1
    `).run(race_goal, race_name, plan_start_date, plan_level, weekly_goal_km ?? 0);
  } else {
    db.prepare(`
      INSERT INTO profile (id, race_goal, race_name, plan_start_date, plan_level, weekly_goal_km)
      VALUES (1, ?, ?, ?, ?, ?)
    `).run(race_goal, race_name, plan_start_date, plan_level, weekly_goal_km ?? 0);
  }

  res.json(db.prepare('SELECT * FROM profile WHERE id = 1').get());
});

module.exports = router;
