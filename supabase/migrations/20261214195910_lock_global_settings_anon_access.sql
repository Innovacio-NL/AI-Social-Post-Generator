/*
# Restrict global settings to authenticated administrators

1. Modified tables
- `global_prompt_settings`: remove all Data API privileges from the anonymous role.

2. Security changes
- Anonymous visitors cannot read, insert, update, or delete centralized AI settings.
- Authenticated access remains controlled by the existing admin-only row-level security policies.
- The server role retains its explicit SELECT privilege for AI edge functions.

3. Important notes
- No settings rows are deleted or changed.
- This is a privilege correction only; ordinary signed-in users remain blocked by the existing admin policies.
*/

REVOKE ALL ON global_prompt_settings FROM anon;
