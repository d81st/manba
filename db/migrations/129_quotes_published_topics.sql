-- 129: the Russian of the quotations of the published topics (docs/TRANSLATION.md;
-- decision of the author, 23.12.2026).

-- An ayah is not translated anew: its row names the published version its words
-- are from. Empty for a working translation.
ALTER TABLE library.quote_translations ADD COLUMN IF NOT EXISTS version_id TEXT REFERENCES library.text_versions (id);

-- A working translation is named only as such.
UPDATE library.text_versions SET translator = 'Рабочий перевод' WHERE source_id = 'manba.working';

-- Slips in the texts of the topics: an Arabic letter inside a Russian word, a
-- name left in Arabic, and one quotation with guillemets inside guillemets,
-- which hid its beginning from the search of quotations. No word of a source changes.
CREATE TEMP TABLE slips (wrong text, fixed text);
INSERT INTO slips VALUES
  (U&'\041C\0443\0441\043B\0438\0645', 'Муслим'),
  (U&'\0425\0438\0448\0430\0645', 'Хишам'),
  (U&'\0418\0431\0646', 'Ибн'),
  (U&'\0423\0431\0430\0439\062F', 'Убайд'),
  (U&'\041C\0430\0441\0430\0445\0438\0641', 'Масахиф'),
  (U&'\0430\043B\044C-\041A\0430\0641\064A', 'аль-Кафи'),
  (U&'\0430\043B\044C-\041C\0443\0441\0430\043D\0646\0627\0444', 'аль-Мусаннаф'),
  ('Тот же ضمام بن ثعلبة', 'Тот же Димам ибн Саляба'),
  -- the same ayah (92:3) with the vowel marks in the order of the library
  (U&'\0671\0644\0630\064E\0651\0643', U&'\0671\0644\0630\0651\064E\0643'),
  ('«سئل النبي صلى الله عليه وسلم عن صيام يوم عاشوراء؟ فقال: «كفارة السنة»»', '«سئل النبي صلى الله عليه وسلم عن صيام يوم عاشوراء؟»; он сказал: «كفارة السنة»'),
  ('ضمام بن ثعلبة у Ибн Хишама', 'Димам ибн Саляба у Ибн Хишама'),
  ('«أن النبي صلى الله عليه وسلم حج بنسائه حجة الوداع، ثم قال: «إنما هي هذه، ثم ظهور الحصر» يقول: «الزمن ظهور الحصر في بيوتكن»»', '«أن النبي صلى الله عليه وسلم حج بنسائه حجة الوداع»; потом он сказал: «إنما هي هذه، ثم ظهور الحصر», то есть: «الزمن ظهور الحصر في بيوتكن»');

DO $mig$
DECLARE
  s record;
BEGIN
  FOR s IN SELECT * FROM slips LOOP
    WITH before AS (
      SELECT topic_id, id, text, holder FROM topic_positions WHERE position(s.wrong IN text) > 0 OR position(s.wrong IN holder) > 0
    ), changed AS (
      UPDATE topic_positions p SET text = replace(p.text, s.wrong, s.fixed), holder = replace(p.holder, s.wrong, s.fixed)
      FROM before b WHERE b.id = p.id
      RETURNING p.topic_id
    ), circumstances AS (
      UPDATE topic_texts SET circumstances = replace(circumstances, s.wrong, s.fixed)
      WHERE position(s.wrong IN circumstances) > 0
      RETURNING topic_id
    )
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    SELECT DISTINCT 'topic', topic_id::text, 'updated', jsonb_build_object('words', s.wrong), jsonb_build_object('words', s.fixed),
           'Опечатка в тексте темы: слова источника не менялись.', 'migration:129'
    FROM (SELECT topic_id FROM changed UNION SELECT topic_id FROM circumstances) t;
  END LOOP;
END $mig$;
DROP TABLE slips;
