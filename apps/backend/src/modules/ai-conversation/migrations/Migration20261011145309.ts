import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261011145309 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "ai_turn_execution" drop constraint if exists "ai_turn_execution_conversation_id_request_id_unique";`);
    this.addSql(`create table if not exists "ai_turn_execution" ("id" text not null, "conversation_id" text not null, "request_id" text not null, "request_hash" text not null, "expected_revision" integer not null, "context_digest" text not null, "session_digest" text not null, "memory_digest" text null, "native" boolean not null, "status" text check ("status" in ('reserved', 'dispatching', 'recoverable', 'committed', 'failed', 'ambiguous', 'expired')) not null, "fence" integer not null default 1, "dispatch_count" integer not null default 0, "trace_id" text not null, "started_at" timestamptz not null, "deadline_at" timestamptz not null, "owner_until" timestamptz not null, "expires_at" timestamptz not null, "failure_code" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "ai_turn_execution_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_turn_execution_deleted_at" ON "ai_turn_execution" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_ai_turn_execution_conversation_id_request_id_unique" ON "ai_turn_execution" ("conversation_id", "request_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_turn_execution_expires_at" ON "ai_turn_execution" ("expires_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "ai_turn_execution" cascade;`);
  }

}
