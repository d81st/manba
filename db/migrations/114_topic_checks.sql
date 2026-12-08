-- 114: two steps of publication (docs/PLAN.md, 08.12.2026; decision of the
-- author): a published topic is checked by the author, and later perhaps by
-- the specialist; the reader sees which. The specialist's mark is given in
-- the admin and falls back to the author's when the topic is edited after it.
-- Topics published before this are the author's.
ALTER TABLE topics ADD COLUMN IF NOT EXISTS checked_by TEXT NOT NULL DEFAULT 'none'
  CHECK (checked_by IN ('none', 'author', 'specialist'));
ALTER TABLE topics ADD COLUMN IF NOT EXISTS checked_at TIMESTAMPTZ;
UPDATE topics SET checked_by = 'author', checked_at = updated_at WHERE status = 'published' AND checked_by = 'none';
