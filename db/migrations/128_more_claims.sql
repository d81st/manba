-- 128: seven more claims for «Правда ли, что…» (docs/PLAN.md, 22.12.2026),
-- found in the first batch of the author's archive and checked against the
-- library. For the author to review, like those of migration 121.
CREATE TEMP TABLE new_claims (slug text, verdict text, claim text, claim_en text, note text, note_en text, searched text, topic text, hard boolean, sort int);
CREATE TEMP TABLE new_claim_refs (slug text, position int, section text, address text);

INSERT INTO new_claims VALUES
  ('moon-god', 'absent', 'в источниках сказано, что Аллах был у древних арабов богом луны', 'the sources say that Allah was the moon god of the ancient Arabs',
   'По Корану, многобожники сами называли Аллаха Творцом (29:61), а поклоняться луне Коран запрещает (41:37). В «Книге идолов» Ибн аль-Кальби луна не названа ни разу. Хадис говорит о людях, которые поклонялись луне, но не называет её Аллахом (Бухари 7437).',
   'In the Quran the polytheists themselves call Allah the Creator (29:61), and bowing to the moon is forbidden (41:37). Ibn al-Kalbi''s Book of Idols never mentions the moon. A hadith speaks of people who worshipped the moon but does not call it Allah (Bukhari 7437).',
   'إله القمر، رب القمر', NULL, false, 570),
  ('stone-from-paradise', 'hadith', 'Коран говорит, что Чёрный камень спустился из Рая', 'the Quran says that the Black Stone came down from Paradise',
   'Коран о Чёрном камне не говорит. В «аль-Кафи» (15.1.3) о камне из Рая спрашивают Джафара ас-Садыка.',
   'The Quran does not mention the Black Stone. In al-Kafi (15.1.3) Jafar al-Sadiq is asked about the stone from Paradise.', '', NULL, false, 580),
  ('umar-stone', 'hadith', 'халиф Умар сказал Чёрному камню: «Ты просто камень»', 'the caliph Umar said to the Black Stone: “You are only a stone”',
   '',
   '', '', NULL, false, 590),
  ('three-goddesses', 'quran', 'в Коране названы по именам богини древних арабов', 'the Quran names goddesses of the ancient Arabs',
   'Коран называет их и отвергает: «Это — всего лишь имена» (53:23).',
   'The Quran names them and rejects them: they are only names (53:23).', '', NULL, false, 600),
  ('sabians', 'quran', 'Коран обещает награду христианам, иудеям и сабиям', 'the Quran promises a reward to Christians, Jews and Sabians',
   'Условие названо в самих аятах: вера в Аллаха и в Последний день и праведные дела. Рядом читают 3:85. О том, как связаны эти аяты, говорит Ибн Касир (2:62).',
   'The condition is in the ayahs themselves: belief in Allah and the Last Day, and good deeds. They are read together with 3:85. Ibn Kathir (2:62) writes about how these ayahs are connected.', '', NULL, false, 610),
  ('arabia-expulsion', 'hadith', 'Коран велит изгнать иудеев и христиан с Аравийского полуострова', 'the Quran commands expelling Jews and Christians from the Arabian peninsula',
   'Аят 59:2 говорит об изгнании тех из людей Писания, у кого были крепости, а не о всей Аравии. В другом хадисе велено вывести многобожников (Бухари 4431).',
   'Ayah 59:2 is about expelling those of the People of the Book who had fortresses, not about all Arabia. Another hadith tells to expel the polytheists (Bukhari 4431).', '', NULL, true, 620),
  ('unwritten-letter', 'hadith', 'перед смертью пророк хотел написать письмо, но оно осталось ненаписанным', 'before his death the Prophet wanted to write a letter, but it was never written',
   'Что он хотел написать, в этих хадисах не сказано. Сунниты и шииты понимают этот случай по-разному.',
   'These hadiths do not say what he wanted to write. Sunnis and Shiites understand this event differently.', '', 'last-illness', true, 630);

INSERT INTO new_claim_refs VALUES
  ('moon-god', 1, 'context', 'quran.41.37'), ('moon-god', 2, 'context', 'quran.29.61'), ('moon-god', 3, 'context', 'asnam.1.7.1'),
  ('stone-from-paradise', 1, 'direct', 'tirmidhi.877.1'), ('stone-from-paradise', 2, 'direct', 'nasai.2935.1'), ('stone-from-paradise', 3, 'context', 'bukhari.1597'),
  ('umar-stone', 1, 'direct', 'bukhari.1597'), ('umar-stone', 2, 'context', 'tirmidhi.877.1'),
  ('three-goddesses', 1, 'direct', 'quran.53.19'), ('three-goddesses', 2, 'direct', 'quran.53.20'), ('three-goddesses', 3, 'limits', 'quran.53.23'),
  ('sabians', 1, 'direct', 'quran.2.62'), ('sabians', 2, 'direct', 'quran.5.69'), ('sabians', 3, 'limits', 'quran.3.85'),
  ('arabia-expulsion', 1, 'direct', 'muslim.1767.1'), ('arabia-expulsion', 2, 'context', 'bukhari.4431'), ('arabia-expulsion', 3, 'context', 'quran.59.2'),
  ('unwritten-letter', 1, 'direct', 'bukhari.4432'), ('unwritten-letter', 2, 'direct', 'muslim.1637.1'), ('unwritten-letter', 3, 'direct', 'irshad_mufid.1.184.1');

WITH added AS (
  INSERT INTO claims (slug, verdict, claim, claim_en, note, note_en, searched, topic, hard, sort, created_by, updated_by)
  SELECT slug, verdict, claim, claim_en, note, note_en, searched, topic, hard, sort, 'migration:128', 'migration:128' FROM new_claims ORDER BY sort
  ON CONFLICT (slug) DO NOTHING RETURNING id, slug
), refs AS (
  INSERT INTO claim_refs (claim_id, position, section, address)
  SELECT a.id, r.position, r.section, r.address::extensions.ltree FROM added a JOIN new_claim_refs r USING (slug)
)
INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
SELECT 'claim', id::text, 'created', jsonb_build_object('slug', slug), 'Утверждения из первой партии архива, на проверку автору (22.12.2026)', 'migration:128' FROM added;

DROP TABLE new_claims, new_claim_refs;
