-- 111: a draft hard topic on necessity (darura) in fiqh (docs/PLAN.md,
-- 07.12.2026), the first theme of the item «фикх» of the author's list; the
-- lead is the critic's record of 24.11.2026 in the author's archive (Shafi'i
-- books on eating a dead human in necessity). The schools by their own books
-- in the library: Ibn Qudama (Hanbali), al-Shafi'i, Ibn Hubayra on the
-- agreement and the disagreement of the four schools; the critic without his
-- tone. Every quotation is checked against the library. The topic stays a draft.
DO $$
DECLARE
  tid bigint;
  pid bigint;
  note text := $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Формулировку и степень признания проверяет специалист.$p$;
BEGIN
  IF EXISTS (SELECT 1 FROM topics WHERE slug = 'necessity-darura')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'mughni.9.415.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'umm_shafii.2.276.2')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'ikhtilaf_aimma.2.357.1')
  THEN
    RETURN;
  END IF;

  INSERT INTO topics (slug, category, status, created_by, updated_by)
  VALUES ('necessity-darura', 'hard', 'draft', 'migration:111', 'migration:111')
  RETURNING id INTO tid;

  INSERT INTO topic_texts (topic_id, locale, title, question, circumstances, circumstances_note)
  VALUES (
    tid, 'ru',
    $p$Крайняя нужда (дарура): что дозволено голодающему$p$,
    $p$Что разрешают книги права человеку, которому грозит смерть от голода: есть мертвечину и другое запретное, сколько и чужое ли — и как школы расходятся в вопросе о теле умершего человека?$p$,
    $p$Аяты, на которые опираются, — 2:173, 5:3, 6:119, 6:145, 16:115. Ибн Кудама: «أجمع العلماء على تحريم الميتة حال الاختيار، وعلى إباحة الأكل منها في الاضطرار» (Мугни 9:415). Кто такой «мудтарр» у аш-Шафии: «والمضطر الرجل يكون بالموضع لا طعام فيه معه ولا شيء يسد فورة جوعه» (Умм 2:276).$p$,
    $p$Собрано 07.12.2026 по текстам библиотеки, по наводке из записи критика ислама в архиве автора (24.11.2026). Подбор цитат и формулировки специалист не проверял. Шафиитских книг, которые приводит критик («ат-Тадриб» аль-Булькини, «Мугни аль-мухтадж» аш-Ширбини, «Тухфат аль-мухтадж» Ибн Хаджара аль-Хайтами), ханафитских и маликитских разборов именно этого вопроса, шиитских книг права и исследователей в библиотеке нет — их нужно добавить с источниками.$p$
  );

  INSERT INTO topic_refs (topic_id, role, address, position)
  SELECT tid, v.role, v.address::extensions.ltree, v.pos
  FROM (VALUES
    ('main', 'quran.2.173', 0),
    ('main', 'quran.5.3', 1),
    ('main', 'quran.6.119', 2),
    ('main', 'quran.6.145', 3),
    ('main', 'quran.16.115', 4),
    ('circumstances', 'mughni.9.415.1', 0),
    ('circumstances', 'umm_shafii.2.276.2', 1),
    ('related', 'mughni.9.416.2', 0),
    ('related', 'ikhtilaf_aimma.2.358.1', 1),
    ('related', 'mughni.9.419.2', 2)
  ) AS v(role, address, pos);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Кудама (ханбалит): сколько и чего можно$p$, 'tradition',
    $p$«ويباح له أكل ما يسد الرمق، ويأمن معه الموت بالإجماع» (Мугни 9:415). Владелец пищи обязан отдать её голодающему: «لزمه بذله للمضطر؛ لأنه يتعلق به إحياء نفس آدمي معصوم» (Мугни 9:421). «فإن لم يجد المضطر شيئا، لم يبح له أكل بعض أعضائه» и «كما أبيح قتل الصائل عليه ولم يبح له قتله ليأكله» (Мугни 9:420). Кто убьёт неприкосновенного человека, чтобы съесть его в голод, — «ولو قتله ليأكله في المخمصة وجب القصاص» (Мугни 9:181).$p$,
    note, 0
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['mughni.9.415.1', 'mughni.9.421.2', 'mughni.9.420.2', 'mughni.9.181.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Школы о теле умершего человека (Ибн Хубайра, Ибн Кудама)$p$, 'tradition',
    $p$Ибн Хубайра: «فقال مالك في المشهور عنه، وأحمد: لا يجوز له أكله.» «وقال أصحاب أبي حنيفة والشافعي: يجوز له ذلك.» (Ихтиляф 2:357). Ибн Кудама: «وإن وجد معصوما ميتا، لم يبح أكله. في قول أصحابنا. وقال الشافعي، وبعض الحنفية: يباح. وهو أولى؛ لأن حرمة الحي أعظم»; довод ханбалитов — хадис «كسر عظم الميت، ككسر عظم الحي» (Мугни 9:421).$p$,
    $p$Подобрано по текстам библиотеки 07.12.2026; специалистом не проверено. Ибн Хубайра приписывает дозволение ханафитам, Ибн Кудама — «части ханафитов»: как на самом деле у ханафитов, нужно проверить по их книгам. Перед этим абзацем у Ибн Кудамы в выгрузке пропущено начало фасля; на странице 9:421 сказано, что аль-Кади и шафииты позволяют убить и съесть того, чья кровь не защищена («لأنه لا حرمة له»), — о ком именно речь, проверить по печатному изданию.$p$, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['ikhtilaf_aimma.2.357.1', 'mughni.9.421.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аш-Шафии, «аль-Умм»: дозволение — для того, кто не грешит$p$, 'tradition',
    $p$«فيحل ما حرم من ميتة ودم ولحم خنزير وكل ما حرم مما لا يغير العقل من الخمر للمضطر» (Умм 2:276). Условие: «ومن خرج عاصيا لم يحل له شيء مما حرم الله عز وجل عليه بحال» (Умм 2:277).$p$,
    note, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['umm_shafii.2.276.2', 'umm_shafii.2.277.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Критики ислама (запись телеграм-канала из архива автора)$p$, 'minority',
    $p$Приводят шафиитские книги (аль-Булькини, аш-Ширбини, Ибн Хаджар аль-Хайтами), где голодающему позволено есть тело умершего человека и убить вероотступника или воюющего (харби), и представляют это как дозволение людоедства в шариате.$p$,
    $p$Изложено по записи из архива автора без её тона. Книг, которые приводит критик, в библиотеке нет; его цитаты по ним не сверены. Степень признания здесь условна: это полемика, а не исследование.$p$, 3
  FROM position_sides s WHERE s.slug = 'critics' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position) VALUES (tid, 'position', pid, 'mughni.9.421.1', 0);

  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'created', jsonb_build_object('slug', 'necessity-darura', 'status', 'draft', 'positions', 4),
          'Черновик собран по текстам библиотеки по наводке из архива автора; специалистом не проверен.', 'migration:111');
END $$;
