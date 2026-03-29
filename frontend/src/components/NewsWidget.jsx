import React, { useEffect, useState } from 'react';
import {
  Box, Card, CardContent, Typography, Stack, Chip, CircularProgress,
  ToggleButtonGroup, ToggleButton, Collapse, Button,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { news as newsApi } from '../api';

const SOURCES = ["Runner's World", 'Athletics Weekly', 'iRunFar', 'LetsRun', 'Run247'];

const SOURCE_COLORS = {
  "Runner's World":  { bg: '#FFEBEE', color: '#C62828' },
  'Athletics Weekly': { bg: '#E3F2FD', color: '#1565C0' },
  'iRunFar':          { bg: '#E8F5E9', color: '#2E7D32' },
  'LetsRun':          { bg: '#FFF8E1', color: '#F57F17' },
  'Run247':           { bg: '#F3E5F5', color: '#6A1B9A' },
};

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  if (isNaN(diff)) return '';
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Yesterday' : `${days}d ago`;
}

export default function NewsWidget() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('All');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    newsApi.getAll()
      .then(setArticles)
      .catch(() => setError('Could not load news — RSS feeds may be temporarily unavailable.'))
      .finally(() => setLoading(false));
  }, []);

  const availableSources = ['All', ...SOURCES.filter(s => articles.some(a => a.source === s))];
  const filtered = filter === 'All' ? articles : articles.filter(a => a.source === filter);

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Typography sx={{ fontSize: 22 }}>📰</Typography>
          <Typography variant="h6">Running News</Typography>
        </Box>

        {/* Source filter */}
        {!loading && articles.length > 0 && (
          <Box sx={{ mb: 2, overflowX: 'auto' }}>
            <ToggleButtonGroup
              value={filter}
              exclusive
              onChange={(_, v) => v && setFilter(v)}
              size="small"
              sx={{ flexWrap: 'nowrap', '& .MuiToggleButton-root': { fontSize: 11, py: 0.5, px: 1.25, whiteSpace: 'nowrap' } }}
            >
              {availableSources.map(s => (
                <ToggleButton key={s} value={s}>{s}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Box>
        )}

        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 4, gap: 2 }}>
            <CircularProgress size={24} />
            <Typography variant="body2" color="text.secondary">Loading news…</Typography>
          </Box>
        )}

        {error && !loading && (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>{error}</Typography>
        )}

        {!loading && !error && (
          <Stack
            spacing={0}
            sx={{ maxHeight: 480, overflowY: 'auto',
              '&::-webkit-scrollbar': { width: 4 },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(0,0,0,0.15)', borderRadius: 2 } }}
          >
            {filtered.length === 0 && (
              <Typography variant="body2" color="text.secondary">No articles found.</Typography>
            )}
            {filtered.map((article, i) => {
              const sc = SOURCE_COLORS[article.source] || { bg: '#f5f5f5', color: '#555' };
              const isOpen = expanded === i;
              return (
                <Box key={i} sx={{
                  borderBottom: i < filtered.length - 1 ? '1px solid rgba(0,0,0,0.06)' : 'none',
                }}>
                  <Box
                    onClick={() => setExpanded(isOpen ? null : i)}
                    sx={{
                      py: 1.5, px: 0.5, mx: -0.5, cursor: 'pointer', borderRadius: 1,
                      '&:hover': { bgcolor: 'rgba(0,0,0,0.025)' },
                      transition: 'background 0.12s',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                      <Chip
                        label={article.source}
                        size="small"
                        sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 10, height: 18 }}
                      />
                      <Typography variant="caption" color="text.disabled" sx={{ fontSize: 11 }}>
                        {timeAgo(article.pubDate)}
                      </Typography>
                      <ExpandMoreIcon sx={{
                        ml: 'auto', fontSize: 18, color: 'text.disabled',
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s',
                      }} />
                    </Box>
                    <Typography sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.45, color: 'text.primary', pr: 1 }}>
                      {article.title}
                    </Typography>
                  </Box>

                  <Collapse in={isOpen} unmountOnExit>
                    <Box sx={{ pb: 1.5, px: 0.5 }}>
                      {article.summary ? (
                        <Typography variant="body2" color="text.secondary"
                          sx={{ lineHeight: 1.7, mb: 1.5, fontSize: 13 }}>
                          {article.summary}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="text.disabled" sx={{ mb: 1.5 }}>
                          No preview available.
                        </Typography>
                      )}
                      <Button
                        size="small"
                        variant="outlined"
                        endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
                        href={article.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        component="a"
                        sx={{ fontSize: 12 }}
                      >
                        Read full article
                      </Button>
                    </Box>
                  </Collapse>
                </Box>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
