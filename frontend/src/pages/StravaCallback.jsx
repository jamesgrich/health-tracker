import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, CircularProgress, Typography, Button } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';

export default function StravaCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const success = params.get('success') === '1';
  const error = params.get('error');

  useEffect(() => {
    if (success) {
      const t = setTimeout(() => navigate('/profile'), 2000);
      return () => clearTimeout(t);
    }
  }, [success, navigate]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', height: '100vh', gap: 2 }}>
      {!success && !error && <CircularProgress />}

      {success && (
        <>
          <CheckCircleIcon sx={{ fontSize: 64, color: 'success.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Strava Connected!</Typography>
          <Typography color="text.secondary">Redirecting back to profile…</Typography>
        </>
      )}

      {error && (
        <>
          <ErrorIcon sx={{ fontSize: 64, color: 'error.main' }} />
          <Typography variant="h5" sx={{ fontWeight: 700 }}>Connection Failed</Typography>
          <Typography color="text.secondary">
            {error === 'access_denied' ? 'You declined the Strava authorisation.' : 'Something went wrong. Check your Client ID and Secret.'}
          </Typography>
          <Button variant="contained" onClick={() => navigate('/profile')}>Back to Profile</Button>
        </>
      )}
    </Box>
  );
}
