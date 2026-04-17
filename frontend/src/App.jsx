import React, { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Box, ThemeProvider, CssBaseline, useMediaQuery, IconButton, Typography } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import Navigation from './components/Navigation';
import Dashboard from './pages/Dashboard';
import TrainingPlan from './pages/TrainingPlan';
import Profile from './pages/Profile';
import StravaCallback from './pages/StravaCallback';
import RaceCalendar from './pages/RaceCalendar';
import RunDetail from './pages/RunDetail';
import RunInsights from './pages/RunInsights';
import PersonalRecords from './pages/PersonalRecords';
import { createAppTheme } from './theme';

const DRAWER_WIDTH = 240;
const DRAWER_COLLAPSED_WIDTH = 64;

export default function App() {
  const [themeMode, setThemeMode] = useState(
    () => localStorage.getItem('theme') || 'light'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(
    () => localStorage.getItem('navCollapsed') === 'true'
  );
  const isMobile = useMediaQuery('(max-width:899px)');

  function toggleNavCollapse() {
    setNavCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('navCollapsed', next);
      return next;
    });
  }

  function toggleMode() {
    setThemeMode(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', next);
      return next;
    });
  }

  const theme = createAppTheme(themeMode);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter basename="/running-tracker">
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
          <Navigation themeMode={themeMode} toggleMode={toggleMode} mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} collapsed={navCollapsed} onToggleCollapse={toggleNavCollapse} />
          <Box component="main" sx={{
            flexGrow: 1, minWidth: 0, minHeight: '100vh',
            display: 'flex', flexDirection: 'column',
            transition: 'margin-left 0.2s ease',
          }}>
            {isMobile && (
              <Box sx={{ px: 2, py: 1, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: 'background.paper' }}>
                <IconButton size="small" onClick={() => setMobileNavOpen(true)}>
                  <MenuIcon fontSize="small" />
                </IconButton>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Run Tracker</Typography>
              </Box>
            )}
            <Routes>
              <Route path="/"                  element={<Dashboard />} />
              <Route path="/plan"              element={<TrainingPlan />} />
              <Route path="/races"             element={<RaceCalendar />} />
              <Route path="/profile"           element={<Profile />} />
              <Route path="/strava-callback"   element={<StravaCallback />} />
              <Route path="/run/:id"           element={<RunDetail />} />
              <Route path="/insights"          element={<RunInsights />} />
              <Route path="/pbs"               element={<PersonalRecords />} />
            </Routes>
          </Box>
        </Box>
      </BrowserRouter>
    </ThemeProvider>
  );
}
