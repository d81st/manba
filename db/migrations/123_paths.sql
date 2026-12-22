-- 123: «Путь за 5 минут» (docs/PLAN.md, 22.12.2026): a subject in six or seven
-- short steps, a text of the sources on each. A step has a heading and
-- addresses only; what the texts say is not retold. A reader sees a path once
-- it is published in the admin panel.
CREATE TABLE IF NOT EXISTS paths (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z][a-z0-9-]*$'),
  title       TEXT NOT NULL CHECK (title <> ''),
  title_en    TEXT NOT NULL DEFAULT '',
  answers     TEXT[] NOT NULL DEFAULT '{}',  -- slugs of the assistant's questions offered at the end
  hard        BOOLEAN NOT NULL DEFAULT false,
  sort        INTEGER NOT NULL DEFAULT 0,
  status      TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('draft', 'review', 'published', 'retired')),
  created_by  TEXT NOT NULL,
  updated_by  TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
SELECT close_to_public('paths');

-- No reference to addresses, as in migration 118.
CREATE TABLE IF NOT EXISTS path_steps (
  path_id     BIGINT NOT NULL REFERENCES paths (id) ON DELETE CASCADE,
  position    SMALLINT NOT NULL CHECK (position > 0),
  heading     TEXT NOT NULL CHECK (heading <> ''),
  heading_en  TEXT NOT NULL DEFAULT '',
  addresses   extensions.ltree[] NOT NULL CHECK (cardinality(addresses) > 0),
  PRIMARY KEY (path_id, position)
);
SELECT close_to_public('path_steps');

