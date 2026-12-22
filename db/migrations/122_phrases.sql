-- 122: «Откуда эта фраза?» (docs/PLAN.md, 22.12.2026): a phrase word for word
-- from a Russian translation in the library; the reader guesses whether it is
-- from the Quran, a hadith or the Bible. The origin is the address itself.
-- "excerpt" must stand in a text of that address: CI checks the first list,
-- the admin form checks the rest.
CREATE TABLE IF NOT EXISTS phrases (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z][a-z0-9-]*$'),
  address     extensions.ltree NOT NULL,
  excerpt     TEXT NOT NULL CHECK (excerpt <> ''),
  near        TEXT[] NOT NULL DEFAULT '{}',        -- addresses with words like these
  note        TEXT NOT NULL DEFAULT '',            -- who says it to whom, where that is easily missed
  note_en     TEXT NOT NULL DEFAULT '',
  hard        BOOLEAN NOT NULL DEFAULT false,
  sort        INTEGER NOT NULL DEFAULT 0,
  status      TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('draft', 'review', 'published', 'retired')),
  created_by  TEXT NOT NULL,
  updated_by  TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
SELECT close_to_public('phrases');

WITH added AS (
  INSERT INTO phrases (slug, address, excerpt, near, hard, note, note_en, sort, created_by, updated_by)
  SELECT slug, address::extensions.ltree, excerpt, near, hard, note, note_en, sort, 'migration:122', 'migration:122' FROM (VALUES
    ('camel-gospel', 'nt.1.19.24', 'удобнее верблюду пройти сквозь игольные уши, нежели богатому войти',
     ARRAY['quran.7.40']::text[], false, '', '', 10),
    ('good-word', 'quran.2.263', 'Доброе слово и прощение лучше пожертвования, сопровождаемого причинением обиды',
     ARRAY[]::text[], false, '', '', 20),
    ('burrow', 'bukhari.6133', 'Не ужалят верующего дважды из одной норы',
     ARRAY[]::text[], false, '', '', 30),
    ('self-rule', 'tanakh.28.16.32', 'владеющий собою лучше завоевателя города',
     ARRAY['bukhari.6114']::text[], false, '', '', 40),
    ('eye-quran', 'quran.5.45', 'душа — за душу, глаз — за глаз, нос — за нос, ухо — за ухо, зуб — за зуб',
     ARRAY['tanakh.2.21.24', 'nt.1.5.38']::text[], false, '', '', 50),
    ('left-hand-hadith', 'bukhari.1423', 'левая рука не ведает, сколько тратит правая',
     ARRAY['nt.1.6.3']::text[], false, '', '', 60),
    ('time-stones', 'tanakh.33.3.5', 'время разбрасывать камни, и время собирать камни',
     ARRAY[]::text[], false, '', '', 70),
    ('mustard-quran', 'quran.31.16', 'будет весом с горчичное зерно и окажется внутри скалы',
     ARRAY['nt.1.17.20']::text[], false, '', '', 80),
    ('soul-wealth', 'bukhari.6446', 'Истинное богатство — богатство души',
     ARRAY[]::text[], false, '', '', 90),
    ('sorrow', 'tanakh.33.1.18', 'во многой мудрости много печали',
     ARRAY[]::text[], false, '', '', 100),
    ('spider', 'quran.29.41', 'самый непрочный из домов — дом паука',
     ARRAY[]::text[], false, '', '', 110),
    ('prison', 'muslim.2956.1', 'Этот мир - тюрьма для верующего и рай для неверующего',
     ARRAY[]::text[], false, '', '', 120),
    ('swords', 'bukhari.2966', 'знайте, что Рай — под сенью мечей',
     ARRAY[]::text[], true, 'Перед этими словами: «Не желайте встречи с врагом и просите у Аллаха благополучия».', 'Just before these words: “Do not wish to meet the enemy, and ask Allah for safety”.', 130),
    ('veil', 'nt.7.11.6', 'если жена не хочет покрываться, то пусть и стрижется',
     ARRAY['quran.24.31']::text[], true, '', '', 140),
    ('close-friend', 'quran.41.34', 'Отвечай тем, что лучше, и тогда тот, с кем ты враждуешь, станет словно близкий друг',
     ARRAY['nt.1.5.39', 'tanakh.28.25.21']::text[], false, '', '', 150),
    ('sick', 'muslim.2569.1', 'Я болел, но ты не навестил Меня',
     ARRAY['nt.1.25.36']::text[], false, '', '', 160),
    ('swine', 'tanakh.5.14.8', 'не ешьте мяса их, и к трупам их не прикасайтесь',
     ARRAY['quran.2.173']::text[], false, '', '', 170),
    ('women-quran', 'quran.4.34', 'Мужчины — попечители над женщинами',
     ARRAY['nt.10.5.22']::text[], true, '', '', 180),
    ('cat', 'bukhari.3482', 'Одна женщина получила наказание за то, что держала кошку взаперти',
     ARRAY[]::text[], false, '', '', 190),
    ('sword', 'nt.1.10.34', 'не мир пришел Я принести, но меч',
     ARRAY[]::text[], true, '', '', 200),
    ('cut-hands', 'quran.5.38', 'отсекайте им руки в воздаяние за содеянное ими',
     ARRAY['bukhari.3475']::text[], true, '', '', 210),
    ('walk-proud', 'quran.17.37', 'ты никогда не расколешь землю и не достигнешь гор высотой',
     ARRAY[]::text[], false, '', '', 220),
    ('ease', 'bukhari.69', 'Облегчайте и не затрудняйте',
     ARRAY[]::text[], false, '', '', 230),
    ('infants', 'tanakh.27.137.9', 'Блажен, кто возьмет и разобьет младенцев твоих о камень!',
     ARRAY[]::text[], true, 'Псалом сложен от имени уведённых в плен; слова обращены к «дочери Вавилона» (стих 8).', 'The psalm speaks for people taken captive; the words are addressed to the “daughter of Babylon” (verse 8).', 240),
    ('iron', 'tanakh.28.27.17', 'Железо железо острит, и человек изощряет взгляд друга своего',
     ARRAY[]::text[], false, '', '', 250),
    ('blind-hearts', 'quran.22.46', 'слепы не глаза, но слепы сердца, которые в груди',
     ARRAY[]::text[], false, '', '', 260),
    ('looks', 'muslim.2564.3', 'не смотрит ни на ваше обличье, ни на имущество ваше',
     ARRAY['tanakh.8.16.7']::text[], false, '', '', 270),
    ('swordperish', 'nt.1.26.52', 'все, взявшие меч, мечом погибнут',
     ARRAY[]::text[], false, '', '', 280),
    ('kill-quran', 'quran.2.191', 'И убивайте их, где бы вы ни встретили их, и изгоняйте их оттуда, откуда они изгнали вас',
     ARRAY[]::text[], true, 'Перед этим, в 2:190: «Сражайтесь на пути Аллаха с теми, которые сражаются с вами, но не преступайте пределов».', 'Just before, in 2:190: “Fight in the way of Allah those who fight you, but do not transgress”.', 290),
    ('traveller', 'bukhari.6416', 'Будь в этом мире словно чужестранец или путник',
     ARRAY[]::text[], false, '', '', 300),
    ('ant', 'tanakh.28.6.6', 'Пойди к муравью, ленивец, посмотри на действия его, и будь мудрым',
     ARRAY['quran.27.18']::text[], false, '', '', 310),
    ('prayer-cut', 'muslim.510.1', 'его молитву прерывают осёл, женщина и чёрная собака',
     ARRAY[]::text[], true, '', '', 320),
    ('books-donkey', 'quran.62.5', 'подобен ослу, несущему книги',
     ARRAY[]::text[], false, '', '', 330),
    ('wisdom', 'kafi.35.36.186', 'Мудрость — потерянная вещь верующего',
     ARRAY[]::text[], false, '', '', 340),
    ('stones', 'tanakh.5.22.24', 'побейте их камнями до смерти',
     ARRAY['bukhari.6819']::text[], true, '', '', 350),
    ('inherit-quran', 'quran.21.105', 'землю унаследуют Мои праведные рабы',
     ARRAY['tanakh.27.37.29', 'nt.1.5.5']::text[], false, '', '', 360),
    ('judge-not', 'nt.1.7.1', 'Не судите, да не судимы будете',
     ARRAY[]::text[], false, '', '', 370),
    ('fire-passions', 'bukhari.6487', 'Огонь скрыт за страстями, а Рай — за ненавистным',
     ARRAY[]::text[], false, '', '', 380),
    ('no-work', 'nt.14.3.10', 'если кто не хочет трудиться, тот и не ешь',
     ARRAY[]::text[], false, '', '', 390),
    ('thousand-quran', 'quran.22.47', 'один день у твоего Господа — как тысяча лет по вашему счёту',
     ARRAY['nt.22.3.8']::text[], false, '', '', 400),
    ('religion-kill', 'bukhari.6922', 'Кто сменил свою религию, того убейте',
     ARRAY['tanakh.5.13.10']::text[], true, '', '', 410),
    ('soft-answer', 'tanakh.28.15.1', 'Кроткий ответ отвращает гнев, а оскорбительное слово возбуждает ярость',
     ARRAY[]::text[], false, '', '', 420),
    ('ambush', 'quran.9.5', 'берите их в плен, осаждайте их и устраивайте им засады повсюду',
     ARRAY[]::text[], true, '', '', 430),
    ('donkey-voice', 'quran.31.19', 'самый отвратительный из голосов — голос ослов',
     ARRAY[]::text[], false, '', '', 440),
    ('two-valleys', 'muslim.1048.1', 'две долины, наполненные богатством, он пожелал бы и третью',
     ARRAY[]::text[], false, '', '', 450),
    ('camel-quran', 'quran.7.40', 'пока не пройдёт верблюд в игольное ушко',
     ARRAY['nt.1.19.24']::text[], false, '', '', 460),
    ('eye-seen', 'bukhari.3244', 'чего не видел глаз, не слышало ухо и что не приходило на сердце человеку',
     ARRAY['nt.7.2.9']::text[], false, '', '', 470),
    ('jugular', 'quran.50.16', 'И Мы ближе к нему, чем его яремная вена',
     ARRAY[]::text[], false, '', '', 480),
    ('fight-people', 'bukhari.25', 'Мне было велено сражаться с людьми',
     ARRAY[]::text[], true, '', '', 490),
    ('women-rule', 'bukhari.7099', 'Не преуспеет народ, который вверил свои дела женщине',
     ARRAY[]::text[], true, '', '', 500),
    ('enemy-bread', 'tanakh.28.25.21', 'Если голоден враг твой, накорми его хлебом',
     ARRAY['quran.41.34']::text[], false, '', '', 510),
    ('necks', 'quran.47.4', 'наносите удар по шеям, пока не нанесёте им тяжёлое поражение',
     ARRAY[]::text[], true, '', '', 520),
    ('wish-brother', 'bukhari.13', 'того же, чего желает он самому себе',
     ARRAY['nt.1.7.12']::text[], false, '', '', 530),
    ('strangers', 'nt.19.13.2', 'Страннолюбия не забывайте',
     ARRAY[]::text[], false, '', '', 540),
    ('burden', 'quran.6.164', 'ни одна несущая не понесет ноши другой',
     ARRAY['tanakh.14.18.20']::text[], false, '', '', 550),
    ('anger', 'bukhari.6114', 'силён лишь тот, кто (способен) владеть собой в гневе',
     ARRAY['tanakh.28.16.32']::text[], false, '', '', 560),
    ('musk', 'muslim.2628.1', 'подобны продавцу мускуса и человеку, раздувающему кузнечные меха',
     ARRAY[]::text[], false, '', '', 570),
    ('left-hand-gospel', 'nt.1.6.3', 'пусть левая рука твоя не знает, что делает правая',
     ARRAY['bukhari.1423']::text[], false, '', '', 580),
    ('fingers', 'quran.8.12', 'Бейте же их по шеям и по каждому их пальцу',
     ARRAY[]::text[], true, '', '', 590),
    ('dust-weight', 'quran.99.7', 'кто совершил добро весом с пылинку — увидит его',
     ARRAY[]::text[], false, '', '', 600),
    ('women-hell', 'bukhari.304', 'я видел, что вы составите большинство обитателей Ада',
     ARRAY[]::text[], true, '', '', 610),
    ('wives', 'nt.10.5.22', 'Жены, повинуйтесь своим мужьям',
     ARRAY['quran.4.34']::text[], true, '', '', 620),
    ('goodness', 'quran.55.60', 'Разве может быть воздаяние за добродетель иным, кроме добродетели?',
     ARRAY[]::text[], false, '', '', 630),
    ('amalek', 'tanakh.8.15.3', 'предай смерти от мужа до жены, от отрока до грудного младенца',
     ARRAY[]::text[], true, '', '', 640),
    ('ring', 'tanakh.28.11.22', 'золотое кольцо в носу у свиньи',
     ARRAY[]::text[], false, '', '', 650)
  ) AS new (slug, address, excerpt, near, hard, note, note_en, sort) ORDER BY sort
  ON CONFLICT (slug) DO NOTHING RETURNING id, slug
)
INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
SELECT 'phrase', id::text, 'created', jsonb_build_object('slug', slug), 'Первые фразы игры «Откуда эта фраза?», на проверку автору (22.12.2026)', 'migration:122' FROM added;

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
    'assistant_synonyms', 'assistant_answers', 'assistant_answer_refs', 'claims', 'claim_refs', 'phrases',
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
