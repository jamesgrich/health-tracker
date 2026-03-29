const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Parse TRT date strings like "1st Mar 26" → "2026-03-01"
const MONTHS = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
function parseTRTDate(str) {
  if (!str) return null;
  const match = str.trim().match(/(\d+)\w*\s+(\w+)\s+(\d+)/);
  if (!match) return null;
  const day = parseInt(match[1]);
  const month = MONTHS[match[2]];
  const year = 2000 + parseInt(match[3]);
  if (month === undefined || isNaN(day) || isNaN(year)) return null;
  const d = new Date(year, month, day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// GET /api/races — upcoming races (today and future)
router.get('/', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const rows = db.prepare(
    `SELECT * FROM races WHERE date >= ? ORDER BY date ASC`
  ).all(today);
  res.json(rows);
});

// GET /api/races/all — all races including past
router.get('/all', (req, res) => {
  const rows = db.prepare(`SELECT * FROM races ORDER BY date ASC`).all();
  res.json(rows);
});

// POST /api/races — add a race
router.post('/', (req, res) => {
  const { name, date, location, distance, url, notes, source, external_id, elevation_gain } = req.body;
  if (!name || !date) return res.status(400).json({ error: 'name and date are required' });
  const stmt = db.prepare(
    `INSERT INTO races (name, date, location, distance, url, notes, source, external_id, elevation_gain)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const result = stmt.run(name, date, location || null, distance || null, url || null,
    notes || null, source || 'manual', external_id || null, elevation_gain || null);
  res.json({ id: result.lastInsertRowid, name, date });
});

// POST /api/races/bulk — add multiple races at once (for TRT import)
router.post('/bulk', (req, res) => {
  const { races } = req.body;
  if (!Array.isArray(races) || races.length === 0) {
    return res.status(400).json({ error: 'races array required' });
  }
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO races (name, date, location, distance, url, source, external_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const insertMany = db.transaction((items) => {
    let imported = 0;
    for (const r of items) {
      const result = stmt.run(r.name, r.date, r.location || null, r.distance || null,
        r.url || null, 'total_race_timing', r.external_id || null);
      if (result.changes > 0) imported++;
    }
    return imported;
  });
  const imported = insertMany(races);
  res.json({ imported, total: races.length });
});

// PUT /api/races/:id — update a race
router.put('/:id', (req, res) => {
  const { name, date, location, distance, url, notes, elevation_gain } = req.body;
  if (!name || !date) return res.status(400).json({ error: 'name and date are required' });
  db.prepare(
    `UPDATE races SET name=?, date=?, location=?, distance=?, url=?, notes=?, elevation_gain=? WHERE id=?`
  ).run(name, date, location || null, distance || null, url || null, notes || null, elevation_gain || null, req.params.id);
  res.json({ ok: true });
});

// DELETE /api/races/:id — delete a race
router.delete('/:id', (req, res) => {
  db.prepare(`DELETE FROM races WHERE id=?`).run(req.params.id);
  res.json({ ok: true });
});

// GET /api/races/import/total-race — scrape TRT and return list (does NOT save)
router.get('/import/total-race', async (req, res) => {
  let cheerio;
  try {
    cheerio = require('cheerio');
  } catch (_) {
    return res.status(500).json({ error: 'cheerio not installed' });
  }

  try {
    const response = await fetch('https://www.totalracetiming.co.uk/race', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HealthTracker/1.0)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = await response.text();
    const $ = cheerio.load(html);

    const races = [];
    // Find the events table — TRT uses a standard table with race rows
    $('table tr').each((_, row) => {
      const cells = $(row).find('td');
      if (cells.length < 3) return;

      const name = $(cells[0]).text().trim();
      const rawDate = $(cells[2]).text().trim();
      const location = $(cells[3]).text().trim();
      const linkEl = $(row).find('a[href*="/race/"]');
      const href = linkEl.attr('href') || '';
      const externalId = href.match(/\/race\/(\d+)/)?.[1] || null;
      const url = href ? `https://www.totalracetiming.co.uk${href}` : null;

      if (!name || !rawDate) return;
      const date = parseTRTDate(rawDate);
      if (!date) return;

      // Only return future races
      const today = new Date().toISOString().slice(0, 10);
      if (date < today) return;

      races.push({ name, date, location, url, external_id: externalId, source: 'total_race_timing' });
    });

    res.json({ races });
  } catch (e) {
    res.status(502).json({ error: `Failed to fetch Total Race Timing: ${e.message}` });
  }
});

module.exports = router;
