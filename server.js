const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const port = Number(process.env.PORT) || 3001;
const db = new DatabaseSync(
  process.env.DB_PATH || path.join(__dirname, 'instagrid.db')
);

const sessions = new Map();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const run = (sql, params = []) => {
  const result = db.prepare(sql).run(...params);
  return Promise.resolve({
    lastID: Number(result.lastInsertRowid),
    changes: Number(result.changes),
  });
};

const get = (sql, params = []) => {
  return Promise.resolve(db.prepare(sql).get(...params));
};

const asyncRoute = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
  const user = sessions.get(token);

  if (!token || !user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  req.user = user;
  next();
}

async function initializeDatabase() {
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('DROP TABLE IF EXISTS comments');
  db.exec('DROP TABLE IF EXISTS likes');
  db.exec('DROP TABLE IF EXISTS follows');
  db.exec('DROP TABLE IF EXISTS posts');
  db.exec('DROP TABLE IF EXISTS sessions');

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);
}

app.get('/', (req, res) => {
  res.status(200).json({ name: 'Instagrid API', status: 'ok' });
});

app.post('/api/signup', asyncRoute(async (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'Username and password are required.');
  }

  const normalizedUsername = username.trim();
  if (!/^[A-Za-z0-9_.-]{3,30}$/.test(normalizedUsername)) {
    throw new HttpError(400, 'Username must be 3-30 characters using letters, numbers, _, . or -.');
  }
  if (Buffer.byteLength(password, 'utf8') < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new HttpError(400, 'Password must be between 8 and 72 bytes.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const userId = crypto.randomUUID();

  try {
    await run(
      'INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)',
      [userId, normalizedUsername, passwordHash]
    );
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      throw new HttpError(409, 'Username already exists.');
    }
    throw error;
  }

  const token = crypto.randomUUID();
  sessions.set(token, { id: userId, username: normalizedUsername });
  res.status(201).json({ userId, username: normalizedUsername, token });
}));

app.post('/api/login', asyncRoute(async (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    throw new HttpError(400, 'Username and password are required.');
  }

  const user = await get(
    'SELECT id, username, password_hash FROM users WHERE username = ? COLLATE NOCASE',
    [username.trim()] 
  );

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Invalid username or password.');
  }

  const token = crypto.randomUUID();
  sessions.set(token, { id: user.id, username: user.username });
  res.status(200).json({ userId: user.id, username: user.username, token });
}));

app.get('/api/me', requireAuth, (req, res) => {
  res.json(req.user);
});

app.post('/api/logout', requireAuth, (req, res) => {
  const authorization = req.get('authorization') || '';
  sessions.delete(authorization.slice('Bearer '.length));
  res.status(204).end();
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message });
  }
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ error: 'Invalid JSON body.' });
  }
  console.error(error);
  res.status(500).json({ error: 'Internal server error.' });
});

initializeDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`Instagrid API is running on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('Failed to initialize the database:', error);
    process.exitCode = 1;
  });
