-- 137: the note to the working translation of al-Kafi 4.130.5 said that Fatima
-- «не говорила с ним до смерти» and cited al-Bukhari 3092–3093. There the words
-- are فهجرت أبا بكر, «отстранилась от»; «did not speak to him» is Muslim 1759.
-- The English note is right. A new database loads the corrected file, and
-- nothing is found here.
WITH fixed AS (
  UPDATE library.translation_notes
  SET note = replace(note, 'она разгневалась и не говорила с ним до смерти', 'она разгневалась и отстранилась от него до самой смерти')
  WHERE version_id = 'kafi.ru.working-18' AND address = 'kafi.4.130.5'
    AND note LIKE '%она разгневалась и не говорила с ним до смерти%'
  RETURNING version_id, address
)
INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
SELECT 'text_version', version_id, 'updated',
       jsonb_build_object('address', address, 'note', 'не говорила с ним до смерти'),
       jsonb_build_object('address', address, 'note', 'отстранилась от него до самой смерти'),
       'Слова примечания были из Муслима 1759, а адрес назван Бухари 3092–3093.', 'migration:137'
FROM fixed;
