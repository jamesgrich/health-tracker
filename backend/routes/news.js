const express = require('express');
const router = express.Router();
const Parser = require('rss-parser');

const parser = new Parser({
  timeout: 8000,
  headers: { 'User-Agent': 'RunTracker/1.0 RSS Reader' },
  customFields: { item: ['media:content', 'enclosure', ['content:encoded', 'contentEncoded']] },
});

const FEEDS = [
  { name: "Runner's World",  url: 'https://www.runnersworld.com/rss/all.xml' },
  { name: 'Athletics Weekly', url: 'https://athleticsweekly.com/feed/' },
  { name: 'iRunFar',          url: 'https://www.irunfar.com/feed' },
  { name: 'LetsRun',          url: 'https://www.letsrun.com/feed/' },
  { name: 'Run247',           url: 'https://run247.com/feed' },
];

let cache = null;
let cacheTime = 0;
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

router.get('/', async (req, res) => {
  if (cache && Date.now() - cacheTime < CACHE_TTL) {
    return res.json(cache);
  }

  const results = await Promise.allSettled(
    FEEDS.map(feed =>
      parser.parseURL(feed.url).then(f =>
        f.items.slice(0, 6).map(item => {
          // Prefer full content, fall back to snippet
          const fullText = item.contentEncoded
            ? item.contentEncoded.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
            : item.contentSnippet?.replace(/\s+/g, ' ').trim() || '';
          return {
            title: item.title?.trim() || '',
            link: item.link || '',
            pubDate: item.pubDate || item.isoDate || '',
            source: feed.name,
            summary: fullText.substring(0, 1200) || '',
          };
        })
      )
    )
  );

  const articles = results
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value)
    .filter(a => a.title && a.link)
    .sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate))
    .slice(0, 25);

  cache = articles;
  cacheTime = Date.now();
  res.json(articles);
});

module.exports = router;
