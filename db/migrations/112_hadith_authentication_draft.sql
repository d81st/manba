-- 112: a draft topic «Как отличали достоверный хадис от выдуманного»
-- (docs/PLAN.md, 07.12.2026), the second theme of the item «слабые хадисы»
-- of the author's list. The hadiths against lying about the Prophet, al-
-- Dhahabi's preface to «Mizan al-i'tidal» on the ranks of narrators, Ibn al-
-- Qayyim on a sound chain as a condition and not a proof, Ibn Khaldun on
-- narrators for sharia reports and possibility for reports of events, al-Kafi
-- on weighing reports against the Quran; the critic without his tone. Every
-- quotation is checked against the library. The topic stays a draft.
DO $$
DECLARE
  tid bigint;
  pid bigint;
  note text := $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Формулировку и степень признания проверяет специалист.$p$;
BEGIN
  IF EXISTS (SELECT 1 FROM topics WHERE slug = 'hadith-authentication')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'mizan_itidal.1.3.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'tarikh_ibn_khaldun.1.49.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'kafi.2.22.1')
  THEN
    RETURN;
  END IF;

  INSERT INTO topics (slug, category, status, created_by, updated_by)
  VALUES ('hadith-authentication', 'general', 'draft', 'migration:112', 'migration:112')
  RETURNING id INTO tid;

  INSERT INTO topic_texts (topic_id, locale, title, question, circumstances, circumstances_note)
  VALUES (
    tid, 'ru',
    $p$Как отличали достоверный хадис от выдуманного$p$,
    $p$Как сами сборники и учёные хадиса отделяли достоверные сообщения о пророке от выдуманных — по передатчикам, по сверке с Кораном, по тому, возможно ли сообщённое, — и что на это возражают критики?$p$,
    $p$Сборники начинаются с предупреждения: «إن كذبا علي ليس ككذب على أحد فمن كذب علي متعمدا فليتبوأ مقعده من النار» (Муслим 4); «كفى بالمرء كذبا أن يحدث بكل ما سمع» (Муслим 5); «يكون في آخر الزمان دجالون كذابون يأتونكم من الأحاديث بما لم تسمعوا أنتم ولا آباؤكم فإياكم وإياهم» (Муслим 7). У аль-Бухари: «من تعمد علي كذبا، فليتبوأ مقعده من النار» (Бухари 108).$p$,
    $p$Собрано 07.12.2026 по текстам библиотеки, по указателю тем архива автора («слабые и выдуманные хадисы»). Подбор цитат и формулировки специалист не проверял. Предисловие Муслима о том, что «иснад — из религии», в библиотеке есть только как заголовок главы и по адресу фрагмента не цитируется. Книг по науке о хадисе («Мукаддима» Ибн ас-Салаха и др.), книг о выдуманных хадисах (Ибн аль-Джаузи, аль-Албани), шиитских книг о передатчиках и исследователей (Гольдциер, Шахт и их оппоненты) в библиотеке нет — их нужно добавить с источниками.$p$
  );

  INSERT INTO topic_refs (topic_id, role, address, position)
  SELECT tid, v.role, v.address::extensions.ltree, v.pos
  FROM (VALUES
    ('main', 'muslim.4.1', 0),
    ('main', 'muslim.5.1', 1),
    ('main', 'muslim.7.1', 2),
    ('main', 'bukhari.108', 3),
    ('circumstances', 'muslim.4.1', 0),
    ('circumstances', 'muslim.5.1', 1),
    ('circumstances', 'muslim.7.1', 2),
    ('circumstances', 'bukhari.108', 3),
    ('related', 'muslim.3.1', 0),
    ('related', 'bukhari.110', 1),
    ('related', 'mizan_itidal.1.2.1', 2)
  ) AS v(role, address, pos);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ад-Захаби: ранги передатчиков («Мизан аль-итидаль»)$p$, 'tradition',
    $p$О знатоках хадиса: «ويتكلمون في مراتب الرجال وتقرير أحوالهم، من الصدق والكذب، والقوة والضعف، أحسن تقرير» (Мизан 1:1). О своей книге: «وقد احتوى كتابي هذا على ذكر الكذابين الوضاعين المتعمدين قاتلهم الله، وعلى الكاذبين في أنهم سمعوا ولم يكونوا سمعوا، ثم على المتهمين بالوضع أو بالتزوير»; о слабых по памяти: «بل يقبل ما رووه في الشواهد والاعتبار بهم لا في الأصول والحلال والحرام» (Мизан 1:3).$p$,
    note, 0
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['mizan_itidal.1.1.1', 'mizan_itidal.1.3.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн аль-Каййим: надёжная цепочка — условие, а не доказательство$p$, 'tradition',
    $p$«وقد علم أن صحة الإسناد شرط من شروط صحة الحديث وليست موجبة لصحته فإن الحديث إنما يصح بمجموع أمور منها» (Фурусийя 1:245). Пример того, как цепочку, признанную надёжной, отвергают: помета ад-Захаби к хадису, который аль-Хаким назвал достоверным, — «موضوع وابن حسان كذاب» (Мустадрак 2335).$p$,
    $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Подробнее о спорах вокруг оценок аль-Хакима — тема «Оценки аль-Хакима в „аль-Мустадраке“».$p$, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['furusiyya.1.245.1', 'mustadrak.2335']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Хальдун: передатчики — для шариатских сообщений, возможность — для сообщений о событиях$p$, 'tradition',
    $p$Одна из причин лжи в сообщениях — «الثقة بالناقلين وتمحيص ذلك يرجع إلى التعديل والتجريح» (Ибн Хальдун 1:47). «ولقد عد أهل النظر من المطاعن في الخبر استحالة مدلول اللفظ وتأويله بما لا يقبله العقل»; «وإنما كان التعديل والتجريح هو المعتبر في صحة الأخبار الشرعية لأن معظمها تكاليف إنشائية»; «وأما الأخبار عن الواقعات فلا بد في صدقها وصحتها من اعتبار المطابقة» (Ибн Хальдун 1:49).$p$,
    $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Это взгляд историка на сообщения вообще; как его соотносят с методом хадисоведов, проверяет специалист.$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['tarikh_ibn_khaldun.1.47.1', 'tarikh_ibn_khaldun.1.49.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«аль-Кафи» аль-Кулайни: сверять с Писанием$p$, 'tradition',
    $p$«فما وافق كتاب الله فخذوه وما خالف كتاب الله فدعوه» (аль-Кафи 2.22.1). «كل شئ مردود إلى الكتاب والسنة، وكل حديث لا يوافق كتاب الله فهو زخرف» (аль-Кафи 2.22.3).$p$,
    $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Как шиитские учёные оценивают передатчиков (книги «риджаль» ан-Наджаши, ат-Туси и др.), нужно добавить по их книгам.$p$, 3
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.2.22.1', 'kafi.2.22.3']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Критики ислама (подборки из архива автора)$p$, 'minority',
    $p$Указывают, что большие сборники составлены примерно через два века после пророка, что самые ранние их рукописи ещё позже и что цепочку передатчиков тоже можно выдумать; приводят споры самих хадисоведов о том, какие хадисы достоверны.$p$,
    $p$Изложено по подборкам из архива автора без их тона. Сведений о рукописях и исследований, на которые ссылаются критики, в библиотеке нет. Степень признания здесь условна: это полемика, а не исследование.$p$, 4
  FROM position_sides s WHERE s.slug = 'critics';

  INSERT INTO topic_relations (topic_id, related_id)
  SELECT tid, t.id FROM topics t WHERE t.slug = 'hakim-mustadrak-gradings'
  UNION ALL
  SELECT t.id, tid FROM topics t WHERE t.slug = 'hakim-mustadrak-gradings';

  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'created', jsonb_build_object('slug', 'hadith-authentication', 'status', 'draft', 'positions', 5),
          'Черновик собран по текстам библиотеки по указателю тем архива автора; специалистом не проверен.', 'migration:112');
END $$;
