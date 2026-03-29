import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Grid, Chip,
  Stack, Alert, CircularProgress, LinearProgress, Tabs, Tab, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip as ReTooltip, ResponsiveContainer, Legend, Cell,
} from 'recharts';
import { plan as planApi, profile as profileApi } from '../api';

const SESSION_COLORS = { easy: '#4DB6AC', tempo: '#FB8C00', long: '#7E57C2', race: '#E53935', interval: '#E91E63' };
const SESSION_BG    = { easy: '#E0F2F1', tempo: '#FFF3E0', long: '#EDE7F6', race: '#FFEBEE', interval: '#FCE4EC' };
const SESSION_LABELS = { easy: 'Easy Run', tempo: 'Tempo Run', long: 'Long Run', race: '🏁 RACE DAY', interval: 'Intervals' };
const DAY_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const RACE_NAMES = { '5k': '5K', '10k': '10K', 'half': 'Half Marathon', 'marathon': 'Marathon' };
const LEVEL_NAMES = { 'beginner': 'Beginner', 'intermediate': 'Intermediate' };

const PLAN_CATALOG = [
  {
    key: '5k_beginner', distance: '5K', level: 'Beginner', raceGoal: '5k', planLevel: 'beginner',
    emoji: '🌱', weeks: 8, runsPerWeek: 3,
    tagline: 'Run your first 5K',
    description: 'Build from walk/run intervals to a confident 5K finish. Perfect if you\'re brand new to running.',
    color: '#4DB6AC',
  },
  {
    key: '5k_intermediate', distance: '5K', level: 'Intermediate', raceGoal: '5k', planLevel: 'intermediate',
    emoji: '⚡', weeks: 8, runsPerWeek: 4,
    tagline: 'Chase a new 5K PB',
    description: 'Interval and tempo sessions to take your 5K to the next level. For runners who can already run 5K.',
    color: '#E91E63',
  },
  {
    key: '10k_beginner', distance: '10K', level: 'Beginner', raceGoal: '10k', planLevel: 'beginner',
    emoji: '🏃', weeks: 10, runsPerWeek: 3,
    tagline: 'Complete your first 10K',
    description: 'A progressive 10-week build to get you confidently across the 10K finish line.',
    color: '#4DB6AC',
  },
  {
    key: '10k_intermediate', distance: '10K', level: 'Intermediate', raceGoal: '10k', planLevel: 'intermediate',
    emoji: '🔥', weeks: 10, runsPerWeek: 4,
    tagline: 'Break your 10K record',
    description: 'Structured speed work and tempo runs to smash your 10K PB.',
    color: '#E91E63',
  },
  {
    key: 'half_beginner', distance: 'Half Marathon', level: 'Beginner', raceGoal: 'half', planLevel: 'beginner',
    emoji: '🏅', weeks: 14, runsPerWeek: 4,
    tagline: 'Cross the half marathon line',
    description: '14 weeks to your first half marathon finish. Steady mileage build with tempo sessions.',
    color: '#4DB6AC',
  },
  {
    key: 'half_intermediate', distance: 'Half Marathon', level: 'Intermediate', raceGoal: 'half', planLevel: 'intermediate',
    emoji: '💪', weeks: 16, runsPerWeek: 5,
    tagline: 'Target a half marathon PB',
    description: 'A 16-week plan with intervals and long tempo runs for experienced runners going faster.',
    color: '#E91E63',
  },
  {
    key: 'marathon_beginner', distance: 'Marathon', level: 'Beginner', raceGoal: 'marathon', planLevel: 'beginner',
    emoji: '🎖️', weeks: 18, runsPerWeek: 4,
    tagline: 'Complete 26.2 miles',
    description: '18 weeks of progressive long runs and easy mileage to get you to the finish line.',
    color: '#4DB6AC',
  },
  {
    key: 'marathon_intermediate', distance: 'Marathon', level: 'Intermediate', raceGoal: 'marathon', planLevel: 'intermediate',
    emoji: '🦅', weeks: 18, runsPerWeek: 5,
    tagline: 'Run a marathon PB',
    description: 'High-mileage plan with structured speed work for runners who have already finished a marathon.',
    color: '#E91E63',
  },
];

function getNextMonday() {
  const d = new Date();
  const daysUntilMon = (8 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + daysUntilMon);
  return d.toISOString().split('T')[0];
}

