import React, { useState } from 'react';
import {
  Box, Card, CardContent, Typography, Button, Stack, Chip, CircularProgress,
  TextField, InputAdornment,
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { parkruns as parkrunsApi } from '../api';

function getNextSaturday() {
  const d = new Date();
  const daysUntilSat = (6 - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + daysUntilSat);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

const STORAGE_KEY = 'parkrun-location-v1';

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; }
}

export default function ParkrunWidget() {
  const saved = loadSaved();
  const [parkrunList, setParkrunList] = useState(null);
  const [loading, setLoading] = useState(!!saved);
  const [error, setError] = useState(null);
  const [postcode, setPostcode] = useState(saved?.postcode || '');

  async function fetchNearby(lat, lng, pc) {
    setLoading(true);
    setError(null);
    try {
      const data = await parkrunsApi.getNearby(lat, lng, 10);
      setParkrunList(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lat, lng, postcode: pc || '' }));
    } catch {
      setError('Could not load parkrun data. Try again.');
    } finally {
      setLoading(false);
    }
  }

  // Auto-load from saved location on mount
  React.useEffect(() => {
    if (saved?.lat && saved?.lng) fetchNearby(saved.lat, saved.lng, saved.postcode);
  }, []);

  async function handlePostcodeSearch(e) {
    e.preventDefault();
    const code = postcode.trim().replace(/\s+/g, '').toUpperCase();
    if (!code) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(code)}`);
      const json = await res.json();
      if (json.status !== 200 || !json.result) {
        setError('Postcode not found. Please try again.');
        setLoading(false);
        return;
      }
      await fetchNearby(json.result.latitude, json.result.longitude, code);
    } catch {
      setError('Could not look up postcode. Check your connection.');
      setLoading(false);
    }
  }

  function handleLocate() {
    if (!navigator.geolocation) { setError('Geolocation not supported.'); return; }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      pos => fetchNearby(pos.coords.latitude, pos.coords.longitude, ''),
      () => { setError('Location access denied.'); setLoading(false); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  const saturday = getNextSaturday();

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography sx={{ fontSize: 22 }}>🏃</Typography>
            <Box>
              <Typography variant="h6" sx={{ lineHeight: 1.2 }}>Parkruns Near You</Typography>
              <Typography variant="caption" color="text.secondary">
                This Saturday · {saturday} · Free · 5K
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Postcode search — always visible */}
        <Box component="form" onSubmit={handlePostcodeSearch}
          sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <TextField
            size="small"
            placeholder="Enter postcode (e.g. NR13 4RX)"
            value={postcode}
            onChange={e => setPostcode(e.target.value)}
            InputProps={{
              startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18 }} /></InputAdornment>,
            }}
            sx={{ flex: 1 }}
          />
          <Button type="submit" variant="contained" size="small" disabled={loading || !postcode.trim()}>
            Search
          </Button>
          <Button size="small" variant="outlined" onClick={handleLocate} disabled={loading} title="Use my GPS location">
            <LocationOnIcon sx={{ fontSize: 18 }} />
          </Button>
        </Box>

        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4, gap: 2 }}>
            <CircularProgress size={24} />
            <Typography variant="body2" color="text.secondary">Finding parkruns…</Typography>
          </Box>
        )}

        {error && !loading && (
          <Typography variant="body2" color="error.main" sx={{ mb: 1 }}>{error}</Typography>
        )}

        {parkrunList && !loading && (
          <Stack spacing={0.75}>
            {parkrunList.map((pr, i) => {
              const isVeryClose = pr.distanceKm < 3;
              const isClose = pr.distanceKm < 8;
              const url = pr.countrycode === 97
                ? `https://www.parkrun.org.uk/${pr.eventname}/`
                : `https://www.parkrun.com/${pr.eventname}/`;

              return (
                <Box
                  key={pr.eventname}
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    p: 1.25, borderRadius: 2,
                    border: `1px solid ${isVeryClose ? 'rgba(0,137,123,0.3)' : '#EBEBEB'}`,
                    bgcolor: isVeryClose ? 'rgba(0,137,123,0.04)' : 'transparent',
                    textDecoration: 'none', color: 'inherit',
                    '&:hover': { bgcolor: 'rgba(0,137,123,0.07)', borderColor: 'primary.main' },
                    transition: 'all 0.15s',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Typography sx={{ fontSize: 13, color: 'text.disabled', fontWeight: 500, minWidth: 18, textAlign: 'center' }}>
                      {i + 1}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
                      {pr.name}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chip
                      label={pr.distanceKm < 10 ? `${pr.distanceKm.toFixed(1)} km` : `${Math.round(pr.distanceKm)} km`}
                      size="small"
                      sx={{
                        fontWeight: 700, fontSize: 11,
                        bgcolor: isVeryClose ? '#00897B' : isClose ? 'rgba(0,137,123,0.12)' : '#f5f5f5',
                        color: isVeryClose ? '#fff' : isClose ? 'primary.main' : 'text.secondary',
                      }}
                    />
                    <OpenInNewIcon sx={{ fontSize: 13, color: 'text.disabled' }} />
                  </Box>
                </Box>
              );
            })}
            <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 1, textAlign: 'center' }}>
              Tap any event to visit its parkrun page
            </Typography>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
