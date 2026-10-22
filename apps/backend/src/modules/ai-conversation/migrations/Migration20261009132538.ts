import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261009132538 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "ai_preference" ("id" text not null, "sales_channel_id" text not null, "revision" integer not null default 0, "enabled" boolean not null default false, "preferences" jsonb null, "provenance" jsonb null, "expires_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "ai_preference_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_preference_deleted_at" ON "ai_preference" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_ai_preference_expires_at" ON "ai_preference" ("expires_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "ai_preference" cascade;`);
  }

}
