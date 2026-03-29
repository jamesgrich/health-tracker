import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, TextField, Button,
  Grid, Select, MenuItem, FormControl, InputLabel,
  Alert, Stack, Chip, CircularProgress, LinearProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Tooltip,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import LinkIcon from '@mui/icons-material/Link';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import SyncIcon from '@mui/icons-material/Sync';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import { profile as profileApi, plan as planApi, strava as stravaApi, shoes as shoesApi } from '../api';

const RACE_OPTIONS = [
  { value: '5k',       label: '5K',            weeks: { beginner: 8,  intermediate: 8  }, runs: { beginner: 3, intermediate: 4 } },
  { value: '10k',      label: '10K',           weeks: { beginner: 10, intermediate: 10 }, runs: { beginner: 3, intermediate: 4 } },
  { value: 'half',     label: 'Half Marathon', weeks: { beginner: 14, intermediate: 16 }, runs: { beginner: 4, intermediate: 5 } },
  { value: 'marathon', label: 'Marathon',      weeks: { beginner: 18, intermediate: 18 }, runs: { beginner: 4, intermediate: 5 } },
];

const LEVEL_OPTIONS = [
  { value: 'beginner',     label: 'Beginner',     description: 'New to this distance or returning after a break' },
  { value: 'intermediate', label: 'Intermediate', description: 'Comfortable at the distance below, aiming for a PB' },
];

