-- 116: there is no specialist for now (docs/PLAN.md, 22.12.2026; decision of
-- the author), so a note must not say that one is checking: «проверяет
-- специалист» becomes «специалист не проверял». Only the notes change; the
-- texts, the quotes and the degrees of recognition stay. Drafts carry the
-- same words and are changed with the published topics.
WITH changed AS (
  UPDATE topic_positions
  SET source_note = replace(source_note, 'проверяет специалист', 'специалист не проверял')
  WHERE source_note LIKE '%проверяет специалист%'
  RETURNING topic_id
), circumstances AS (
  UPDATE topic_texts
  SET circumstances_note = replace(circumstances_note, 'проверяет специалист', 'специалист не проверял')
  WHERE circumstances_note LIKE '%проверяет специалист%'
  RETURNING topic_id
)
INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
SELECT 'topic', topic_id::text, 'updated',
       jsonb_build_object('note', 'проверяет специалист'), jsonb_build_object('note', 'специалист не проверял'),
       'Специалиста сейчас нет: примечание говорит, что тот не проверял. Тексты и цитаты не менялись.', 'migration:116'
FROM (SELECT topic_id FROM changed UNION SELECT topic_id FROM circumstances) AS topics;
