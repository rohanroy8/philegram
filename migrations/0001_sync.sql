CREATE TABLE IF NOT EXISTS sync_auth_flows (
  state TEXT PRIMARY KEY,
  browser_hash TEXT NOT NULL,
  verifier TEXT NOT NULL,
  expected_account TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS sync_auth_flows_expiry
  ON sync_auth_flows (expires_at);

CREATE TABLE IF NOT EXISTS sync_auth_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS sync_auth_sessions_expiry
  ON sync_auth_sessions (expires_at);
