-- 138: a quotation of the topic «Изгнание иудеев и христиан из Аравии» joined
-- two paragraphs of Ibn Hubayra (Ikhtilaf 2:336), so it was not found in the
-- book and the topic could not be published. It is two quotations now, as in
-- the edition; the words are the same.
WITH fixed AS (
  UPDATE topic_positions p
  SET text = replace(p.text, 'فقال أبو حنيفة: لا يمنع. وقال الشافعي', 'فقال أبو حنيفة: لا يمنع», «وقال الشافعي')
  FROM topics t
  WHERE t.id = p.topic_id AND t.slug = 'arabia-expulsion'
    AND p.text LIKE '%فقال أبو حنيفة: لا يمنع. وقال الشافعي%'
  RETURNING p.topic_id, p.holder
)
INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
SELECT 'topic', topic_id::text, 'updated',
       jsonb_build_object('holder', holder, 'quote', 'فقال أبو حنيفة: لا يمنع. وقال الشافعي وأحمد ومالك: يمنع'),
       jsonb_build_object('holder', holder, 'quote', 'فقال أبو حنيفة: لا يمنع», «وقال الشافعي وأحمد ومالك: يمنع'),
       'Цитата соединяла два абзаца книги и не находилась в ней.', 'migration:138'
FROM fixed;
