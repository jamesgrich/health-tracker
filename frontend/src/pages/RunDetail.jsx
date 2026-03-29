import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, CircularProgress, Stack,
  Avatar, Chip, Button, Divider, LinearProgress, Tooltip,
  FormControl, InputLabel, Select, MenuItem,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import FavoriteIcon from '@mui/icons-material/Favorite';
import SpeedIcon from '@mui/icons-material/Speed';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TerrainIcon from '@mui/icons-material/Terrain';
import MapIcon from '@mui/icons-material/Map';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import TimerIcon from '@mui/icons-material/Timer';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as ReTooltip, ResponsiveContainer, ReferenceLine, Area, AreaChart, Cell,
} from 'recharts';
import { MapContainer, TileLayer, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { runs as runsApi, strava as stravaApi, shoes as shoesApi, routeMap as routeMapApi } from '../api';

function formatPace(minPerKm) {
  if (!minPerKm || !isFinite(minPerKm) || minPerKm <= 0) return '--:--';
  const min = Math.floor(minPerKm);
  const sec = Math.round((minPerKm - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

function formatDuration(totalMin) {
  if (!totalMin) return '0m';
  const h = Math.floor(totalMin / 60);
  const m = Math.round(totalMin % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function FitBounds({ coords }) {
  const map = useMap();
  React.useEffect(() => {
    if (coords && coords.length > 1) {
      map.fitBounds(coords, { padding: [24, 24] });
    }
  }, [map, coords]);
  return null;
}

function decodePolyline(encoded) {
  const coords = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);
    coords.push([lat / 1e5, lng / 1e5]);
  }
  return coords;
}

function MetricCard({ label, value, unit, icon, color = '#00897B', sub }) {
  return (
    <Box sx={{
      p: 2, borderRadius: 3, bgcolor: `${color}0F`,
      border: `1px solid ${color}25`, display: 'flex', flexDirection: 'column', gap: 0.5,
    }}>
      <Avatar sx={{ width: 28, height: 28, bgcolor: `${color}20`, color, mb: 0.5 }}>
        {React.cloneElement(icon, { sx: { fontSize: 16 } })}
      </Avatar>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1 }}>{value}</Typography>
        {unit && <Typography variant="caption" sx={{ color, fontWeight: 600 }}>{unit}</Typography>}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>{label}</Typography>
      {sub && <Typography variant="caption" color="text.disabled">{sub}</Typography>}
    </Box>
  );
}

const HR_ZONE_COLORS = ['', '#64B5F6', '#81C784', '#FFD54F', '#FF8A65', '#EF5350'];
const HR_ZONE_NAMES  = ['', 'Zone 1 — Recovery', 'Zone 2 — Aerobic', 'Zone 3 — Tempo', 'Zone 4 — Threshold', 'Zone 5 — VO2 Max'];

const PACE_ZONES = [
  { label: 'Race Pace', max: 4.0,  color: '#E53935' },
  { label: 'Tempo',     max: 5.0,  color: '#FB8C00' },
  { label: 'Steady',    max: 6.0,  color: '#43A047' },
  { label: 'Easy',      max: 7.0,  color: '#1E88E5' },
  { label: 'Recovery',  max: Infinity, color: '#7E57C2' },
];

function getPaceZone(pace) {
  return PACE_ZONES.find(z => pace < z.max) ?? PACE_ZONES[PACE_ZONES.length - 1];
}

export default function RunDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [splits, setSplits] = useState(null);
  const [loadingSplits, setLoadingSplits] = useState(false);
  const [splitsFailed, setSplitsFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [routeCoords, setRouteCoords] = useState(null);
  const [allShoes, setAllShoes] = useState([]);
  const [shoeList, setShoeList] = useState([]);
  const [selectedShoe, setSelectedShoe] = useState('');
  const [shoeSaving, setShoeSaving] = useState(false);

  useEffect(() => {
    runsApi.getById(id)
      .then(d => {
        setDetail(d);
        setLoading(false);
        document.title = `${d.run.strava_name || d.run.notes || 'Run'} · Run Tracker`;
      })
      .catch(() => setLoading(false));
    shoesApi.list().then(s => { setAllShoes(s); setShoeList(s.filter(sh => !sh.retired)); }).catch(() => {});
    return () => { document.title = 'Run Tracker'; };
  }, [id]);

  function fetchSplits() {
    if (!detail?.run?.strava_activity_id) return;
    setLoadingSplits(true);
    stravaApi.getSplits(detail.run.strava_activity_id)
      .then(s => { setSplits(s); setLoadingSplits(false); })
      .catch(() => { setLoadingSplits(false); setSplitsFailed(true); });
  }

  useEffect(() => {
    if (detail?.splits) setSplits(detail.splits);
    else if (detail?.run?.strava_activity_id) fetchSplits();

    if (detail?.run?.shoe_id) setSelectedShoe(String(detail.run.shoe_id));

    // Fetch route map if strava run
    if (detail?.run?.strava_activity_id) {
      const applyCoords = (coords) => {
        if (coords.length > 1) {
          const [s0, s1] = coords[0];
          const [e0, e1] = coords[coords.length - 1];
          const dist = Math.sqrt((e0 - s0) ** 2 + (e1 - s1) ** 2);
          if (dist < 0.005) coords = [...coords, coords[0]];
        }
        setRouteCoords(coords);
      };
      // Try cached polyline first
      if (detail.run.route_polyline) {
        applyCoords(decodePolyline(detail.run.route_polyline));
      } else {
        routeMapApi.get(detail.run.strava_activity_id)
          .then(data => {
            if (data?.polyline) applyCoords(decodePolyline(data.polyline));
          })
          .catch(() => {});
      }
    }
  }, [detail]);

  async function handleShoeAssign(shoeId) {
    setSelectedShoe(shoeId);
    setShoeSaving(true);
    try {
      await shoesApi.assignToRun(id, shoeId || null);
    } finally {
      setShoeSaving(false);
    }
  }

  if (loading) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <CircularProgress />
    </Box>
  );

  if (!detail) return (
    <Box sx={{ p: 3 }}>
      <Typography color="text.secondary">Run not found.</Typography>
    </Box>
  );

  const { run, pace_min_per_km, similar_runs, rank_among_similar, total_similar, personal_bests, hr_zones, training_session } = detail;

  // Comparison chart data
  const compData = similar_runs
    .filter(r => r.pace_min_per_km > 0)
    .map(r => ({ date: r.date.slice(5), pace: r.pace_min_per_km, km: r.distance_km }))
    .concat(pace_min_per_km ? [{ date: run.date.slice(5), pace: pace_min_per_km, km: run.distance_km, isThis: true }] : [])
    .sort((a, b) => a.date.localeCompare(b.date));

  // Splits chart
  const splitsData = (splits || []).filter(s => s.pace_min_per_km > 0 && s.pace_min_per_km < 20)
    .map(s => ({ km: `km ${s.km}`, pace: s.pace_min_per_km, hr: s.avg_heart_rate }));

  // Pace zones from splits
  const paceZoneData = (() => {
    if (!splitsData.length) return null;
    const counts = {};
    for (const s of splitsData) {
      const zone = getPaceZone(s.pace);
      counts[zone.label] = (counts[zone.label] || 0) + 1;
    }
    return PACE_ZONES
      .map(z => ({ zone: z.label, km: counts[z.label] ?? 0, color: z.color }))
      .filter(z => z.km > 0);
  })();

  // HR zone display
  const zone = hr_zones?.zone ?? null;
  const zoneColor = zone ? HR_ZONE_COLORS[zone] : null;
  const zoneName = zone ? HR_ZONE_NAMES[zone] : null;

  const paceVsBest = pace_min_per_km && personal_bests?.best_pace
    ? pace_min_per_km - personal_bests.best_pace
    : null;
  const paceVsAvg = pace_min_per_km && personal_bests?.avg_pace
    ? pace_min_per_km - personal_bests.avg_pace
    : null;

  return (
    <Box sx={{ p: 3 }}>
      {/* Back button */}
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} sx={{ mb: 2 }} size="small">
        Back
      </Button>

      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          {run.strava_name || run.notes || 'Run'} — {new Date(run.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </Typography>
        {training_session && (
          <Chip
            label={`Planned: ${training_session.session_type} · ${training_session.target_distance_km} km`}
            size="small" color="primary" variant="outlined" sx={{ mt: 0.5 }}
          />
        )}
      </Box>

      {/* Key metrics */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 1.5, mb: 3 }}>
        <MetricCard label="Distance" value={run.distance_km.toFixed(2)} unit="km" icon={<DirectionsRunIcon />} color="#00897B" />
        <MetricCard label="Duration" value={formatDuration(run.duration_min)} icon={<TimerIcon />} color="#7E57C2" />
        <MetricCard label="Avg Pace" value={formatPace(pace_min_per_km)} unit="/km" icon={<SpeedIcon />} color="#F4511E"
          sub={paceVsAvg !== null ? (paceVsAvg > 0 ? `+${formatPace(Math.abs(paceVsAvg))} vs avg` : `-${formatPace(Math.abs(paceVsAvg))} vs avg`) : null} />
        {run.avg_heart_rate && (
          <MetricCard label="Avg HR" value={Math.round(run.avg_heart_rate)} unit="bpm" icon={<FavoriteIcon />} color="#E53935" />
        )}
        {run.max_heart_rate && (
          <MetricCard label="Max HR" value={Math.round(run.max_heart_rate)} unit="bpm" icon={<FavoriteIcon />} color="#C62828" />
        )}
        {run.elevation_gain != null && (
          <MetricCard label="Elevation" value={Math.round(run.elevation_gain)} unit="m" icon={<TerrainIcon />} color="#795548" />
        )}
        {run.avg_cadence && (
          <MetricCard label="Cadence" value={Math.round(run.avg_cadence)} unit="spm" icon={<DirectionsRunIcon />} color="#1E88E5" />
        )}
        {run.suffer_score != null && (
          <MetricCard label="Suffer Score" value={run.suffer_score} icon={<EmojiEventsIcon />} color="#E91E63" />
        )}
      </Box>

      {/* Retired shoe warning */}
      {(() => {
        if (!detail?.run?.shoe_id || !allShoes.length) return null;
        const shoe = allShoes.find(s => s.id === detail.run.shoe_id);
        if (!shoe?.retired) return null;
        return (
          <Box sx={{ mb: 2 }}>
            <Chip
              icon={<WarningAmberIcon sx={{ fontSize: 16 }} />}
              label={`Logged with retired shoe: ${shoe.name}`}
              size="small"
              color="warning"
              variant="outlined"
            />
          </Box>
        );
      })()}

      {/* Shoe selector */}
      {shoeList.length > 0 && (
        <Box sx={{ mb: 2 }}>
          <FormControl size="small" sx={{ minWidth: 240 }}>
            <InputLabel>Shoe used</InputLabel>
            <Select
              value={selectedShoe}
              label="Shoe used"
              onChange={e => handleShoeAssign(e.target.value)}
              disabled={shoeSaving}
            >
              <MenuItem value=""><em>Not assigned</em></MenuItem>
              {shoeList.map(s => (
                <MenuItem key={s.id} value={String(s.id)}>
                  👟 {s.name}{s.brand ? ` (${s.brand})` : ''} · {s.total_km} km
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      )}

      {/* Route map */}
      {run.strava_activity_id && (
        <Card sx={{ mb: 2 }}>
          <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <Box sx={{ height: 340, borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
              {routeCoords && routeCoords.length > 0 ? (
                <MapContainer
                  center={routeCoords[Math.floor(routeCoords.length / 2)]}
                  zoom={14}
                  style={{ height: '100%', width: '100%' }}
                  scrollWheelZoom={false}
                >
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='© <a href="https://openstreetmap.org">OpenStreetMap</a> © <a href="https://carto.com">CARTO</a>'
                  />
                  <FitBounds coords={routeCoords} />
                  <Polyline positions={routeCoords} color="#00E676" weight={3} opacity={0.9} />
                </MapContainer>
              ) : (
                <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: '#1A2027', gap: 1 }}>
                  <MapIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
                  <Typography variant="body2" color="text.secondary">Route not available</Typography>
                </Box>
              )}
            </Box>
          </CardContent>
        </Card>
      )}

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, mb: 2 }}>
        {/* Performance vs personal stats */}
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Your Performance</Typography>
            <Stack spacing={1.5}>
              {paceVsBest !== null && (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" color="text.secondary">vs Personal Best Pace</Typography>
                    <Chip
                      label={paceVsBest <= 0 ? `PB! ${formatPace(Math.abs(paceVsBest))} faster` : `-${formatPace(paceVsBest)} slower`}
                      size="small"
                      color={paceVsBest <= 0 ? 'success' : 'default'}
                    />
                  </Box>
                  <Typography variant="caption" color="text.disabled">
                    Best pace: {formatPace(personal_bests.best_pace)}/km · This run: {formatPace(pace_min_per_km)}/km
                  </Typography>
                </Box>
              )}
              {paceVsAvg !== null && (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" color="text.secondary">vs Your Average Pace</Typography>
                    <Chip
                      label={paceVsAvg <= 0 ? `${formatPace(Math.abs(paceVsAvg))} faster` : `-${formatPace(paceVsAvg)} slower`}
                      size="small"
                      color={paceVsAvg < 0 ? 'success' : paceVsAvg > 0.5 ? 'warning' : 'default'}
                    />
                  </Box>
                  <Typography variant="caption" color="text.disabled">
                    Avg pace: {formatPace(personal_bests.avg_pace)}/km
                  </Typography>
                </Box>
              )}
              {training_session && pace_min_per_km && (() => {
                const type = training_session.session_type;
                const SESSION_EFFORT = {
                  easy:     { label: 'Easy Run',    description: 'Should feel conversational — 60–70% effort', tooFast: paceVsAvg < -0.5, tooSlow: false },
                  long:     { label: 'Long Run',    description: 'Steady aerobic effort — similar to easy pace', tooFast: paceVsAvg < -0.3, tooSlow: false },
                  tempo:    { label: 'Tempo Run',   description: 'Comfortably hard — 80–90% effort', tooFast: false, tooSlow: paceVsAvg > 0.5 },
                  interval: { label: 'Intervals',   description: 'High intensity efforts with rest periods', tooFast: false, tooSlow: false },
                  race:     { label: 'Race',        description: 'Maximum effort', tooFast: false, tooSlow: false },
                };
                const info = SESSION_EFFORT[type];
                if (!info) return null;
                const verdict = info.tooFast ? 'Faster than target — may have pushed too hard for this session'
                  : info.tooSlow ? 'Slower than expected — aim higher next tempo'
                  : 'Pace looks right for this session type';
                return (
                  <Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" color="text.secondary">vs Session Type</Typography>
                      <Chip label={info.label} size="small" color="primary" variant="outlined" />
                    </Box>
                    <Typography variant="caption" color="text.disabled">{verdict}</Typography>
                  </Box>
                );
              })()}
              {rank_among_similar !== null && total_similar > 1 && (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" color="text.secondary">Rank (similar distance)</Typography>
                    <Chip label={`#${rank_among_similar} of ${total_similar}`} size="small"
                      color={rank_among_similar === 1 ? 'success' : rank_among_similar <= Math.ceil(total_similar / 3) ? 'primary' : 'default'} />
                  </Box>
                  <Typography variant="caption" color="text.disabled">
                    Runs within ±25% of {run.distance_km} km
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={Math.round((1 - (rank_among_similar - 1) / total_similar) * 100)}
                    sx={{ mt: 0.75, borderRadius: 2, height: 6, bgcolor: '#E8ECF0',
                      '& .MuiLinearProgress-bar': { bgcolor: '#00897B' } }}
                  />
                </Box>
              )}
              {zone && (
                <Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2" color="text.secondary">Heart Rate Zone</Typography>
                    <Chip label={zoneName} size="small" sx={{ bgcolor: `${zoneColor}20`, color: zoneColor, fontWeight: 700 }} />
                  </Box>
                  <Typography variant="caption" color="text.disabled">
                    Based on avg HR {Math.round(hr_zones.avg)} / max HR {Math.round(hr_zones.max)} bpm
                  </Typography>
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>

        {/* Per-km splits */}
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Typography variant="h6">Per-km Splits</Typography>
              {loadingSplits && <CircularProgress size={18} />}
            </Box>
            {splitsData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={splitsData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
                  <XAxis dataKey="km" tick={{ fontSize: 10, fill: '#637381' }} />
                  <YAxis
                    domain={['auto', 'auto']}
                    tickFormatter={v => formatPace(v)}
                    tick={{ fontSize: 10, fill: '#637381' }}
                  />
                  <ReTooltip
                    formatter={(v, _, p) => [formatPace(v) + '/km', 'Pace']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 12 }}
                  />
                  <Bar dataKey="pace" fill="#00897B" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 180 }}>
                <Typography variant="body2" color="text.secondary">
                  {splitsFailed ? 'Splits unavailable — will retry when Strava reconnects' : loadingSplits ? 'Loading splits…' : 'Splits available for Strava runs'}
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* Pace zones chart */}
      {paceZoneData && paceZoneData.length > 0 && (
        <Card sx={{ mb: 2 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 0.5 }}>Pace Zone Distribution</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              How many km splits fell into each pace zone
            </Typography>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={paceZoneData} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
                <XAxis dataKey="zone" tick={{ fontSize: 11, fill: '#637381' }} />
                <YAxis tick={{ fontSize: 10, fill: '#637381' }} allowDecimals={false} />
                <ReTooltip
                  formatter={(v) => [`${v} km split${v !== 1 ? 's' : ''}`, 'Count']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 12 }}
                />
                <Bar dataKey="km" radius={[4, 4, 0, 0]}>
                  {paceZoneData.map((entry) => (
                    <Cell key={entry.zone} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Similar runs comparison */}
      {compData.length >= 1 && pace_min_per_km && (
        <Card sx={{ mb: 2 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 0.5 }}>
              Pace Trend — Similar Distance Runs ({(run.distance_km * 0.75).toFixed(1)}–{(run.distance_km * 1.25).toFixed(1)} km)
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Lower is faster · Orange dot = this run
            </Typography>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={compData} margin={{ top: 4, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="simGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7E57C2" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#7E57C2" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#637381' }} />
                <YAxis
                  tickFormatter={v => formatPace(v)}
                  tick={{ fontSize: 10, fill: '#637381' }}
                  reversed domain={['auto', 'auto']}
                />
                <ReTooltip
                  formatter={(v, _, p) => [formatPace(v) + '/km', 'Pace']}
                  labelFormatter={l => `Date: ${l}`}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 12 }}
                />
                <Area type="monotone" dataKey="pace" stroke="#7E57C2" strokeWidth={2}
                  fill="url(#simGrad)"
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    return <circle key={`dot-${cx}-${cy}`} cx={cx} cy={cy} r={payload.isThis ? 7 : 4}
                      fill={payload.isThis ? '#FB8C00' : '#7E57C2'}
                      stroke={payload.isThis ? '#fff' : 'transparent'} strokeWidth={2} />;
                  }}
                  activeDot={{ r: 7 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* HR splits overlay */}
      {splitsData.length > 0 && splitsData.some(s => s.hr) && (
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Pace vs Heart Rate per km</Typography>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={splitsData} margin={{ top: 4, right: 40, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
                <XAxis dataKey="km" tick={{ fontSize: 10, fill: '#637381' }} />
                <YAxis yAxisId="pace" tickFormatter={v => formatPace(v)} tick={{ fontSize: 10 }} reversed domain={['auto', 'auto']} />
                <YAxis yAxisId="hr" orientation="right" tick={{ fontSize: 10 }} domain={['auto', 'auto']} />
                <ReTooltip
                  formatter={(v, name) => name === 'pace' ? [formatPace(v) + '/km', 'Pace'] : [Math.round(v) + ' bpm', 'HR']}
                  contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 12 }}
                />
                <Line yAxisId="pace" type="monotone" dataKey="pace" stroke="#00897B" strokeWidth={2}
                  dot={{ fill: '#00897B', r: 3 }} name="pace" />
                <Line yAxisId="hr" type="monotone" dataKey="hr" stroke="#E53935" strokeWidth={2}
                  dot={{ fill: '#E53935', r: 3 }} name="hr" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
