const express = require('express');
const router = express.Router();
const db = require('../db/database');

// GET /api/shoes — list all shoes with total km from run_log
router.get('/', (req, res) => {
  const shoes = db.prepare('SELECT * FROM shoes ORDER BY retired ASC, created_at DESC').all();
  const result = shoes.map(shoe => {
    const row = db.prepare('SELECT ROUND(SUM(distance_km), 2) AS total_km, COUNT(*) AS run_count FROM run_log WHERE shoe_id = ?').get(shoe.id);
    return { ...shoe, total_km: row?.total_km ?? 0, run_count: row?.run_count ?? 0 };
  });
  res.json(result);
});

// POST /api/shoes — create a shoe
router.post('/', (req, res) => {
  const { name, brand, max_km, notes, strava_gear_id } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const result = db.prepare(`
    INSERT INTO shoes (name, brand, max_km, notes, strava_gear_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, brand || null, max_km || 800, notes || null, strava_gear_id || null);
  const shoe = db.prepare('SELECT * FROM shoes WHERE id = ?').get(result.lastInsertRowid);
  res.json({ ...shoe, total_km: 0, run_count: 0 });
});

// PUT /api/shoes/:id — update a shoe
router.put('/:id', (req, res) => {
  const { name, brand, max_km, retired, notes, strava_gear_id } = req.body;
  db.prepare(`
    UPDATE shoes SET name = ?, brand = ?, max_km = ?, retired = ?, notes = ?, strava_gear_id = ?
    WHERE id = ?
  `).run(
    name, brand || null, max_km || 800,
    retired ? 1 : 0, notes || null, strava_gear_id || null,
    req.params.id
  );
  const shoe = db.prepare('SELECT * FROM shoes WHERE id = ?').get(req.params.id);
  const row = db.prepare('SELECT ROUND(SUM(distance_km), 2) AS total_km, COUNT(*) AS run_count FROM run_log WHERE shoe_id = ?').get(req.params.id);
  res.json({ ...shoe, total_km: row?.total_km ?? 0, run_count: row?.run_count ?? 0 });
});

// DELETE /api/shoes/:id — delete and unassign from runs
router.delete('/:id', (req, res) => {
  db.prepare('UPDATE run_log SET shoe_id = NULL WHERE shoe_id = ?').run(req.params.id);
  db.prepare('DELETE FROM shoes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
