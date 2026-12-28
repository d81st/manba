-- 139: the second side of three topics about war (asked by the author,
-- 28.12.2026): «Аят меча», «Нет принуждения в религии», «Те, кто не воюет».
-- Each had only Sunni positions, two of them a single line. Added: the hadiths
-- of al-Kafi, and the disagreement among the Sunni scholars themselves. The
-- harsh places stand as they are. Every quotation is checked against the
-- library. The topics stay drafts. Runs after the import on a new database.
DO $mig$
DECLARE
  tid bigint;
  pid bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM change_log WHERE actor = 'migration:139')
     OR (SELECT count(*) FROM library.addresses WHERE address::text = ANY (ARRAY[
       'ahkam_dhimma.1.602.1', 'bidayat_mujtahid.2.146.1', 'bidayat_mujtahid.2.147.1', 'bidayat_mujtahid.2.148.1', 'itqan_suyuti.3.69.1', 'itqan_suyuti.3.78.1', 'kafi.13.88.4', 'kafi.16.3.2', 'kafi.16.8.1', 'kafi.5.47.3', 'kafi.5.69.11', 'kafi.5.9.1', 'kafi.5.9.3', 'kafi.8.11.10', 'kafi.8.11.2', 'kafi.8.11.8', 'mughni.6.218.1', 'mughni.9.23.2', 'muslim.2167.1', 'sarim_maslul.1.219.1', 'tafsir_ibn_kathir.2.256', 'tafsir_ibn_kathir.60.7', 'umm_shafii.4.252.2', 'umm_shafii.4.255.1'
     ])) < 24
     OR (SELECT count(*) FROM topics WHERE slug IN ('sword-verse', 'no-compulsion', 'non-combatants') AND status <> 'published') < 3
  THEN
    RETURN;
  END IF;

  -- The fuller text, unless the author has changed the old one.
  UPDATE topic_positions p SET text = $p$О мнении, что аят о мире 8:61 «منسوخة بآية السيف», он пишет: «فيه نظر أيضا». «Аятом меча» здесь назван 9:29, а не 9:5. Если враг многочислен, перемирие дозволено: «فإنه تجوز مهادنتهم» (Ибн Касир 8:61).$p$
  FROM topics t WHERE t.id = p.topic_id AND t.slug = 'sword-verse' AND p.locale = 'ru' AND p.holder = $p$Ибн Касир$p$
    AND md5(p.text) = '0fa0fc029260ac59ae51b9b562dcc0f2';

  -- The fuller text, unless the author has changed the old one.
  UPDATE topic_positions p SET text = $p$«وقال آخرون: بل هي منسوخة بآية القتال». По их мнению, к исламу надо звать все народы, а кто не принял его, не подчинился и не дал джизью, — «قوتل حتى يقتل. وهذا معنى الإكراه» (Ибн Касир 2:256).$p$, position = 3
  FROM topics t WHERE t.id = p.topic_id AND t.slug = 'no-compulsion' AND p.locale = 'ru' AND p.holder = $p$«Другие» у Ибн Касира$p$
    AND md5(p.text) = '6458cab9e2bde1adf876be11dde28321';

  SELECT id INTO tid FROM topics WHERE slug = 'sword-verse';

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Аббас у Ибн Таймии, Ибн аль-Араби у ас-Суюти: аяты о прощении отменены$p$, 'tradition',
    $p$Ибн Таймия приводит слова Ибн Аббаса, переданные Али ибн Абу Тальхой. Там перечислены аяты, где велено прощать многобожников и отворачиваться от них, и сказано: «نسخ ذلك كله قوله تعالى: {فاقتلوا المشركين حيث وجدتموهم}»; рядом назван и аят 9:29 (Сарим 1:219). Ибн аль-Араби, по ас-Суюти, говорит о 9:5: «كل ما في القرآن من الصفح عن الكفار والتولي والإعراض والكف عنهم فهو منسوخ بآية السيف»; таких аятов он насчитал сто двадцать четыре: «نسخت مائة وأربعا وعشرين آية ثم نسخ آخرها أولها» (Иткан 3:78).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Слова Ибн аль-Араби приводит ас-Суюти, который с ними не согласен (Иткан 3:69).$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['sarim_maslul.1.219.1', 'itqan_suyuti.3.78.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ас-Суюти: повеление отложено, а не отменено$p$, 'tradition',
    $p$Терпеть, пишет он, велено во время слабости: «وفي حال الضعف يكون الحكم وجوب الصبر على الأذى», а сражаться — когда мусульмане окрепнут: «إلى أن يقوى المسلمون». Мнение многих, что аяты о терпении отменены 9:5, он отвергает: «منسوخة بآية السيف وليس كذلك بل هي من المنسإ» (Иткан 3:69).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. «Отложенное» (المنسأ) у него — повеление, которое действует, пока есть его причина, а потом сменяется другим.$p$, 3
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['itqan_suyuti.3.69.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аш-Шафии: с идолопоклонниками — до ислама, с людьми Писания — до джизьи$p$, 'tradition',
    $p$Об идолопоклонниках он пишет со ссылкой на 9:5: «فليس له أن يأخذ منهم الجزية، ويقاتلهم إذا قوي عليهم حتى يقتلهم أو يسلموا». О людях Писания, которые воюют, — со ссылкой на 9:29: «قوتلوا حتى يسلموا أو يعطوا الجزية عن يد وهم صاغرون» (Умм 4:252). По его мнению, эти два повеления не отменяют друг друга: «ويمضيان جميعا على وجوههما ما كان إلى إمضائهما سبيل» (Умм 4:255).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено.$p$, 4
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['umm_shafii.4.252.2', 'umm_shafii.4.255.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Рушд: о чём спорят правоведы$p$, 'tradition',
    $p$Правоведы разошлись, отменил ли 9:5 аят 2:190 о сражении с теми, кто сражается. Одни считают, что отменил, и берут 9:5 без исключений: «قال: الآية على عمومها». Другие считают 2:190 действующим и исключают тех, кто не воюет: «استثناها من عموم تلك» (Бидая 2:147). За этим стоит вопрос, за что на войне убивают. Для одних причина — неверие: «فمن زعم أن العلة الموجبة لذلك هي الكفر لم يستثن أحدا من المشركين»; для других — способность сражаться: «ومن زعم أن العلة في ذلك إطاقة القتال» (Бидая 2:148).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Речь о том, кого можно убивать на войне: о монахах, стариках, слепых, земледельцах. Женщин и детей, пока они не сражаются, убивать нельзя по общему мнению (Бидая 2:146).$p$, 5
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bidayat_mujtahid.2.146.1', 'bidayat_mujtahid.2.147.1', 'bidayat_mujtahid.2.148.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: меч против многобожников из арабов$p$, 'tradition',
    $p$Абу Джафар [Мухаммад аль-Бакир] отвечает на вопрос о войнах Али: пророк послан с пятью мечами, «ثلاثة منها شاهرة فلا تغمد حتى تضع الحرب أوزارها». Первый — «فسيف على مشركي العرب», и о нём приведён аят 9:5. Вывод имама: «فهؤلاء لا يقبل منهم إلا القتل أو الدخول في الاسلام». Второй меч, против людей зиммы, опирается на 9:29, и от них принимают джизью (аль-Кафи 16.3.2).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Это один длинный рассказ; достоверность его цепочки не разбиралась.$p$, 6
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.16.3.2']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: сначала терпение, потом разрешение сражаться$p$, 'tradition',
    $p$Абу Абдуллах [Джафар ас-Садык] говорит, что Аллах послал Мухаммада «فأمره بالصبر والرفق». Пророк терпел обвинения и оскорбления, и лишь затем «فأباح الله عز وجل له قتال المشركين»; здесь приведены 9:5 и 2:191 (аль-Кафи 5.47.3).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Рассказ стоит в главе о терпении. Об отмене аятов о терпении в нём не сказано.$p$, 7
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.5.47.3']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: убежище для многобожника$p$, 'tradition',
    $p$В наставлении отряду, которое передано от пророка, сказано, что многобожник, получивший защиту, «فهو جار حتى يسمع كلام الله». Если он откажется от ислама: «فأبلغوه مأمنه واستعينوا بالله عليه» (аль-Кафи 16.8.1). Это близко к словам следующего аята, 9:6.$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аят 9:6 в хадисе не назван; на близость слов указываем мы.$p$, 8
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.16.8.1']) WITH ORDINALITY AS u(a, o);

  UPDATE topic_texts SET circumstances_note = circumstances_note || $p$ Дополнено 28.12.2026: добавлены суннитские толкования и шиитская сторона. Шиитских толкований Корана в библиотеке нет, поэтому шиитская сторона — только по хадисам «аль-Кафи». Работ исследователей об этих аятах в библиотеке тоже нет.$p$ WHERE topic_id = tid AND locale = 'ru';
  UPDATE topics SET updated_by = 'migration:139', updated_at = now() WHERE id = tid;
  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'updated', jsonb_build_object('slug', 'sword-verse', 'positions_added', 7),
          'Добавлена вторая сторона по текстам библиотеки (просьба автора 28.12.2026); специалистом не проверено.', 'migration:139');

  SELECT id INTO tid FROM topics WHERE slug = 'no-compulsion';

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Касир: не принуждайте никого$p$, 'tradition',
    $p$Он объясняет аят так: «لا تكرهوا أحدا على الدخول في دين الإسلام فإنه بين واضح جلي دلائله وبراهينه». Повод связан с ансарами, «وإن كان حكمها عاما». Он приводит и рассказ христианина, невольника Умара: Умар предлагал ему ислам, а когда тот отказывался, говорил слова этого аята: «فكان يعرض علي الإسلام فآبى فيقول: {لا إكراه في الدين}» (Ибн Касир 2:256).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено.$p$, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tafsir_ibn_kathir.2.256']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Многие учёные у Ибн Касира: аят — о людях Писания$p$, 'tradition',
    $p$«وقد ذهب طائفة كثيرة من العلماء أن هذه محمولة على أهل الكتاب ومن دخل في دينهم قبل النسخ والتبديل إذا بذلوا الجزية» (Ибн Касир 2:256).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Имён этих учёных Ибн Касир здесь не называет.$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tafsir_ibn_kathir.2.256']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аш-Шафии: кого нельзя принуждать$p$, 'tradition',
    $p$О людях Писания, которые дали джизью: «لم يكن للمسلمين قتلهم ولا إكراههم على غير دينهم». Об идолопоклонниках сказано иначе: «فليس له أن يأخذ منهم الجزية، ويقاتلهم إذا قوي عليهم حتى يقتلهم أو يسلموا» (Умм 4:252).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аят 2:256 здесь не назван: аш-Шафии ссылается на 9:5 и 9:29.$p$, 4
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['umm_shafii.4.252.2']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Кудама: зиммия нельзя, воюющего и отступника можно$p$, 'tradition',
    $p$Ислам, принятый зиммием под принуждением, он не признаёт и ссылается на этот аят: «والدليل على تحريم الإكراه قوله تعالى: {لا إكراه في الدين}». Но для двух других случаев правило иное: «وفارق الحربي والمرتد؛ فإنه يجوز قتلهما، وإكراههما على الإسلام، بأن يقول: إن أسلمت وإلا قتلناك» (Мугни 9:23).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Об отступниках — тема «Вероотступничество (ридда)».$p$, 5
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['mughni.9.23.2']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: «прочнейшая связь» — это вера$p$, 'tradition',
    $p$Имамы объясняют конец этого аята, слова о «прочнейшей связи». Абу Абдуллах [Джафар ас-Садык]: «هي الايمان بالله وحده لا شريك له» (аль-Кафи 5.9.1). В другом хадисе короче: «هي الايمان» (аль-Кафи 5.9.3).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. О первых словах аята, «нет принуждения», в этих хадисах не сказано. Других толкований 2:256 в загруженном тексте «аль-Кафи» не найдено.$p$, 6
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.5.9.1', 'kafi.5.9.3']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: от кого не принимают ничего, кроме ислама$p$, 'tradition',
    $p$В рассказе о пяти мечах Абу Джафар [Мухаммад аль-Бакир] говорит о многобожниках из арабов: «فهؤلاء لا يقبل منهم إلا القتل أو الدخول في الاسلام». О людях зиммы в стране ислама: «فلن يقبل منهم إلا الجزية أو القتل». Когда они приняли джизью, запретны и плен, и их имущество: «حرم علينا سبيهم وحرمت أموالهم» (аль-Кафи 16.3.2).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аят 2:256 здесь не назван; место подобрано нами по вопросу темы.$p$, 7
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.16.3.2']) WITH ORDINALITY AS u(a, o);

  UPDATE topic_texts SET circumstances_note = circumstances_note || $p$ Дополнено 28.12.2026: добавлены суннитские толкования и шиитская сторона. Шиитских толкований Корана в библиотеке нет, поэтому шиитская сторона — только по хадисам «аль-Кафи». Работ исследователей об этих аятах в библиотеке тоже нет.$p$ WHERE topic_id = tid AND locale = 'ru';
  UPDATE topics SET updated_by = 'migration:139', updated_at = now() WHERE id = tid;
  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'updated', jsonb_build_object('slug', 'no-compulsion', 'positions_added', 6),
          'Добавлена вторая сторона по текстам библиотеки (просьба автора 28.12.2026); специалистом не проверено.', 'migration:139');

  SELECT id INTO tid FROM topics WHERE slug = 'non-combatants';

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Касир: добро — тем, кто не воюет; дружба с воюющими запрещена$p$, 'tradition',
    $p$О 60:8 он пишет: «لا ينهاكم عن الإحسان إلى الكفرة الذين لا يقاتلونكم في الدين، كالنساء والضعفة منهم». О тех, кто воевал и изгонял, в 60:9: «ينهاكم الله عن موالاتهم ويأمركم بمعاداتهم» (Ибн Касир 60:7).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аяты 60:7–9 Ибн Касир толкует вместе, поэтому адрес — 60:7.$p$, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tafsir_ibn_kathir.60.7']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн аль-Каййим: добро — это ещё не дружба$p$, 'tradition',
    $p$В начале суры дружба с неверующими запрещена, и кто-то мог решить, что добро к ним — тоже дружба. Ибн аль-Каййим отвечает: «فبين الله سبحانه أن ذلك ليس من الموالاة المنهي عنها». Запрещено другое: «وإنما المنهي عنه تولي الكفار والإلقاء إليهم بالمودة» (Ахкам 1:602).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено.$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['ahkam_dhimma.1.602.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Спор у Ибн Кудамы: можно ли делать добро тому, кто воюет$p$, 'tradition',
    $p$Можно ли завещать имущество неверующему из страны войны? Те, кто запрещает, а среди них Абу Ханифа, выводят из 60:8–9: «فيدل ذلك على أن من قاتلنا لا يحل بره». Ибн Кудама разрешает и читает аят иначе: «فأما المقاتل فإنه نهي عن توليه لا عن بره والوصية له» (Мугни 6:218).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. С Ибн Кудамой, по его словам, согласны Малик и большинство последователей аш-Шафии.$p$, 3
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['mughni.6.218.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Муслим: не приветствовать первыми$p$, 'tradition',
    $p$Есть и строгий хадис от Абу Хурайры: «لا تبدؤا اليهود ولا النصارى بالسلام فإذا لقيتم أحدهم في طريق فاضطروه إلى أضيقه» (Муслим 2167).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аяты 60:8–9 в хадисе не названы; место подобрано нами по вопросу темы.$p$, 4
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['muslim.2167.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: доброта к матери-христианке$p$, 'tradition',
    $p$Закария ибн Ибрахим, бывший христианин, спрашивает о родителях, которые остались в своей вере. Абу Абдуллах [Джафар ас-Садык] отвечает: «فانظر أمك فبرها، فإذا ماتت فلا تكلها إلى غيرك». Мать удивилась его заботе, расспросила сына и сама приняла ислам (аль-Кафи 5.69.11).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аят 60:8 в хадисе не назван; место подобрано нами: вопрос тот же, что у Асмы (Муслим 1003).$p$, 5
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.5.69.11']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: напоить христианина$p$, 'tradition',
    $p$Абу Абдуллах [Джафар ас-Садык] велит спутнику напоить христианина, лежавшего у дороги. Тот спрашивает, можно ли подавать милостыню христианину: «هذا نصراني فتتصدق على نصراني؟ فقال: نعم إذا كانوا في مثل هذا الحال» (аль-Кафи 13.88.4).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аят 60:8 в хадисе не назван; место подобрано нами по вопросу темы.$p$, 6
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.13.88.4']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: приветствие и рукопожатие$p$, 'tradition',
    $p$Есть и строгие хадисы. От Али: «لا تبدؤوا أهل الكتاب بالتسليم» (аль-Кафи 8.11.2). О рукопожатии с иудеем и христианином: «من وراء الثوب فإن صافحك بيده فاغسل يدك» (аль-Кафи 8.11.10). Врача-христианина Абу аль-Хасан Муса [аль-Казим] разрешает приветствовать и молиться за него: «نعم إنه لا ينفعه دعاؤك» (аль-Кафи 8.11.8).$p$,
    $p$Подобрано по текстам библиотеки 28.12.2026; специалистом не проверено. Аяты 60:8–9 в хадисах не названы; места подобраны нами по вопросу темы.$p$, 7
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.8.11.2', 'kafi.8.11.10', 'kafi.8.11.8']) WITH ORDINALITY AS u(a, o);

  UPDATE topic_texts SET circumstances_note = circumstances_note || $p$ Дополнено 28.12.2026: добавлены суннитские толкования и шиитская сторона. Шиитских толкований Корана в библиотеке нет, поэтому шиитская сторона — только по хадисам «аль-Кафи». Работ исследователей об этих аятах в библиотеке тоже нет.$p$ WHERE topic_id = tid AND locale = 'ru';
  UPDATE topics SET updated_by = 'migration:139', updated_at = now() WHERE id = tid;
  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'updated', jsonb_build_object('slug', 'non-combatants', 'positions_added', 7),
          'Добавлена вторая сторона по текстам библиотеки (просьба автора 28.12.2026); специалистом не проверено.', 'migration:139');

END $mig$;
