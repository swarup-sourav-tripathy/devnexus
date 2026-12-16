-- Optional dedicated namespace. Do NOT create checkpoint tables in Drizzle.
-- The Python LangGraph PostgresSaver.setup() owns their migrations.
CREATE SCHEMA IF NOT EXISTS ai_checkpoints;
REVOKE ALL ON SCHEMA ai_checkpoints FROM PUBLIC, anon, authenticated;
-- If using a separate least-privileged Python DB role, privately grant it
-- USAGE and CREATE here for setup, then least-privilege table access at runtime.
-- Set its connection search_path to ai_checkpoints,public,extensions.
