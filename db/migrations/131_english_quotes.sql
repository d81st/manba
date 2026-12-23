-- 131: the quotations of topics in English beside the Russian (request of the
-- author, 23.12.2026). The same table, one row for each language, loaded from
-- data/sources/working-en/quotes.tsv on the same terms: an ayah is from a
-- published translation, the rest is a working translation.
ALTER TABLE library.quote_translations ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'ru' CHECK (language IN ('ru', 'en'));
ALTER TABLE library.quote_translations DROP CONSTRAINT IF EXISTS quote_translations_pkey;
ALTER TABLE library.quote_translations ADD CONSTRAINT quote_translations_pkey PRIMARY KEY (address, quote, language);
