import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, IconButton,
  Grid, Stack, Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Select, MenuItem, FormControl, InputLabel,
  Alert, CircularProgress, Checkbox, FormControlLabel,
  Divider, Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import DownloadIcon from '@mui/icons-material/Download';
import FlagIcon from '@mui/icons-material/Flag';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { races as racesApi } from '../api';

const DISTANCES = ['5K', '10K', 'Half Marathon', 'Marathon', 'Other'];
const DISTANCE_COLORS = {
  '5K': '#00897B',
  '10K': '#FB8C00',
  'Half Marathon': '#7E57C2',
  'Marathon': '#E53935',
  'Other': '#607D8B',
};

function daysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const race = new Date(dateStr + 'T00:00:00');
  return Math.round((race - today) / 86400000);
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
  });
}

const EMPTY_FORM = { name: '', date: '', location: '', distance: '', url: '', notes: '', elevation_gain: '' };

export default function RaceCalendar() {
  const [races, setRaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPast, setShowPast] = useState(false);

  // Add/edit dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  // TRT import dialog
  const [trtOpen, setTrtOpen] = useState(false);
  const [trtRaces, setTrtRaces] = useState([]);
  const [trtLoading, setTrtLoading] = useState(false);
  const [trtError, setTrtError] = useState(null);
  const [trtSelected, setTrtSelected] = useState(new Set());
  const [trtImporting, setTrtImporting] = useState(false);
  const [trtAlert, setTrtAlert] = useState(null);

  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => { document.title = 'Races · Run Tracker'; return () => { document.title = 'Run Tracker'; }; }, []);
  useEffect(() => { loadRaces(); }, [showPast]);

  async function loadRaces() {
    setLoading(true);
    try {
      const data = showPast ? await racesApi.getAll() : await racesApi.getUpcoming();
      setRaces(data);
    } catch (_) {
      setRaces([]);
    } finally {
      setLoading(false);
    }
  }

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(race) {
    setEditingId(race.id);
    setForm({
      name: race.name,
      date: race.date,
      location: race.location || '',
      distance: race.distance || '',
      url: race.url || '',
      notes: race.notes || '',
      elevation_gain: race.elevation_gain ?? '',
    });
    setFormError(null);
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.date) {
      setFormError('Name and date are required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editingId) {
        await racesApi.update(editingId, form);
      } else {
        await racesApi.add(form);
      }
      setDialogOpen(false);
      loadRaces();
    } catch (_) {
      setFormError('Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    await racesApi.remove(id);
    setDeleteId(null);
    loadRaces();
  }

  // TRT Import
  async function openTRT() {
    setTrtOpen(true);
    setTrtRaces([]);
    setTrtSelected(new Set());
    setTrtError(null);
    setTrtAlert(null);
    setTrtLoading(true);
    try {
      const { races: fetched } = await racesApi.importFromTRT();
      setTrtRaces(fetched);
    } catch (e) {
      setTrtError(e?.response?.data?.error || 'Failed to fetch races from Total Race Timing.');
    } finally {
      setTrtLoading(false);
    }
  }

  function toggleTRT(idx) {
    setTrtSelected(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  }

  function toggleAllTRT() {
    if (trtSelected.size === trtRaces.length) {
      setTrtSelected(new Set());
    } else {
      setTrtSelected(new Set(trtRaces.map((_, i) => i)));
    }
  }

  async function handleTRTImport() {
    const selected = trtRaces.filter((_, i) => trtSelected.has(i));
    if (selected.length === 0) return;
    setTrtImporting(true);
    try {
      const result = await racesApi.bulkAdd(selected);
      setTrtAlert({ type: 'success', msg: `Imported ${result.imported} race${result.imported !== 1 ? 's' : ''}${result.imported < selected.length ? ` (${selected.length - result.imported} already existed)` : ''}.` });
      setTrtSelected(new Set());
      loadRaces();
    } catch (_) {
      setTrtAlert({ type: 'error', msg: 'Import failed. Please try again.' });
    } finally {
      setTrtImporting(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <FlagIcon color="primary" sx={{ fontSize: 28 }} />
          <Typography variant="h5">Race Calendar</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={openTRT}>
            Import from TRT
          </Button>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
            Add Race
          </Button>
        </Stack>
      </Box>

      <FormControlLabel
        control={<Checkbox checked={showPast} onChange={e => setShowPast(e.target.checked)} size="small" />}
        label={<Typography variant="body2">Show past races</Typography>}
        sx={{ mb: 2, ml: 0 }}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : races.length === 0 ? (
        <Card>
          <CardContent sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
              No upcoming races
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Add a race manually or import from Total Race Timing.
            </Typography>
            <Stack direction="row" spacing={2} justifyContent="center">
              <Button variant="outlined" startIcon={<DownloadIcon />} onClick={openTRT}>
                Import from TRT
              </Button>
              <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
                Add Race
              </Button>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {races.map(race => {
            const days = daysUntil(race.date);
            const isPast = days < 0;
            const isToday = days === 0;
            const isSoon = days > 0 && days <= 14;
            const color = DISTANCE_COLORS[race.distance] || DISTANCE_COLORS['Other'];

            return (
              <Grid item xs={12} sm={6} lg={4} key={race.id} sx={{ display: 'flex' }}>
                <Card sx={{
                  borderLeft: `4px solid ${isPast ? '#9E9E9E' : color}`,
                  opacity: isPast ? 0.7 : 1,
                  width: '100%', display: 'flex', flexDirection: 'column',
                }}>
                  <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Box sx={{ flex: 1, mr: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                          {race.name}
                        </Typography>
                        {race.location && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                            📍 {race.location}
                          </Typography>
                        )}
                      </Box>
                      <Stack direction="row" spacing={0.5}>
                        {race.url && (
                          <Tooltip title="View race page">
                            <IconButton size="small" href={race.url} target="_blank" rel="noopener">
                              <OpenInNewIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <IconButton size="small" onClick={() => openEdit(race)}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => setDeleteId(race.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    </Box>

                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      {formatDate(race.date)}
                    </Typography>

                    <Box sx={{ mt: 'auto', pt: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        {race.distance && (
                          <Chip label={race.distance} size="small"
                            sx={{ bgcolor: `${color}18`, color, fontWeight: 700, fontSize: 11 }} />
                        )}
                        {isPast ? (
                          <Chip label="Completed" size="small" sx={{ bgcolor: '#E0E0E0', color: '#616161' }} />
                        ) : isToday ? (
                          <Chip label="RACE DAY! 🏁" size="small" color="error" sx={{ fontWeight: 700 }} />
                        ) : isSoon ? (
                          <Chip label={`${days} days away!`} size="small"
                            sx={{ bgcolor: '#FFF3E0', color: '#E65100', fontWeight: 700 }} />
                        ) : (
                          <Chip label={`${days} days`} size="small" variant="outlined" />
                        )}
                        {race.source === 'total_race_timing' && (
                          <Chip label="TRT" size="small" variant="outlined"
                            sx={{ fontSize: 10, height: 20, color: 'text.disabled' }} />
                        )}
                      </Box>
                      {race.notes && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                          {race.notes}
                        </Typography>
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Race' : 'Add Race'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              label="Race Name" fullWidth required
              value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Parkrun, City 10K..."
            />
            <TextField
              label="Date" type="date" fullWidth required
              value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="Location" fullWidth
              value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
              placeholder="e.g. Central Park, London"
            />
            <FormControl fullWidth>
              <InputLabel>Distance</InputLabel>
              <Select value={form.distance} label="Distance"
                onChange={e => setForm(f => ({ ...f, distance: e.target.value }))}>
                <MenuItem value=""><em>Not specified</em></MenuItem>
                {DISTANCES.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField
              label="Race URL (optional)" fullWidth
              value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
              placeholder="https://..."
            />
            <TextField
              label="Elevation Gain (optional)" fullWidth type="number"
              value={form.elevation_gain} onChange={e => setForm(f => ({ ...f, elevation_gain: e.target.value }))}
              placeholder="e.g. 150"
              InputProps={{ endAdornment: <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>m</Typography> }}
            />
            <TextField
              label="Notes (optional)" fullWidth multiline rows={2}
              value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Race'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteId} onClose={() => setDeleteId(null)} maxWidth="xs">
        <DialogTitle>Delete Race?</DialogTitle>
        <DialogContent>
          <Typography>This will permanently remove the race from your calendar.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={() => handleDelete(deleteId)}>Delete</Button>
        </DialogActions>
      </Dialog>

      {/* TRT Import Dialog */}
      <Dialog open={trtOpen} onClose={() => setTrtOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <DownloadIcon />
            Import from Total Race Timing
          </Box>
        </DialogTitle>
        <DialogContent>
          {trtAlert && (
            <Alert severity={trtAlert.type} sx={{ mb: 2 }} onClose={() => setTrtAlert(null)}>
              {trtAlert.msg}
            </Alert>
          )}

          {trtLoading && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 3 }}>
              <CircularProgress size={24} />
              <Typography>Fetching upcoming races from totalracetiming.co.uk…</Typography>
            </Box>
          )}

          {trtError && (
            <Alert severity="error">{trtError}</Alert>
          )}

          {!trtLoading && !trtError && trtRaces.length === 0 && (
            <Typography color="text.secondary">No upcoming races found.</Typography>
          )}

          {!trtLoading && !trtError && trtRaces.length > 0 && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="body2" color="text.secondary">
                  {trtRaces.length} upcoming races found. Select which to import.
                </Typography>
                <Button size="small" onClick={toggleAllTRT}>
                  {trtSelected.size === trtRaces.length ? 'Deselect All' : 'Select All'}
                </Button>
              </Box>
              <Divider sx={{ mb: 1 }} />
              <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
                {trtRaces.map((race, idx) => (
                  <Box key={idx} sx={{
                    display: 'flex', alignItems: 'center', gap: 1.5, py: 1,
                    borderBottom: '1px solid', borderColor: 'divider',
                    '&:last-child': { borderBottom: 'none' },
                  }}>
                    <Checkbox
                      checked={trtSelected.has(idx)}
                      onChange={() => toggleTRT(idx)}
                      size="small"
                    />
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{race.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(race.date)}
                        {race.location ? ` · 📍 ${race.location}` : ''}
                      </Typography>
                    </Box>
                    <Chip label={`${daysUntil(race.date)}d`} size="small" variant="outlined"
                      sx={{ fontSize: 11, minWidth: 44 }} />
                    {race.url && (
                      <Tooltip title="View on TRT">
                        <IconButton size="small" href={race.url} target="_blank" rel="noopener">
                          <OpenInNewIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                ))}
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setTrtOpen(false)}>Close</Button>
          {trtRaces.length > 0 && (
            <Button variant="contained" onClick={handleTRTImport}
              disabled={trtSelected.size === 0 || trtImporting}
              startIcon={trtImporting ? <CircularProgress size={16} color="inherit" /> : null}>
              {trtImporting ? 'Importing…' : `Import ${trtSelected.size > 0 ? trtSelected.size : ''} Selected`}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