CREATE TEMP TABLE new_steps (slug text, position int, heading text, heading_en text, addresses text[]);
INSERT INTO new_steps VALUES
  ('jesus', 1, 'Весть Марьям', 'News for Mary', ARRAY['quran.3.45']),
  ('jesus', 2, '«Ко мне не прикасался мужчина»', '“No man has touched me”', ARRAY['quran.19.19', 'quran.19.20', 'quran.19.21']),
  ('jesus', 3, 'Он говорит о себе', 'He speaks of himself', ARRAY['quran.19.30', 'quran.19.31', 'quran.19.32', 'quran.19.33']),
  ('jesus', 4, 'Чудеса', 'Miracles', ARRAY['quran.3.49']),
  ('jesus', 5, 'О распятии', 'About the crucifixion', ARRAY['quran.4.157', 'quran.4.158']),
  ('jesus', 6, '«Не говорите: „Трое!“»', '“Do not say: Three”', ARRAY['quran.4.171']),
  ('jesus', 7, 'Хадис о его приходе', 'A hadith about his coming', ARRAY['bukhari.2222']),
  ('quran', 1, 'В пещере Хира', 'In the cave of Hira', ARRAY['bukhari.3']),
  ('quran', 2, 'Слова из этого рассказа', 'The words of that story', ARRAY['quran.96.1', 'quran.96.2', 'quran.96.3', 'quran.96.4', 'quran.96.5']),
  ('quran', 3, 'Почему не весь сразу', 'Why not all at once', ARRAY['quran.25.32', 'quran.17.106']),
  ('quran', 4, 'Кто собрал его при жизни пророка', 'Who gathered it in the Prophet''s lifetime', ARRAY['bukhari.5003']),
  ('quran', 5, 'Собирание после битвы в Ямаме', 'The gathering after the battle of Yamama', ARRAY['bukhari.4986']),
  ('quran', 6, 'Семь харфов', 'Seven ahruf', ARRAY['bukhari.4991']),
  ('quran', 7, 'Обещание сохранить', 'A promise to keep it', ARRAY['quran.15.9']),
  ('pillars', 1, 'Два перечня: суннитский и шиитский', 'Two lists: Sunni and Shia', ARRAY['bukhari.8', 'kafi.5.13.8']),
  ('pillars', 2, 'Свидетельство', 'The testimony', ARRAY['quran.47.19']),
  ('pillars', 3, 'Молитва', 'Prayer', ARRAY['quran.17.78', 'muslim.11.1']),
  ('pillars', 4, 'Закят', 'Zakat', ARRAY['quran.9.60']),
  ('pillars', 5, 'Пост', 'Fasting', ARRAY['quran.2.183', 'quran.2.185']),
  ('pillars', 6, 'Хадж', 'Hajj', ARRAY['quran.3.97', 'quran.22.27']),
  ('pillars', 7, 'Слова о вилаяте', 'The words on wilaya', ARRAY['quran.5.55', 'tirmidhi.3713.1']),
  ('comfort', 1, '«С трудностью — облегчение»', '“With hardship comes ease”', ARRAY['quran.94.1', 'quran.94.2', 'quran.94.3', 'quran.94.4', 'quran.94.5', 'quran.94.6', 'quran.94.7', 'quran.94.8']),
  ('comfort', 2, 'Не больше, чем можно вынести', 'No more than one can bear', ARRAY['quran.2.286']),
  ('comfort', 3, '«Твой Господь не покинул тебя»', '“Your Lord has not forsaken you”', ARRAY['quran.93.1', 'quran.93.2', 'quran.93.3', 'quran.93.4', 'quran.93.5']),
  ('comfort', 4, 'Скорбь отца', 'A father''s grief', ARRAY['quran.12.86', 'quran.12.87']),
  ('comfort', 5, 'Боль, которая не пропадает зря', 'Pain that is not in vain', ARRAY['bukhari.5641']),
  ('comfort', 6, '«Я близок»', '“I am near”', ARRAY['quran.2.186']),
  ('comfort', 7, 'Прощение', 'Forgiveness', ARRAY['quran.39.53', 'muslim.2747.1']),
  ('adam', 1, 'Наместник на земле', 'A successor on earth', ARRAY['quran.2.30', 'quran.2.31']),
  ('adam', 2, 'Отказ поклониться', 'The refusal to bow', ARRAY['quran.7.11', 'quran.7.12', 'quran.7.13']),
  ('adam', 3, 'Кто такой Иблис', 'Who Iblis is', ARRAY['quran.18.50']),
  ('adam', 4, 'Запретное дерево', 'The forbidden tree', ARRAY['quran.7.19', 'quran.7.20', 'quran.7.21', 'quran.7.22']),
  ('adam', 5, 'Покаяние', 'Repentance', ARRAY['quran.7.23', 'quran.20.122']),
  ('adam', 6, 'Предупреждение людям', 'A warning to people', ARRAY['quran.35.6']),
  ('women', 1, 'Одна душа', 'One soul', ARRAY['quran.4.1']),
  ('women', 2, 'Награда мужчинам и женщинам', 'The reward of men and women', ARRAY['quran.33.35']),
  ('women', 3, 'Доля в наследстве', 'A share of the inheritance', ARRAY['quran.4.7', 'quran.4.11']),
  ('women', 4, '«Попечители над женщинами»', '“In charge of women”', ARRAY['quran.4.34']),
  ('women', 5, 'Хадисы о жёнах', 'Hadith about wives', ARRAY['tirmidhi.3895.1', 'abu_dawud.2146']),
  ('women', 6, '«Большинство обитателей Ада»', '“Most of the people of Hell”', ARRAY['bukhari.304']),
  ('women', 7, 'Любовь и милость', 'Love and mercy', ARRAY['quran.30.21']),
  ('ibrahim', 1, 'Звезда, луна и солнце', 'A star, the moon and the sun', ARRAY['quran.6.75', 'quran.6.76', 'quran.6.77', 'quran.6.78', 'quran.6.79']),
  ('ibrahim', 2, 'В огне', 'In the fire', ARRAY['quran.21.66', 'quran.21.67', 'quran.21.68', 'quran.21.69']),
  ('ibrahim', 3, 'Сын и жертва', 'The son and the sacrifice', ARRAY['quran.37.100', 'quran.37.101', 'quran.37.102', 'quran.37.103', 'quran.37.104', 'quran.37.105', 'quran.37.106', 'quran.37.107']),
  ('ibrahim', 4, 'Долина без посевов', 'A valley without crops', ARRAY['quran.14.37']),
  ('ibrahim', 5, 'Они строят Дом', 'They build the House', ARRAY['quran.2.127', 'quran.2.128']),
  ('ibrahim', 6, '«Ни иудей, ни христианин»', '“Neither a Jew nor a Christian”', ARRAY['quran.3.67']),
  ('war', 1, '«Против кого ведётся война»', '“Those against whom war is waged”', ARRAY['quran.22.39', 'quran.22.40']),
  ('war', 2, '«Не преступайте пределов»', '“Do not transgress”', ARRAY['quran.2.190', 'quran.2.191', 'quran.2.192', 'quran.2.193']),
  ('war', 3, 'Когда истекут запретные месяцы', 'When the sacred months are over', ARRAY['quran.9.4', 'quran.9.5', 'quran.9.6']),
  ('war', 4, 'Люди Писания и джизья', 'People of the Book and jizya', ARRAY['quran.9.29']),
  ('war', 5, 'Женщины и дети: два хадиса', 'Women and children: two hadith', ARRAY['bukhari.3015', 'bukhari.3012']),
  ('war', 6, 'Мир и справедливость', 'Peace and justice', ARRAY['quran.8.61', 'quran.60.8']),
  ('war', 7, '«Великий джихад»', '“The greater jihad”', ARRAY['kafi.16.3.3']),
  ('split', 1, 'Кому повиноваться', 'Whom to obey', ARRAY['quran.4.59']),
  ('split', 2, 'Две весомые вещи', 'Two weighty things', ARRAY['muslim.2408.1']),
  ('split', 3, '«Кому я мавля»', '“Whoever''s mawla I am”', ARRAY['tirmidhi.3713.1']),
  ('split', 4, 'Праведные халифы', 'The rightly guided caliphs', ARRAY['ibn_majah.42']),
  ('split', 5, 'Первые из опередивших', 'The first to go before', ARRAY['quran.9.100']),
  ('split', 6, 'Вилаят в шиитском хадисе', 'Wilaya in a Shia hadith', ARRAY['kafi.5.13.8']),
  ('split', 7, '«Не разделяйтесь»', '“Do not be divided”', ARRAY['quran.3.103']),
  ('death', 1, 'Каждая душа', 'Every soul', ARRAY['quran.3.185']),
  ('death', 2, 'Преграда', 'A barrier', ARRAY['quran.23.99', 'quran.23.100']),
  ('death', 3, 'Вопросы в могиле', 'Questions in the grave', ARRAY['tirmidhi.1071.1']),
  ('death', 4, 'Весом с пылинку', 'The weight of a speck', ARRAY['quran.99.6', 'quran.99.7', 'quran.99.8']),
  ('death', 5, 'Рай', 'Paradise', ARRAY['quran.47.15', 'bukhari.3244']),
  ('death', 6, 'Огонь', 'The Fire', ARRAY['quran.22.19', 'quran.22.20', 'quran.22.21', 'quran.4.56']),
  ('death', 7, 'Надежда на прощение', 'The hope of forgiveness', ARRAY['quran.39.53']);

