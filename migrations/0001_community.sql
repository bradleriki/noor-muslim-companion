-- Community ingredient lists shared between Noor users (no accounts, no personal data).
CREATE TABLE IF NOT EXISTS entries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT    NOT NULL,             -- barcode, leading zeros stripped
  text        TEXT    NOT NULL,             -- ingredient list as entered
  norm        TEXT    NOT NULL,             -- normalised text, to merge identical lists
  name        TEXT    NOT NULL DEFAULT '',  -- optional product name (for products Open Food Facts lacks)
  confirms    INTEGER NOT NULL DEFAULT 0,
  reports     INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  UNIQUE (code, norm)
);
CREATE INDEX IF NOT EXISTS entries_code ON entries (code);

-- Votes: a phone confirms at most one entry per product, and may report any entry.
CREATE TABLE IF NOT EXISTS votes (
  entry_id    INTEGER NOT NULL,
  device      TEXT    NOT NULL,             -- random id generated on the phone
  code        TEXT    NOT NULL,
  kind        TEXT    NOT NULL CHECK (kind IN ('confirm', 'report')),
  created_at  INTEGER NOT NULL,
  PRIMARY KEY (entry_id, device)
);
CREATE INDEX IF NOT EXISTS votes_code_device ON votes (code, device);

-- Daily write counters per hashed IP address (raw IPs are never stored).
CREATE TABLE IF NOT EXISTS rate (
  key         TEXT    PRIMARY KEY,
  day         TEXT    NOT NULL,
  n           INTEGER NOT NULL
);
