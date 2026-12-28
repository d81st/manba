-- 140: what was missing in three drafts (asked by the author, 28.12.2026):
-- «Кум», «Земля на нуне в толковании 68:1», «Оценки аль-Хакима в
-- „аль-Мустадраке“». The Shia side: al-Kafi and al-Mufid's al-Irshad; more of
-- the Sunni scholars, who do not agree among themselves. Where a Shia book says
-- nothing of al-Hakim or of the ayah itself, the note says so. Every quotation
-- is checked against the library. The topics stay unpublished. Runs after the
-- import on a new database.
DO $mig$
DECLARE
  tid bigint;
  pid bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM change_log WHERE actor = 'migration:140')
     OR (SELECT count(*) FROM library.addresses WHERE address::text = ANY (ARRAY[
       'futuh_buldan.1.307.1', 'irshad_mufid.1.33.1', 'irshad_mufid.1.38.1', 'irshad_mufid.2.264.1', 'itqan_suyuti.4.245.1', 'itqan_suyuti.4.250.1', 'kafi.35.19.55', 'kafi.35.34.143', 'kafi.35.42.365', 'kafi.4.121.7', 'kafi.4.125.15', 'kafi.4.130.27', 'mizan_itidal.4.452.2', 'mustadrak.3840', 'mustadrak.4637', 'mustadrak.8756', 'tafsir_ibn_kathir.20.1', 'tafsir_ibn_kathir.4.64', 'tarikh_ibn_khaldun.1.397.1', 'tarikh_ibn_khaldun.1.399.1', 'tarikh_tabari.8.614.2', 'tarikh_tabari.9.381.2'
     ])) < 22
     OR (SELECT count(*) FROM topics WHERE slug IN ('qum', 'earth-on-the-nun', 'hakim-mustadrak-gradings') AND status <> 'published') < 3
  THEN
    RETURN;
  END IF;

  SELECT id INTO tid FROM topics WHERE slug = 'hakim-mustadrak-gradings';

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Касир: удивление аль-Хакиму$p$, 'tradition',
    $p$Об одном хадисе с цепочкой через племянника Ибн Шихаба он пишет: «والعجب كل العجب من الحاكم أبي عبد الله النيسابوري». Аль-Хаким назвал цепочку достоверной, а Ибн Касир отвечает, что так её передал один только этот племянник, «وهو عنه ضعيف» (Ибн Касир 4:64).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Речь об одном хадисе. В других местах тафсира Ибн Касир приводит оценки аль-Хакима без возражений — как часто, мы не считали.$p$, 4
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tafsir_ibn_kathir.4.64']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Хальдун: проверяет каждый хадис отдельно$p$, 'tradition',
    $p$Он разбирает хадисы о Махди. С одной оценкой аль-Хакима он согласен: «وهو إسناد صحيح كما ذكر» (Ибн Хальдун 1:397). С другой — нет, потому что в цепочке стоят слабые передатчики: «وإسماعيل ضعيف وإبراهيم أبوه وإن خرج له مسلم فالأكثرون على تضعيفه» (Ибн Хальдун 1:399).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено.$p$, 5
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tarikh_ibn_khaldun.1.397.1', 'tarikh_ibn_khaldun.1.399.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ас-Суюти: ссылается на его оценки$p$, 'tradition',
    $p$В «аль-Иткан» он не раз приводит хадисы со словами «وأخرج الحاكم- وصححه-» (Иткан 4:250), то есть называет оценку аль-Хакима рядом с хадисом. Но он передаёт и сомнение Ибн Касира: «ففي تصحيح الحاكم له نظر» (Иткан 4:245).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Ссылка на оценку — ещё не согласие с ней: своего общего мнения об аль-Хакиме ас-Суюти здесь не высказывает.$p$, 6
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['itqan_suyuti.4.250.1', 'itqan_suyuti.4.245.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аль-Муфид: хадис о птице известен всем$p$, 'tradition',
    $p$Хадис о птице, за который аль-Хакима упрекают некоторые суннитские учёные, для аль-Муфида — довод о достоинстве Али. Такие сообщения, по его словам, «أشهر عند الخاصة والعامة من أن يحتاج فيها إلى إطالة خطب». Хватило бы и одного этого: «ولو لم يكن منها إلا ما انتشر ذكره، واشتهرت الرواية به من حديث الطائر» (Иршад 1:38).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Об аль-Хакиме и его оценках аль-Муфид здесь не говорит: речь о самом хадисе. Словами «избранные и община» (الخاصة والعامة) часто называют шиитов и суннитов.$p$, 7
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['irshad_mufid.1.38.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аль-Муфид: «Я — город знания, а Али — его ворота»$p$, 'tradition',
    $p$Он приводит этот хадис с собственной цепочкой: «أنا مدينة العلم وعلي بابها، فمن أراد العلم فليقتبسه من علي» (Иршад 1:33). Аль-Хаким передаёт похожие слова по другой цепочке и оценивает: «هذا حديث صحيح الإسناد، ولم يخرجاه»; ад-Захаби возражает: «بل موضوع» (Мустадрак 4637).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Об аль-Хакиме аль-Муфид здесь не говорит; два места сопоставлены нами.$p$, 8
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['irshad_mufid.1.33.1', 'mustadrak.4637']) WITH ORDINALITY AS u(a, o);

  UPDATE topic_texts SET circumstances_note = circumstances_note || $p$ Дополнено 28.12.2026: Ибн Касир, Ибн Хальдун, ас-Суюти и шиитская сторона — аль-Муфид о двух хадисах из «аль-Мустадрака». Об оценках самого аль-Хакима шиитские книги библиотеки не говорят.$p$ WHERE topic_id = tid AND locale = 'ru';
  UPDATE topics SET updated_by = 'migration:140', updated_at = now() WHERE id = tid;
  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'updated', jsonb_build_object('slug', 'hakim-mustadrak-gradings', 'positions_added', 5),
          'Добавлено недостающее по текстам библиотеки (просьба автора 28.12.2026); специалистом не проверено.', 'migration:140');

  SELECT id INTO tid FROM topics WHERE slug = 'earth-on-the-nun';

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аль-Хаким и ад-Захаби: насколько достоверны такие сообщения$p$, 'tradition',
    $p$Слова Ибн Аббаса «والأرض على ظهر النون فاضطرب النون» аль-Хаким называет достоверными, и помета ад-Захаби с ним согласна: «على شرط البخاري ومسلم» (Мустадрак 3840). Другое сообщение, о рыбе на скале, возведено к самому пророку. Аль-Хаким пишет: «والحديث صحيح ولم يخرجاه», а ад-Захаби: «بل منكر» (Мустадрак 8756).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Первое сообщение — слова сподвижника, второе передано как слова пророка. Об оценках аль-Хакима — тема «Оценки аль-Хакима в „аль-Мустадраке“».$p$, 3
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['mustadrak.3840', 'mustadrak.8756']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Касир о хадисе, возведённом к пророку$p$, 'tradition',
    $p$К аяту 20:6 он приводит тот же хадис, где верхняя земля стоит на рыбе, и пишет: «هذا حديث غريب جدا ورفعه فيه نظر» (Ибн Касир 20:1).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. «Возводить» хадис — передавать его как слова самого пророка. Аят 20:6 Ибн Касир толкует вместе с началом суры, поэтому адрес — 20:1.$p$, 4
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tafsir_ibn_kathir.20.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: земля на рыбе, рыба на воде$p$, 'tradition',
    $p$Абан ибн Таглиб спрашивает Абу Абдуллаха [Джафара ас-Садыка], на чём стоит земля. Ответ: «هي على حوت». Дальше названы вода, скала, рог быка и влажная земля, а о том, что под ней, сказано: «هيهات عند ذلك ضل علم العلماء» (аль-Кафи 35.19.55).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аят 68:1 здесь не назван. В другом хадисе (аль-Кафи 15.2.1) имама спрашивают и о словах «Нун. Клянусь каламом», но в загруженном тексте ответа о них нет.$p$, 5
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.35.19.55']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: землетрясение от рыбы$p$, 'tradition',
    $p$Рыба, которая носит землю, решила про себя, что она «إنما يحمل الأرض بقوته», и Аллах наслал на неё малую рыбку. Когда Он хочет землетрясения, Он снова посылает эту рыбку: «فإذا رآه اضطرب فتزلزلت الأرض» (аль-Кафи 35.42.365).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аят 68:1 здесь не назван. В цепочке хадиса один из передатчиков не назван по имени («от одного из наших товарищей»).$p$, 6
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.35.42.365']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: рассказ Зайнаб-благовонщицы$p$, 'tradition',
    $p$Пророк описывает величие Аллаха: под семью землями — петух, под ним скала, а скала — «على ظهر الحوت كحلقة ملقاة في فلاة قي»; ниже — тёмное море, воздух и влажная земля (аль-Кафи 35.34.143).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Порядок здесь иной, чем в хадисе 35.19.55. Аят 68:1 не назван; приведены аяты 65:12, 20:6, 24:43, 2:255 и 20:5.$p$, 7
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.35.34.143']) WITH ORDINALITY AS u(a, o);

  UPDATE topic_texts SET circumstances_note = circumstances_note || $p$ Дополнено 28.12.2026: добавлены хадисы «аль-Кафи», оценки аль-Хакима и ад-Захаби и слова Ибн Касира к 20:1. Аят 68:1 хадисы «аль-Кафи» не называют.$p$ WHERE topic_id = tid AND locale = 'ru';
  UPDATE topics SET updated_by = 'migration:140', updated_at = now() WHERE id = tid;
  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'updated', jsonb_build_object('slug', 'earth-on-the-nun', 'positions_added', 5),
          'Добавлено недостающее по текстам библиотеки (просьба автора 28.12.2026); специалистом не проверено.', 'migration:140');

  SELECT id INTO tid FROM topics WHERE slug = 'qum';

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ат-Табари: восстание из-за хараджа$p$, 'tradition',
    $p$При аль-Мамуне жители Кума сочли харадж слишком тяжёлым и просили снизить его, как жителям ар-Рея. Халиф отказал, они перестали платить, и он послал войско. Итог: «وهدم سور قم، وجباها سبعة آلاف ألف درهم بعد ما كانوا يتظلمون من ألفي ألف درهم» (Табари 8:614). Позже, при аль-Мутаззе, — новая расправа: «أوقع مفلح وباجور بأهل قم، فقتلا منهم مقتلة عظيمة» (Табари 9:381).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. О вере жителей Кума в этих местах ничего не сказано.$p$, 0
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tarikh_tabari.8.614.2', 'tarikh_tabari.9.381.2']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аль-Балазури: два восстания$p$, 'tradition',
    $p$О том же восстании при аль-Мамуне он пишет: «وقتل رئيسهم وهو يحيى بن عمران، وهدم سور مدينتهم وألصقه بالأرض». О походе при аль-Мутаззе: «ففتحت عنوة وقتل من أهلها خلق كثير» (Футух 1:307).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Рассказ о первом взятии (Футух 1:305) стоит в обстоятельствах темы: передатчик лишь предполагает, что речь о Куме.$p$, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['futuh_buldan.1.307.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ад-Захаби: учёный из Кума у суннитских хадисоведов$p$, 'tradition',
    $p$В «Мизане» он называет одного из передатчиков хадисов «عالم أهل قم» и приводит разные оценки: «ليس به بأس» у ан-Насаи и «ليس بالقوي» у ад-Даракутни (Мизан 4:452).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Передатчик умер в 174 году хиджры. В загруженном тексте его имя в начале статьи не сохранилось, есть только «аль-Ашари аль-Кумми».$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['mizan_itidal.4.452.2']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: «кумец» и «рафидит» рядом$p$, 'tradition',
    $p$В Багдаде сборщик денег избил человека, который не отдавал долг, и поднялся крик: «قمي رافضي قد قتل والدي». Сборщик ответил толпе, что он суннит из Хамадана: «وهذا ينسبني إلى أهل قم والرفض» (аль-Кафи 4.125.15).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Рафидит — враждебное прозвище шиитов. То же рассказывает аль-Муфид (Иршад 2:362).$p$, 3
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.4.125.15']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: Кум и имамы$p$, 'tradition',
    $p$У Абу Джафара Второго [аль-Джавада] в Куме был человек, который ведал вакфом: «وكان يتولى له الوقف بقم» (аль-Кафи 4.130.27). А когда аль-Мамун вызывал к себе Али ар-Риду, он написал ему не ехать через Кум: «لا تأخذ على طريق الجبل وقم» (аль-Кафи 4.121.7).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Почему аль-Мамун запретил эту дорогу, в тексте не сказано.$p$, 4
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.4.130.27', 'kafi.4.121.7']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аль-Муфид: одежда ар-Риды в Куме$p$, 'tradition',
    $p$Поэт Дибиль приехал в Кум с джуббой, которую подарил ему Али ар-Рида. Жители предложили за неё тысячу динаров: «فلما رأوا الجبة معه أعطوه بها ألف دينار فأبى عليهم». Он отказался и уехал, а они догнали его и забрали джуббу. В конце концов он взял деньги и лоскут от неё: «فأعطوه ألف دينار وخرقة من الجبة» (Иршад 2:264).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено.$p$, 5
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['irshad_mufid.2.264.1']) WITH ORDINALITY AS u(a, o);

  UPDATE topic_texts SET circumstances = $p$О взятии города. Аль-Балазури передаёт рассказ о том, как аль-Ашари осадил Исфахан: жители согласились на джизью, а наутро нарушили мир, и он победил их. Один из передатчиков добавляет: «أحسبه عن أهل قم» (Футух 1:305).

