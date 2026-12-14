/*
# Allow the server to delete a user's data on admin request

1. Purpose
- Admins can now delete a user account. Before the account itself is removed,
  all content the user created must be deleted: their research topics, their
  post drafts, and their per-user prompt settings.

2. Modified tables (no schema changes)
- `research_topics`: explicit DELETE privilege for `service_role`.
- `post_drafts`: explicit DELETE privilege for `service_role`.
- `prompt_settings`: explicit DELETE privilege for `service_role`.

3. Security
- Row Level Security stays enabled and unchanged on all three tables.
- `service_role` bypasses RLS but not privileges, so the DELETE grant is
  required for the admin user-management action to delete these rows.
- The global settings table (`global_prompt_settings`) is NOT touched:
  shared settings survive a user deletion.
- Only the admin-only server function (which verifies the caller is an admin)
  can perform these deletes; no end user gains delete rights.

4. Notes
- Deleting a user's research topics cascades nothing harmful: post drafts
  reference topics with ON DELETE SET NULL, and drafts belonging to the user
  are deleted explicitly first anyway.
*/

GRANT DELETE ON research_topics TO service_role;
GRANT DELETE ON post_drafts TO service_role;
GRANT DELETE ON prompt_settings TO service_role;
