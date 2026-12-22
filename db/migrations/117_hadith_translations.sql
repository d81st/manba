-- 117: translations of the hadith and the order of translations
-- (docs/PLAN.md, 22.12.2026; decisions of the author).

-- Where a translation of one text stands in its source, and how closely the
-- original printed there agrees with ours: the share of words in common
-- (data/sources/hadeethenc/README.md).
CREATE TABLE IF NOT EXISTS library.text_matches (
  address     extensions.ltree NOT NULL,
  version_id  TEXT NOT NULL,
  url         TEXT NOT NULL,
  share       NUMERIC(3, 2) NOT NULL CHECK (share > 0 AND share <= 1),
  PRIMARY KEY (address, version_id),
  FOREIGN KEY (address, version_id) REFERENCES library.texts (address, version_id)
);
CREATE INDEX IF NOT EXISTS text_matches_version_idx ON library.text_matches (version_id);
SELECT close_to_public('library.text_matches');

-- Which translation comes first where one is shown: the smallest number, then
-- the first loaded. The Rowwad translation of the Quran is first; on a new
-- database the import sets the same number.
ALTER TABLE library.text_versions ADD COLUMN IF NOT EXISTS reading_order SMALLINT NOT NULL DEFAULT 100;

WITH first AS (
  UPDATE library.text_versions SET reading_order = 1
  WHERE id = 'quran.ru.rwwad-1-0-1' AND reading_order <> 1
  RETURNING id
)
INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
SELECT 'text_version', id, 'updated', '{"reading_order": 100}', '{"reading_order": 1}',
       'Перевод центра «Рувад» показывается первым (решение автора 22.12.2026).', 'migration:117'
FROM first;
