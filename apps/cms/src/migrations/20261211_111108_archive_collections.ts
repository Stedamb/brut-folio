import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_video_entries_source" AS ENUM('upload', 'embed');
  CREATE TYPE "public"."enum_video_entries_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__video_entries_v_version_source" AS ENUM('upload', 'embed');
  CREATE TYPE "public"."enum__video_entries_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__video_entries_v_published_locale" AS ENUM('it', 'en');
  CREATE TYPE "public"."enum_websites_kind" AS ENUM('client', 'personal', 'side');
  CREATE TYPE "public"."enum_websites_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__websites_v_version_kind" AS ENUM('client', 'personal', 'side');
  CREATE TYPE "public"."enum__websites_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__websites_v_published_locale" AS ENUM('it', 'en');
  CREATE TYPE "public"."enum_posts_language" AS ENUM('it', 'en');
  CREATE TYPE "public"."enum_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__posts_v_version_language" AS ENUM('it', 'en');
  CREATE TYPE "public"."enum__posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__posts_v_published_locale" AS ENUM('it', 'en');
  CREATE TYPE "public"."enum_letture_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__letture_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__letture_v_published_locale" AS ENUM('it', 'en');
  CREATE TABLE "video_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"sort_date" timestamp(3) with time zone,
  	"place" varchar,
  	"source" "enum_video_entries_source" DEFAULT 'upload',
  	"file_id" integer,
  	"embed_url" varchar,
  	"poster_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_video_entries_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "video_entries_locales" (
  	"title" varchar,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_video_entries_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_sort_date" timestamp(3) with time zone,
  	"version_place" varchar,
  	"version_source" "enum__video_entries_v_version_source" DEFAULT 'upload',
  	"version_file_id" integer,
  	"version_embed_url" varchar,
  	"version_poster_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__video_entries_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__video_entries_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_video_entries_v_locales" (
  	"version_title" varchar,
  	"version_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "websites_approach" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "websites_approach_locales" (
  	"title" varchar,
  	"body" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "websites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"sort_date" timestamp(3) with time zone,
  	"period" varchar,
  	"kind" "enum_websites_kind" DEFAULT 'personal',
  	"url" varchar,
  	"repository" varchar,
  	"cover_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_websites_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "websites_locales" (
  	"title" varchar,
  	"summary" varchar,
  	"challenge" varchar,
  	"outcome" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "websites_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_websites_v_version_approach" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_websites_v_version_approach_locales" (
  	"title" varchar,
  	"body" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_websites_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_slug" varchar,
  	"version_sort_date" timestamp(3) with time zone,
  	"version_period" varchar,
  	"version_kind" "enum__websites_v_version_kind" DEFAULT 'personal',
  	"version_url" varchar,
  	"version_repository" varchar,
  	"version_cover_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__websites_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__websites_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_websites_v_locales" (
  	"version_title" varchar,
  	"version_summary" varchar,
  	"version_challenge" varchar,
  	"version_outcome" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_websites_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"sort_date" timestamp(3) with time zone,
  	"language" "enum_posts_language" DEFAULT 'it',
  	"excerpt" varchar,
  	"cover_id" integer,
  	"body" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_sort_date" timestamp(3) with time zone,
  	"version_language" "enum__posts_v_version_language" DEFAULT 'it',
  	"version_excerpt" varchar,
  	"version_cover_id" integer,
  	"version_body" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__posts_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "letture" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"sort_date" timestamp(3) with time zone,
  	"author" varchar,
  	"url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_letture_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "letture_locales" (
  	"note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_letture_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_sort_date" timestamp(3) with time zone,
  	"version_author" varchar,
  	"version_url" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__letture_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__letture_v_published_locale",
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "_letture_v_locales" (
  	"version_note" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "video_entries_find" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "video_entries_create" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "video_entries_update" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "websites_find" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "websites_create" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "websites_update" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "posts_find" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "posts_create" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "posts_update" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "letture_find" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "letture_create" boolean DEFAULT false;
  ALTER TABLE "payload_mcp_api_keys" ADD COLUMN "letture_update" boolean DEFAULT false;
  ALTER TABLE "video_entries" ADD CONSTRAINT "video_entries_file_id_videos_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "video_entries" ADD CONSTRAINT "video_entries_poster_id_images_id_fk" FOREIGN KEY ("poster_id") REFERENCES "public"."images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "video_entries_locales" ADD CONSTRAINT "video_entries_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."video_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_video_entries_v" ADD CONSTRAINT "_video_entries_v_parent_id_video_entries_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."video_entries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_video_entries_v" ADD CONSTRAINT "_video_entries_v_version_file_id_videos_id_fk" FOREIGN KEY ("version_file_id") REFERENCES "public"."videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_video_entries_v" ADD CONSTRAINT "_video_entries_v_version_poster_id_images_id_fk" FOREIGN KEY ("version_poster_id") REFERENCES "public"."images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_video_entries_v_locales" ADD CONSTRAINT "_video_entries_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_video_entries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_approach" ADD CONSTRAINT "websites_approach_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_approach_locales" ADD CONSTRAINT "websites_approach_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites_approach"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites" ADD CONSTRAINT "websites_cover_id_images_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "websites_locales" ADD CONSTRAINT "websites_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "websites_texts" ADD CONSTRAINT "websites_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."websites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_websites_v_version_approach" ADD CONSTRAINT "_websites_v_version_approach_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_websites_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_websites_v_version_approach_locales" ADD CONSTRAINT "_websites_v_version_approach_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_websites_v_version_approach"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_websites_v" ADD CONSTRAINT "_websites_v_parent_id_websites_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."websites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_websites_v" ADD CONSTRAINT "_websites_v_version_cover_id_images_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_websites_v_locales" ADD CONSTRAINT "_websites_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_websites_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_websites_v_texts" ADD CONSTRAINT "_websites_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_websites_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_cover_id_images_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_parent_id_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_cover_id_images_id_fk" FOREIGN KEY ("version_cover_id") REFERENCES "public"."images"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "letture_locales" ADD CONSTRAINT "letture_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."letture"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_letture_v" ADD CONSTRAINT "_letture_v_parent_id_letture_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."letture"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_letture_v_locales" ADD CONSTRAINT "_letture_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_letture_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "video_entries_slug_idx" ON "video_entries" USING btree ("slug");
  CREATE INDEX "video_entries_sort_date_idx" ON "video_entries" USING btree ("sort_date");
  CREATE INDEX "video_entries_file_idx" ON "video_entries" USING btree ("file_id");
  CREATE INDEX "video_entries_poster_idx" ON "video_entries" USING btree ("poster_id");
  CREATE INDEX "video_entries_updated_at_idx" ON "video_entries" USING btree ("updated_at");
  CREATE INDEX "video_entries_created_at_idx" ON "video_entries" USING btree ("created_at");
  CREATE INDEX "video_entries__status_idx" ON "video_entries" USING btree ("_status");
  CREATE UNIQUE INDEX "video_entries_locales_locale_parent_id_unique" ON "video_entries_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "video_entries_locales_parent_id_idx" ON "video_entries_locales" USING btree ("_parent_id");
  CREATE INDEX "_video_entries_v_parent_idx" ON "_video_entries_v" USING btree ("parent_id");
  CREATE INDEX "_video_entries_v_version_version_slug_idx" ON "_video_entries_v" USING btree ("version_slug");
  CREATE INDEX "_video_entries_v_version_version_sort_date_idx" ON "_video_entries_v" USING btree ("version_sort_date");
  CREATE INDEX "_video_entries_v_version_version_file_idx" ON "_video_entries_v" USING btree ("version_file_id");
  CREATE INDEX "_video_entries_v_version_version_poster_idx" ON "_video_entries_v" USING btree ("version_poster_id");
  CREATE INDEX "_video_entries_v_version_version_updated_at_idx" ON "_video_entries_v" USING btree ("version_updated_at");
  CREATE INDEX "_video_entries_v_version_version_created_at_idx" ON "_video_entries_v" USING btree ("version_created_at");
  CREATE INDEX "_video_entries_v_version_version__status_idx" ON "_video_entries_v" USING btree ("version__status");
  CREATE INDEX "_video_entries_v_created_at_idx" ON "_video_entries_v" USING btree ("created_at");
  CREATE INDEX "_video_entries_v_updated_at_idx" ON "_video_entries_v" USING btree ("updated_at");
  CREATE INDEX "_video_entries_v_snapshot_idx" ON "_video_entries_v" USING btree ("snapshot");
  CREATE INDEX "_video_entries_v_published_locale_idx" ON "_video_entries_v" USING btree ("published_locale");
  CREATE INDEX "_video_entries_v_latest_idx" ON "_video_entries_v" USING btree ("latest");
  CREATE INDEX "_video_entries_v_autosave_idx" ON "_video_entries_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_video_entries_v_locales_locale_parent_id_unique" ON "_video_entries_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_video_entries_v_locales_parent_id_idx" ON "_video_entries_v_locales" USING btree ("_parent_id");
  CREATE INDEX "websites_approach_order_idx" ON "websites_approach" USING btree ("_order");
  CREATE INDEX "websites_approach_parent_id_idx" ON "websites_approach" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "websites_approach_locales_locale_parent_id_unique" ON "websites_approach_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "websites_approach_locales_parent_id_idx" ON "websites_approach_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "websites_slug_idx" ON "websites" USING btree ("slug");
  CREATE INDEX "websites_sort_date_idx" ON "websites" USING btree ("sort_date");
  CREATE INDEX "websites_cover_idx" ON "websites" USING btree ("cover_id");
  CREATE INDEX "websites_updated_at_idx" ON "websites" USING btree ("updated_at");
  CREATE INDEX "websites_created_at_idx" ON "websites" USING btree ("created_at");
  CREATE INDEX "websites__status_idx" ON "websites" USING btree ("_status");
  CREATE UNIQUE INDEX "websites_locales_locale_parent_id_unique" ON "websites_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "websites_locales_parent_id_idx" ON "websites_locales" USING btree ("_parent_id");
  CREATE INDEX "websites_texts_order_parent" ON "websites_texts" USING btree ("order","parent_id");
  CREATE INDEX "_websites_v_version_approach_order_idx" ON "_websites_v_version_approach" USING btree ("_order");
  CREATE INDEX "_websites_v_version_approach_parent_id_idx" ON "_websites_v_version_approach" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_websites_v_version_approach_locales_locale_parent_id_unique" ON "_websites_v_version_approach_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_websites_v_version_approach_locales_parent_id_idx" ON "_websites_v_version_approach_locales" USING btree ("_parent_id");
  CREATE INDEX "_websites_v_parent_idx" ON "_websites_v" USING btree ("parent_id");
  CREATE INDEX "_websites_v_version_version_slug_idx" ON "_websites_v" USING btree ("version_slug");
  CREATE INDEX "_websites_v_version_version_sort_date_idx" ON "_websites_v" USING btree ("version_sort_date");
  CREATE INDEX "_websites_v_version_version_cover_idx" ON "_websites_v" USING btree ("version_cover_id");
  CREATE INDEX "_websites_v_version_version_updated_at_idx" ON "_websites_v" USING btree ("version_updated_at");
  CREATE INDEX "_websites_v_version_version_created_at_idx" ON "_websites_v" USING btree ("version_created_at");
  CREATE INDEX "_websites_v_version_version__status_idx" ON "_websites_v" USING btree ("version__status");
  CREATE INDEX "_websites_v_created_at_idx" ON "_websites_v" USING btree ("created_at");
  CREATE INDEX "_websites_v_updated_at_idx" ON "_websites_v" USING btree ("updated_at");
  CREATE INDEX "_websites_v_snapshot_idx" ON "_websites_v" USING btree ("snapshot");
  CREATE INDEX "_websites_v_published_locale_idx" ON "_websites_v" USING btree ("published_locale");
  CREATE INDEX "_websites_v_latest_idx" ON "_websites_v" USING btree ("latest");
  CREATE INDEX "_websites_v_autosave_idx" ON "_websites_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_websites_v_locales_locale_parent_id_unique" ON "_websites_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_websites_v_locales_parent_id_idx" ON "_websites_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_websites_v_texts_order_parent" ON "_websites_v_texts" USING btree ("order","parent_id");
  CREATE UNIQUE INDEX "posts_slug_idx" ON "posts" USING btree ("slug");
  CREATE INDEX "posts_sort_date_idx" ON "posts" USING btree ("sort_date");
  CREATE INDEX "posts_cover_idx" ON "posts" USING btree ("cover_id");
  CREATE INDEX "posts_updated_at_idx" ON "posts" USING btree ("updated_at");
  CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");
  CREATE INDEX "posts__status_idx" ON "posts" USING btree ("_status");
  CREATE INDEX "_posts_v_parent_idx" ON "_posts_v" USING btree ("parent_id");
  CREATE INDEX "_posts_v_version_version_slug_idx" ON "_posts_v" USING btree ("version_slug");
  CREATE INDEX "_posts_v_version_version_sort_date_idx" ON "_posts_v" USING btree ("version_sort_date");
  CREATE INDEX "_posts_v_version_version_cover_idx" ON "_posts_v" USING btree ("version_cover_id");
  CREATE INDEX "_posts_v_version_version_updated_at_idx" ON "_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_posts_v_version_version_created_at_idx" ON "_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_posts_v_version_version__status_idx" ON "_posts_v" USING btree ("version__status");
  CREATE INDEX "_posts_v_created_at_idx" ON "_posts_v" USING btree ("created_at");
  CREATE INDEX "_posts_v_updated_at_idx" ON "_posts_v" USING btree ("updated_at");
  CREATE INDEX "_posts_v_snapshot_idx" ON "_posts_v" USING btree ("snapshot");
  CREATE INDEX "_posts_v_published_locale_idx" ON "_posts_v" USING btree ("published_locale");
  CREATE INDEX "_posts_v_latest_idx" ON "_posts_v" USING btree ("latest");
  CREATE INDEX "_posts_v_autosave_idx" ON "_posts_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "letture_slug_idx" ON "letture" USING btree ("slug");
  CREATE INDEX "letture_sort_date_idx" ON "letture" USING btree ("sort_date");
  CREATE INDEX "letture_updated_at_idx" ON "letture" USING btree ("updated_at");
  CREATE INDEX "letture_created_at_idx" ON "letture" USING btree ("created_at");
  CREATE INDEX "letture__status_idx" ON "letture" USING btree ("_status");
  CREATE UNIQUE INDEX "letture_locales_locale_parent_id_unique" ON "letture_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "letture_locales_parent_id_idx" ON "letture_locales" USING btree ("_parent_id");
  CREATE INDEX "_letture_v_parent_idx" ON "_letture_v" USING btree ("parent_id");
  CREATE INDEX "_letture_v_version_version_slug_idx" ON "_letture_v" USING btree ("version_slug");
  CREATE INDEX "_letture_v_version_version_sort_date_idx" ON "_letture_v" USING btree ("version_sort_date");
  CREATE INDEX "_letture_v_version_version_updated_at_idx" ON "_letture_v" USING btree ("version_updated_at");
  CREATE INDEX "_letture_v_version_version_created_at_idx" ON "_letture_v" USING btree ("version_created_at");
  CREATE INDEX "_letture_v_version_version__status_idx" ON "_letture_v" USING btree ("version__status");
  CREATE INDEX "_letture_v_created_at_idx" ON "_letture_v" USING btree ("created_at");
  CREATE INDEX "_letture_v_updated_at_idx" ON "_letture_v" USING btree ("updated_at");
  CREATE INDEX "_letture_v_snapshot_idx" ON "_letture_v" USING btree ("snapshot");
  CREATE INDEX "_letture_v_published_locale_idx" ON "_letture_v" USING btree ("published_locale");
  CREATE INDEX "_letture_v_latest_idx" ON "_letture_v" USING btree ("latest");
  CREATE INDEX "_letture_v_autosave_idx" ON "_letture_v" USING btree ("autosave");
  CREATE UNIQUE INDEX "_letture_v_locales_locale_parent_id_unique" ON "_letture_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_letture_v_locales_parent_id_idx" ON "_letture_v_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "video_entries" CASCADE;
  DROP TABLE "video_entries_locales" CASCADE;
  DROP TABLE "_video_entries_v" CASCADE;
  DROP TABLE "_video_entries_v_locales" CASCADE;
  DROP TABLE "websites_approach" CASCADE;
  DROP TABLE "websites_approach_locales" CASCADE;
  DROP TABLE "websites" CASCADE;
  DROP TABLE "websites_locales" CASCADE;
  DROP TABLE "websites_texts" CASCADE;
  DROP TABLE "_websites_v_version_approach" CASCADE;
  DROP TABLE "_websites_v_version_approach_locales" CASCADE;
  DROP TABLE "_websites_v" CASCADE;
  DROP TABLE "_websites_v_locales" CASCADE;
  DROP TABLE "_websites_v_texts" CASCADE;
  DROP TABLE "posts" CASCADE;
  DROP TABLE "_posts_v" CASCADE;
  DROP TABLE "letture" CASCADE;
  DROP TABLE "letture_locales" CASCADE;
  DROP TABLE "_letture_v" CASCADE;
  DROP TABLE "_letture_v_locales" CASCADE;
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "video_entries_find";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "video_entries_create";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "video_entries_update";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "websites_find";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "websites_create";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "websites_update";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "posts_find";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "posts_create";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "posts_update";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "letture_find";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "letture_create";
  ALTER TABLE "payload_mcp_api_keys" DROP COLUMN "letture_update";
  DROP TYPE "public"."enum_video_entries_source";
  DROP TYPE "public"."enum_video_entries_status";
  DROP TYPE "public"."enum__video_entries_v_version_source";
  DROP TYPE "public"."enum__video_entries_v_version_status";
  DROP TYPE "public"."enum__video_entries_v_published_locale";
  DROP TYPE "public"."enum_websites_kind";
  DROP TYPE "public"."enum_websites_status";
  DROP TYPE "public"."enum__websites_v_version_kind";
  DROP TYPE "public"."enum__websites_v_version_status";
  DROP TYPE "public"."enum__websites_v_published_locale";
  DROP TYPE "public"."enum_posts_language";
  DROP TYPE "public"."enum_posts_status";
  DROP TYPE "public"."enum__posts_v_version_language";
  DROP TYPE "public"."enum__posts_v_version_status";
  DROP TYPE "public"."enum__posts_v_published_locale";
  DROP TYPE "public"."enum_letture_status";
  DROP TYPE "public"."enum__letture_v_version_status";
  DROP TYPE "public"."enum__letture_v_published_locale";`)
}
