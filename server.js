import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const UNIVERSE_ID = 5897329101;
const GROUP_ID = 4795028;

app.use(express.static(path.join(__dirname, 'public')));

let lastGoodRoblox = null;

app.get('/api/roblox', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');

  const fetchJson = async (url) => {
    try {
      const r = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) return null;
      return await r.json();
    } catch {
      return null;
    }
  };

  const [gamesRes, groupV2Res, groupV1Res, groupGamesRes] = await Promise.all([
    fetchJson(`https://games.roblox.com/v1/games?universeIds=${UNIVERSE_ID}`),
    fetchJson(`https://groups.roblox.com/v2/groups?groupIds=${GROUP_ID}`),
    fetchJson(`https://groups.roblox.com/v1/groups/${GROUP_ID}`),
    fetchJson(`https://games.roblox.com/v2/groups/${GROUP_ID}/games?accessFilter=2&limit=50`),
  ]);

  const game = gamesRes?.data?.[0] ?? lastGoodRoblox?.game ?? null;
  const groupV2 = groupV2Res?.data?.[0] ?? null;
  const group = groupV2 ?? (groupV1Res ? {
    id: groupV1Res.id,
    name: groupV1Res.name,
    description: groupV1Res.description,
    created: groupV1Res.created,
  } : lastGoodRoblox?.group ?? null);
  const memberCount = groupV1Res?.memberCount ?? lastGoodRoblox?.memberCount ?? null;
  const groupGames = Array.isArray(groupGamesRes?.data)
    ? groupGamesRes.data
    : lastGoodRoblox?.groupGames ?? null;

  if (gamesRes?.data?.[0] && group && memberCount != null && Array.isArray(groupGamesRes?.data)) {
    lastGoodRoblox = { game, group, memberCount, groupGames };
  }

  res.json({ game, group, memberCount, groupGames });
});

app.get(['/', '/index.html'], (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
