const express = require('express');
const path = require('node:path');
const { createClient } = require('@libsql/client');

const app = express();
const port = process.env.PORT || 3000;
const pageSize = 50;
let databasePromise;

function leaderboardDatabase() {
  if (!databasePromise) {
    databasePromise = Promise.resolve().then(async () => {
      const url = process.env.TURSO_DATABASE_URL;
      if (process.env.VERCEL && (!url || !process.env.TURSO_AUTH_TOKEN)) {
        throw new Error('Leaderboard database is not configured');
      }
      const database = createClient({
        url: url || 'file:leaderboard.db',
        authToken: process.env.TURSO_AUTH_TOKEN
      });
      try {
        await database.execute(`CREATE TABLE IF NOT EXISTS clears (
          id INTEGER PRIMARY KEY,
          run_id TEXT NOT NULL UNIQUE,
          nickname TEXT NOT NULL,
          deck TEXT NOT NULL,
          completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`);
        return database;
      } catch (error) {
        database.close();
        throw error;
      }
    }).catch(error => {
      databasePromise = undefined;
      throw error;
    });
  }
  return databasePromise;
}

function validCard(card) {
  return typeof card === 'string' && card.trim().length > 0 && card.length <= 400 &&
    !/[\p{Cc}\p{Cf}]/u.test(card);
}

app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from the server' });
});

app.get('/api/leaderboard', async (req, res) => {
  const cursor = req.query.before;
  if (cursor !== undefined && (typeof cursor !== 'string' || !/^[1-9]\d*$/.test(cursor) ||
      !Number.isSafeInteger(Number(cursor)))) {
    return res.status(400).json({ error: 'Invalid leaderboard page.' });
  }
  const db = await leaderboardDatabase();
  const result = await db.execute({
    sql: 'SELECT id, nickname, deck, completed_at FROM clears WHERE id < ? ORDER BY id DESC LIMIT ?',
    args: [cursor === undefined ? Number.MAX_SAFE_INTEGER : Number(cursor), pageSize + 1]
  });
  const entries = result.rows.slice(0, pageSize).map(row => ({
    id: row.id,
    nickname: row.nickname,
    deck: JSON.parse(row.deck),
    completedAt: row.completed_at
  }));
  res.json({ entries, nextCursor: result.rows.length > pageSize ? entries.at(-1).id : null });
});

app.post('/api/leaderboard', express.json({ limit: '32kb' }), async (req, res) => {
  if (!req.is('application/json')) return res.status(415).json({ error: 'Send a JSON submission.' });
  const nickname = typeof req.body?.nickname === 'string' ? req.body.nickname.trim() : '';
  const deck = req.body?.deck;
  const runId = req.body?.runId;
  if (!nickname || [...nickname].length > 24 || !/^[\p{L}\p{N}][\p{L}\p{N}\p{M} _.'-]*$/u.test(nickname)) {
    return res.status(400).json({ error: 'Enter a nickname of 1 to 24 characters using letters, numbers, spaces, or simple punctuation.' });
  }
  if (!Array.isArray(deck) || deck.length === 0 || deck.length > 100 || !deck.every(validCard)) {
    return res.status(400).json({ error: 'Submit a deck containing 1 to 100 valid cards.' });
  }
  if (typeof runId !== 'string' || !/^[a-z0-9-]{16,80}$/.test(runId)) {
    return res.status(400).json({ error: 'Invalid run identifier.' });
  }
  const db = await leaderboardDatabase();
  await db.execute({
    sql: 'INSERT INTO clears (run_id, nickname, deck) VALUES (?, ?, ?) ON CONFLICT(run_id) DO NOTHING',
    args: [runId, nickname, JSON.stringify(deck.map(card => card.trim()))]
  });
  res.status(201).json({ message: 'Your clear was added to the leaderboard.' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Submission is too large.' });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON submission.' });
  if (error.status === 415) return res.status(415).json({ error: 'Unsupported request format.' });
  console.error('Leaderboard request failed:', error.code ?? error.name);
  res.status(503).json({ error: 'The leaderboard is temporarily unavailable.' });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

module.exports = app;
