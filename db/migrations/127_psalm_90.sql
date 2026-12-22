-- 127: the Synodal Psalm 90 stood one verse too low in verses 2-6: both sides
-- have 17 verses, but the Synodal 89:1-2 are the Hebrew 90:1, and 89:6 is
-- 90:5-6 (data/sources/external/README.md). The words of the translation do
-- not change, only the numbers they stand under. As in migration 113 (the site
-- is in development, CLAUDE.md, principle 5), the version is set back to review
-- for the change and published again, and the old texts go to change_log. A new
-- database loads the corrected file, and nothing is found here.
DO $mig$
DECLARE
  old jsonb;
BEGIN
  SELECT jsonb_object_agg(split_part(address::text, '.', 4), jsonb_build_object('content', content, 'plain', search_plain)) INTO old
  FROM library.texts
  WHERE version_id = 'tanakh.ru.synodal' AND address <@ 'tanakh.27.90' AND split_part(address::text, '.', 4)::int <= 6;
  IF old IS NULL OR old->'2'->>'content' NOT LIKE 'Господи! Ты нам прибежище%' OR old->'6' IS NULL THEN
    RETURN;
  END IF;

  UPDATE library.text_versions SET status = 'review' WHERE id = 'tanakh.ru.synodal';
  UPDATE library.texts SET content = (old->'1'->>'content') || ' ' || (old->'2'->>'content'), search_plain = (old->'1'->>'plain') || ' ' || (old->'2'->>'plain')
  WHERE version_id = 'tanakh.ru.synodal' AND address = 'tanakh.27.90.1';
  FOR v IN 2..5 LOOP
    UPDATE library.texts SET content = old->(v + 1)::text->>'content', search_plain = old->(v + 1)::text->>'plain'
    WHERE version_id = 'tanakh.ru.synodal' AND address = ('tanakh.27.90.' || v)::extensions.ltree;
  END LOOP;
  DELETE FROM library.texts WHERE version_id = 'tanakh.ru.synodal' AND address = 'tanakh.27.90.6';
  UPDATE library.text_versions SET status = 'published' WHERE id = 'tanakh.ru.synodal';

  INSERT INTO change_log (entity, entity_id, action, old_value, reason, actor)
  VALUES ('text_version', 'tanakh.ru.synodal', 'updated', jsonb_build_object('chapter', 'tanakh.27.90', 'texts', old),
          'Псалом 90: перевод стоял на стих ниже еврейского текста; слова не изменились, исправлены номера, стихи 5-6 стоят вместе под 5.', 'migration:127');
END $mig$;