WITH added AS (
  INSERT INTO paths (slug, title, title_en, hard, answers, sort, created_by, updated_by)
  SELECT slug, title, title_en, hard, answers, sort, 'migration:123', 'migration:123' FROM (VALUES
    ('jesus', 'Иисус в Коране', 'Jesus in the Quran', false, ARRAY['jesus', 'mary', 'trinity'], 10),
    ('quran', 'Как появился Коран', 'How the Quran came to be', false, ARRAY['quran-changed', 'abrogation', 'quran-sent'], 20),
    ('pillars', 'Столпы ислама', 'The pillars of Islam', false, ARRAY['become-muslim', 'prayer-times', 'fasting', 'hajj'], 30),
    ('comfort', 'Когда тяжело на душе', 'When the heart is heavy', false, ARRAY['grief', 'repentance', 'dua'], 40),
    ('adam', 'Адам и Иблис', 'Adam and Iblis', false, ARRAY['iblis', 'adam', 'predestination'], 50),
    ('women', 'Женщина: что сказано в источниках', 'Women: what the sources say', true, ARRAY['women', 'wife', 'hijab', 'inheritance'], 60),
    ('ibrahim', 'Ибрахим: от звезды до Каабы', 'Abraham: from the star to the Kaaba', false, ARRAY['ibrahim', 'kaaba', 'hajj'], 70),
    ('war', 'Война: когда и с кем', 'War: when and against whom', true, ARRAY['jihad', 'fighting', 'jizya', 'unbelievers'], 80),
    ('split', 'Сунниты и шииты: о чём спор', 'Sunnis and Shia: what the dispute is about', true, ARRAY['sunni-shia', 'mahdi', 'temporary-marriage'], 90),
    ('death', 'Что после смерти', 'What comes after death', false, ARRAY['death', 'judgement-day', 'paradise', 'hell'], 100)
  ) AS new (slug, title, title_en, hard, answers, sort) ORDER BY sort
  ON CONFLICT (slug) DO NOTHING RETURNING id, slug
), steps AS (
  INSERT INTO path_steps (path_id, position, heading, heading_en, addresses)
  SELECT a.id, s.position, s.heading, s.heading_en, s.addresses::extensions.ltree[] FROM added a JOIN new_steps s USING (slug)
)
INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
SELECT 'path', id::text, 'created', jsonb_build_object('slug', slug), 'Первые пути раздела «Путь за 5 минут», на проверку автору (22.12.2026)', 'migration:123' FROM added;

