-- Invite links: a token (stored only as its sha256) that grants the
-- founders flag to whichever account claims it while signed in.
-- The Worker also creates this table on first use (see INVITES_DDL in
-- worker/src/invites.ts), so this migration is for the record.
CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  note TEXT NOT NULL DEFAULT '',
  max_uses INTEGER NOT NULL DEFAULT 1,
  uses INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
