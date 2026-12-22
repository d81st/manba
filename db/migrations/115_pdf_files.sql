-- 115: ready PDF files (docs/PLAN.md, 21–22.12.2026; decision of the author):
-- every published topic and the whole encyclopedia. GitHub Actions prints and
-- writes them (web/scripts/print-pdf.mjs), the site only gives them out.
-- They can always be printed again, so they stand in a schema of their own:
-- neither the weekly backup nor the standby copy takes them.
CREATE SCHEMA IF NOT EXISTS files;
CREATE TABLE IF NOT EXISTS files.pdf (
  name     TEXT PRIMARY KEY CHECK (name ~ '^manba-[a-z][a-z0-9-]*\.pdf$'),
  -- What the file shows ("topic:slug", "term:slug"…): the site gives it out
  -- only while all of it is published (web/src/modules/exports/server/pdf.store.ts).
  parts    TEXT[] NOT NULL,
  content  BYTEA NOT NULL,
  size     INTEGER NOT NULL CHECK (size > 0),
  -- Fingerprint of the printed page: an unchanged file is not printed again.
  stamp    TEXT NOT NULL,
  built_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- A PDF is compressed already; stored plain, it can be read piece by piece.
ALTER TABLE files.pdf ALTER COLUMN content SET STORAGE EXTERNAL;
REVOKE ALL ON SCHEMA files FROM PUBLIC;
SELECT close_to_public('files.pdf');
