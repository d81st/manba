-- 119: working translations (docs/TRANSLATION.md; decision of the author, 22.12.2026).

-- What a reader of one translated text should know: a word with two meanings,
-- a word left as it is. The note is not part of the translation.
CREATE TABLE IF NOT EXISTS library.translation_notes (
  address     extensions.ltree NOT NULL,
  version_id  TEXT NOT NULL,
  note        TEXT NOT NULL CHECK (note <> ''),
  PRIMARY KEY (address, version_id),
  FOREIGN KEY (address, version_id) REFERENCES library.texts (address, version_id)
);
CREATE INDEX IF NOT EXISTS translation_notes_version_idx ON library.translation_notes (version_id);
SELECT close_to_public('library.translation_notes');
