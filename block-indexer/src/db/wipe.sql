-- Drops every non-system schema, then recreates a clean "public" schema.
-- Safe to run as your app user; no need for superuser or DROP DATABASE.

DO $$
DECLARE s text;
BEGIN
  -- Drop every schema except system ones and public
  FOR s IN
    SELECT nspname
    FROM pg_namespace
    WHERE nspname NOT IN ('pg_catalog','information_schema','pg_toast','public')
      AND nspname NOT LIKE 'pg_temp_%'
      AND nspname NOT LIKE 'pg_toast_temp_%'
      AND nspname NOT LIKE 'pg_%'
  LOOP
    EXECUTE format('DROP SCHEMA IF EXISTS %I CASCADE;', s);
  END LOOP;

  -- Reset the public schema
  EXECUTE 'DROP SCHEMA IF EXISTS public CASCADE';
  EXECUTE 'DROP SCHEMA IF EXISTS core CASCADE';
  EXECUTE 'DROP SCHEMA IF EXISTS drizzle CASCADE';
  EXECUTE 'CREATE SCHEMA public';
  EXECUTE 'GRANT ALL ON SCHEMA public TO PUBLIC';
  EXECUTE 'GRANT ALL ON SCHEMA public TO ' || current_user;
END$$;
