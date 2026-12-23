-- 135: English words are searched in the hadiths too. Their search form was
-- made as for a Russian text, where "Qur'an" is two words; now it is the one of
-- the English translations of the Quran (latinKey in plain-key.ts): "quran".
-- The words themselves do not change. A new database loads it this way.
DO $mig$
DECLARE
  v text;
BEGIN
  FOR v IN
    SELECT id FROM library.text_versions
    WHERE language = 'en' AND work_id <> 'quran' AND kind = 'translation' AND status = 'published' AND (id LIKE '%.en.hadeethenc-%' OR id LIKE '%.en.working-%')
  LOOP
    UPDATE library.text_versions SET status = 'review' WHERE id = v;
    UPDATE library.texts t
    SET search_plain = k.key
    FROM (
      SELECT address, btrim(regexp_replace(lower(regexp_replace(normalize(translate(content, 'ʿʾʼ‘’''`', ''), NFD), '[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670]', '', 'g')), '[^[:alnum:]]+', ' ', 'g')) AS key
      FROM library.texts WHERE version_id = v
    ) k
    WHERE t.version_id = v AND t.address = k.address AND t.search_plain <> k.key;
    UPDATE library.text_versions SET status = 'published' WHERE id = v;
  END LOOP;
END $mig$;
