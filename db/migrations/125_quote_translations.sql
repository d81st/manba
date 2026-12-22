-- 125: the Russian of the Arabic quotations of topics (docs/TRANSLATION.md;
-- decision of the author, 22.12.2026). A quotation is a part of a text, so its
-- translation has its own row; the texts themselves are in library.texts.
-- Loaded from data/sources/working-ru/quotes.tsv.
CREATE TABLE IF NOT EXISTS library.quote_translations (
  address     extensions.ltree NOT NULL REFERENCES library.addresses (address),
  quote       TEXT NOT NULL CHECK (quote <> ''),
  content     TEXT NOT NULL CHECK (content <> ''),
  source_id   TEXT NOT NULL REFERENCES library.sources (id),
  PRIMARY KEY (address, quote)
);
CREATE INDEX IF NOT EXISTS quote_translations_quote_idx ON library.quote_translations (quote);
SELECT close_to_public('library.quote_translations');
