#!/bin/sh
# Mirrors the roles production's database has: an owner that owns the database and runs the migrations, and the
# server's runtime role, which owns nothing. Local development and CI only: the passwords come from compose.yaml (or
# the CI job) and are not secrets.
set -eu

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v owner_pw="$MIMIMI_OWNER_PASSWORD" -v app_pw="$MIMIMI_APP_PASSWORD" <<'SQL'
CREATE ROLE mimimi_owner WITH LOGIN PASSWORD :'owner_pw';
-- The server: every request. Owns nothing; the migrations grant it exactly what it uses.
CREATE ROLE mimimi_app WITH LOGIN PASSWORD :'app_pw'
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;

-- `mimimi` for development, `mimimi_test` for the server's database tests, `mimimi_e2e` for the end-to-end run (both
-- rebuilt from the migrations on every run).
CREATE DATABASE mimimi OWNER mimimi_owner;
CREATE DATABASE mimimi_test OWNER mimimi_owner;
CREATE DATABASE mimimi_e2e OWNER mimimi_owner;
GRANT CONNECT ON DATABASE mimimi, mimimi_test, mimimi_e2e TO mimimi_app;
SQL
