import React, { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Grid,
  Chip, CircularProgress, Stack, Avatar, Tooltip as MuiTooltip,
  LinearProgress, Button,
} from '@mui/material';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useNavigate } from 'react-router-dom';
import { plan, profile as profileApi, strava as stravaApi, races as racesApi, runs as runsApi } from '../api';
import ParkrunWidget from '../components/ParkrunWidget';
import NewsWidget from '../components/NewsWidget';

const SESSION_COLORS = { easy: '#4DB6AC', tempo: '#FB8C00', long: '#7E57C2', race: '#E53935', interval: '#E91E63' };
const SESSION_LABELS = { easy: 'Easy Run', tempo: 'Tempo', long: 'Long Run', race: 'RACE DAY', interval: 'Intervals' };

function StatCard({ label, value, sub, icon, color = 'primary.main' }) {
  return (
    <Card sx={{ height: '100%', width: '100%' }}>
      <CardContent sx={{ p: 2.5, height: '100%', boxSizing: 'border-box' }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', height: '100%' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>{label}</Typography>
            <Typography variant="h4" sx={{ fontWeight: 700, mt: 0.5, color }}>{value}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ minHeight: 18 }}>{sub ?? ''}</Typography>
          </Box>
          <Avatar sx={{ bgcolor: `${color}18`, color, width: 44, height: 44, flexShrink: 0 }}>{icon}</Avatar>
        </Box>
      </CardContent>
    </Card>
  );
}

