import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "projects" ADD COLUMN "sort_date" timestamp(3) with time zone;
  ALTER TABLE "_projects_v" ADD COLUMN "version_sort_date" timestamp(3) with time zone;
  CREATE INDEX "projects_sort_date_idx" ON "projects" USING btree ("sort_date");
  CREATE INDEX "_projects_v_version_version_sort_date_idx" ON "_projects_v" USING btree ("version_sort_date");

  -- Existing photo series are ordered by when they were created until the owner sets real dates.
  -- Every version takes its parent's value, so all versions of a series agree.
  UPDATE "projects" SET "sort_date" = "created_at";
  UPDATE "_projects_v" SET "version_sort_date" = "projects"."created_at"
    FROM "projects" WHERE "projects"."id" = "_projects_v"."parent_id";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "projects_sort_date_idx";
  DROP INDEX "_projects_v_version_version_sort_date_idx";
  ALTER TABLE "projects" DROP COLUMN "sort_date";
  ALTER TABLE "_projects_v" DROP COLUMN "version_sort_date";`)
}
