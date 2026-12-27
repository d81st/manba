-- 136: «كثير من القرآن» stood as «большая часть Корана» in the working
-- translation of al-Bukhari 4986: more than the Arabic says, and than the
-- English beside it («much of the Quran»). Found while the topic on the
-- collection under Abu Bakr was translated (docs/TRANSLATION.md).
-- As in 134. A new database loads the corrected file, and nothing is found here.
DO $mig$
DECLARE
  w record;
BEGIN
  FOR w IN
    SELECT version_id, address FROM library.texts
    WHERE version_id = 'bukhari.ru.working-1' AND address = 'bukhari.4986'
      AND content LIKE '%пропадёт большая часть Корана%'
  LOOP
    UPDATE library.text_versions SET status = 'review' WHERE id = w.version_id;
    UPDATE library.texts
    SET content = replace(content, 'пропадёт большая часть Корана', 'пропадёт многое из Корана'),
        search_plain = replace(replace(search_plain, 'пропадёт большая часть корана', 'пропадёт многое из корана'), 'пропадет большая часть корана', 'пропадет многое из корана')
    WHERE version_id = w.version_id AND address = w.address;
    UPDATE library.text_versions SET status = 'published' WHERE id = w.version_id;
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    VALUES ('text_version', w.version_id, 'updated', jsonb_build_object('address', w.address, 'words', 'пропадёт большая часть Корана'),
            jsonb_build_object('address', w.address, 'words', 'пропадёт многое из Корана'),
            'Рабочий перевод говорил больше арабского: كثير من القرآن.', 'migration:136');
  END LOOP;
END $mig$;
