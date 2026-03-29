const express = require('express');
const router = express.Router();
const axios = require('axios');

let eventsCache = null;
let eventsCacheTime = 0;
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

router.get('/', async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const limit = Math.min(parseInt(req.query.limit) || 10, 20);

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: 'lat and lng are required' });
  }

  try {
    if (!eventsCache || Date.now() - eventsCacheTime > CACHE_TTL) {
      const { data } = await axios.get('https://images.parkrun.com/events.json', {
        timeout: 10000,
        headers: { 'User-Agent': 'RunTracker/1.0' },
      });
      // seriesid 1 = Saturday 5K parkruns
      eventsCache = data.events.features.filter(f => f.properties.seriesid === 1);
      eventsCacheTime = Date.now();
    }

    const nearby = eventsCache
      .map(f => ({
        name: f.properties.EventLongName,
        shortName: f.properties.EventShortName,
        eventname: f.properties.eventname,
        countrycode: f.properties.countrycode,
        lat: f.geometry.coordinates[1],
        lng: f.geometry.coordinates[0],
        distanceKm: haversine(lat, lng, f.geometry.coordinates[1], f.geometry.coordinates[0]),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);

    res.json(nearby);
  } catch (err) {
    console.error('Parkrun fetch error:', err.message);
    res.status(502).json({ error: 'Failed to fetch parkrun data' });
  }
});

module.exports = router;
