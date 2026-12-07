-- 110: two draft links of «Истоки и связи» from the item «параллели с Библией
-- и Талмудом» of the author's list (docs/PLAN.md, 07.12.2026): the
-- multiplication of food (Muslim 27b, al-Bukhari 3578 and the Gospels, with
-- 2 Kings 4:42-44) and the hadith qudsi «I was sick and you did not visit
-- Me» (Muslim 2569) beside Matthew 25:31-46. The leads come from the critic's
-- records; no study is chosen yet, so the basis says so and the links stay
-- drafts (a link is published only on a basis). The site draws no conclusion.
DO $$
DECLARE
  pid bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'muslim.27.2')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'nt.1.25.36')
  THEN
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM parallels WHERE slug = 'multiplication-of-food') THEN
    INSERT INTO parallels (slug, tradition, kind, degree, basis, status, created_by, updated_by)
    VALUES ('multiplication-of-food', 'christianity', 'motif', 'parallel', 'research', 'draft', 'migration:110', 'migration:110')
    RETURNING id INTO pid;
    INSERT INTO parallel_texts (parallel_id, locale, title, basis_note, tradition_reading, tradition_note, research_reading, research_note)
    VALUES (
      pid, 'ru',
      $p$Немногим насыщаются многие: Муслим 27b, Бухари 3578 и Евангелия$p$,
      $p$Наводка — записи критика ислама в архиве автора: он сопоставляет хадис о походе на Табук (Муслим 27b) с Евангелием от Матфея 14:13–21 и называет его заимствованием. Похожие рассказы есть у Марка 6:35–44, Луки 9:12–17 и Иоанна 6:5–13, а в Танахе — 4 Царств 4:42–44. Исследование, на которое можно опереться, пока не подобрано и в библиотеке его нет; без основания связь не публикуется.$p$,
      $p$Хадис у Муслима кончается словами пророка: «أشهد أن لا إله إلا الله وأني رسول الله لا يلقى الله بهما عبد غير شاك فيحجب عن الجنة» (Муслим 27b).$p$,
      $p$Толкований хадиса (например, ан-Навави) и книг о «признаках пророчества» в библиотеке нет.$p$,
      '',
      $p$Исследований этого сходства в библиотеке нет — их нужно найти.$p$
    );
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, row_number() OVER (PARTITION BY v.role ORDER BY v.ord) - 1
    FROM (
      SELECT 'islam' AS role, a AS address, o AS ord FROM unnest(ARRAY['muslim.27.2', 'bukhari.3578']) WITH ORDINALITY AS u(a, o)
      UNION ALL SELECT 'external', 'nt.1.14.' || n, 100 + n FROM generate_series(15, 21) n
      UNION ALL SELECT 'external', 'nt.2.6.' || n, 200 + n FROM generate_series(35, 44) n
      UNION ALL SELECT 'external', 'nt.3.9.' || n, 300 + n FROM generate_series(12, 17) n
      UNION ALL SELECT 'external', 'nt.4.6.' || n, 400 + n FROM generate_series(5, 13) n
      UNION ALL SELECT 'external', 'tanakh.11.4.' || n, 500 + n FROM generate_series(42, 44) n
      UNION ALL SELECT 'tradition', 'muslim.27.2', 1
    ) v
    WHERE EXISTS (SELECT 1 FROM library.addresses x WHERE x.address = v.address::extensions.ltree);
    INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
    VALUES ('parallel', pid::text, 'created', jsonb_build_object('slug', 'multiplication-of-food', 'status', 'draft'),
            'Черновик связи по наводке из архива автора; основание (исследование) не подобрано.', 'migration:110');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM parallels WHERE slug = 'sick-visited-matthew-25') THEN
    INSERT INTO parallels (slug, tradition, kind, degree, basis, status, created_by, updated_by)
    VALUES ('sick-visited-matthew-25', 'christianity', 'retelling', 'parallel', 'research', 'draft', 'migration:110', 'migration:110')
    RETURNING id INTO pid;
    INSERT INTO parallel_texts (parallel_id, locale, title, basis_note, tradition_reading, tradition_note, research_reading, research_note)
    VALUES (
      pid, 'ru',
      $p$«Был болен, и вы посетили Меня»: хадис-кудси у Муслима (2569) и Матфей 25:31–46$p$,
      $p$Наводка — указатель тем архива автора (записи критика ислама: «хадис-кудси и Мф 25»). В хадисе Аллах в день воскресения говорит: «يا بن آدم مرضت فلم تعدني», и объясняет: «أما علمت أن عبدي فلانا مرض فلم تعده أما علمت أنك لو عدته لوجدتني عنده» (Муслим 2569). Исследование, на которое можно опереться, пока не подобрано и в библиотеке его нет; без основания связь не публикуется.$p$,
      '',
      $p$Как традиция объясняет это сходство, по книгам библиотеки не найдено; толкований хадиса (например, ан-Навави) в библиотеке нет.$p$,
      '',
      $p$Исследований этого сходства в библиотеке нет — их нужно найти.$p$
    );
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, row_number() OVER (PARTITION BY v.role ORDER BY v.ord) - 1
    FROM (
      SELECT 'islam' AS role, 'muslim.2569.1' AS address, 0 AS ord
      UNION ALL SELECT 'external', 'nt.1.25.' || n, n FROM generate_series(31, 46) n
      UNION ALL SELECT 'basis', 'muslim.2569.1', 0
    ) v
    WHERE EXISTS (SELECT 1 FROM library.addresses x WHERE x.address = v.address::extensions.ltree);
    INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
    VALUES ('parallel', pid::text, 'created', jsonb_build_object('slug', 'sick-visited-matthew-25', 'status', 'draft'),
            'Черновик связи по наводке из архива автора; основание (исследование) не подобрано.', 'migration:110');
  END IF;
END $$;