DROP TABLE new_steps;

-- The weekly snapshot has them too (docs/BACKUP.md).
CREATE OR REPLACE FUNCTION take_editorial_snapshot(why text DEFAULT 'weekly') RETURNS bigint
  LANGUAGE plpgsql SET search_path = public, library, extensions
AS $$
DECLARE
  editorial text[] := ARRAY[
    'terms', 'term_texts', 'term_definitions', 'term_refs', 'term_relations',
    'position_sides', 'position_side_texts',
    'topics', 'topic_texts', 'topic_positions', 'topic_refs', 'topic_terms', 'topic_relations',
    'topic_places', 'topic_sira_events', 'topic_version_points', 'topic_version_cells', 'topic_review_checks',
    'hadith_link_reviews',
    'places', 'place_texts', 'sira_events', 'sira_event_texts', 'sira_event_dates',
    'sira_people', 'sira_person_texts', 'sira_relations',
    'parallels', 'parallel_texts', 'parallel_refs',
    'history_events', 'history_event_texts', 'history_event_dates',
    'quiz_questions', 'quiz_question_texts', 'quiz_options', 'quiz_option_texts', 'quiz_refs',
    'assistant_synonyms', 'assistant_answers', 'assistant_answer_refs', 'claims', 'claim_refs', 'phrases', 'paths', 'path_steps',
    'findings',
    'videos', 'video_refs', 'video_topics',
    'change_log'];
  name text;
  rows jsonb;
  result jsonb := '{}';
  new_id bigint;
BEGIN
  FOREACH name IN ARRAY editorial LOOP
    IF to_regclass(name) IS NOT NULL THEN
      EXECUTE format('SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]'') FROM %I t', name) INTO rows;
      result := result || jsonb_build_object(name, rows);
    END IF;
  END LOOP;
  INSERT INTO editorial_snapshots (reason, tables) VALUES (why, result) RETURNING id INTO new_id;
  -- Weekly copies and the copies taken before migrations or by hand are kept
  -- apart, so a run of deploys does not push the weekly history out.
  DELETE FROM editorial_snapshots s
  WHERE (s.reason = 'weekly') = (why = 'weekly')
    AND s.id NOT IN (
      SELECT id FROM editorial_snapshots
      WHERE (reason = 'weekly') = (why = 'weekly')
      ORDER BY id DESC LIMIT 8);
  RETURN new_id;
END $$;
