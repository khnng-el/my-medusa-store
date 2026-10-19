CREATE TABLE ai_checkpoint.threads (
  id text PRIMARY KEY,
  session_id text NOT NULL UNIQUE,
  binding_digest text NOT NULL CHECK (binding_digest ~ '^[a-f0-9]{64}$'),
  session_revision integer NOT NULL CHECK (session_revision BETWEEN 0 AND 60),
  expires_at bigint NOT NULL CHECK (expires_at > 0)
);

CREATE TABLE ai_checkpoint.runs (
  id text PRIMARY KEY,
  thread_id text NOT NULL REFERENCES ai_checkpoint.threads(id) ON DELETE CASCADE,
  request_key text NOT NULL CHECK (request_key ~ '^[a-f0-9]{64}$'),
  input_digest text NOT NULL CHECK (input_digest ~ '^[a-f0-9]{64}$'),
  session_revision integer NOT NULL CHECK (session_revision BETWEEN 0 AND 60),
  limits jsonb NOT NULL CHECK (jsonb_typeof(limits) = 'object'),
  usage jsonb NOT NULL CHECK (jsonb_typeof(usage) = 'object'),
  deadline_at bigint NOT NULL CHECK (deadline_at > 0),
  checkpoint_expires_at bigint NOT NULL CHECK (checkpoint_expires_at > 0),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  checkpoint_count integer NOT NULL DEFAULT 0 CHECK (checkpoint_count BETWEEN 0 AND 64),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'failed')),
  latest_checkpoint_id text,
  UNIQUE (thread_id, request_key),
  UNIQUE (id, thread_id)
);

CREATE TABLE ai_checkpoint.checkpoints (
  id text PRIMARY KEY,
  run_id text NOT NULL,
  thread_id text NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  progress jsonb NOT NULL CHECK (jsonb_typeof(progress) = 'object'),
  expires_at bigint NOT NULL CHECK (expires_at > 0),
  FOREIGN KEY (run_id, thread_id) REFERENCES ai_checkpoint.runs(id, thread_id) ON DELETE CASCADE,
  UNIQUE (run_id, revision),
  UNIQUE (id, run_id)
);

ALTER TABLE ai_checkpoint.runs ADD CONSTRAINT latest_checkpoint_run
  FOREIGN KEY (latest_checkpoint_id, id)
  REFERENCES ai_checkpoint.checkpoints(id, run_id)
  ON DELETE SET NULL (latest_checkpoint_id);

CREATE TABLE ai_checkpoint.deleted_sessions (
  session_digest text PRIMARY KEY CHECK (session_digest ~ '^[a-f0-9]{64}$'),
  invalid_until bigint NOT NULL CHECK (invalid_until > 0)
);

CREATE INDEX checkpoint_expiry ON ai_checkpoint.checkpoints(expires_at);
CREATE INDEX thread_expiry ON ai_checkpoint.threads(expires_at);
CREATE INDEX tombstone_expiry ON ai_checkpoint.deleted_sessions(invalid_until);