При аль-Мамуне. «خلع أهل قم السلطان ومنعوا الخراج» (Табари 8:614).$p$
  WHERE topic_id = tid AND locale = 'ru' AND md5(circumstances) = 'e53357414219f2bf0474e61b81a943b8';
  INSERT INTO topic_refs (topic_id, role, address, position)
  SELECT tid, 'circumstances', a::extensions.ltree, o + 10
  FROM unnest(ARRAY['futuh_buldan.1.305.1']) WITH ORDINALITY AS u(a, o);

  UPDATE topic_texts SET circumstances_note = circumstances_note || $p$Собрано 28.12.2026 по текстам библиотеки; специалист не проверял. В загруженных книгах не найдено ничего о Фатиме аль-Масуме, могилу которой почитают в Куме, и о городе как центре учёности в позднее время. Истории Кума и других шиитских сборников хадисов, где о нём говорится, в библиотеке нет — их нужно добавить с источниками.$p$ WHERE topic_id = tid AND locale = 'ru';
  UPDATE topics SET updated_by = 'migration:140', updated_at = now() WHERE id = tid;
  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'updated', jsonb_build_object('slug', 'qum', 'positions_added', 6),
          'Добавлено недостающее по текстам библиотеки (просьба автора 28.12.2026); специалистом не проверено.', 'migration:140');

END $mig$;
