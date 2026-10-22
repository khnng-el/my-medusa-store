import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261006065239 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "ai_message" drop constraint if exists "ai_message_conversation_id_sequence_unique";`);
    this.addSql(`alter table if exists "ai_message" drop constraint if exists "ai_message_conversation_id_request_id_role_unique";`);
    this.addSql(`create table if not exists "ai_conversation" ("id" text not null, "capability_hash" text not null, "customer_id" text null, "sales" jsonb not null, "configuration_id" text check ("configuration_id" in ('B0', 'B1', 'B2')) not null, "prompt_version" text not null, "state" jsonb not null, "revision" integer not null default 0, "expires_at" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "ai_conversation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_conversation_deleted_at" ON "ai_conversation" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_conversation_expires_at" ON "ai_conversation" ("expires_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "ai_message" ("id" text not null, "conversation_id" text not null, "request_id" text not null, "request_hash" text not null, "role" text check ("role" in ('user', 'assistant')) not null, "sequence" integer not null, "content" text not null, "result" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "ai_message_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_message_conversation_id" ON "ai_message" ("conversation_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_message_deleted_at" ON "ai_message" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_ai_message_conversation_id_request_id_role_unique" ON "ai_message" ("conversation_id", "request_id", "role") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_ai_message_conversation_id_sequence_unique" ON "ai_message" ("conversation_id", "sequence") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "ai_message" add constraint "ai_message_conversation_id_foreign" foreign key ("conversation_id") references "ai_conversation" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "ai_message" drop constraint if exists "ai_message_conversation_id_foreign";`);

    this.addSql(`drop table if exists "ai_conversation" cascade;`);

    this.addSql(`drop table if exists "ai_message" cascade;`);
  }

}
