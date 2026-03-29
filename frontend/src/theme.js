import { createTheme } from '@mui/material/styles';

export function createAppTheme(mode = 'light') {
  const isDark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: {
        main: '#00897B',
        light: '#4DB6AC',
        dark: '#00695C',
        contrastText: '#fff',
      },
      secondary: {
        main: '#F4511E',
        light: '#FF7043',
        dark: '#BF360C',
        contrastText: '#fff',
      },
      success: { main: '#43A047' },
      warning: { main: '#FB8C00' },
      error:   { main: '#E53935' },
      background: {
        default: isDark ? '#121212' : '#F4F6F8',
        paper:   isDark ? '#1E1E1E' : '#FFFFFF',
      },
      text: {
        primary:   isDark ? '#E8EAF0' : '#1A2027',
        secondary: isDark ? '#9AA3B0' : '#637381',
      },
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h4: { fontWeight: 700 },
      h5: { fontWeight: 700 },
      h6: { fontWeight: 600 },
      subtitle1: { fontWeight: 500 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    shape: { borderRadius: 12 },
    components: {
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E8ECF0',
            borderRadius: 16,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 10, paddingLeft: 20, paddingRight: 20 },
          containedPrimary: {
            boxShadow: '0 4px 14px 0 rgba(0,137,123,0.25)',
            '&:hover': { boxShadow: '0 6px 20px 0 rgba(0,137,123,0.35)' },
          },
        },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined', size: 'small' },
      },
      MuiChip: {
        styleOverrides: { root: { borderRadius: 8, fontWeight: 500 } },
      },
      MuiLinearProgress: {
        styleOverrides: { root: { borderRadius: 8, height: 8 } },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: { borderRight: 'none', backgroundColor: '#1A2027' },
        },
      },
    },
  });
}

// Default light theme for backwards compat
export default createAppTheme('light');