function PlanCard({ plan, selected, suggested, onClick }) {
  const isBeginnerLevel = plan.level === 'Beginner';
  return (
    <Card
      onClick={() => onClick(plan)}
      sx={{
        cursor: 'pointer', height: '100%', position: 'relative',
        border: selected
          ? `2px solid ${plan.color}`
          : '2px solid transparent',
        boxShadow: selected ? `0 0 0 3px ${plan.color}22` : undefined,
        transition: 'all 0.15s',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
      }}
    >
      {suggested && (
        <Box sx={{
          position: 'absolute', top: 8, right: 8,
          bgcolor: '#FB8C00', color: '#fff', borderRadius: 10,
          px: 1, py: 0.25, display: 'flex', alignItems: 'center', gap: 0.5,
        }}>
          <AutoAwesomeIcon sx={{ fontSize: 11 }} />
          <Typography sx={{ fontSize: 10, fontWeight: 700 }}>Suggested</Typography>
        </Box>
      )}
      <CardContent sx={{ p: 2 }}>
        <Typography sx={{ fontSize: 28, lineHeight: 1, mb: 1 }}>{plan.emoji}</Typography>
        <Typography variant="subtitle2" sx={{
          fontWeight: 800, fontSize: 13, mb: 0.25,
          color: plan.color,
        }}>
          {plan.distance} — {plan.level}
        </Typography>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>{plan.tagline}</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5, lineHeight: 1.5 }}>
          {plan.description}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Chip label={`${plan.weeks} weeks`} size="small" variant="outlined" sx={{ fontSize: 11 }} />
          <Chip label={`${plan.runsPerWeek}×/week`} size="small" variant="outlined" sx={{ fontSize: 11 }} />
        </Stack>
      </CardContent>
    </Card>
  );
}