function ShoeDialog({ open, shoe, onClose, onSave }) {
  const [form, setForm] = useState({ name: '', brand: '', max_km: 800, notes: '', strava_gear_id: '' });

  useEffect(() => {
    if (shoe) {
      setForm({ name: shoe.name ?? '', brand: shoe.brand ?? '', max_km: shoe.max_km ?? 800,
        notes: shoe.notes ?? '', strava_gear_id: shoe.strava_gear_id ?? '' });
    } else {
      setForm({ name: '', brand: '', max_km: 800, notes: '', strava_gear_id: '' });
    }
  }, [shoe, open]);

  function set(f, v) { setForm(p => ({ ...p, [f]: v })); }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{shoe ? 'Edit Shoe' : 'Add Shoe'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Name *" value={form.name} onChange={e => set('name', e.target.value)} fullWidth />
          <TextField label="Brand" value={form.brand} onChange={e => set('brand', e.target.value)} fullWidth />
          <TextField label="Max km (retire at)" type="number" value={form.max_km}
            onChange={e => set('max_km', Number(e.target.value))} fullWidth />
          <TextField label="Notes" value={form.notes} onChange={e => set('notes', e.target.value)} fullWidth multiline rows={2} />
          <TextField label="Strava Gear ID (optional)" value={form.strava_gear_id}
            onChange={e => set('strava_gear_id', e.target.value)} fullWidth
            helperText="e.g. g12345678 — auto-matches gear from Strava" />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={() => onSave(form)} disabled={!form.name}>
          {shoe ? 'Save' : 'Add'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function Profile() {
  const [form, setForm] = useState({
    race_goal: '5k',
    plan_level: 'beginner',
    race_name: '',
    plan_start_date: '',
    weekly_goal_km: '',
  });
  const [stravaForm, setStravaForm] = useState({ client_id: '', client_secret: '' });
  const [stravaStatus, setStravaStatus] = useState(null);
  const [stravaConnecting, setStravaConnecting] = useState(false);
  const [stravaSyncing, setStravaSyncing] = useState(false);
  const [stravaAlert, setStravaAlert] = useState(null);
  const [alert, setAlert] = useState(null);
  const [saving, setSaving] = useState(false);
  const [planStats, setPlanStats] = useState(null);
  const [shoeList, setShoeList] = useState([]);
  const [shoeDialog, setShoeDialog] = useState({ open: false, shoe: null });

  useEffect(() => { document.title = 'Profile · Run Tracker'; return () => { document.title = 'Run Tracker'; }; }, []);

  useEffect(() => {
    profileApi.get().then(p => {
      if (p) setForm({
        race_goal: p.race_goal ?? '5k',
        plan_level: p.plan_level ?? 'beginner',
        race_name: p.race_name ?? '',
        plan_start_date: p.plan_start_date ?? '',
        weekly_goal_km: p.weekly_goal_km ?? '',
      });
    }).catch(() => {});
    planApi.getAll().then(d => setPlanStats(d)).catch(() => {});
    stravaApi.getStatus().then(setStravaStatus).catch(() => {});
    shoesApi.list().then(setShoeList).catch(() => {});
  }, []);

  async function handleStravaConnect() {
    if (!stravaForm.client_id || !stravaForm.client_secret) {
      setStravaAlert({ type: 'warning', msg: 'Enter your Client ID and Client Secret first.' });
      return;
    }
    setStravaConnecting(true);
    try {
      const { url } = await stravaApi.getAuthUrl(stravaForm.client_id, stravaForm.client_secret);
      window.location.href = url;
    } catch (e) {
      setStravaAlert({ type: 'error', msg: 'Failed to build auth URL.' });
      setStravaConnecting(false);
    }
  }

  async function handleStravaSync() {
    setStravaSyncing(true);
    setStravaAlert(null);
    try {
      const result = await stravaApi.sync();
      setStravaAlert({
        type: 'success',
        msg: `Synced! ${result.imported} new run${result.imported !== 1 ? 's' : ''} imported${result.skipped ? `, ${result.skipped} already existed` : ''}.`,
      });
      const status = await stravaApi.getStatus();
      setStravaStatus(status);
    } catch (e) {
      setStravaAlert({ type: 'error', msg: e?.response?.data?.error || 'Sync failed.' });
    } finally {
      setStravaSyncing(false);
    }
  }

  async function handleStravaDisconnect() {
    await stravaApi.disconnect();
    setStravaStatus({ connected: false });
    setStravaAlert({ type: 'info', msg: 'Strava disconnected.' });
  }

  function set(field, val) {
    setForm(f => ({ ...f, [field]: val }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      await profileApi.update({ ...form, weekly_goal_km: Number(form.weekly_goal_km) || 0 });
      setAlert({ type: 'success', msg: 'Profile saved! Go to Training Plan to generate your plan.' });
    } catch (e) {
      setAlert({ type: 'error', msg: 'Failed to save profile.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleShoeAdd(data) {
    const shoe = await shoesApi.create(data);
    setShoeList(p => [shoe, ...p]);
    setShoeDialog({ open: false, shoe: null });
  }

  async function handleShoeEdit(data) {
    const shoe = await shoesApi.update(shoeDialog.shoe.id, { ...data, retired: shoeDialog.shoe.retired });
    setShoeList(p => p.map(s => s.id === shoe.id ? shoe : s));
    setShoeDialog({ open: false, shoe: null });
  }

  async function handleShoeDelete(id) {
    if (!window.confirm('Delete this shoe? It will be unassigned from all runs.')) return;
    await shoesApi.delete(id);
    setShoeList(p => p.filter(s => s.id !== id));
  }

  async function handleShoeRetire(shoe) {
    const updated = await shoesApi.update(shoe.id, { ...shoe, retired: shoe.retired ? 0 : 1 });
    setShoeList(p => p.map(s => s.id === updated.id ? updated : s));
  }

  const selectedRace = RACE_OPTIONS.find(r => r.value === form.race_goal);
  const selectedLevel = LEVEL_OPTIONS.find(l => l.value === form.plan_level) ?? LEVEL_OPTIONS[0];
  const hasPlan = planStats && Object.keys(planStats.weeks || {}).length > 0;
  const activeShoes = shoeList.filter(s => !s.retired);
  const retiredShoes = shoeList.filter(s => s.retired);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ mb: 3 }}>Profile & Settings</Typography>

      <Grid container spacing={3}>
        {/* Race Goal */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 0.5 }}>Race Goal</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                Set your target race and start date. The training plan will be built around this.
              </Typography>

              {alert && (
                <Alert severity={alert.type} sx={{ mb: 2 }} onClose={() => setAlert(null)}>
                  {alert.msg}
                </Alert>
              )}

              <Stack spacing={2.5}>
                <FormControl fullWidth>
                  <InputLabel>Race Distance</InputLabel>
                  <Select value={form.race_goal} label="Race Distance"
                    onChange={e => set('race_goal', e.target.value)}>
                    {RACE_OPTIONS.map(r => (
                      <MenuItem key={r.value} value={r.value}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                          <span>{r.label}</span>
                          <Chip label={`${r.weeks[form.plan_level ?? 'beginner']} wks · ${r.runs[form.plan_level ?? 'beginner']}x/wk`} size="small" variant="outlined" />
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Level</InputLabel>
                  <Select value={form.plan_level} label="Level"
                    onChange={e => set('plan_level', e.target.value)}>
                    {LEVEL_OPTIONS.map(l => (
                      <MenuItem key={l.value} value={l.value}>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{l.label}</Typography>
                          <Typography variant="caption" color="text.secondary">{l.description}</Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                {selectedRace && (
                  <Box sx={{ p: 2, bgcolor: 'primary.main', borderRadius: 2, color: '#fff' }}>
                    <Typography variant="subtitle2">{selectedRace.label} · {selectedLevel.label}</Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      {selectedRace.weeks[form.plan_level]} weeks · {selectedRace.runs[form.plan_level]} runs per week
                    </Typography>
                    <Typography variant="caption" sx={{ opacity: 0.75 }}>Runner's World inspired plan</Typography>
                  </Box>
                )}

                <TextField
                  fullWidth
                  label="Race / Plan Name (optional)"
                  value={form.race_name}
                  onChange={e => set('race_name', e.target.value)}
                  placeholder="e.g. Parkrun, City 10K..."
                />

                <TextField
                  fullWidth
                  label="Plan Start Date"
                  type="date"
                  value={form.plan_start_date}
                  onChange={e => set('plan_start_date', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  helperText="The plan starts on the Monday of this week"
                />

                <TextField
                  fullWidth
                  label="Weekly Distance Goal (km)"
                  type="number"
                  value={form.weekly_goal_km}
                  onChange={e => set('weekly_goal_km', e.target.value)}
                  inputProps={{ min: 0, step: 1 }}
                  helperText="Shows a progress ring on the Dashboard. Set to 0 to hide."
                />

                {hasPlan && (
                  <Alert severity="info">
                    You have an existing plan. Saving and regenerating will reset all progress.
                  </Alert>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Points guide */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>Points Guide</Typography>
              <Grid container spacing={2}>
                {[
                  { label: '🏃 Planned run completed', pts: '+20 + 2/km' },
                  { label: '🏃 Unplanned run',        pts: '+10 + 2/km' },
                ].map(item => (
                  <Grid item xs={12} key={item.label}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="body2">{item.label}</Typography>
                      <Chip label={item.pts} size="small"
                        sx={{ bgcolor: '#00897B18', color: 'primary.main', fontWeight: 700 }} />
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Shoe Rotation */}
        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <DirectionsRunIcon color="primary" />
                  <Typography variant="h6">Shoe Rotation</Typography>
                </Box>
                <Button startIcon={<AddIcon />} variant="outlined" size="small"
                  onClick={() => setShoeDialog({ open: true, shoe: null })}>
                  Add Shoe
                </Button>
              </Box>

              {shoeList.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No shoes yet. Add your running shoes to track mileage and know when to replace them.
                </Typography>
              )}

              <Stack spacing={2}>
                {activeShoes.map(shoe => {
                  const pct = shoe.max_km > 0 ? Math.min(100, Math.round((shoe.total_km / shoe.max_km) * 100)) : 0;
                  const isWarn = pct >= 80;
                  const isDanger = pct >= 100;
                  return (
                    <Box key={shoe.id} sx={{ p: 2, borderRadius: 2, border: '1px solid',
                      borderColor: isDanger ? 'error.light' : isWarn ? 'warning.light' : 'divider',
                      bgcolor: isDanger ? 'rgba(229,57,53,0.04)' : isWarn ? 'rgba(251,140,0,0.04)' : 'transparent' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            {isDanger ? '🚨' : isWarn ? '⚠️' : '👟'} {shoe.name}
                            {shoe.brand && <Typography component="span" variant="caption" color="text.secondary"> · {shoe.brand}</Typography>}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {shoe.total_km} / {shoe.max_km} km · {shoe.run_count} runs
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          <Tooltip title="Retire shoe">
                            <IconButton size="small" onClick={() => handleShoeRetire(shoe)}>
                              <CheckCircleIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => setShoeDialog({ open: true, shoe })}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" color="error" onClick={() => handleShoeDelete(shoe.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={pct}
                        color={isDanger ? 'error' : isWarn ? 'warning' : 'primary'}
                        sx={{ height: 8 }}
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                        {isDanger ? 'Replace these shoes!' : isWarn ? `${shoe.max_km - shoe.total_km} km left before retirement` : `${pct}% used`}
                      </Typography>
                    </Box>
                  );
                })}
              </Stack>

              {retiredShoes.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    RETIRED SHOES ({retiredShoes.length})
                  </Typography>
                  <Stack spacing={1} sx={{ mt: 1 }}>
                    {retiredShoes.map(shoe => (
                      <Box key={shoe.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        p: 1.5, borderRadius: 2, bgcolor: 'background.default', opacity: 0.7 }}>
                        <Typography variant="body2">
                          🗃 {shoe.name}{shoe.brand ? ` · ${shoe.brand}` : ''} · {shoe.total_km} km
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          <Tooltip title="Un-retire">
                            <Button size="small" variant="outlined" onClick={() => handleShoeRetire(shoe)}>
                              Restore
                            </Button>
                          </Tooltip>
                          <Tooltip title="Delete">
                            <IconButton size="small" color="error" onClick={() => handleShoeDelete(shoe.id)}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Strava */}
        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box component="img"
                  src="https://upload.wikimedia.org/wikipedia/commons/c/cb/Strava_Logo.svg"
                  alt="Strava" sx={{ height: 24 }} />
                <Typography variant="h6">Strava Integration</Typography>
                {stravaStatus?.connected && (
                  <Chip icon={<CheckCircleIcon />} label={`Connected as ${stravaStatus.athlete_name}`}
                    color="success" size="small" />
                )}
              </Box>

              {stravaAlert && (
                <Alert severity={stravaAlert.type} sx={{ mb: 2 }} onClose={() => setStravaAlert(null)}>
                  {stravaAlert.msg}
                </Alert>
              )}

              {stravaStatus?.connected ? (
                <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                  {stravaStatus.last_sync_at && (
                    <Typography variant="body2" color="text.secondary">
                      Last sync: {new Date(stravaStatus.last_sync_at * 1000).toLocaleString()}
                    </Typography>
                  )}
                  <Button variant="contained" startIcon={stravaSyncing ? <CircularProgress size={16} color="inherit" /> : <SyncIcon />}
                    onClick={handleStravaSync} disabled={stravaSyncing}>
                    {stravaSyncing ? 'Syncing…' : 'Sync Now'}
                  </Button>
                  <Button variant="outlined" color="error" startIcon={<LinkOffIcon />}
                    onClick={handleStravaDisconnect}>
                    Disconnect
                  </Button>
                </Stack>
              ) : (
                <Stack spacing={2}>
                  <Typography variant="body2" color="text.secondary">
                    Register a free API app at{' '}
                    <strong>strava.com/settings/api</strong>{' '}
                    to get your Client ID and Secret. Set the "Authorization Callback Domain" to{' '}
                    <code>localhost</code>.
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth label="Client ID" value={stravaForm.client_id}
                        onChange={e => setStravaForm(f => ({ ...f, client_id: e.target.value }))} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth label="Client Secret" type="password"
                        value={stravaForm.client_secret}
                        onChange={e => setStravaForm(f => ({ ...f, client_secret: e.target.value }))} />
                    </Grid>
                  </Grid>
                  <Box>
                    <Button variant="contained" color="secondary"
                      startIcon={stravaConnecting ? <CircularProgress size={16} color="inherit" /> : <LinkIcon />}
                      onClick={handleStravaConnect} disabled={stravaConnecting}>
                      {stravaConnecting ? 'Redirecting to Strava…' : 'Connect to Strava'}
                    </Button>
                  </Box>
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
        <Button variant="contained" size="large" startIcon={<SaveIcon />}
          onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </Box>

      <ShoeDialog
        open={shoeDialog.open}
        shoe={shoeDialog.shoe}
        onClose={() => setShoeDialog({ open: false, shoe: null })}
        onSave={shoeDialog.shoe ? handleShoeEdit : handleShoeAdd}
      />
    </Box>
  );
}
