-- 108: a draft topic «Пророческая медицина: откровение или обычай?»
-- (docs/PLAN.md, 06.12.2026), the first theme of the item «ислам и наука» of
-- the author's list. The hadiths on remedies in al-Bukhari, Ibn al-Qayyim's
-- «Зад аль-маад» (vol. 4) for whom the Prophet's medicine is revelation, Ibn
-- Khaldun's «Мукаддима» for whom it is Arab custom, the hadith of the
-- pollination of palms; the critic without his tone. Every quotation is
-- checked against the library. The topic stays a draft.
DO $$
DECLARE
  tid bigint;
  pid bigint;
  note text := $p$Подобрано по текстам библиотеки 06.12.2026; специалистом не проверено. Формулировку и степень признания проверяет специалист.$p$;
BEGIN
  IF EXISTS (SELECT 1 FROM topics WHERE slug = 'prophetic-medicine')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'zad_maad.4.33.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'tarikh_ibn_khaldun.1.651.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'muslim.2363.1')
  THEN
    RETURN;
  END IF;

  INSERT INTO topics (slug, category, status, created_by, updated_by)
  VALUES ('prophetic-medicine', 'science_claims', 'draft', 'migration:108', 'migration:108')
  RETURNING id INTO tid;

  INSERT INTO topic_texts (topic_id, locale, title, question, circumstances, circumstances_note)
  VALUES (
    tid, 'ru',
    $p$Пророческая медицина: откровение или обычай?$p$,
    $p$Что говорят хадисы о лечении — мёдом, чёрным тмином, хиджамой, о мухе в сосуде, о молоке и моче верблюдов — и как учёные понимают эти хадисы: как откровение или как врачебный обычай арабов того времени?$p$,
    $p$Хадис об опылении пальм, к которому обращаются в этом споре, кончается словами «أنتم أعلم بأمر دنياكم» (Муслим 2363). О врачевании у арабов до ислама Ибн Хальдун пишет: «وكان عند العرب من هذا الطب كثير وكان فيهم أطباء معروفون كالحارث بن كلدة وغيره» (Ибн Хальдун 1:651).$p$,
    $p$Собрано 06.12.2026 по текстам библиотеки, по указателю тем архива автора («пророческая медицина»). Подбор цитат и формулировки специалист не проверял. «Фатх аль-Бари» Ибн Хаджара, «ат-Тибб ан-набави» ад-Захаби и Абу Нуайма, шиитских сборников о врачевании («Тибб аль-аимма»), а также современных медицинских исследований этих средств в библиотеке нет — их нужно добавить с источниками. Хадис о людях из Укля и Урайны приведён здесь только в части о лечении; о наказании в нём — отдельная тема.$p$
  );

  INSERT INTO topic_refs (topic_id, role, address, position)
  SELECT tid, v.role, v.address::extensions.ltree, v.pos
  FROM (VALUES
    ('main', 'bukhari.5678', 0),
    ('main', 'bukhari.5716', 1),
    ('main', 'bukhari.5688', 2),
    ('main', 'bukhari.5696', 3),
    ('main', 'bukhari.3320', 4),
    ('main', 'bukhari.5686', 5),
    ('circumstances', 'muslim.2363.1', 0),
    ('circumstances', 'tarikh_ibn_khaldun.1.651.1', 1),
    ('related', 'muslim.2215.1', 0),
    ('related', 'muslim.2217.1', 1),
    ('related', 'bukhari.5782', 2)
  ) AS v(role, address, pos);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Хадисы о лечении у аль-Бухари$p$, 'tradition',
    $p$«ما أنزل الله داء إلا أنزل له شفاء» (Бухари 5678). О мёде при расстройстве живота: «صدق الله وكذب بطن أخيك» (Бухари 5716). «في الحبة السوداء شفاء من كل داء، إلا السام» (Бухари 5688). «إن أمثل ما تداويتم به الحجامة، والقسط البحري» (Бухари 5696). «إذا وقع الذباب في شراب أحدكم فليغمسه ثم لينزعه، فإن في إحدى جناحيه داء والأخرى شفاء» (Бухари 3320). Хадис о людях, заболевших в Медине: «فيشربوا من ألبانها وأبوالها» (Бухари 5686).$p$,
    note, 0
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bukhari.5678', 'bukhari.5716', 'bukhari.5688', 'bukhari.5696', 'bukhari.3320', 'bukhari.5686']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн аль-Каййим, «Зад аль-маад»: медицина пророка — от откровения$p$, 'tradition',
    $p$«وليس طبه صلى الله عليه وسلم كطب الأطباء، فإن طب النبي صلى الله عليه وسلم متيقن قطعي إلهي، صادر عن الوحي ومشكاة النبوة وكمال العقل»; почему она помогает не всем: «فإنه إنما ينتفع به من تلقاه بالقبول واعتقاد الشفاء به» (Зад 4:33). О хадисе о мухе: «هذا الحديث فيه أمران: أمر فقهي، وأمر طبي» (Зад 4:102).$p$,
    note, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['zad_maad.4.33.1', 'zad_maad.4.102.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Хальдун, «Мукаддима»: медицина в хадисах — обычай арабов$p$, 'minority',
    $p$О врачевании, переданном в шариатских текстах: «من هذا القبيل وليس من الوحي في شيء وإنما هو أمر كان عاديا للعرب». «فإنه صلى الله عليه وسلم إنما بعث ليعلمنا الشرائع ولم يبعث لتعريف الطب ولا غيره من العاديات»; он приводит слова «أنتم أعلم بأمور دنياكم». Вывод: «فلا ينبغي أن يحمل شيء من الطب الذي وقع في الأحاديث الصحيحة المنقولة على أنه مشروع», кроме случая, когда лечатся так ради благодати: «اللهم إلا إذا استعمل على جهة التبرك وصدق العقد الإيماني فيكون له أثر عظيم في النفع» (Ибн Хальдун 1:651).$p$,
    $p$Подобрано по текстам библиотеки 06.12.2026; специалистом не проверено. Степень «меньшинство» поставлена предварительно: насколько этот взгляд принят у богословов и исследователей, решает специалист. Слова хадиса у Ибн Хальдуна («بأمور») отличаются от текста у Муслима («بأمر»).$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position) VALUES (tid, 'position', pid, 'tarikh_ibn_khaldun.1.651.1', 0);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Критики ислама (подборки из архива автора)$p$, 'minority',
    $p$Считают хадисы о мухе в сосуде, о моче верблюдов и о чёрном тмине «от всех болезней» противоречащими медицине и приводят их как довод против того, что эти слова — от откровения (Бухари 3320, 5686, 5688).$p$,
    $p$Изложено по подборкам из архива автора без их тона; цитаты из книг библиотеки сверены. Степень признания здесь условна: это полемика, а не исследование.$p$, 3
  FROM position_sides s WHERE s.slug = 'critics' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bukhari.3320', 'bukhari.5686', 'bukhari.5688']) WITH ORDINALITY AS u(a, o);

  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'created', jsonb_build_object('slug', 'prophetic-medicine', 'status', 'draft', 'positions', 4),
          'Черновик собран по текстам библиотеки по указателю тем архива автора; специалистом не проверен.', 'migration:108');
END $$;
