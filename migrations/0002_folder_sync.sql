CREATE TABLE IF NOT EXISTS sync_workspaces (
  account_id TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  workspace TEXT NOT NULL,
  last_operation TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_workspace_operations (
  account_id TEXT NOT NULL,
  operation_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  PRIMARY KEY (account_id, operation_id)
);

CREATE TABLE IF NOT EXISTS sync_folder_indexes (
  account_id TEXT NOT NULL,
  folder_id TEXT NOT NULL,
  channel_id TEXT,
  reservation TEXT,
  expires_at INTEGER,
  recovering INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (account_id, folder_id),
  UNIQUE (account_id, channel_id)
);
