-- 126: the draft «Последняя болезнь пророка» said that the Prophet whispered to
-- Ali, but in the words of Ahmad 26565 either of them may be the speaker. The
-- quotation does not change.
WITH changed AS (
  UPDATE topic_positions p
  SET text = replace(p.text, 'Али наклонился к нему, и тот говорил с ним тайно:', 'Али наклонился к нему, и они говорили тайно:')
  FROM topics t
  WHERE t.id = p.topic_id AND t.slug = 'last-illness' AND p.text LIKE '%и тот говорил с ним тайно:%'
  RETURNING p.topic_id
)
INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
SELECT 'topic', topic_id::text, 'updated', jsonb_build_object('words', 'и тот говорил с ним тайно'), jsonb_build_object('words', 'и они говорили тайно'),
       'По арабскому тексту Ахмад 26565 нельзя сказать, кто из двоих шептал другому.', 'migration:126'
FROM changed;