function formatPace(minPerKm) {
  if (!minPerKm || !isFinite(minPerKm) || minPerKm <= 0) return '--:--';
  const min = Math.floor(minPerKm);
  const sec = Math.round((minPerKm - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

function PlanAnalytics({ analytics }) {
  if (!analytics?.weeks?.length) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography color="text.secondary">
          Complete some sessions to see plan analytics.
        </Typography>
      </Box>
    );
  }

  const { weeks, current_week } = analytics;
  const pastWeeks = weeks.filter(w => w.is_past || w.is_current);

  // Chart data
  const distChart = weeks.map(w => ({
    week: `Wk ${w.week_number}`,
    planned: w.planned_km,
    actual: w.actual_km,
    isCurrent: w.is_current,
  }));

  const completionChart = pastWeeks.map(w => ({
    week: `Wk ${w.week_number}`,
    completion: w.completion_pct,
    isCurrent: w.is_current,
  }));

  const paceChart = pastWeeks
    .filter(w => w.avg_pace > 0)
    .map(w => ({ week: `Wk ${w.week_number}`, pace: w.avg_pace, paceStr: w.pace_str }));

  // Summaries
  const completedWeeks = pastWeeks.filter(w => w.completion_pct === 100).length;
  const avgCompletion = pastWeeks.length
    ? Math.round(pastWeeks.reduce((s, w) => s + w.completion_pct, 0) / pastWeeks.length)
    : 0;
  const totalActualKm = weeks.reduce((s, w) => s + (w.actual_km || 0), 0);

  return (
    <Stack spacing={3}>
      {/* Summary chips */}
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
        <Chip label={`Week ${current_week || '–'} of ${weeks.length}`} color="primary" />
        <Chip label={`${completedWeeks} perfect weeks`} color="success" variant="outlined" />
        <Chip label={`${avgCompletion}% avg completion`} variant="outlined" />
        <Chip label={`${totalActualKm.toFixed(1)} km logged`} variant="outlined" />
      </Box>

      {/* Planned vs Actual distance */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Planned vs Actual Distance (km)</Typography>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={distChart} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#637381' }} />
              <YAxis tick={{ fontSize: 11, fill: '#637381' }} unit="km" />
              <ReTooltip
                formatter={(v, name) => [`${v} km`, name === 'planned' ? 'Planned' : 'Actual']}
                contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 12 }}
              />
              <Legend formatter={v => v === 'planned' ? 'Planned' : 'Actual'} />
              <Bar dataKey="planned" fill="#B2DFDB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" fill="#00897B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        {/* Session completion % */}
        {completionChart.length > 0 && (
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>Session Completion %</Typography>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={completionChart} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#637381' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#637381' }} domain={[0, 100]} unit="%" />
                  <ReTooltip formatter={v => [`${v}%`, 'Completion']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 12 }} />
                  <Bar dataKey="completion" radius={[4, 4, 0, 0]}>
                    {completionChart.map((d, i) => (
                      <Cell key={i} fill={d.completion === 100 ? '#43A047' : d.completion >= 66 ? '#FB8C00' : '#EF5350'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Pace trend across plan weeks */}
        {paceChart.length >= 2 && (
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 0.5 }}>Avg Pace per Week</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>Lower = faster</Typography>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={paceChart} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF0" vertical={false} />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#637381' }} />
                  <YAxis
                    tickFormatter={v => formatPace(v)}
                    tick={{ fontSize: 11, fill: '#637381' }}
                    reversed domain={['auto', 'auto']}
                  />
                  <ReTooltip
                    formatter={(_, __, p) => [p.payload.paceStr + '/km', 'Avg Pace']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #E8ECF0', fontSize: 12 }}
                  />
                  <Line type="monotone" dataKey="pace" stroke="#F4511E" strokeWidth={2.5}
                    dot={{ fill: '#F4511E', r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </Box>

      {/* Week-by-week breakdown table */}
      <Card>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Week-by-Week Breakdown</Typography>
          <Box sx={{ overflowX: 'auto' }}>
            <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <Box component="thead">
                <Box component="tr" sx={{ borderBottom: '2px solid #E8ECF0' }}>
                  {['Week', 'Dates', 'Planned', 'Actual', 'Sessions', 'Avg Pace', 'Avg HR', 'Elevation'].map(h => (
                    <Box component="th" key={h} sx={{ py: 1, px: 1.5, textAlign: 'left', fontWeight: 600, color: 'text.secondary', whiteSpace: 'nowrap' }}>{h}</Box>
                  ))}
                </Box>
              </Box>
              <Box component="tbody">
                {weeks.map(w => (
                  <Box component="tr" key={w.week_number} sx={{
                    borderBottom: '1px solid #F0F0F0',
                    bgcolor: w.is_current ? 'rgba(0,137,123,0.05)' : 'transparent',
                    '&:hover': { bgcolor: 'rgba(0,0,0,0.02)' },
                  }}>
                    <Box component="td" sx={{ py: 1, px: 1.5, fontWeight: 700 }}>
                      {w.week_number}
                      {w.is_current && <Chip label="Now" size="small" color="primary" sx={{ ml: 0.75, height: 18, fontSize: 10 }} />}
                    </Box>
                    <Box component="td" sx={{ py: 1, px: 1.5, color: 'text.secondary', whiteSpace: 'nowrap' }}>
                      {w.week_start ? new Date(w.week_start + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '–'}
                    </Box>
                    <Box component="td" sx={{ py: 1, px: 1.5 }}>{w.planned_km} km</Box>
                    <Box component="td" sx={{ py: 1, px: 1.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        {w.actual_km > 0 ? `${w.actual_km} km` : <Typography variant="caption" color="text.disabled">—</Typography>}
                        {w.actual_km > 0 && w.actual_km >= w.planned_km * 0.9 && (
                          <Chip label="✓" size="small" color="success" sx={{ height: 18, fontSize: 10 }} />
                        )}
                      </Box>
                    </Box>
                    <Box component="td" sx={{ py: 1, px: 1.5 }}>
                      <Chip
                        label={`${w.completed_sessions}/${w.total_sessions}`}
                        size="small"
                        sx={{
                          fontWeight: 600, fontSize: 11,
                          bgcolor: w.completion_pct === 100 ? '#E8F5E9' : w.completion_pct >= 66 ? '#FFF3E0' : w.completion_pct > 0 ? '#FFEBEE' : '#F5F5F5',
                          color: w.completion_pct === 100 ? '#2E7D32' : w.completion_pct >= 66 ? '#E65100' : w.completion_pct > 0 ? '#C62828' : '#9E9E9E',
                        }}
                      />
                    </Box>
                    <Box component="td" sx={{ py: 1, px: 1.5, color: w.avg_pace ? '#F4511E' : 'text.disabled', fontWeight: w.avg_pace ? 600 : 400 }}>
                      {w.pace_str ? `${w.pace_str}/km` : '—'}
                    </Box>
                    <Box component="td" sx={{ py: 1, px: 1.5, color: w.avg_hr ? '#E53935' : 'text.disabled' }}>
                      {w.avg_hr ? `${w.avg_hr} bpm` : '—'}
                    </Box>
                    <Box component="td" sx={{ py: 1, px: 1.5, color: 'text.secondary' }}>
                      {w.total_elevation > 0 ? `${w.total_elevation}m` : '—'}
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}

export default function TrainingPlan() {
  const [allWeeks, setAllWeeks] = useState({});
  const [currentWeek, setCurrentWeek] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [alert, setAlert] = useState(null);
  const [tab, setTab] = useState(0);
  const [totalWeeks, setTotalWeeks] = useState(0);
  const [showCatalog, setShowCatalog] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [startDate, setStartDate] = useState(getNextMonday());
  const [suggestion, setSuggestion] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [cancelConfirm, setCancelConfirm] = useState(false);

  useEffect(() => { document.title = 'Training Plan · Run Tracker'; }, []);
  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [prof, all, cur, suggest, analytic] = await Promise.all([
        profileApi.get().catch(() => null),
        planApi.getAll().catch(() => ({ weeks: {}, total_weeks: 0 })),
        planApi.getCurrentWeek().catch(() => null),
        planApi.getSuggestion().catch(() => null),
        planApi.getAnalytics().catch(() => null),
      ]);
      setUserProfile(prof);
      setAllWeeks(all.weeks || {});
      setTotalWeeks(all.total_weeks || 0);
      setCurrentWeek(cur);
      setSuggestion(suggest);
      setAnalytics(analytic);

      const hasSessions = (all.total_weeks || 0) > 0;
      setShowCatalog(!hasSessions);

      // Pre-select current plan if one exists
      if (prof?.race_goal && prof?.plan_level) {
        const existing = PLAN_CATALOG.find(p => p.raceGoal === prof.race_goal && p.planLevel === prof.plan_level);
        if (existing) setSelectedPlan(existing);
      } else if (suggest?.suggestedPlan) {
        const suggested = PLAN_CATALOG.find(p => p.key === suggest.suggestedPlan);
        if (suggested) setSelectedPlan(suggested);
      }

      if (prof?.plan_start_date) setStartDate(prof.plan_start_date);
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelPlan() {
    try {
      await planApi.clear();
      setCancelConfirm(false);
      await loadData();
    } catch {
      setAlert({ type: 'error', msg: 'Failed to cancel plan.' });
      setCancelConfirm(false);
    }
  }

  async function handleGenerate() {
    if (!selectedPlan) {
      setAlert({ type: 'warning', msg: 'Please select a training plan first.' });
      return;
    }
    setGenerating(true);
    setAlert(null);
    try {
      // Save to profile first
      await profileApi.update({
        race_goal: selectedPlan.raceGoal,
        plan_level: selectedPlan.planLevel,
        plan_start_date: startDate,
        race_name: userProfile?.race_name || '',
      });
      const result = await planApi.generate();
      setAlert({
        type: 'success',
        msg: `${selectedPlan.tagline} plan generated — ${result.total_weeks} weeks, ${result.total_sessions} sessions. Let's go! 🎉`,
      });
      await loadData();
      setShowCatalog(false);
    } catch (e) {
      setAlert({ type: 'error', msg: e?.response?.data?.error || 'Failed to generate plan.' });
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <CircularProgress />
    </Box>
  );

  const weekNumbers = Object.keys(allWeeks).map(Number).sort((a, b) => a - b);
  const totalSessions = weekNumbers.reduce((s, w) => s + allWeeks[w].length, 0);
  const completedSessions = weekNumbers.reduce((s, w) => s + allWeeks[w].filter(ses => ses.completed).length, 0);
  const progress = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  // ── CATALOG VIEW ──────────────────────────────────────────────────────────
  if (showCatalog) {
    return (
      <Box sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          {totalWeeks > 0 && (
            <Button startIcon={<ArrowBackIcon />} onClick={() => setShowCatalog(false)} size="small">
              Back to Plan
            </Button>
          )}
          <Box>
            <Typography variant="h5">Choose a Training Plan</Typography>
            <Typography variant="body2" color="text.secondary">
              Runner's World inspired plans · Pick the one that fits you
            </Typography>
          </Box>
        </Box>

        {alert && (
          <Alert severity={alert.type} sx={{ mb: 2 }} onClose={() => setAlert(null)}>{alert.msg}</Alert>
        )}

        {/* Smart suggestion banner */}
        {suggestion && (
          <Box sx={{
            mb: 3, p: 2.5, borderRadius: 3,
            background: 'linear-gradient(135deg, #FB8C00 0%, #FFD54F 100%)',
            color: '#fff',
          }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
              <AutoAwesomeIcon sx={{ fontSize: 24, flexShrink: 0, mt: 0.25 }} />
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                  We suggest: {suggestion.planLabel}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.95, mt: 0.5, lineHeight: 1.5 }}>
                  {suggestion.reason}
                </Typography>
              </Box>
            </Box>
          </Box>
        )}

        {/* Plan grid */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {PLAN_CATALOG.map(p => (
            <Grid item xs={12} sm={6} md={3} key={p.key}>
              <PlanCard
                plan={p}
                selected={selectedPlan?.key === p.key}
                suggested={suggestion?.suggestedPlan === p.key}
                onClick={setSelectedPlan}
              />
            </Grid>
          ))}
        </Grid>

        {/* Selection panel */}
        {selectedPlan && (
          <Card sx={{ border: `2px solid ${selectedPlan.color}`, borderRadius: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6">
                    {selectedPlan.emoji} {selectedPlan.distance} — {selectedPlan.level}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedPlan.tagline} · {selectedPlan.weeks} weeks · {selectedPlan.runsPerWeek} runs/week
                  </Typography>
                </Box>
                <TextField
                  label="Plan Start Date"
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  size="small"
                  InputLabelProps={{ shrink: true }}
                  helperText={`Starts ${new Date(startDate + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}`}
                  sx={{ minWidth: 190 }}
                />
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleGenerate}
                  disabled={generating}
                  sx={{ bgcolor: selectedPlan.color, '&:hover': { bgcolor: selectedPlan.color, filter: 'brightness(0.9)' }, minWidth: 180 }}
                >
                  {generating ? 'Generating…' : `Start ${selectedPlan.distance} ${selectedPlan.level} Plan`}
                </Button>
              </Box>
            </CardContent>
          </Card>
        )}
      </Box>
    );
  }

  // ── WEEKLY PLAN VIEW ──────────────────────────────────────────────────────
  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Typography variant="h5">Training Plan</Typography>
          {userProfile?.race_goal && (
            <Typography color="text.secondary" variant="body2">
              {RACE_NAMES[userProfile.race_goal]}
              {userProfile.plan_level ? ` · ${LEVEL_NAMES[userProfile.plan_level]}` : ''}
              {' · '}Runner's World Plan
              {userProfile.plan_start_date
                ? ` · Started ${new Date(userProfile.plan_start_date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
                : ''}
            </Typography>
          )}
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={() => setShowCatalog(true)}>Change Plan</Button>
          <Button variant="outlined" color="error" onClick={() => setCancelConfirm(true)}>Cancel Plan</Button>
        </Stack>
      </Box>

      {alert && (
        <Alert severity={alert.type} sx={{ mb: 2 }} onClose={() => setAlert(null)}>{alert.msg}</Alert>
      )}

      {/* Overall progress */}
      {totalSessions > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="subtitle1">Overall Progress</Typography>
              <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 700 }}>
                {completedSessions} of {totalSessions} sessions · {progress}%
              </Typography>
            </Box>
            <LinearProgress variant="determinate" value={progress} sx={{ borderRadius: 2, height: 8 }} />
          </CardContent>
        </Card>
      )}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="Current Week" />
        <Tab label="Full Plan" />
        <Tab label="Analytics" />
      </Tabs>

      {tab === 0 && currentWeek && (() => {
        const todayStr = new Date().toISOString().split('T')[0];
        return (
          <Box>
            <Typography variant="h6" sx={{ mb: 2 }}>{currentWeek.week ? `Week ${currentWeek.week}` : 'Current Week'}</Typography>
            {currentWeek.sessions?.length === 0 ? (
              <Typography color="text.secondary">No sessions for the current week.</Typography>
            ) : (
              <Grid container spacing={2}>
                {currentWeek.sessions.map(session => {
                  const isPast   = session.session_date < todayStr;
                  const isToday  = session.session_date === todayStr;
                  const missed   = !session.completed && isPast && !isToday;
                  const upcoming = !session.completed && !isPast && !isToday;

                  const borderColor = session.completed ? '#43A047'
                    : missed  ? '#EF5350'
                    : isToday ? SESSION_COLORS[session.session_type]
                    : '#E8ECF0';

                  const bgColor = session.completed ? 'rgba(67,160,71,0.05)'
                    : missed  ? 'rgba(239,83,80,0.04)'
                    : SESSION_BG[session.session_type];

                  return (
                    <Grid item xs={12} sm={6} md={4} key={session.id}>
                      <Card sx={{ border: `2px solid ${borderColor}`, height: '100%' }}>
                        <CardContent sx={{ p: 2.5, bgcolor: bgColor }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Chip label={DAY_NAMES[session.day_of_week]} size="small"
                              sx={{ bgcolor: SESSION_COLORS[session.session_type], color: '#fff', fontWeight: 700 }} />
                            {session.completed && <CheckCircleIcon sx={{ color: 'success.main' }} />}
                            {missed   && <Chip label="Missed" size="small" color="error" variant="outlined" sx={{ height: 20, fontSize: 11 }} />}
                            {isToday  && !session.completed && <Chip label="Today" size="small" color="primary" sx={{ height: 20, fontSize: 11 }} />}
                            {upcoming && <Chip label="Upcoming" size="small" variant="outlined" sx={{ height: 20, fontSize: 11, color: 'text.disabled' }} />}
                          </Box>
                          <Typography variant="h6" sx={{ fontWeight: 700, color: SESSION_COLORS[session.session_type] }}>
                            {SESSION_LABELS[session.session_type]}
                          </Typography>
                          {session.target_distance_km > 0 && (
                            <Typography variant="h4" sx={{ fontWeight: 700, my: 0.75 }}>
                              {session.target_distance_km} km
                            </Typography>
                          )}
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {new Date(session.session_date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}
                          </Typography>
                          {session.description && (
                            <Typography variant="caption" color="text.secondary"
                              sx={{ display: 'block', mt: 0.75, fontStyle: 'italic', lineHeight: 1.5 }}>
                              {session.description}
                            </Typography>
                          )}
                          {isToday && !session.completed && (
                            <Box sx={{ mt: 1 }}>
                              <Chip label="Run today!" size="small" color="primary" />
                            </Box>
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            )}
          </Box>
        );
      })()}

      <Dialog open={cancelConfirm} onClose={() => setCancelConfirm(false)} maxWidth="xs">
        <DialogTitle>Cancel Training Plan?</DialogTitle>
        <DialogContent>
          <Typography>This will delete all scheduled training sessions. Your completed runs will not be affected.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelConfirm(false)}>Keep Plan</Button>
          <Button variant="contained" color="error" onClick={handleCancelPlan}>Cancel Plan</Button>
        </DialogActions>
      </Dialog>

      {tab === 2 && <PlanAnalytics analytics={analytics} />}

      {tab === 1 && (
        <Stack spacing={3}>
          {weekNumbers.map(weekNum => {
            const sessions = allWeeks[weekNum];
            const done = sessions.filter(s => s.completed).length;
            const total = sessions.length;
            const isCurrentWeek = currentWeek?.week === weekNum;

            return (
              <Card key={weekNum} sx={{
                border: isCurrentWeek ? '2px solid' : '1px solid #E8ECF0',
                borderColor: isCurrentWeek ? 'primary.main' : undefined,
              }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="h6">Week {weekNum}</Typography>
                      {isCurrentWeek && <Chip label="Current" size="small" color="primary" />}
                      {done === total && total > 0 && <Chip label="Complete ✓" size="small" color="success" />}
                    </Box>
                    <Typography variant="body2" color="text.secondary">{done}/{total} done</Typography>
                  </Box>
                  <Grid container spacing={1.5}>
                    {sessions.map(session => (
                      <Grid item xs={12} sm={6} md={3} key={session.id}>
                        <Box sx={{
                          p: 1.5, borderRadius: 2,
                          bgcolor: session.completed ? 'rgba(67,160,71,0.08)' : SESSION_BG[session.session_type],
                          border: `1px solid ${session.completed ? 'rgba(67,160,71,0.3)' : SESSION_COLORS[session.session_type]}40`,
                        }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: SESSION_COLORS[session.session_type] }}>
                              {DAY_NAMES[session.day_of_week]} · {SESSION_LABELS[session.session_type]}
                            </Typography>
                            {session.completed && <CheckCircleIcon sx={{ color: 'success.main', fontSize: 16 }} />}
                          </Box>
                          {session.target_distance_km > 0 && (
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>{session.target_distance_km}km</Typography>
                          )}
                          {session.description && (
                            <Typography variant="caption" color="text.secondary"
                              sx={{ fontStyle: 'italic', lineHeight: 1.4, display: 'block' }}>
                              {session.description}
                            </Typography>
                          )}
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
