import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Grid, Chip,
  CircularProgress, Tabs, Tab, Stack, Tooltip,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import LockIcon from '@mui/icons-material/Lock';
import { achievements as achievementsApi } from '../api';

function AchievementCard({ achievement, locked }) {
  const tooltipText = achievement.hint || achievement.description;
  const tooltipTitle = locked ? `How to earn: ${tooltipText}` : tooltipText;

  return (
    <Tooltip title={tooltipTitle} arrow placement="top"
      slotProps={{ tooltip: { sx: { maxWidth: 260, fontSize: 13, lineHeight: 1.5 } } }}>
      <Card sx={{
        opacity: locked ? 0.5 : 1,
        border: locked ? '1px solid #E8ECF0' : '2px solid',
        borderColor: locked ? undefined : 'primary.main',
        transition: 'all 0.2s',
        cursor: 'default',
        '&:hover': !locked ? { transform: 'translateY(-2px)', boxShadow: 3 } : {},
      }}>
        <CardContent sx={{ p: 2.5, textAlign: 'center' }}>
          {locked
            ? <LockIcon sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }} />
            : <Typography sx={{ fontSize: 36, mb: 1 }}>{achievement.icon}</Typography>
          }
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
            {achievement.title}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            {achievement.description}
          </Typography>
          {!locked && achievement.earned_at && (
            <Chip
              label={new Date(achievement.earned_at).toLocaleDateString()}
              size="small"
              color="primary"
              variant="outlined"
            />
          )}
        </CardContent>
      </Card>
    </Tooltip>
  );
}

export default function Achievements() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    achievementsApi.getAll().then(d => {
      setData(d);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <CircularProgress />
    </Box>
  );

  const earned = data?.earned || [];
  const locked = data?.locked || [];

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Typography variant="h5">Achievements</Typography>
        <Chip
          icon={<EmojiEventsIcon />}
          label={`${earned.length} / ${earned.length + locked.length} unlocked`}
          color="primary"
        />
      </Box>

      {/* Summary banner */}
      {earned.length > 0 && (
        <Card sx={{ mb: 3, bgcolor: 'primary.main', color: '#fff' }}>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 700 }}>{earned.length}</Typography>
                <Typography variant="body2" sx={{ opacity: 0.85 }}>Achievements unlocked</Typography>
              </Box>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {earned.slice(0, 5).map(a => (
                  <Typography key={a.id} sx={{ fontSize: 28 }}>{a.icon}</Typography>
                ))}
                {earned.length > 5 && (
                  <Typography sx={{ fontSize: 28, alignSelf: 'center' }}>+{earned.length - 5}</Typography>
                )}
              </Stack>
            </Box>
          </CardContent>
        </Card>
      )}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label={`Earned (${earned.length})`} />
        <Tab label={`Locked (${locked.length})`} />
        <Tab label="All" />
      </Tabs>

      {tab === 0 && (
        earned.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 6 }}>
            <EmojiEventsIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">No achievements yet</Typography>
            <Typography color="text.secondary">Log runs and complete training sessions to earn badges.</Typography>
          </Box>
        ) : (
          <Grid container spacing={2}>
            {earned.map(a => (
              <Grid item xs={6} sm={4} md={3} key={a.id}>
                <AchievementCard achievement={a} locked={false} />
              </Grid>
            ))}
          </Grid>
        )
      )}

      {tab === 1 && (
        <Grid container spacing={2}>
          {locked.map(a => (
            <Grid item xs={6} sm={4} md={3} key={a.key}>
              <AchievementCard achievement={a} locked={true} />
            </Grid>
          ))}
        </Grid>
      )}

      {tab === 2 && (
        <Grid container spacing={2}>
          {earned.map(a => (
            <Grid item xs={6} sm={4} md={3} key={a.id}>
              <AchievementCard achievement={a} locked={false} />
            </Grid>
          ))}
          {locked.map(a => (
            <Grid item xs={6} sm={4} md={3} key={a.key}>
              <AchievementCard achievement={a} locked={true} />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
