import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveGridLayout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import {
  Box, Card, CardContent, Typography, CircularProgress, Chip,
  Button, Stack, Avatar, Tooltip, IconButton, Switch,
  Popover, Divider,
} from '@mui/material';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import TimerIcon from '@mui/icons-material/Timer';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SpeedIcon from '@mui/icons-material/Speed';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import FlagIcon from '@mui/icons-material/Flag';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip as ReTooltip, ResponsiveContainer, ReferenceLine, Area, AreaChart,
} from 'recharts';
import { runs as runsApi, races as racesApi, plan as planApi, fitness as fitnessApi } from '../api';


const STORAGE_KEY = 'ht-insights-v9';

const WIDGET_DEFS = [
  { id: 'personal_bests',  title: 'Personal Bests',    icon: '🏅', description: 'Key stats & records' },
  { id: 'recent_runs',     title: 'Recent Runs',       icon: '🏃', description: 'Latest runs with detail links' },
  { id: 'weekly_distance', title: 'Weekly Distance',   icon: '📊', description: 'Distance run each week' },
  { id: 'elevation_trend', title: 'Elevation',         icon: '⛰️', description: 'Weekly elevation gain' },
  { id: 'hr_trend',        title: 'Heart Rate Trend',  icon: '❤️', description: 'Avg heart rate per week' },
  { id: 'races',           title: 'Race Calendar',     icon: '🏁', description: 'Upcoming races with weather' },
  { id: 'suggested_run',   title: 'Next Run',          icon: '🎯', description: 'AI-suggested next session' },
  { id: 'heatmap',         title: 'Run Calendar',      icon: '📅', description: 'Activity heatmap' },
  { id: 'fitness_trend',  title: 'Training Load',     icon: '📈', description: 'CTL / ATL / Form trend' },
];

const DEFAULT_LAYOUTS = {
  lg: [
    { i: 'personal_bests',  x: 0, y: 0,  w: 12, h: 3,  minW: 6,  minH: 2 },
    { i: 'recent_runs',     x: 0, y: 3,  w: 4,  h: 7,  minW: 3,  minH: 4 },
    { i: 'weekly_distance', x: 4, y: 3,  w: 8,  h: 7,  minW: 4,  minH: 4 },
    { i: 'elevation_trend', x: 0, y: 10, w: 6,  h: 5,  minW: 3,  minH: 4 },
    { i: 'hr_trend',        x: 6, y: 10, w: 6,  h: 5,  minW: 3,  minH: 4 },
    { i: 'races',           x: 0, y: 15, w: 5,  h: 9,  minW: 3,  minH: 5 },
    { i: 'suggested_run',   x: 5, y: 15, w: 7,  h: 9,  minW: 3,  minH: 4 },
    { i: 'heatmap',         x: 0, y: 24, w: 12, h: 5,  minW: 6,  minH: 3 },
    { i: 'fitness_trend',  x: 0, y: 29, w: 12, h: 6,  minW: 6,  minH: 4 },
  ],
  md: [
    { i: 'personal_bests',  x: 0, y: 0,  w: 10, h: 3,  minW: 4,  minH: 2 },
    { i: 'recent_runs',     x: 0, y: 3,  w: 4,  h: 7,  minW: 3,  minH: 4 },
    { i: 'weekly_distance', x: 4, y: 3,  w: 6,  h: 7,  minW: 4,  minH: 4 },
    { i: 'elevation_trend', x: 0, y: 10, w: 5,  h: 5,  minW: 3,  minH: 4 },
    { i: 'hr_trend',        x: 5, y: 10, w: 5,  h: 5,  minW: 3,  minH: 4 },
    { i: 'races',           x: 0, y: 15, w: 5,  h: 9,  minW: 3,  minH: 5 },
    { i: 'suggested_run',   x: 5, y: 15, w: 5,  h: 9,  minW: 3,  minH: 4 },
    { i: 'heatmap',         x: 0, y: 24, w: 10, h: 5,  minW: 6,  minH: 3 },
    { i: 'fitness_trend',  x: 0, y: 29, w: 10, h: 6,  minW: 6,  minH: 4 },
  ],
  sm: [
    { i: 'personal_bests',  x: 0, y: 0,  w: 6, h: 4,  minW: 4,  minH: 2 },
    { i: 'recent_runs',     x: 0, y: 4,  w: 6, h: 7,  minW: 3,  minH: 4 },
    { i: 'weekly_distance', x: 0, y: 11, w: 6, h: 5,  minW: 4,  minH: 4 },
    { i: 'elevation_trend', x: 0, y: 16, w: 6, h: 5,  minW: 3,  minH: 4 },
    { i: 'hr_trend',        x: 0, y: 21, w: 6, h: 5,  minW: 3,  minH: 4 },
    { i: 'races',           x: 0, y: 26, w: 6, h: 9,  minW: 3,  minH: 5 },
    { i: 'suggested_run',   x: 0, y: 35, w: 6, h: 7,  minW: 3,  minH: 4 },
    { i: 'heatmap',         x: 0, y: 42, w: 6, h: 5,  minW: 6,  minH: 3 },
    { i: 'fitness_trend',  x: 0, y: 47, w: 6, h: 6,  minW: 6,  minH: 4 },
  ],
};

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function saveToDisk(layouts, hidden) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ layouts, hidden: [...hidden] }));
}

