-- Safe, additive migration for workspace_settings and Supabase RLS policies
CREATE TABLE IF NOT EXISTS "public"."workspace_settings" (
  "id" TEXT NOT NULL,
  "user_id" UUID NOT NULL,
  "settings_json" JSONB NOT NULL,
  "schema_version" INTEGER NOT NULL DEFAULT 1,
  "revision" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workspace_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workspace_settings_user_id_key" UNIQUE ("user_id"),
  CONSTRAINT "workspace_settings_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

ALTER TABLE "public"."workspace_settings" ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'workspace_settings' AND policyname = 'workspace_settings_select_own'
  ) THEN
    CREATE POLICY "workspace_settings_select_own"
      ON "public"."workspace_settings"
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'workspace_settings' AND policyname = 'workspace_settings_insert_own'
  ) THEN
    CREATE POLICY "workspace_settings_insert_own"
      ON "public"."workspace_settings"
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'workspace_settings' AND policyname = 'workspace_settings_update_own'
  ) THEN
    CREATE POLICY "workspace_settings_update_own"
      ON "public"."workspace_settings"
      FOR UPDATE
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'workspace_settings' AND policyname = 'workspace_settings_delete_own'
  ) THEN
    CREATE POLICY "workspace_settings_delete_own"
      ON "public"."workspace_settings"
      FOR DELETE
      USING (auth.uid() = user_id);
  END IF;
END $$;
