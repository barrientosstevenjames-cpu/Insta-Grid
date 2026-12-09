PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY CHECK (length(id) > 0),
  username TEXT NOT NULL UNIQUE COLLATE NOCASE
    CHECK (
      length(username) BETWEEN 3 AND 30
      AND username = trim(username)
      AND username NOT GLOB '*[^A-Za-z0-9_.-]*'
    ),
  password_hash TEXT NOT NULL CHECK (length(password_hash) > 0),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