function formatPace(minPerKm) {
  if (!minPerKm || !isFinite(minPerKm) || minPerKm <= 0) return '--:--';
  const min = Math.floor(minPerKm);
  const sec = Math.round((minPerKm - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

function formatDuration(totalMin) {
  if (!totalMin) return '0h 0m';
  const h = Math.floor(totalMin / 60);
  const m = Math.round(totalMin % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatMonthKey(key) {
  if (!key || !key.includes('-')) return key;
  const [year, month] = key.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[parseInt(month, 10) - 1]} '${year.slice(2)}`;
}

// ─── Widget: Personal Bests ───────────────────────────────────────────────────
const PERIOD_NO_RUNS = {
  week: { title: 'No runs this week', sub: "Get out there — the week's not over!" },
  year: { title: 'No runs this year yet', sub: 'Time to lace up!' },
  all:  { title: 'No runs logged yet', sub: 'Sync Strava or log your first run to get started.' },
};

function PersonalBests({ data, period }) {
  if (!data) return null;
  if (data.total_runs === 0) {
    const msg = PERIOD_NO_RUNS[period] || PERIOD_NO_RUNS.all;
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', gap: 1, py: 2 }}>
        <DirectionsRunIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }} color="text.secondary">{msg.title}</Typography>
        <Typography variant="caption" color="text.secondary">{msg.sub}</Typography>
      </Box>
    );
  }
  const stats = [
    { label: 'Total Runs',     value: data.total_runs ?? 0,                              unit: '',     icon: <DirectionsRunIcon />, color: '#00897B' },
    { label: 'Total Distance', value: `${(data.total_distance_km ?? 0).toFixed(1)}`,     unit: 'km',   icon: <EmojiEventsIcon />,   color: '#7E57C2' },
    { label: 'Total Time',     value: formatDuration(data.total_min),                    unit: '',     icon: <TimerIcon />,         color: '#F4511E' },
    { label: 'Longest Run',    value: `${(data.longest_run_km ?? 0).toFixed(2)}`,        unit: 'km',   icon: <EmojiEventsIcon />,   color: '#FB8C00' },
    { label: 'Best Pace',      value: formatPace(data.best_pace_min_per_km),             unit: '/km',  icon: <SpeedIcon />,         color: '#E91E63' },
    { label: 'Avg / Week',     value: `${(data.avg_weekly_km ?? 0).toFixed(1)}`,         unit: 'km',   icon: <TrendingUpIcon />,    color: '#1E88E5' },
  ];

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 1.5, p: 0.5 }}>
      {stats.map(s => (
        <Box key={s.label} sx={{ p: 2, borderRadius: 3, bgcolor: `${s.color}0F`,
          border: `1px solid ${s.color}25`, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Avatar sx={{ width: 28, height: 28, bgcolor: `${s.color}20`, color: s.color, mb: 0.5 }}>
            {React.cloneElement(s.icon, { sx: { fontSize: 16 } })}
          </Avatar>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, color: s.color, lineHeight: 1 }}>
              {s.value}
            </Typography>
            {s.unit && <Typography variant="caption" sx={{ color: s.color, fontWeight: 600 }}>{s.unit}</Typography>}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>{s.label}</Typography>
        </Box>
      ))}
    </Box>
  );
}

// ─── Widget: Weekly Distance ──────────────────────────────────────────────────
function WeeklyDistanceChart({ data, period }) {
  if (!data?.length) return <EmptyState label={`No runs ${period === 'week' ? 'this week' : period === 'year' ? 'this year' : 'logged yet'}`} />;

  const avg = data.reduce((s, w) => s + w.distance_km, 0) / data.length;
  const isDaily   = period === 'week';
  const isMonthly = period === 'all';

  const chipLabel = isDaily
    ? `Total ${data.reduce((s,w) => s+w.distance_km,0).toFixed(1)} km`
    : isMonthly ? `Avg ${avg.toFixed(1)} km/mo`
    : `Avg ${avg.toFixed(1)} km/wk`;

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 0.5 }}>
        <Chip label={chipLabel} size="small"
          sx={{ bgcolor: '#00897B18', color: 'primary.main', fontWeight: 600 }} />
      </Box>
      <Box sx={{ flex: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#637381' }}
              tickFormatter={isMonthly ? formatMonthKey : undefined}
              interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 11, fill: '#637381' }} unit="km" />
            <ReTooltip
              formatter={(v, _, p) => [`${v} km (${p.payload.run_count} run${p.payload.run_count !== 1 ? 's' : ''})`, 'Distance']}
              labelFormatter={l => isDaily ? l : isMonthly ? formatMonthKey(l) : `Week of ${l}`}
              contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 13 }}
            />
            {!isDaily && <ReferenceLine y={avg} stroke="#00897B" strokeDasharray="6 3" strokeOpacity={0.6} />}
            <Bar dataKey="distance_km" fill="#00897B" radius={[6, 6, 0, 0]} fillOpacity={0.85} />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}

