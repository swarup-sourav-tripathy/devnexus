-- Run once in Supabase SQL Editor BEFORE applying generated Drizzle migration.
-- Do not relocate vector if Supabase has already installed it.
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;
-- Verify vector's actual schema and confirm the migration connection's search_path
-- includes it (Supabase normally includes extensions).
SELECT n.nspname AS vector_schema
FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace
WHERE e.extname = 'vector';
SHOW search_path;