function WeeklyGoalRing({ current, goal, runKm, walkKm }) {
  const pct = goal > 0 ? Math.min(100, Math.round((current / goal) * 100)) : 0;
  const done = pct >= 100;
  const color = done ? '#43A047' : pct >= 60 ? '#00897B' : '#FB8C00';
  const hasBreakdown = runKm > 0 && walkKm > 0;
  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2.5, height: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>Weekly Goal</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1, flex: 1 }}>
          <Box sx={{ position: 'relative', display: 'inline-flex' }}>
            <CircularProgress variant="determinate" value={pct} size={64}
              sx={{ color, '& .MuiCircularProgress-circle': { strokeLinecap: 'round' } }} />
            <CircularProgress variant="determinate" value={100} size={64}
              sx={{ color: 'divider', position: 'absolute', left: 0, top: 0,
                '& .MuiCircularProgress-circle': { strokeLinecap: 'round' } }} />
            <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, fontSize: 11, color }}>
                {pct}%
              </Typography>
            </Box>
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color, lineHeight: 1 }}>
              {current.toFixed(1)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              / {goal} km this week
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: 10 }}>
              {done ? '🎉 Goal smashed!' : `${(goal - current).toFixed(1)} km to go`}
            </Typography>
            {hasBreakdown && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: 10, mt: 0.5 }}>
                🏃 {runKm.toFixed(1)} km · 🚶 {walkKm.toFixed(1)} km
              </Typography>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  useEffect(() => { document.title = 'Dashboard · Run Tracker'; }, []);
  const [summary, setSummary] = useState(null);
  const [currentWeek, setCurrentWeek] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stravaSync, setStravaSync] = useState(null);
  const [nextRace, setNextRace] = useState(null);
  const [runStats, setRunStats] = useState(null);
  const [recentRuns, setRecentRuns] = useState([]);

  useEffect(() => {
    stravaApi.getStatus().then(status => {
      if (status?.connected) {
        setStravaSync('syncing');
        stravaApi.sync()
          .then(result => setStravaSync(result))
          .catch(() => setStravaSync(null));
      }
    }).catch(() => {});

    racesApi.getUpcoming().then(r => setNextRace(r[0] ?? null)).catch(() => {});
    runsApi.getRecent().then(r => setRecentRuns(r.slice(0, 5))).catch(() => {});

    Promise.all([
      plan.getCurrentWeek().catch(() => null),
      profileApi.get().catch(() => null),
      runsApi.getStats('week').catch(() => null),
    ]).then(([weekPlan, prof, stats]) => {
      setSummary({ streaks: {run:0}, week_runs: {total:0,completed:0} });
      setCurrentWeek(weekPlan);
      setUserProfile(prof);
      setRunStats(stats);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <CircularProgress color="primary" />
    </Box>
  );

  const runStreak = runStats?.run_streak ?? summary?.streaks?.run ?? 0;
  const longestStreak = runStats?.longest_streak ?? 0;
  const weekRunsDone = summary?.week_runs?.completed ?? 0;
  const weekRunsTotal = summary?.week_runs?.total ?? 0;
  const weeklyGoal = userProfile?.weekly_goal_km ?? 0;
  const weeklyDone = runStats?.this_week?.distance_km ?? 0;
  const weeklyRunKm = runStats?.this_week?.run_km ?? 0;
  const weeklyWalkKm = runStats?.this_week?.walk_km ?? 0;

  // Compliance dots for current week sessions
  const complianceSessions = currentWeek?.sessions ?? [];
  const compliancePct = weekRunsTotal > 0 ? Math.round((weekRunsDone / weekRunsTotal) * 100) : 0;

  return (
    <Box sx={{ p: 3 }}>

      {/* Race countdown banner */}
      {nextRace && (() => {
        const today = new Date(); today.setHours(0,0,0,0);
        const raceDate = new Date(nextRace.date + 'T00:00:00');
        const days = Math.round((raceDate - today) / 86400000);
        const isToday = days === 0;
        const isSoon = days > 0 && days <= 14;
        return (
          <Box sx={{
            mb: 3, p: 2, borderRadius: 3,
            background: isToday
              ? 'linear-gradient(135deg, #E53935 0%, #EF9A9A 100%)'
              : isSoon
              ? 'linear-gradient(135deg, #FB8C00 0%, #FFD54F 100%)'
              : 'linear-gradient(135deg, #00897B 0%, #4DB6AC 100%)',
            color: '#fff',
            display: 'flex', alignItems: 'center', gap: 2,
            px: 3,
          }}>
            <EmojiEventsIcon sx={{ fontSize: 36, flexShrink: 0 }} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {nextRace.name}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                {nextRace.location ? `📍 ${nextRace.location} · ` : ''}
                {new Date(nextRace.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </Typography>
            </Box>
            <Box sx={{ textAlign: 'right', flexShrink: 0, pl: 1 }}>
              {isToday ? (
                <Typography variant="h5" sx={{ fontWeight: 800 }}>RACE DAY!</Typography>
              ) : (
                <>
                  <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1 }}>{days}</Typography>
                  <Typography variant="caption" sx={{ opacity: 0.85 }}>days to go</Typography>
                </>
              )}
            </Box>
          </Box>
        );
      })()}

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h5">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'} 👋
        </Typography>
        {stravaSync === 'syncing' && (
          <Chip icon={<CircularProgress size={14} />} label="Syncing Strava…" size="small" variant="outlined" />
        )}
        {stravaSync && stravaSync !== 'syncing' && stravaSync.imported > 0 && (
          <Chip label={`✓ ${stravaSync.imported} new run${stravaSync.imported !== 1 ? 's' : ''} from Strava`}
            color="secondary" size="small" />
        )}
      </Box>

      {/* Stats row — 4 cards */}
      <Grid container spacing={2} sx={{ mb: 3 }} alignItems="stretch">
        <Grid item xs={12} sm={6} md={3} sx={{ display: 'flex' }}>
          {weeklyGoal > 0
            ? <WeeklyGoalRing current={weeklyDone} goal={weeklyGoal} runKm={weeklyRunKm} walkKm={weeklyWalkKm} />
            : <StatCard label="This Week" value={`${weeklyDone.toFixed(1)} km`}
                sub="Distance so far"
                icon={<DirectionsRunIcon />} color="#00897B" />}
        </Grid>
        <Grid item xs={12} sm={6} md={3} sx={{ display: 'flex' }}>
          <StatCard label="Current Streak" value={`${runStreak}d`}
            sub={runStreak >= 7 ? '🔥 On fire!' : runStreak >= 3 ? '✅ Keep it up' : 'Start running!'}
            icon={<LocalFireDepartmentIcon />} color="#F4511E" />
        </Grid>
        <Grid item xs={12} sm={6} md={3} sx={{ display: 'flex' }}>
          <StatCard label="Longest Streak" value={`${longestStreak}d`}
            sub="Personal best streak"
            icon={<LocalFireDepartmentIcon />} color="#7E57C2" />
        </Grid>
        <Grid item xs={12} sm={6} md={3} sx={{ display: 'flex' }}>
          <StatCard label="Activities This Week" value={runStats?.this_week?.run_count ?? 0}
            sub={weeklyWalkKm > 0 ? `🏃 ${weeklyRunKm.toFixed(1)} km · 🚶 ${weeklyWalkKm.toFixed(1)} km` : `${weeklyDone.toFixed(1)} km total`}
            icon={<DirectionsRunIcon />} color="#FB8C00" />
        </Grid>
      </Grid>

      {/* Compliance dots row (full width, only when on a plan) */}
      {complianceSessions.length > 0 && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12}>
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
                    This Week's Training Plan
                  </Typography>
                  <Chip
                    label={`${compliancePct}% complete`}
                    size="small"
                    color={compliancePct >= 100 ? 'success' : compliancePct >= 50 ? 'warning' : 'default'}
                  />
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
                  {complianceSessions.map(s => {
                    const isPast = new Date(s.session_date + 'T23:59:59') < new Date();
                    return (
                      <MuiTooltip key={s.id}
                        title={`${SESSION_LABELS[s.session_type] ?? s.session_type} · ${s.target_distance_km}km · ${s.session_date}`}
                        arrow>
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
                          <Box sx={{
                            width: 28, height: 28, borderRadius: '50%',
                            bgcolor: s.completed ? SESSION_COLORS[s.session_type] ?? 'primary.main' : isPast ? 'error.light' : 'divider',
                            border: `2px solid ${s.completed ? SESSION_COLORS[s.session_type] ?? '#00897B' : isPast ? '#E53935' : '#ccc'}`,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'default',
                          }}>
                            {s.completed && <CheckCircleIcon sx={{ fontSize: 14, color: '#fff' }} />}
                            {!s.completed && isPast && <Typography sx={{ fontSize: 10, color: '#fff', fontWeight: 700 }}>✗</Typography>}
                          </Box>
                          <Typography variant="caption" sx={{ fontSize: 9, color: 'text.secondary' }}>
                            {new Date(s.session_date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' })}
                          </Typography>
                        </Box>
                      </MuiTooltip>
                    );
                  })}
                </Box>
                <LinearProgress variant="determinate" value={compliancePct}
                  color={compliancePct >= 100 ? 'success' : 'primary'} sx={{ height: 6 }} />
                <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                  {compliancePct >= 100 ? '🎉 Perfect week! All sessions completed.'
                    : compliancePct >= 60 ? '💪 Good progress — keep pushing!'
                    : compliancePct > 0 ? '📅 Getting started — every run counts.'
                    : 'No sessions completed yet this week.'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Grid container spacing={2}>
        {/* This Week's Training */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <DirectionsRunIcon color="secondary" />
                  <Typography variant="h6">
                    {currentWeek ? `Week ${currentWeek.week} Training` : 'Training Plan'}
                  </Typography>
                </Box>
                {weekRunsTotal > 0 && (
                  <Chip label={`${weekRunsDone}/${weekRunsTotal} done`} size="small"
                    color={weekRunsDone === weekRunsTotal ? 'success' : 'default'}
                    variant={weekRunsDone === weekRunsTotal ? 'filled' : 'outlined'} />
                )}
              </Box>
              {!currentWeek || !currentWeek.sessions?.length ? (
                <Typography variant="body2" color="text.secondary">
                  No training plan yet. Set up your race goal in Profile.
                </Typography>
              ) : (
                <Stack spacing={1.5}>
                  {currentWeek.sessions.map(session => (
                    <Box key={session.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5,
                      p: 1.5, borderRadius: 2,
                      bgcolor: session.completed ? 'rgba(67,160,71,0.08)' : 'rgba(0,0,0,0.02)',
                      border: `1px solid ${session.completed ? 'rgba(67,160,71,0.2)' : '#E8ECF0'}` }}>
                      {session.completed
                        ? <CheckCircleIcon sx={{ color: 'success.main', fontSize: 20 }} />
                        : <RadioButtonUncheckedIcon sx={{ color: 'text.disabled', fontSize: 20 }} />}
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: SESSION_COLORS[session.session_type] }}>
                          {SESSION_LABELS[session.session_type]}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {session.target_distance_km}km · {session.session_date}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Runs */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <DirectionsRunIcon color="primary" sx={{ fontSize: 22 }} />
                <Typography variant="h6">Recent Runs</Typography>
              </Box>
              {recentRuns.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No runs yet.</Typography>
              ) : (
                <>
                  <Stack spacing={1}>
                    {recentRuns.map(run => {
                      const pace = run.avg_pace_min_per_km ?? (run.moving_time_seconds && run.distance_km
                        ? run.moving_time_seconds / 60 / run.distance_km : null);
                      const paceStr = pace ? `${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2,'0')}/km` : null;
                      return (
                        <Box key={run.id}
                          onClick={() => navigate(`/run/${run.id}`)}
                          sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5,
                            borderRadius: 2, cursor: 'pointer',
                            border: '1px solid', borderColor: 'divider',
                            '&:hover': { bgcolor: 'action.hover' } }}>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                              {run.strava_name || run.notes || `${run.distance_km?.toFixed(1)} km run`}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {new Date(run.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                              {paceStr && ` · ${paceStr}`}
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main', flexShrink: 0 }}>
                            {run.distance_km?.toFixed(1)} km
                          </Typography>
                        </Box>
                      );
                    })}
                  </Stack>
                  <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'flex-end', mr: -1 }}>
                    <Button size="small" onClick={() => navigate('/insights')} endIcon={<ChevronRightIcon />} sx={{ fontSize: 12 }}>
                      View all runs
                    </Button>
                  </Box>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      {/* Parkrun + News row */}
      <Grid container spacing={2} sx={{ mt: 0.5 }}>
        <Grid item xs={12} md={5}>
          <ParkrunWidget />
        </Grid>
        <Grid item xs={12} md={7}>
          <NewsWidget />
        </Grid>
      </Grid>
    </Box>
  );
}
