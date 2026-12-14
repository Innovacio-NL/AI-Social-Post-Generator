/*
# Add centralized admin-managed AI settings

1. New Tables
- `global_prompt_settings`
- `key` (text, primary key): stable name of an AI model or prompt setting.
- `value` (text, required): the value used by the AI generation flows.
- `updated_at` (timestamptz, required): last change timestamp.

2. Data migration
- Copies the newest existing value for each setting key from `prompt_settings`.
- Existing personal settings are preserved and are not deleted.

3. Security changes
- Enables row-level security on `global_prompt_settings`.
- Only authenticated users whose immutable account metadata has role `admin` can read or change global settings.
- Grants the authenticated role only the CRUD access needed by the admin settings screen.
- Grants the server role SELECT access so AI edge functions can read settings without exposing them to ordinary users.
- Removes Data API privileges from the obsolete `prompt_settings` table, which is no longer used by the application.

4. Important notes
- Admin status is read from `auth.jwt() -> 'app_metadata'`, never from user-editable metadata.
- The application keeps its built-in defaults when no global setting has been saved yet.
- This migration does not create, delete, or change authentication accounts.
*/

CREATE TABLE IF NOT EXISTS global_prompt_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO global_prompt_settings (key, value, updated_at)
SELECT DISTINCT ON (key) key, value, COALESCE(updated_at, now())
FROM prompt_settings
WHERE key IS NOT NULL AND key <> '' AND value IS NOT NULL
ORDER BY key, updated_at DESC
ON CONFLICT (key) DO NOTHING;

ALTER TABLE global_prompt_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON global_prompt_settings TO authenticated;
GRANT SELECT ON global_prompt_settings TO service_role;

DROP POLICY IF EXISTS "Admins can read global prompt settings" ON global_prompt_settings;
CREATE POLICY "Admins can read global prompt settings"
ON global_prompt_settings FOR SELECT
TO authenticated
USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS "Admins can insert global prompt settings" ON global_prompt_settings;
CREATE POLICY "Admins can insert global prompt settings"
ON global_prompt_settings FOR INSERT
TO authenticated
WITH CHECK (
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  AND key IS NOT NULL
  AND key <> ''
  AND value IS NOT NULL
);

DROP POLICY IF EXISTS "Admins can update global prompt settings" ON global_prompt_settings;
CREATE POLICY "Admins can update global prompt settings"
ON global_prompt_settings FOR UPDATE
TO authenticated
USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
WITH CHECK (
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  AND key IS NOT NULL
  AND key <> ''
  AND value IS NOT NULL
);

DROP POLICY IF EXISTS "Admins can delete global prompt settings" ON global_prompt_settings;
CREATE POLICY "Admins can delete global prompt settings"
ON global_prompt_settings FOR DELETE
TO authenticated
USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

REVOKE ALL ON prompt_settings FROM anon, authenticated;