// ─── Widget: Pace Trend ───────────────────────────────────────────────────────
function PaceTrendChart({ data, period }) {
  const paceData = (data || []).filter(w => w.avg_pace_min_per_km > 0);
  if (!paceData.length) return <EmptyState label={`No pace data ${period === 'week' ? 'this week' : period === 'year' ? 'this year' : 'yet'}`} />;
  const isDaily   = period === 'week';
  const isMonthly = period === 'all';

  const formatted = paceData.map(w => ({
    label: w.label,
    pace: parseFloat(w.avg_pace_min_per_km?.toFixed(2)),
    paceStr: formatPace(w.avg_pace_min_per_km),
  }));

  const paces = formatted.map(d => d.pace).filter(Boolean);
  const minPace = Math.min(...paces);
  const maxPace = Math.max(...paces);
  const domainPad = (maxPace - minPace) * 0.15 || 0.5;

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 0.5 }}>
        <Chip label="Lower = faster" size="small" variant="outlined"
          sx={{ fontSize: 11, color: 'text.secondary', borderColor: '#E8ECF0' }} />
      </Box>
      <Box sx={{ flex: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formatted} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="paceGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F4511E" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#F4511E" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#637381' }}
              tickFormatter={isMonthly ? formatMonthKey : undefined}
              interval="preserveStartEnd" />
            <YAxis
              domain={[minPace - domainPad, maxPace + domainPad]}
              tickFormatter={v => formatPace(v)}
              tick={{ fontSize: 11, fill: '#637381' }}
              reversed
            />
            <ReTooltip
              formatter={(_, __, p) => [p.payload.paceStr + ' /km', 'Avg Pace']}
              labelFormatter={l => isDaily ? l : isMonthly ? formatMonthKey(l) : `Week of ${l}`}
              contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 13 }}
            />
            <Area type="monotone" dataKey="pace" stroke="#F4511E" strokeWidth={2.5}
              fill="url(#paceGrad)" dot={{ fill: '#F4511E', r: 4 }} activeDot={{ r: 6 }} />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}

// ─── Widget: Elevation Trend ──────────────────────────────────────────────────
function ElevationTrendChart({ data, period }) {
  const elevData = (data || []).filter(w => w.total_elevation > 0);
  if (!elevData.length) return <EmptyState label={`No elevation data ${period === 'week' ? 'this week' : period === 'year' ? 'this year' : 'yet'} · Strava GPS required`} />;
  const isDaily   = period === 'week';
  const isMonthly = period === 'all';

  const formatted = elevData.map(w => ({ label: w.label, elevation: w.total_elevation }));
  const avg = formatted.reduce((s, w) => s + w.elevation, 0) / formatted.length;
  const total = formatted.reduce((s, w) => s + w.elevation, 0);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 0.5 }}>
        <Chip label={isDaily ? `Total ${Math.round(total)} m` : isMonthly ? `Avg ${Math.round(avg)} m/mo` : `Avg ${Math.round(avg)} m/wk`} size="small"
          sx={{ bgcolor: '#7E57C218', color: '#7E57C2', fontWeight: 600 }} />
      </Box>
      <Box sx={{ flex: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={formatted} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#637381' }}
              tickFormatter={isMonthly ? formatMonthKey : undefined}
              interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 11, fill: '#637381' }} unit="m" />
            <ReTooltip
              formatter={v => [`${v} m`, 'Elevation']}
              labelFormatter={l => isDaily ? l : isMonthly ? formatMonthKey(l) : `Week of ${l}`}
              contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 13 }}
            />
            {!isDaily && <ReferenceLine y={avg} stroke="#7E57C2" strokeDasharray="6 3" strokeOpacity={0.6} />}
            <Bar dataKey="elevation" fill="#7E57C2" radius={[6, 6, 0, 0]} fillOpacity={0.8} />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}

// ─── Widget: Heart Rate Trend ─────────────────────────────────────────────────
function HRTrendChart({ data, period }) {
  const hrData = (data || []).filter(w => w.avg_hr > 0);
  if (!hrData.length) return <EmptyState label={`No heart rate data ${period === 'week' ? 'this week' : period === 'year' ? 'this year' : 'yet'} · HR monitor required`} />;
  const isDaily   = period === 'week';
  const isMonthly = period === 'all';

  const formatted = hrData.map(w => ({ label: w.label, hr: w.avg_hr }));
  const avg = Math.round(formatted.reduce((s, w) => s + w.hr, 0) / formatted.length);
  const hrs = formatted.map(d => d.hr);
  const pad = (Math.max(...hrs) - Math.min(...hrs)) * 0.15 || 5;

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 0.5 }}>
        <Chip label={`Avg ${avg} bpm`} size="small"
          sx={{ bgcolor: '#E5393518', color: '#E53935', fontWeight: 600 }} />
      </Box>
      <Box sx={{ flex: 1 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formatted} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="hrGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#E53935" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#E53935" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#637381' }}
              tickFormatter={isMonthly ? formatMonthKey : undefined}
              interval="preserveStartEnd" />
            <YAxis domain={[Math.min(...hrs) - pad, Math.max(...hrs) + pad]} tick={{ fontSize: 11, fill: '#637381' }} unit="bpm" />
            <ReTooltip
              formatter={v => [`${v} bpm`, 'Avg HR']}
              labelFormatter={l => isDaily ? l : isMonthly ? formatMonthKey(l) : `Week of ${l}`}
              contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 13 }}
            />
            {!isDaily && <ReferenceLine y={avg} stroke="#E53935" strokeDasharray="6 3" strokeOpacity={0.6} />}
            <Area type="monotone" dataKey="hr" stroke="#E53935" strokeWidth={2.5}
              fill="url(#hrGrad)" dot={{ fill: '#E53935', r: 4 }} activeDot={{ r: 6 }} />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}

// ─── Widget: Race Calendar ────────────────────────────────────────────────────
const RACE_DIST_COLORS = {
  '5K': '#00897B', '10K': '#FB8C00', 'Half Marathon': '#7E57C2',
  'Marathon': '#E53935', 'Other': '#607D8B',
};

function getDifficultyInfo(elevationGain) {
  if (!elevationGain || elevationGain <= 0) return null;
  if (elevationGain < 100) return { label: 'Flat', color: '#4CAF50' };
  if (elevationGain < 250) return { label: 'Rolling', color: '#8BC34A' };
  if (elevationGain < 500) return { label: 'Hilly', color: '#FF9800' };
  return { label: 'Very Hilly', color: '#F44336' };
}

