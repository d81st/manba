-- 109: a draft topic on the alteration (tahrif) of the earlier scriptures
-- (docs/PLAN.md, 07.12.2026), from the item «параллели с Библией и Талмудом»
-- of the author's list: do the ayahs speak of a changed text or of a changed
-- meaning? Ibn Abbas in al-Bukhari, Ibn Kathir on 2:75 and 3:78 with the words
-- of Wahb ibn Munabbih, the hadith «do not believe the People of the Book nor
-- deny them»; the critic without his tone. Not the topic «tahrif-debate»
-- (whether the Quran itself was changed). Every quotation is checked against
-- the library. The topic stays a draft.
DO $$
DECLARE
  tid bigint;
  pid bigint;
  note text := $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Формулировку и степень признания проверяет специалист.$p$;
BEGIN
  IF EXISTS (SELECT 1 FROM topics WHERE slug = 'tahrif-earlier-scriptures')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'bukhari.2685')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'tafsir_ibn_kathir.3.78')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'tafsir_ibn_kathir.2.75')
  THEN
    RETURN;
  END IF;

  INSERT INTO topics (slug, category, status, created_by, updated_by)
  VALUES ('tahrif-earlier-scriptures', 'general', 'draft', 'migration:109', 'migration:109')
  RETURNING id INTO tid;

  INSERT INTO topic_texts (topic_id, locale, title, question, circumstances, circumstances_note)
  VALUES (
    tid, 'ru',
    $p$Искажение прежних Писаний (тахриф): текст или смысл?$p$,
    $p$О каком искажении Торы и Евангелия говорят аяты 2:75, 2:79, 3:78, 4:46, 5:13 и 5:41: о том, что изменён сам текст, или о том, что его толкуют не по смыслу, — и что об этом говорят хадисы и толкователи?$p$,
    $p$Аяты, к которым обращаются в этом споре, — 2:75, 2:79, 3:78, 4:46, 5:13 и 5:41. В хадисе Абу Хурайры: «كان أهل الكتاب يقرءون التوراة بالعبرانية، ويفسرونها بالعربية لأهل الإسلام», и пророк сказал: «لا تصدقوا أهل الكتاب ولا تكذبوهم» (Бухари 4485).$p$,
    $p$Собрано 07.12.2026 по текстам библиотеки, по наводкам из записей критика ислама в архиве автора. Подбор цитат и формулировки специалист не проверял. Это не тема «Споры об искажении (тахриф)» — там вопрос о самом Коране. Тафсира ат-Табари (на него ссылается критик), «аль-Фисаль» Ибн Хазма, «аль-Джаваб ас-сахих» Ибн Таймии, шиитских толкований, иудейского и христианского взгляда и исследователей в библиотеке нет — их нужно добавить с источниками.$p$
  );

  INSERT INTO topic_refs (topic_id, role, address, position)
  SELECT tid, v.role, v.address::extensions.ltree, v.pos
  FROM (VALUES
    ('main', 'quran.2.75', 0),
    ('main', 'quran.2.79', 1),
    ('main', 'quran.3.78', 2),
    ('main', 'quran.4.46', 3),
    ('main', 'quran.5.13', 4),
    ('main', 'quran.5.41', 5),
    ('circumstances', 'bukhari.4485', 0),
    ('related', 'bukhari.7362', 0),
    ('related', 'tafsir_ibn_kathir.2.78', 1)
  ) AS v(role, address, pos);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Аббас у аль-Бухари: изменили написанное$p$, 'tradition',
    $p$«وقد حدثكم الله أن أهل الكتاب بدلوا ما كتب الله وغيروا بأيديهم الكتاب، فقالوا: هو من عند الله ليشتروا به ثمنا قليلا» (Бухари 2685).$p$,
    $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Ибн Касир (к 3:78) приводит от того же Ибн Аббаса, через аль-Бухари, и другие слова — что искажали толкованием (следующая позиция); как согласуют эти передачи, решает специалист.$p$, 0
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position) VALUES (tid, 'position', pid, 'bukhari.2685', 0);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Искажали толкованием, а не словами (Ибн Аббас и Вахб ибн Мунаббих у Ибн Касира)$p$, 'tradition',
    $p$К 2:75: «أي: يتأولونه على غير تأويله» (Ибн Касир 2:75). К 3:78 — от Ибн Аббаса через аль-Бухари: «وليس أحد من خلق الله يزيل لفظ كتاب من كتب الله، لكنهم يحرفونه: يتأولونه على غير تأويله»; слова Вахба ибн Мунаббиха: «إن التوراة والإنجيل كما أنزلهما الله لم يغير منهما حرف، ولكنهم يضلون بالتحريف والتأويل» (Ибн Касир 3:78).$p$,
    note, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tafsir_ibn_kathir.2.75', 'tafsir_ibn_kathir.3.78']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Касир: книги в руках людей изменены, книги Аллаха сохранены$p$, 'tradition',
    $p$О словах Вахба: если он имел в виду то, что в руках людей, «فلا شك أنه قد دخلها التبديل والتحريف والزيادة والنقص»; если же книги Аллаха, как они от Него, — «فتلك كما قال محفوظة لم يدخلها شيء» (Ибн Касир 3:78).$p$,
    note, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position) VALUES (tid, 'position', pid, 'tafsir_ibn_kathir.3.78', 0);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Критики ислама (записи телеграм-канала из архива автора)$p$, 'minority',
    $p$Считают, что аяты 2:75–79, 4:46 и 5:41 и их толкования (в том числе ат-Табари) говорят об искажении смысла и чтения, а не о том, что изменён сам текст Торы, и упрекают проповедников, утверждающих обратное.$p$,
    $p$Изложено по записям из архива автора без их тона; цитаты из книг библиотеки сверены. Тафсира ат-Табари, на который ссылается критик, в библиотеке нет. Степень признания здесь условна: это полемика, а не исследование.$p$, 3
  FROM position_sides s WHERE s.slug = 'critics' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['quran.4.46', 'quran.5.41', 'tafsir_ibn_kathir.2.75']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_relations (topic_id, related_id)
  SELECT tid, t.id FROM topics t WHERE t.slug = 'tahrif-debate'
  UNION ALL
  SELECT t.id, tid FROM topics t WHERE t.slug = 'tahrif-debate';

  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'created', jsonb_build_object('slug', 'tahrif-earlier-scriptures', 'status', 'draft', 'positions', 4),
          'Черновик собран по текстам библиотеки по наводкам из архива автора; специалистом не проверен.', 'migration:109');
END $$;
