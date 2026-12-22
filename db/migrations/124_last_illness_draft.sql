-- 124: a draft of the hard topic «Последняя болезнь пророка»
-- (docs/PLAN.md, 22.12.2026), a theme found in the first batch of the author's
-- archive. The document the Prophet asked to write, whether he left a
-- testament and to whom, who was with him at the end, the date of his death:
-- the Sunni collections, the histories, Ibn Khaldun and al-Shatibi beside
-- al-Mufid and al-Kafi. Every quotation is checked against the library. The
-- topic stays a draft.
DO $$
DECLARE
  tid bigint;
  pid bigint;
  note text := $p$Подобрано по текстам библиотеки 22.12.2026; специалистом не проверено. Степень признания предварительная.$p$;
BEGIN
  IF EXISTS (SELECT 1 FROM topics WHERE slug = 'last-illness')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'bukhari.4432')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'ahmad.26565')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'mustadrak.4671')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'irshad_mufid.1.184.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'kafi.35.32.123')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'tarikh_ibn_khaldun.1.269.2')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'tarikh_tabari.3.200.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'muwafaqat_shatibi.5.395.1')
  THEN
    RETURN;
  END IF;

  INSERT INTO topics (slug, category, status, created_by, updated_by)
  VALUES ('last-illness', 'hard', 'draft', 'migration:124', 'migration:124')
  RETURNING id INTO tid;

  INSERT INTO topic_texts (topic_id, locale, title, question, circumstances, circumstances_note)
  VALUES (
    tid, 'ru',
    $p$Последняя болезнь пророка: лист, завещание, последние минуты$p$,
    $p$Что пророк хотел написать перед смертью, оставил ли он завещание о том, кто будет после него, и кто был с ним в последние минуты — по суннитским и шиитским источникам?$p$,
    $p$Начало болезни у Ибн Исхака: «في ليال بقين من صفر، أو في أول شهر ربيع الأول» (Ибн Хишам 2:642). Он болел в доме Аиши: «فأذن له أزواجه يكون حيث شاء، فكان في بيت عائشة حتى مات عندها» (Бухари 4450). Его слова о яде из Хайбара: «ما أزال أجد ألم الطعام الذي أكلت بخيبر» (Бухари 4428).

День смерти — понедельник, а число называют по-разному. Халифа ибн Хайят: «لاثنتي عشرة خلت من شهر ربيع الأول ويقال لليلتين خلتا منه» (Халифа 1:94). Ат-Табари приводит обе даты, 2-е и 12-е раби аль-авваль: «لليلتين مضتا من شهر- ربيع الأول» и «لثنى عشرة ليلة خلت من شهر ربيع الأول» (Табари 3:200). Шиит аль-Муфид называет конец сафара: «في يوم الاثنين لليلتين بقيتا من صفر سنة إحدى عشرة من هجرته» (Иршад 1:189).$p$,
    $p$Собрано 22.12.2026 по текстам библиотеки, по наводке из архива автора. Подбор цитат и формулировки специалист не проверял. В библиотеке нет исследований о преемстве после пророка (Маделунг и его оппоненты), суннитских толкований к хадису о листе (ан-Навави, Ибн Хаджар) и шиитских книг, написанных специально об этом споре, — их нужно добавить с источниками. Гадир Хумм здесь только упомянут: это отдельная тема.$p$
  );

  INSERT INTO topic_refs (topic_id, role, address, position)
  SELECT tid, v.role, v.address::extensions.ltree, v.pos
  FROM (VALUES
    ('main', 'bukhari.4432', 0),
    ('main', 'bukhari.4431', 1),
    ('main', 'bukhari.4447', 2),
    ('main', 'muslim.2387.1', 3),
    ('main', 'bukhari.4449', 4),
    ('main', 'ahmad.26565', 5),
    ('main', 'irshad_mufid.1.184.1', 6),
    ('main', 'irshad_mufid.1.186.1', 7),
    ('circumstances', 'ibn_hisham.2.642.2', 0),
    ('circumstances', 'bukhari.4450', 1),
    ('circumstances', 'bukhari.4428', 2),
    ('circumstances', 'tarikh_khalifa.1.94.3', 3),
    ('circumstances', 'tarikh_tabari.3.200.1', 4),
    ('circumstances', 'irshad_mufid.1.189.1', 5),
    ('related', 'bukhari.4463', 0),
    ('related', 'bukhari.4458', 1),
    ('related', 'bukhari.111', 2),
    ('related', 'muslim.2408.1', 3),
    ('related', 'ahmad.641', 4),
    ('related', 'irshad_mufid.1.176.1', 5),
    ('related', 'tarikh_tabari.3.193.1', 6)
  ) AS v(role, address, pos);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Хадис о листе у аль-Бухари и Муслима$p$, 'tradition',
    $p$Передаёт Ибн Аббас. Просьба пророка: «هلم أكتب لكم كتابا لن تضلوا بعده». Ответ Умара: «إن النبي صلى الله عليه وسلم غلبه الوجع وعندكم القرآن فحسبنا كتاب الله». Бывшие в доме заспорили, и он сказал: «قوموا عني» (Бухари 7366). В другой передаче слова присутствующих, без имени: «ما شأنه، أهجر استفهموه؟», а завещаны три вещи, и третья не названа: «وسكت عن الثالثة أو قال فنسيتها» (Бухари 4431). Сам Ибн Аббас называл случившееся бедой: «إن الرزية كل الرزية» (Бухари 4432; Муслим 1637).$p$,
    $p$Подобрано по текстам библиотеки 22.12.2026; специалистом не проверено. Что именно он хотел написать, в самих хадисах не сказано. Глагол «هجر» здесь понимают по-разному; объяснения толкователей нужно добавить.$p$, 0
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bukhari.7366', 'bukhari.4431', 'bukhari.4432', 'muslim.1637.1', 'muslim.1637.3']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Суннитские сборники: завещания о власти не было, молитву вёл Абу Бакр$p$, 'tradition',
    $p$При Аише сказали, что Али был «васи» — тем, кому пророк завещал. Она ответила: «متى أوصى إليه، وقد كنت مسندته إلى صدري» (Бухари 2741). Ибн Абу Ауфа на вопрос, оставил ли пророк завещание, ответил «لا», а потом: «أوصى بكتاب الله» (Бухари 2740). Аль-Аббас предложил Али спросить, кому перейдёт власть; Али отказался: «وإني والله لا أسألها رسول الله صلى الله عليه وسلم» (Бухари 4447). Об Абу Бакре: «مروا أبا بكر أن يصلي بالناس» (Бухари 713); «ادعي لي أبا بكر وأخاك حتى اكتب كتابا» и «ويأبى الله والمؤمنون إلا أبا بكر» (Муслим 2387).$p$,
    note, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bukhari.2741', 'bukhari.2740', 'bukhari.4447', 'bukhari.713', 'muslim.2387.1', 'bukhari.7217']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Суннитские сборники: два рассказа о последних минутах$p$, 'tradition',
    $p$Аиша: «توفي في بيتي، وفي يومي، وبين سحري ونحري» (Бухари 4449). Умм Салама: «إن كان علي لأقرب الناس عهدا برسول الله صلى الله عليه وسلم»; Али наклонился к нему, и тот говорил с ним тайно: «فجعل يساره ويناجيه، ثم قبض رسول الله صلى الله عليه وسلم من يومه ذلك» (Ахмад 26565). Аль-Хаким о хадисе Умм Саламы: «هذا حديث صحيح الإسناد، ولم يخرجاه»; помета из сокращения ад-Захаби: «صحيح» (Мустадрак 4671).$p$,
    $p$Подобрано по текстам библиотеки 22.12.2026; специалистом не проверено. Как хадисоведы согласуют эти два рассказа, нужно добавить. Об оценках аль-Хакима есть отдельная тема.$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bukhari.4449', 'bukhari.4450', 'ahmad.26565', 'mustadrak.4671']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Хальдун и аш-Шатиби о споре у постели$p$, 'tradition',
    $p$Ибн Хальдун о завещании в пользу Али: «وهو أمر لم يصح ولا نقله أحد من أئمة النقل». Рассказ о листе он считает доводом против него: «فدليل واضح على أنه لم يقع»; ответ Али аль-Аббасу — тоже: «وهذا دليل على أن عليا علم أنه لم يوص ولا عهد إلى أحد» (Ибн Хальдун 1:269). Аш-Шатиби приводит этот случай в главе «ترك الاعتراض على الكبراء محمود» (Мувафакат 5:393) среди примеров возражения, которого лучше было избежать: «حتى أمرهم عليه الصلاة والسلام بالخروج» (Мувафакат 5:395).$p$,
    $p$Подобрано по текстам библиотеки 22.12.2026; специалистом не проверено. Аш-Шатиби говорит о правиле «не возражать старшим», а не о преемстве; Умара он по имени не называет.$p$, 3
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tarikh_ibn_khaldun.1.269.2', 'muwafaqat_shatibi.5.393.1', 'muwafaqat_shatibi.5.395.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аль-Муфид, «аль-Иршад»: преемник — Али, и пророк умер у него на руках$p$, 'tradition',
    $p$О Гадир Хумме: по словам аль-Муфида, пророку было ниспослано поставить Али «خليفة في الأمة من بعده» (Иршад 1:175). О листе: «أتوني بدواة وكتف، أكتب لكم كتابا لا تضلوا بعده أبدا»; Умар сказал: «ارجع، فإنه يهجر». На предложение всё же принести письменные принадлежности пророк ответил: «أبعد الذي قلتم!! لا، ولكنني أوصيكم بأهل بيتي خيرا» (Иршад 1:184). Али он спросил: «يا أخي، تقبل وصيتي وتنجز عدتي وتقضي عني ديني وتقوم بأمر أهلي من بعدي؟» (Иршад 1:185). О смерти: «فأخذ علي عليه السلام رأسه فوضعه في حجره» (Иршад 1:186).$p$,
    $p$Подобрано по текстам библиотеки 22.12.2026; специалистом не проверено. Аль-Муфид рассказывает о листе без цепочки передатчиков. Что пророк хотел записать, он в этом месте прямо не говорит; как это объясняют другие шиитские учёные, нужно добавить.$p$, 4
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['irshad_mufid.1.175.1', 'irshad_mufid.1.184.1', 'irshad_mufid.1.185.1', 'irshad_mufid.1.186.1', 'irshad_mufid.1.187.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: наследство и знание переданы Али$p$, 'tradition',
    $p$Со слов Джафара ас-Садыка: пророк спросил Али «يا علي يا أخا محمد أتنجز عدات محمد وتقضي دينه وتقبض تراثه؟», а затем снял с пальца перстень и сказал: «تختم بهذا في حياتي» (аль-Кафи 4.38.9). О последнем разговоре Али говорит: «حدثني بألف باب من العلم يفتح كل باب إلى ألف باب» (аль-Кафи 35.32.123).$p$,
    $p$Подобрано по текстам библиотеки 22.12.2026; специалистом не проверено. Оценку этих цепочек шиитскими хадисоведами нужно добавить.$p$, 5
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.4.38.9', 'kafi.35.32.123']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_relations (topic_id, related_id)
  SELECT tid, t.id FROM topics t WHERE t.slug IN ('khaybar-safiyya-kinana', 'hakim-mustadrak-gradings', 'abu-bakr-collection')
  UNION ALL
  SELECT t.id, tid FROM topics t WHERE t.slug IN ('khaybar-safiyya-kinana', 'hakim-mustadrak-gradings', 'abu-bakr-collection');

  INSERT INTO topic_places (topic_id, place_id) SELECT tid, id FROM places WHERE slug = 'madina' ON CONFLICT DO NOTHING;

  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'created', jsonb_build_object('slug', 'last-illness', 'status', 'draft', 'positions', 6),
          'Черновик собран по текстам библиотеки по наводке из архива автора; специалистом не проверен.', 'migration:124');
END $$;