function getWeatherInfo(code) {
  if (code === null || code === undefined) return null;
  if (code <= 1) return { icon: '☀️', label: 'Sunny' };
  if (code <= 2) return { icon: '⛅', label: 'Partly Cloudy' };
  if (code === 3) return { icon: '☁️', label: 'Overcast' };
  if (code <= 49) return { icon: '🌫️', label: 'Foggy' };
  if (code <= 67) return { icon: '🌧️', label: 'Rainy' };
  if (code <= 77) return { icon: '❄️', label: 'Snow' };
  if (code <= 82) return { icon: '🌦️', label: 'Showers' };
  return { icon: '⛈️', label: 'Storms' };
}

function RaceCalendarWidget({ data }) {
  const [weather, setWeather] = useState({});

  useEffect(() => {
    if (!data?.length) return;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    data.forEach(async race => {
      const raceDate = new Date(race.date + 'T00:00:00');
      const days = Math.round((raceDate - today) / 86400000);
      if (days < 0 || days > 14 || !race.location) return;
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(race.location)}&count=1&format=json`
        );
        const geo = await geoRes.json();
        if (!geo.results?.[0]) return;
        const { latitude, longitude } = geo.results[0];
        const wxRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weathercode&timezone=auto&start_date=${race.date}&end_date=${race.date}`
        );
        const wx = await wxRes.json();
        if (!wx.daily) return;
        setWeather(prev => ({
          ...prev,
          [race.id]: {
            tempMin: Math.round(wx.daily.temperature_2m_min[0]),
            tempMax: Math.round(wx.daily.temperature_2m_max[0]),
            precip: wx.daily.precipitation_probability_max[0],
            code: wx.daily.weathercode[0],
          },
        }));
      } catch (_) {}
    });
  }, [data]);

  if (!data) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <CircularProgress size={24} />
    </Box>
  );

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = data.filter(r => new Date(r.date + 'T00:00:00') >= today);

  if (!upcoming.length) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', gap: 1, opacity: 0.5 }}>
        <FlagIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
          No upcoming races.<br />Go to Race Calendar to add some.
        </Typography>
      </Box>
    );
  }

  return (
    <Stack spacing={1.5} sx={{ height: '100%', overflow: 'auto' }}>
      {upcoming.map(race => {
        const raceDate = new Date(race.date + 'T00:00:00');
        const days = Math.round((raceDate - today) / 86400000);
        const isToday = days === 0;
        const isSoon = days > 0 && days <= 14;
        const color = RACE_DIST_COLORS[race.distance] || RACE_DIST_COLORS['Other'];
        const wx = weather[race.id];
        const wxInfo = wx ? getWeatherInfo(wx.code) : null;
        const difficulty = getDifficultyInfo(race.elevation_gain);

        return (
          <Box key={race.id} sx={{
            p: 1.5, borderRadius: 2, border: '1px solid',
            borderColor: isToday ? 'error.main' : isSoon ? '#FF980050' : 'divider',
            bgcolor: isToday ? '#FFF5F5' : isSoon ? '#FFFDE7' : 'transparent',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, flex: 1, mr: 1, lineHeight: 1.3 }}>
                {race.name}
              </Typography>
              <Chip
                label={isToday ? '🏁 TODAY' : days === 1 ? 'Tomorrow' : `${days}d`}
                size="small"
                sx={{
                  fontWeight: 700, fontSize: 11, height: 20, flexShrink: 0,
                  bgcolor: isToday ? '#E53935' : isSoon ? '#FF9800' : `${color}18`,
                  color: (isToday || isSoon) ? '#fff' : color,
                }}
              />
            </Box>

            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
              {raceDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              {race.location ? ` · 📍 ${race.location}` : ''}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
              {race.distance && (
                <Chip label={race.distance} size="small"
                  sx={{ bgcolor: `${color}18`, color, fontWeight: 700, fontSize: 10, height: 20 }} />
              )}
              {difficulty && (
                <Chip
                  label={`⛰️ ${difficulty.label} · ${race.elevation_gain}m`}
                  size="small"
                  sx={{ bgcolor: `${difficulty.color}18`, color: difficulty.color, fontWeight: 600, fontSize: 10, height: 20 }}
                />
              )}
              {wxInfo && (
                <Chip
                  label={`${wxInfo.icon} ${wx.tempMin}–${wx.tempMax}°C${wx.precip > 30 ? ` · ${wx.precip}% rain` : ''}`}
                  size="small"
                  sx={{ bgcolor: 'rgba(0,0,0,0.04)', fontSize: 10, height: 20 }}
                />
              )}
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
}

// ─── Widget: Suggested Next Run ───────────────────────────────────────────────
const SESSION_COLORS_SU = { easy: '#4DB6AC', tempo: '#FB8C00', long: '#7E57C2', race: '#E53935', interval: '#E91E63' };
const SESSION_BG_SU     = { easy: '#E0F2F1', tempo: '#FFF3E0', long: '#EDE7F6', race: '#FFEBEE', interval: '#FCE4EC' };
const SESSION_LABELS_SU = { easy: 'Easy Run', tempo: 'Tempo Run', long: 'Long Run', race: 'Race Day', interval: 'Intervals' };
const SESSION_TIPS_SU   = {
  easy:     "Keep it conversational — you should be able to chat the whole way.",
  tempo:    "Comfortably hard. You can speak a few words, not whole sentences.",
  long:     "Slow enough to finish strong. Distance is the goal, not pace.",
  interval: "Hard on each rep, full recovery between. Quality over quantity.",
  race:     "Trust your training. You're ready. Go get it! 🏁",
};

function SuggestedRunWidget({ planWeek, recentRuns, stats }) {
  const nextSession = planWeek?.sessions?.find(s => !s.completed) ?? null;

  const recent = (recentRuns || []).slice(0, 5).filter(r => r.pace_min_per_km > 0);
  const avgRecentPace = recent.length
    ? recent.reduce((s, r) => s + r.pace_min_per_km, 0) / recent.length
    : null;

  const lastRunDate = recentRuns?.[0]?.date ?? null;
  const daysSinceLast = lastRunDate
    ? Math.round((Date.now() - new Date(lastRunDate + 'T00:00:00').getTime()) / 86400000)
    : 99;

  let suggestion;
  if (nextSession) {
    const type = nextSession.session_type;
    let pace = null;
    if (avgRecentPace) {
      if (type === 'easy')     pace = avgRecentPace + 0.5;
      else if (type === 'long') pace = avgRecentPace + 0.75;
      else if (type === 'tempo') pace = avgRecentPace - 0.25;
      else if (type === 'interval') pace = avgRecentPace - 0.5;
    }
    suggestion = {
      type,
      label:    SESSION_LABELS_SU[type] ?? type,
      distance: nextSession.target_distance_km,
      date:     nextSession.session_date,
      pace,
      tip:      SESSION_TIPS_SU[type] ?? '',
      fromPlan: true,
      week:     planWeek.week,
    };
  } else if (daysSinceLast === 0) {
    suggestion = { type: 'rest', label: 'Rest', tip: "You already ran today — rest and let your body recover.", fromPlan: false };
  } else {
    const avgDist = recentRuns?.slice(0, 3).reduce((s, r) => s + r.distance_km, 0) / Math.min(3, recentRuns?.length || 1) || 5;
    const dist = Math.round(Math.min(avgDist, daysSinceLast >= 4 ? 6 : avgDist) * 10) / 10;
    suggestion = {
      type: 'easy', label: 'Easy Run',
      distance: dist,
      tip: daysSinceLast >= 4
        ? "It's been a few days — ease back in with a comfortable run."
        : "Keep the momentum going with a relaxed, conversational pace.",
      fromPlan: false,
    };
  }

  const color = SESSION_COLORS_SU[suggestion.type] ?? '#00897B';

  if (suggestion.type === 'rest') {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', gap: 1.5, py: 2 }}>
        <Typography sx={{ fontSize: 48 }}>🛌</Typography>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>Rest Day</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', maxWidth: 260 }}>
          {suggestion.tip}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 1.5, pt: 0.5 }}>
      {/* Main suggestion */}
      <Box sx={{ p: 2.5, borderRadius: 3, bgcolor: `${color}0F`, border: `1px solid ${color}30` }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
          <Box>
            <Chip label={suggestion.label} size="small"
              sx={{ bgcolor: color, color: '#fff', fontWeight: 700, mb: suggestion.fromPlan ? 0.5 : 0 }} />
            {suggestion.fromPlan && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: 10 }}>
                Week {suggestion.week} · Training Plan
              </Typography>
            )}
          </Box>
          {suggestion.date && (
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
              {new Date(suggestion.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
            </Typography>
          )}
        </Box>
        {suggestion.distance > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
            <Typography variant="h3" sx={{ fontWeight: 800, color, lineHeight: 1 }}>
              {suggestion.distance}
            </Typography>
            <Typography sx={{ color, fontWeight: 600, fontSize: 18 }}>km</Typography>
          </Box>
        )}
        {suggestion.pace && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Target ~{formatPace(suggestion.pace)}/km
          </Typography>
        )}
      </Box>

      {/* Coach tip */}
      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'rgba(0,0,0,0.02)', border: '1px solid', borderColor: 'divider' }}>
        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.25, fontSize: 10, letterSpacing: 0.5 }}>
          COACH TIP
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
          {suggestion.tip}
        </Typography>
      </Box>

      {/* Recent runs context */}
      {recentRuns?.length > 0 && (
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, fontSize: 10, letterSpacing: 0.5 }}>
            YOUR RECENT RUNS
          </Typography>
          <Stack spacing={0.5}>
            {recentRuns.slice(0, 3).map(r => (
              <Box key={r.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" color="text.secondary">
                  {new Date(r.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                  {' · '}{r.distance_km.toFixed(1)} km
                </Typography>
                {r.pace_min_per_km > 0 && (
                  <Typography variant="caption" sx={{ color: '#00897B', fontWeight: 600 }}>
                    {formatPace(r.pace_min_per_km)}/km
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
}

// ─── Widget: Heatmap ──────────────────────────────────────────────────────────
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
const HEATMAP_GAP = 2;
const HEATMAP_LABEL_W = 32;

function getHeatColor(km) {
  if (!km) return '#E8ECF0';
  if (km < 3)  return '#B2DFDB';
  if (km < 6)  return '#4DB6AC';
  if (km < 10) return '#00897B';
  return '#00695C';
}

function RunHeatmap({ data }) {
  const boxRef = useRef(null);
  const [cellPx, setCellPx] = useState(13);

  const dateMap = {};
  (data || []).forEach(d => { dateMap[d.date] = d.distance_km; });

  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - 364);
  const startDow = start.getDay() === 0 ? 7 : start.getDay();
  start.setDate(start.getDate() - (startDow - 1));

  const weeks = [];
  const cur = new Date(start);
  while (cur <= today) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const ds = cur.toISOString().split('T')[0];
      week.push({ date: ds, km: dateMap[ds] || 0, future: cur > today });
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push(week);
  }

  const numWeeks = weeks.length;

  useEffect(() => {
    const node = boxRef.current;
    if (!node) return;
    const calc = () => {
      const w = node.getBoundingClientRect().width;
      const available = w - HEATMAP_LABEL_W;
      const cell = Math.max(10, Math.floor((available - (numWeeks - 1) * HEATMAP_GAP) / numWeeks));
      setCellPx(cell);
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(node);
    return () => ro.disconnect();
  }, [numWeeks]);

  const CELL = cellPx;

  const monthLabels = [];
  weeks.forEach((week, wi) => {
    const month = new Date(week[0].date).toLocaleString('default', { month: 'short' });
    if (wi === 0 || month !== monthLabels[monthLabels.length - 1]?.label) {
      monthLabels.push({ label: month, col: wi });
    }
  });

  const totalKm = (data || []).reduce((s, d) => s + d.distance_km, 0);
  const totalRuns = (data || []).length;

  return (
    <Box ref={boxRef} sx={{ pb: 1 }}>
      <Box sx={{ display: 'flex', mb: 0.5, ml: `${HEATMAP_LABEL_W}px`, position: 'relative', height: 16 }}>
        {monthLabels.map((m, i) => (
          <Typography key={i} variant="caption" color="text.secondary"
            sx={{ position: 'absolute', left: `${m.col * (CELL + HEATMAP_GAP)}px`, fontSize: 10, fontWeight: 600 }}>
            {m.label}
          </Typography>
        ))}
      </Box>

      <Box sx={{ display: 'flex' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', mr: '4px', mt: '2px', flexShrink: 0, width: HEATMAP_LABEL_W - 4 }}>
          {DAY_LABELS.map((label, i) => (
            <Box key={i} sx={{ height: CELL + HEATMAP_GAP, display: 'flex', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary"
                sx={{ fontSize: 9, fontWeight: 500, width: 24, textAlign: 'right' }}>
                {label}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box sx={{ display: 'flex', gap: `${HEATMAP_GAP}px` }}>
          {weeks.map((week, wi) => (
            <Box key={wi} sx={{ display: 'flex', flexDirection: 'column', gap: `${HEATMAP_GAP}px` }}>
              {week.map((day, di) => (
                <Tooltip key={di} arrow
                  title={day.km > 0 ? `${day.date}: ${day.km} km` : day.future ? '' : day.date}
                  placement="top">
                  <Box sx={{
                    width: CELL, height: CELL,
                    borderRadius: '3px',
                    bgcolor: day.future ? 'transparent' : getHeatColor(day.km),
                    transition: 'transform 0.1s',
                    '&:hover': day.km > 0 ? { transform: 'scale(1.3)', zIndex: 1 } : {},
                  }} />
                </Tooltip>
              ))}
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Typography variant="caption" color="text.secondary">Less</Typography>
          {['#E8ECF0', '#B2DFDB', '#4DB6AC', '#00897B', '#00695C'].map(c => (
            <Box key={c} sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: c }} />
          ))}
          <Typography variant="caption" color="text.secondary">More</Typography>
        </Box>
        <Typography variant="caption" color="text.secondary">
          {totalRuns} run{totalRuns !== 1 ? 's' : ''} · {totalKm.toFixed(0)} km in the last year
        </Typography>
      </Box>
    </Box>
  );
}

// ─── Widget: Recent Runs ──────────────────────────────────────────────────────
function RecentRunsList({ data, onRunClick }) {
  const [limit, setLimit] = useState(8);
  if (!data?.length) return <EmptyState label="No runs logged yet" />;
  const visible = data.slice(0, limit);
  return (
    <Stack spacing={0}>
      {visible.map((run, i) => {
        const pace = run.pace_min_per_km;
        return (
          <Box
            key={run.id}
            onClick={() => onRunClick(run.id)}
            sx={{
              display: 'flex', alignItems: 'center', gap: 1.5,
              px: 1, py: 1.25,
              borderBottom: i < visible.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer', borderRadius: 1,
              '&:hover': { bgcolor: 'rgba(0,137,123,0.05)' },
              transition: 'background 0.15s',
            }}
          >
            <Box sx={{ flexShrink: 0, textAlign: 'center', minWidth: 44 }}>
              <Typography sx={{ fontWeight: 800, fontSize: 15, color: 'primary.main', lineHeight: 1 }}>
                {run.distance_km?.toFixed(1)}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>km</Typography>
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.3, wordBreak: 'break-word' }}>
                {run.strava_name || run.notes || 'Run'}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.15 }}>
                {new Date(run.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                {pace > 0 && <> · <span style={{ color: '#00897B', fontWeight: 600 }}>{formatPace(pace)}/km</span></>}
                {run.avg_heart_rate && <> · <span style={{ color: '#E53935' }}>♥{Math.round(run.avg_heart_rate)}</span></>}
              </Typography>
            </Box>
            <ChevronRightIcon sx={{ fontSize: 18, color: 'text.disabled', flexShrink: 0 }} />
          </Box>
        );
      })}
      {data.length > limit && (
        <Box sx={{ pt: 1, textAlign: 'center' }}>
          <Button size="small" onClick={() => setLimit(l => l + 8)} variant="text" sx={{ fontSize: 12, color: 'text.secondary' }}>
            Load more ({data.length - limit} remaining)
          </Button>
        </Box>
      )}
    </Stack>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState({ label }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', height: '100%', gap: 1, opacity: 0.5 }}>
      <DirectionsRunIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
      <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>{label}</Typography>
    </Box>
  );
}

// ─── Widget shell ─────────────────────────────────────────────────────────────
function WidgetCard({ def, editMode, onHide, children }) {
  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column',
      overflow: 'hidden', position: 'relative',
      ...(editMode ? { outline: '2px dashed', outlineColor: 'primary.main', outlineOffset: '-2px' } : {}) }}>
      <Box sx={{ display: 'flex', alignItems: 'center', px: 2, pt: 1.5, pb: 0.5, flexShrink: 0,
        cursor: editMode ? 'grab' : 'default' }}
        className={editMode ? 'drag-handle' : ''}>
        {editMode && <DragIndicatorIcon sx={{ color: 'text.disabled', mr: 0.5, fontSize: 20 }} />}
        <Typography sx={{ fontSize: 16, mr: 0.75 }}>{def.icon}</Typography>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1 }}>{def.title}</Typography>
        {editMode && (
          <IconButton size="small" onClick={() => onHide(def.id)}
            sx={{ color: 'text.disabled', '&:hover': { color: 'error.main' } }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Box>
      <Divider sx={{ mx: 2 }} />
      <CardContent sx={{ flex: 1, overflow: 'auto', pt: 1.5 }}>
        {children}
      </CardContent>
    </Card>
  );
}

// ─── Widget: Fitness Trend (CTL/ATL/TSB) ─────────────────────────────────────
function FitnessTrendWidget({ data }) {
  if (!data || data.length === 0) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Typography variant="body2" color="text.secondary">
          Not enough run data yet to calculate training load.
        </Typography>
      </Box>
    );
  }

  // Sample every 3rd day for cleaner chart
  const chartData = data.filter((_, i) => i % 3 === 0 || i === data.length - 1)
    .map(d => ({ ...d, date: d.date.slice(5) }));

  const latest = data[data.length - 1];
  const form = latest?.tsb ?? 0;
  const formColor = form >= 5 ? '#43A047' : form >= -10 ? '#FB8C00' : '#E53935';
  const formLabel = form >= 5 ? 'Fresh — good to race!' : form >= -10 ? 'Neutral — training balance' : 'Fatigued — consider rest';

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', gap: 3, mb: 1.5, px: 0.5 }}>
        <Box>
          <Typography variant="caption" color="text.secondary">Fitness (CTL)</Typography>
          <Typography variant="h6" sx={{ color: '#1E88E5', fontWeight: 700, lineHeight: 1 }}>
            {latest?.ctl?.toFixed(1)}
          </Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Fatigue (ATL)</Typography>
          <Typography variant="h6" sx={{ color: '#FB8C00', fontWeight: 700, lineHeight: 1 }}>
            {latest?.atl?.toFixed(1)}
          </Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Form (TSB)</Typography>
          <Typography variant="h6" sx={{ color: formColor, fontWeight: 700, lineHeight: 1 }}>
            {latest?.tsb > 0 ? '+' : ''}{latest?.tsb?.toFixed(1)}
          </Typography>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'flex-end', mb: 0.3 }}>
          {formLabel}
        </Typography>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="ctlGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1E88E5" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#1E88E5" stopOpacity={0.01} />
              </linearGradient>
              <linearGradient id="atlGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FB8C00" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#FB8C00" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#637381' }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 9, fill: '#637381' }} />
            <ReTooltip
              contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 11 }}
              formatter={(v, name) => [
                v?.toFixed(1),
                name === 'ctl' ? 'Fitness (CTL)' : name === 'atl' ? 'Fatigue (ATL)' : 'Form (TSB)',
              ]}
              labelFormatter={l => `Date: ${l}`}
            />
            <Area type="monotone" dataKey="ctl" stroke="#1E88E5" strokeWidth={2}
              fill="url(#ctlGrad)" dot={false} name="ctl" />
            <Area type="monotone" dataKey="atl" stroke="#FB8C00" strokeWidth={2}
              fill="url(#atlGrad)" dot={false} name="atl" />
            <Line type="monotone" dataKey="tsb" stroke="#43A047" strokeWidth={1.5}
              dot={false} name="tsb" strokeDasharray="4 2" />
            <ReferenceLine y={0} stroke="#637381" strokeDasharray="3 3" />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}

const PERIOD_LABELS = { week: 'This Week', year: 'This Year', all: 'All Time' };

// ─── Main component ───────────────────────────────────────────────────────────
export default function RunInsights() {
  const saved = loadSaved();
  const navigate = useNavigate();

  useEffect(() => { document.title = 'Run Insights · Run Tracker'; return () => { document.title = 'Run Tracker'; }; }, []);

  const containerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(0);
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    setContainerWidth(node.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const [stats, setStats] = useState(null);
  const [recentRuns, setRecentRuns] = useState([]);
  const [racesData, setRacesData] = useState(null);
  const [planWeek, setPlanWeek] = useState(null);
  const [fitnessTrend, setFitnessTrend] = useState(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('week');
  const [transitionKey, setTransitionKey] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [layouts, setLayouts] = useState(saved.layouts || DEFAULT_LAYOUTS);
  const [hidden, setHidden] = useState(new Set(saved.hidden || []));
  const [menuAnchor, setMenuAnchor] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([runsApi.getStats(period), runsApi.getRecent()])
      .then(([s, recent]) => {
        setStats(s);
        setRecentRuns(recent);
        setLoading(false);
        setTransitionKey(k => k + 1);
      }).catch(() => setLoading(false));
  }, [period]);

  useEffect(() => {
    racesApi.getAll().then(r => setRacesData(r)).catch(() => setRacesData([]));
    planApi.getCurrentWeek().then(w => setPlanWeek(w)).catch(() => setPlanWeek(null));
    fitnessApi.get().then(setFitnessTrend).catch(() => {});
  }, []);

  const onLayoutChange = useCallback((_, allLayouts) => {
    setLayouts(allLayouts);
    saveToDisk(allLayouts, hidden);
  }, [hidden]);

  function toggleWidget(id) {
    setHidden(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      saveToDisk(layouts, next);
      return next;
    });
  }

  function hideWidget(id) {
    setHidden(prev => {
      const next = new Set(prev);
      next.add(id);
      saveToDisk(layouts, next);
      return next;
    });
  }

  function resetLayout() {
    setLayouts(DEFAULT_LAYOUTS);
    setHidden(new Set());
    localStorage.removeItem(STORAGE_KEY);
    setMenuAnchor(null);
  }

  const visibleDefs = WIDGET_DEFS.filter(d => !hidden.has(d.id));

  function renderContent(id) {
    // Races and suggested_run don't depend on the stats loading state
    if (id === 'races')         return <RaceCalendarWidget data={racesData} />;
    if (id === 'suggested_run') return <SuggestedRunWidget planWeek={planWeek} recentRuns={recentRuns} stats={stats} />;
    if (!stats) return null;
    if (id === 'personal_bests')  return <PersonalBests data={stats.personal_bests} period={period} />;
    if (id === 'recent_runs')     return <RecentRunsList data={recentRuns} onRunClick={id => navigate(`/run/${id}`)} />;
    if (id === 'weekly_distance') return <WeeklyDistanceChart data={stats.weekly} period={period} />;
    if (id === 'elevation_trend') return <ElevationTrendChart data={stats.weekly} period={period} />;
    if (id === 'hr_trend')        return <HRTrendChart data={stats.weekly} period={period} />;
    if (id === 'heatmap')         return <RunHeatmap data={stats.heatmap} />;
    if (id === 'fitness_trend')   return <FitnessTrendWidget data={fitnessTrend} />;
    return null;
  }

  return (
    <Box ref={containerRef} sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, pt: 2, pb: 2, gap: 1, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
          {Object.entries(PERIOD_LABELS).map(([key, label]) => (
            <Chip
              key={key} label={label} size="small"
              onClick={() => setPeriod(key)}
              color={period === key ? 'primary' : 'default'}
              variant={period === key ? 'filled' : 'outlined'}
              sx={{ cursor: 'pointer', fontWeight: period === key ? 700 : 400 }}
            />
          ))}
          {loading && <CircularProgress size={14} sx={{ ml: 1, color: 'text.disabled' }} />}
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          {editMode && (
            <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>
              Drag to rearrange · × to hide
            </Typography>
          )}
          <Button variant={editMode ? 'contained' : 'outlined'} size="small"
            startIcon={<TuneIcon />} onClick={() => setEditMode(e => !e)} disabled={loading}>
            {editMode ? 'Done' : 'Edit Layout'}
          </Button>
          <IconButton size="small" onClick={e => setMenuAnchor(e.currentTarget)} disabled={loading}>
            <TuneIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {loading && !stats && (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
          <CircularProgress />
        </Box>
      )}

      {!loading && <Popover open={Boolean(menuAnchor)} anchorEl={menuAnchor}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Box sx={{ p: 2, minWidth: 240 }}>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>Show / Hide Widgets</Typography>
          <Stack spacing={0.5}>
            {WIDGET_DEFS.map(def => (
              <Box key={def.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                p: 1, borderRadius: 1, '&:hover': { bgcolor: 'action.hover' } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography>{def.icon}</Typography>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>{def.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{def.description}</Typography>
                  </Box>
                </Box>
                <Switch size="small" checked={!hidden.has(def.id)}
                  onChange={() => toggleWidget(def.id)} color="primary" />
              </Box>
            ))}
          </Stack>
          <Divider sx={{ my: 1.5 }} />
          <Button size="small" fullWidth onClick={resetLayout} color="inherit">
            Reset to default layout
          </Button>
        </Box>
      </Popover>}

      {!loading && (visibleDefs.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8, px: 3 }}>
          <Typography color="text.secondary">All widgets are hidden.</Typography>
          <Button sx={{ mt: 2 }} onClick={e => setMenuAnchor(e.currentTarget)}>Show widgets</Button>
        </Box>
      ) : (
        containerWidth > 0 && (
          <Box key={transitionKey} sx={{
            '@keyframes fadeSlideIn': {
              '0%':   { opacity: 0, transform: 'translateY(10px)' },
              '100%': { opacity: 1, transform: 'translateY(0)' },
            },
            animation: 'fadeSlideIn 0.3s ease-out',
          }}>
            <ResponsiveGridLayout
              width={containerWidth}
              layouts={layouts}
              breakpoints={{ lg: 960, md: 700, sm: 480 }}
              cols={{ lg: 12, md: 10, sm: 6 }}
              rowHeight={62}
              onLayoutChange={onLayoutChange}
              isDraggable={editMode}
              isResizable={editMode}
              draggableHandle=".drag-handle"
              margin={[12, 12]}
            >
              {visibleDefs.map(def => (
                <div key={def.id}>
                  <WidgetCard def={def} editMode={editMode} onHide={hideWidget}>
                    {renderContent(def.id)}
                  </WidgetCard>
                </div>
              ))}
            </ResponsiveGridLayout>
          </Box>
        )
      ))}
    </Box>
  );
}
