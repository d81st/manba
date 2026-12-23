-- 132: two places of the working translations were softer than the Arabic
-- (found while the same hadiths were translated into English; docs/TRANSLATION.md:
-- nothing is softened). As in migration 130, a version is set back to review for
-- the change. A new database loads the corrected files, and nothing is found here.
DO $mig$
DECLARE
  w record;
  old text;
BEGIN
  FOR w IN SELECT * FROM (VALUES
    ('bukhari.ru.working-1', 'bukhari.6922', 'Но я казнил бы их, потому что', 'Но я убил бы их, потому что', 'ولقتلتهم'),
    ('bukhari.ru.working-4', 'bukhari.7217', 'ты в конце того же дня был бы уже с одной из своих жён', 'ты в конце того же дня уже делил бы ложе с одной из своих жён', 'معرسا ببعض أزواجك')
  ) AS v(version, addr, wrong, fixed, arabic) LOOP
    SELECT content INTO old FROM library.texts WHERE version_id = w.version AND address = w.addr::extensions.ltree;
    CONTINUE WHEN old IS NULL OR position(w.wrong IN old) = 0;
    UPDATE library.text_versions SET status = 'review' WHERE id = w.version;
    UPDATE library.texts
    SET content = replace(content, w.wrong, w.fixed),
        search_plain = CASE w.addr -- its letters are simplified: й is и there
          WHEN 'bukhari.6922' THEN replace(search_plain, 'но я казнил бы их', 'но я убил бы их')
          ELSE replace(search_plain, 'дня был бы уже с однои из своих', 'дня уже делил бы ложе с однои из своих') END
    WHERE version_id = w.version AND address = w.addr::extensions.ltree;
    UPDATE library.text_versions SET status = 'published' WHERE id = w.version;
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    VALUES ('text_version', w.version, 'updated', jsonb_build_object('address', w.addr, 'words', w.wrong), jsonb_build_object('address', w.addr, 'words', w.fixed),
            'Рабочий перевод был мягче арабского: ' || w.arabic || '.', 'migration:132');
  END LOOP;
END $mig$;
