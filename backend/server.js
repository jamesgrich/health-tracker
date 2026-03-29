const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.use('/api/profile', require('./routes/profile'));
app.use('/api/runs', require('./routes/runs'));
app.use('/api/plan', require('./routes/plan'));
app.use('/api/points', require('./routes/points').router);
app.use('/api/achievements', require('./routes/achievements'));
app.use('/api/strava', require('./routes/strava'));
app.use('/api/races', require('./routes/races'));
app.use('/api/news', require('./routes/news'));
app.use('/api/parkruns', require('./routes/parkruns'));
app.use('/api/shoes', require('./routes/shoes'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Health Tracker API running on http://localhost:${PORT}`);
});
