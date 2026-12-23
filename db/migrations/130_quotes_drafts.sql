-- 130: the quotations of the drafts get their Russian (data/sources/working-ru/
-- quotes.tsv; decision of the author, 23.12.2026). Two slips on the way.
-- Running it twice changes nothing.

-- One quotation of «Мусаннаф» 12818 had guillemets inside guillemets, which hid
-- its beginning from the search of quotations. No word of the source changes.
WITH wrong(a, b) AS (VALUES (
  '«تسرت امرأة غلاما لها، فذكرت لعمر فسألها: «ما حملك على هذا؟» فقالت: كنت أرى أنه يحل لي ما يحل للرجال من ملك اليمين، فاستشار عمر فيها أصحاب النبي صلى الله عليه وسلم فقالوا: تأولت كتاب الله تعالى على غير تأويله»',
  '«تسرت امرأة غلاما لها، فذكرت لعمر فسألها»: «ما حملك على هذا؟»; она сказала: «كنت أرى أنه يحل لي ما يحل للرجال من ملك اليمين»; «فاستشار عمر فيها أصحاب النبي صلى الله عليه وسلم فقالوا: تأولت كتاب الله تعالى على غير تأويله»'
)), changed AS (
  UPDATE topic_positions p SET text = replace(p.text, w.a, w.b) FROM wrong w WHERE position(w.a IN p.text) > 0
  RETURNING p.topic_id
)
INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
SELECT DISTINCT 'topic', topic_id::text, 'updated', jsonb_build_object('words', w.a), jsonb_build_object('words', w.b),
       'Кавычки внутри кавычек: слова источника не менялись.', 'migration:130'
FROM changed, wrong w;

-- One name, one spelling: «Лабид ибн аль-Асам», as in the topics. As in
-- migration 113, the version is set back to review for the change.
DO $mig$
DECLARE
  old text;
BEGIN
  SELECT content INTO old FROM library.texts WHERE version_id = 'bukhari.ru.working-1' AND address = 'bukhari.5763';
  IF old IS NULL OR position('Лябид' IN old) = 0 THEN
    RETURN;
  END IF;
  UPDATE library.text_versions SET status = 'review' WHERE id = 'bukhari.ru.working-1';
  UPDATE library.texts SET content = replace(content, 'Лябид', 'Лабид'), search_plain = replace(replace(search_plain, 'лябид', 'лабид'), 'Лябид', 'Лабид')
  WHERE version_id = 'bukhari.ru.working-1' AND address = 'bukhari.5763';
  UPDATE library.text_versions SET status = 'published' WHERE id = 'bukhari.ru.working-1';
  INSERT INTO change_log (entity, entity_id, action, old_value, reason, actor)
  VALUES ('text_version', 'bukhari.ru.working-1', 'updated', jsonb_build_object('address', 'bukhari.5763', 'content', old),
          'Имя Лабид ибн аль-Асам приведено к написанию, которое стоит в темах.', 'migration:130');
END $mig$;
