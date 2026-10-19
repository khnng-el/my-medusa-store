ALTER TABLE ai_checkpoint.runs ADD COLUMN started_at bigint;
UPDATE ai_checkpoint.runs SET started_at=greatest(1, deadline_at-(limits->>'deadlineMs')::bigint);
ALTER TABLE ai_checkpoint.runs ALTER COLUMN started_at SET NOT NULL;
ALTER TABLE ai_checkpoint.runs ADD CONSTRAINT execution_started CHECK(started_at>0);
ALTER TABLE ai_checkpoint.runs ADD COLUMN execution_fence bigint NOT NULL DEFAULT 0 CHECK(execution_fence>=0);
ALTER TABLE ai_checkpoint.runs ADD COLUMN execution_until bigint NOT NULL DEFAULT 0 CHECK(execution_until>=0);
ALTER TABLE ai_checkpoint.checkpoints ADD COLUMN native_cursor jsonb CHECK(native_cursor IS NULL OR jsonb_typeof(native_cursor)='object');
