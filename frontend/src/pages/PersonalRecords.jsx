import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, CircularProgress, Grid,
  Chip, Stack, Divider, Button,
} from '@mui/material';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import SpeedIcon from '@mui/icons-material/Speed';
import TerrainIcon from '@mui/icons-material/Terrain';
import { pbs as pbsApi } from '../api';

function formatPace(minPerKm) {
  if (!minPerKm || !isFinite(minPerKm) || minPerKm <= 0) return '--:--';
  const min = Math.floor(minPerKm);
  const sec = Math.round((minPerKm - min) * 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

function formatTime(durationMin, distanceKm) {
  if (!durationMin) return '--';
  const totalSec = Math.round(durationMin * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const DISTANCE_COLORS = {
  '5K':            '#00897B',
  '10K':           '#7E57C2',
  'Half Marathon': '#F4511E',
  'Marathon':      '#E53935',
};

function PBCard({ label, pb, navigate }) {
  const color = DISTANCE_COLORS[label] ?? '#00897B';

  if (!pb) {
    return (
      <Card sx={{ height: '100%', borderLeft: `4px solid ${color}22` }}>
        <CardContent sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
          <Typography sx={{ fontSize: 36 }}>🎯</Typography>
          <Typography variant="h6" sx={{ color, fontWeight: 700, textAlign: 'center' }}>{label}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            No {label} yet — complete a run in this distance bracket to set your first PB!
          </Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card sx={{ height: '100%', borderLeft: `4px solid ${color}` }}>
      <CardContent sx={{ p: 3, height: '100%' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <MilitaryTechIcon sx={{ color, fontSize: 20 }} />
          <Typography variant="h6" sx={{ color, fontWeight: 700 }}>{label}</Typography>
          <Chip label="PB" size="small" sx={{ bgcolor: `${color}18`, color, fontWeight: 700, fontSize: 10 }} />
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" color="text.secondary">Best Time</Typography>
          <Typography variant="h4" sx={{ fontWeight: 800, color, lineHeight: 1 }}>
            {formatTime(pb.duration_min, pb.distance_km)}
          </Typography>
        </Box>

        <Stack spacing={1}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="caption" color="text.secondary">Best Pace</Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {formatPace(pb.pace_min_per_km)}/km
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="caption" color="text.secondary">Distance</Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {pb.distance_km?.toFixed(2)} km
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="caption" color="text.secondary">Date</Typography>
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              {new Date(pb.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </Typography>
          </Box>
        </Stack>

        {pb.id && (
          <Button size="small" variant="outlined" onClick={() => navigate(`/run/${pb.id}`)} sx={{ mt: 2, width: '100%' }}>
            View Run →
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function AllTimeCard({ data }) {
  if (!data) return null;
  return (
    <Card>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>All-Time Records</Typography>
        <Grid container spacing={2}>
          {data.fastest_pace?.fastest_pace && (
            <Grid item xs={12} sm={true}>
              <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(0,137,123,0.06)', border: '1px solid rgba(0,137,123,0.15)' }}>
                <SpeedIcon sx={{ color: '#00897B', fontSize: 20, mb: 0.5 }} />
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Fastest Ever Pace</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#00897B' }}>
                  {formatPace(data.fastest_pace.fastest_pace)}/km
                </Typography>
                {data.fastest_pace.fastest_date && (
                  <Typography variant="caption" color="text.secondary">
                    {new Date(data.fastest_pace.fastest_date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Typography>
                )}
              </Box>
            </Grid>
          )}
          {data.longest && (
            <Grid item xs={12} sm={true}>
              <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(126,87,194,0.06)', border: '1px solid rgba(126,87,194,0.15)' }}>
                <DirectionsRunIcon sx={{ color: '#7E57C2', fontSize: 20, mb: 0.5 }} />
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Longest Run</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#7E57C2' }}>
                  {data.longest.distance_km?.toFixed(2)} km
                </Typography>
                {data.longest.date && (
                  <Typography variant="caption" color="text.secondary">
                    {new Date(data.longest.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Typography>
                )}
              </Box>
            </Grid>
          )}
          {data.most_elevation && (
            <Grid item xs={12} sm={true}>
              <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(121,85,72,0.06)', border: '1px solid rgba(121,85,72,0.15)' }}>
                <TerrainIcon sx={{ color: '#795548', fontSize: 20, mb: 0.5 }} />
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Most Elevation</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#795548' }}>
                  {Math.round(data.most_elevation.elevation_gain)} m
                </Typography>
                {data.most_elevation.date && (
                  <Typography variant="caption" color="text.secondary">
                    {new Date(data.most_elevation.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Typography>
                )}
              </Box>
            </Grid>
          )}
        </Grid>
      </CardContent>
    </Card>
  );
}

export default function PersonalRecords() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { document.title = 'Personal Bests · Run Tracker'; return () => { document.title = 'Run Tracker'; }; }, []);

  useEffect(() => {
    pbsApi.get()
      .then(d => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <MilitaryTechIcon color="primary" sx={{ fontSize: 28 }} />
        <Typography variant="h5" sx={{ fontWeight: 700 }}>Personal Bests</Typography>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2, mb: 3 }}>
        {(data?.distances ?? [
          { label: '5K' }, { label: '10K' }, { label: 'Half Marathon' }, { label: 'Marathon' }
        ]).map(d => (
          <PBCard key={d.label} label={d.label} pb={d.pb} navigate={navigate} />
        ))}
      </Box>

      {data?.all_time && <AllTimeCard data={data.all_time} />}
    </Box>
  );
}
