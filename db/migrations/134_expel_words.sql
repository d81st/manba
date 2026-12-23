-- 134: «أخرجوا» stood as «Выведите» in two working translations: softer than
-- the Arabic, and than the English beside it («Expel»). Found while the topic
-- «Изгнание иудеев и христиан из Аравии» was translated (docs/TRANSLATION.md).
-- As in 132. A new database loads the corrected file, and nothing is found here.
DO $mig$
DECLARE
  w record;
BEGIN
  FOR w IN
    SELECT version_id, address FROM library.texts
    WHERE version_id IN ('bukhari.ru.working-4', 'muslim.ru.working-4') AND address IN ('bukhari.4431', 'muslim.1637.1')
      AND content ILIKE '%выведите многобожников%'
  LOOP
    UPDATE library.text_versions SET status = 'review' WHERE id = w.version_id;
    UPDATE library.texts
    SET content = replace(replace(content, 'Выведите многобожников', 'Изгоните многобожников'), 'выведите многобожников', 'изгоните многобожников'),
        search_plain = replace(search_plain, 'выведите многобожников', 'изгоните многобожников')
    WHERE version_id = w.version_id AND address = w.address;
    UPDATE library.text_versions SET status = 'published' WHERE id = w.version_id;
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    VALUES ('text_version', w.version_id, 'updated', jsonb_build_object('address', w.address, 'words', 'Выведите многобожников'),
            jsonb_build_object('address', w.address, 'words', 'Изгоните многобожников'),
            'Рабочий перевод был мягче арабского: أخرجوا.', 'migration:134');
  END LOOP;
END $mig$;
