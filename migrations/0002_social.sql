-- Noor community feed: accounts, posts, comments, likes, follows, blocks, reports.

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  display_name  TEXT    NOT NULL,
  bio           TEXT    NOT NULL DEFAULT '',
  pass_hash     TEXT    NOT NULL,              -- PBKDF2-SHA256, hex
  pass_salt     TEXT    NOT NULL,              -- random, hex
  is_admin      INTEGER NOT NULL DEFAULT 0,
  banned        INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);

-- Sign-in sessions; only a hash of the token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash    TEXT    PRIMARY KEY,
  user_id       INTEGER NOT NULL,
  created_at    INTEGER NOT NULL,
  expires_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS posts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL,
  topic         TEXT    NOT NULL,
  text          TEXT    NOT NULL,
  image_key     TEXT,                          -- R2 object key, if a photo was attached
  likes         INTEGER NOT NULL DEFAULT 0,
  comments      INTEGER NOT NULL DEFAULT 0,
  reports       INTEGER NOT NULL DEFAULT 0,
  hidden        INTEGER NOT NULL DEFAULT 0,    -- 1 = held for review after reports, 2 = removed by a moderator
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_feed ON posts (hidden, id);
CREATE INDEX IF NOT EXISTS posts_user ON posts (user_id, id);
CREATE INDEX IF NOT EXISTS posts_topic ON posts (topic, hidden, id);

CREATE TABLE IF NOT EXISTS comments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id       INTEGER NOT NULL,
  user_id       INTEGER NOT NULL,
  text          TEXT    NOT NULL,
  reports       INTEGER NOT NULL DEFAULT 0,
  hidden        INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_post ON comments (post_id, id);

CREATE TABLE IF NOT EXISTS likes (
  post_id       INTEGER NOT NULL,
  user_id       INTEGER NOT NULL,
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS follows (
  follower_id   INTEGER NOT NULL,
  followee_id   INTEGER NOT NULL,
  created_at    INTEGER NOT NULL,
  PRIMARY KEY (follower_id, followee_id)
);
CREATE INDEX IF NOT EXISTS follows_followee ON follows (followee_id);

CREATE TABLE IF NOT EXISTS blocks (
  blocker_id    INTEGER NOT NULL,
  blocked_id    INTEGER NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  kind          TEXT    NOT NULL CHECK (kind IN ('post', 'comment', 'user')),
  target_id     INTEGER NOT NULL,
  reporter_id   INTEGER NOT NULL,
  reason        TEXT    NOT NULL,
  created_at    INTEGER NOT NULL,
  resolved      INTEGER NOT NULL DEFAULT 0,
  UNIQUE (kind, target_id, reporter_id)
);
CREATE INDEX IF NOT EXISTS reports_open ON reports (resolved, kind, target_id);

-- Per-account and per-IP action counters (hashed keys), for rate limiting.
CREATE TABLE IF NOT EXISTS limits (
  key           TEXT    PRIMARY KEY,
  window        TEXT    NOT NULL,
  n             INTEGER NOT NULL
);
