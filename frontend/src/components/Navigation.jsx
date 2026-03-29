import React, { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box, Drawer, List, ListItem, ListItemButton, ListItemIcon,
  ListItemText, Typography, Divider, IconButton, Tooltip, useMediaQuery,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import FlagIcon from '@mui/icons-material/Flag';
import SettingsIcon from '@mui/icons-material/Settings';
import InsightsIcon from '@mui/icons-material/Insights';
import MilitaryTechIcon from '@mui/icons-material/MilitaryTech';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';

const DRAWER_WIDTH = 240;
const COLLAPSED_WIDTH = 64;

const DEFAULT_NAV_ITEMS = [
  { label: 'Dashboard',       path: '/',            icon: <DashboardIcon /> },
  { label: 'Training Plan',   path: '/plan',        icon: <CalendarTodayIcon /> },
  { label: 'Races',           path: '/races',       icon: <FlagIcon /> },
  { label: 'Run Insights',    path: '/insights',    icon: <InsightsIcon /> },
  { label: 'Personal Bests',  path: '/pbs',         icon: <MilitaryTechIcon /> },
];

function loadNavOrder() {
  try {
    const saved = localStorage.getItem('navOrder');
    if (!saved) return null;
    const paths = JSON.parse(saved);
    const defaultPaths = DEFAULT_NAV_ITEMS.map(i => i.path);
    // Validate — must be same set of paths
    if (paths.length !== defaultPaths.length || !paths.every(p => defaultPaths.includes(p))) return null;
    return paths;
  } catch { return null; }
}

function saveNavOrder(items) {
  localStorage.setItem('navOrder', JSON.stringify(items.map(i => i.path)));
}

export default function Navigation({ themeMode, toggleMode, mobileOpen, onMobileClose, collapsed, onToggleCollapse }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width:899px)');

  const [navItems, setNavItems] = useState(() => {
    const order = loadNavOrder();
    if (!order) return DEFAULT_NAV_ITEMS;
    return order.map(path => DEFAULT_NAV_ITEMS.find(i => i.path === path));
  });

  // Drag state
  const dragIdx = useRef(null);
  const dragOverIdx = useRef(null);
  const [dragging, setDragging] = useState(false);

  function onDragStart(e, idx) {
    dragIdx.current = idx;
    setDragging(true);
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(e, idx) {
    e.preventDefault();
    dragOverIdx.current = idx;
  }

  function onDrop(e, idx) {
    e.preventDefault();
    if (dragIdx.current === null || dragIdx.current === idx) {
      setDragging(false);
      return;
    }
    const reordered = [...navItems];
    const [moved] = reordered.splice(dragIdx.current, 1);
    reordered.splice(idx, 0, moved);
    setNavItems(reordered);
    saveNavOrder(reordered);
    dragIdx.current = null;
    dragOverIdx.current = null;
    setDragging(false);
  }

  function onDragEnd() {
    dragIdx.current = null;
    dragOverIdx.current = null;
    setDragging(false);
  }

  const isCollapsed = collapsed && !isMobile;
  const width = isCollapsed ? COLLAPSED_WIDTH : DRAWER_WIDTH;

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#1A2027', overflow: 'hidden' }}>

      {/* Logo + collapse toggle on same row */}
      <Box sx={{ px: isCollapsed ? 0 : 2, py: 2, display: 'flex', alignItems: 'center',
        justifyContent: isCollapsed ? 'center' : 'space-between', gap: 1, minHeight: 64 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pl: isCollapsed ? 0 : 1 }}>
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: 'primary.main', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
            🏃
          </Box>
          {!isCollapsed && (
            <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontSize: 16 }}>
              Run Tracker
            </Typography>
          )}
        </Box>
        {!isMobile && (
          <Tooltip title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
            <IconButton onClick={onToggleCollapse} size="small"
              sx={{ color: 'rgba(255,255,255,0.5)', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' },
                flexShrink: 0 }}>
              {isCollapsed ? <ChevronRightIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        )}
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', mx: 2 }} />

      {/* Nav items */}
      <List sx={{ px: 1, py: 1, flex: 1 }}>
        {navItems.map((item, idx) => {
          const active = location.pathname === item.path;
          const btn = (
            <ListItemButton
              onClick={() => { onMobileClose(); navigate(item.path); }}
              draggable={!isCollapsed}
              onDragStart={e => onDragStart(e, idx)}
              onDragOver={e => onDragOver(e, idx)}
              onDrop={e => onDrop(e, idx)}
              onDragEnd={onDragEnd}
              sx={{
                borderRadius: 2,
                justifyContent: isCollapsed ? 'center' : 'flex-start',
                color: active ? '#fff' : 'rgba(255,255,255,0.55)',
                bgcolor: active ? 'primary.main' : 'transparent',
                '&:hover': {
                  bgcolor: active ? 'primary.dark' : 'rgba(255,255,255,0.06)',
                  '& .drag-handle': { opacity: 1 },
                },
                minHeight: 44,
                px: isCollapsed ? 0 : 2,
                cursor: isCollapsed ? 'pointer' : dragging ? 'grabbing' : 'default',
                opacity: dragging && dragIdx.current === idx ? 0.5 : 1,
                transition: 'opacity 0.15s',
              }}
            >
              {!isCollapsed && (
                <DragIndicatorIcon
                  className="drag-handle"
                  sx={{
                    fontSize: 16, mr: 0.5, opacity: 0,
                    color: 'rgba(255,255,255,0.3)',
                    cursor: 'grab',
                    transition: 'opacity 0.15s',
                    flexShrink: 0,
                  }}
                />
              )}
              <ListItemIcon sx={{ color: 'inherit', minWidth: isCollapsed ? 0 : 36, justifyContent: 'center' }}>
                {item.icon}
              </ListItemIcon>
              {!isCollapsed && (
                <ListItemText primary={item.label}
                  primaryTypographyProps={{ fontSize: 14, fontWeight: active ? 600 : 400 }} />
              )}
            </ListItemButton>
          );
          return (
            <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
              {isCollapsed
                ? <Tooltip title={item.label} placement="right">{btn}</Tooltip>
                : btn}
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', mx: 2 }} />

      {/* Bottom: Profile + Dark mode toggle */}
      <List sx={{ px: 1, py: 1 }}>
        <ListItem disablePadding
          secondaryAction={!isCollapsed ? (
            <Tooltip title={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
              <IconButton onClick={toggleMode} size="small" edge="end"
                sx={{ color: 'rgba(255,255,255,0.55)', '&:hover': { color: '#fff' }, mr: 0.5 }}>
                {themeMode === 'dark' ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          ) : undefined}>
          {isCollapsed ? (
            <Tooltip title="Profile" placement="right">
              <ListItemButton onClick={() => { onMobileClose(); navigate('/profile'); }}
                sx={{ borderRadius: 2, justifyContent: 'center', px: 0,
                  color: location.pathname === '/profile' ? '#fff' : 'rgba(255,255,255,0.55)',
                  bgcolor: location.pathname === '/profile' ? 'primary.main' : 'transparent',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.06)' }, minHeight: 44 }}>
                <ListItemIcon sx={{ color: 'inherit', minWidth: 0, justifyContent: 'center' }}>
                  <SettingsIcon />
                </ListItemIcon>
              </ListItemButton>
            </Tooltip>
          ) : (
            <ListItemButton onClick={() => { onMobileClose(); navigate('/profile'); }}
              sx={{ borderRadius: 2, color: location.pathname === '/profile' ? '#fff' : 'rgba(255,255,255,0.55)',
                bgcolor: location.pathname === '/profile' ? 'primary.main' : 'transparent',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.06)' } }}>
              <ListItemIcon sx={{ color: 'inherit', minWidth: 36 }}><SettingsIcon /></ListItemIcon>
              <ListItemText primary="Profile" primaryTypographyProps={{ fontSize: 14 }} />
            </ListItemButton>
          )}
        </ListItem>
      </List>

    </Box>
  );

  return (
    <Drawer
      variant={isMobile ? 'temporary' : 'permanent'}
      open={isMobile ? mobileOpen : true}
      onClose={onMobileClose}
      sx={{
        width,
        flexShrink: 0,
        transition: 'width 0.2s ease',
        '& .MuiDrawer-paper': {
          width,
          boxSizing: 'border-box',
          transition: 'width 0.2s ease',
          overflowX: 'hidden',
        },
      }}>
      {drawerContent}
    </Drawer>
  );
}
