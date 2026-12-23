-- 133: a draft of the hard topic «Изгнание иудеев и христиан из Аравии»
-- (docs/PLAN.md, 23.12.2026), a theme found in the author's archive. Whom the
-- Prophet told to expel, whom Umar deported and why, how far the rule reaches:
-- the hadiths, the historians, the four schools, and al-Kafi, where Ali would
-- return the people of Najran. Every quotation is checked against the library.
-- The topic stays a draft.
DO $$
DECLARE
  tid bigint;
  pid bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM topics WHERE slug = 'arabia-expulsion')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'quran.59.2')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'bukhari.2730')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'musannaf.9984')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'futuh_buldan.1.74.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'ahkam_dhimma.1.385.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'ikhtilaf_aimma.2.336.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'mizan_itidal.2.255.3')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'irshad_mufid.1.169.1')
     OR NOT EXISTS (SELECT 1 FROM library.addresses WHERE address = 'kafi.35.8.21')
  THEN
    RETURN;
  END IF;

  INSERT INTO topics (slug, category, status, created_by, updated_by)
  VALUES ('arabia-expulsion', 'hard', 'draft', 'migration:133', 'migration:133')
  RETURNING id INTO tid;

  INSERT INTO topic_texts (topic_id, locale, title, question, circumstances, circumstances_note)
  VALUES (
    tid, 'ru',
    $p$Изгнание иудеев и христиан из Аравии$p$,
    $p$Кого пророк велел изгнать с Аравийского полуострова, кого и почему выселил Умар и на какую землю распространяется запрет жить там — по хадисам, историкам и правоведам?$p$,
    $p$Медина. Коран говорит об изгнании тех, кого Ибн Касир называет иудеями бану ан-Надир: «هُوَ ٱلَّذِىٓ أَخْرَجَ ٱلَّذِينَ كَفَرُوا۟ مِنْ أَهْلِ ٱلْكِتَـٰبِ مِن دِيَـٰرِهِمْ لِأَوَّلِ ٱلْحَشْرِ» (Коран 59:2; Ибн Касир 59:1). Ибн Умар о пророке: «وأجلى يهود المدينة كلهم» (Бухари 4028). Сами слова к иудеям: «اعلموا أن الأرض لله ورسوله، وإني أريد أن أجليكم» (Бухари 6944).

Хайбар и Наджран. Хайбар был взят, но иудеи остались там работать за половину урожая: «نقركم بها على ذلك ما شئنا» (Бухари 2338). Христианам Наджрана пророк дал договор: «ولنجران وحاشيتها جوار الله وذمة محمد النبي رسول الله صلى الله عليه وسلم على أموالهم وأنفسهم وأرضهم وملتهم» (Харадж 1:85). Условие в хадисе: «ما لم يحدثوا حدثا أو يأكلوا الربا» (Абу Дауд 3041). Пророк умер, когда «ودرعه مرهونة عند يهودي» (Бухари 2916).

Выселение при Умаре. «أجلى اليهود، والنصارى من أرض الحجاز»; иудеев Хайбара — «إلى تيماء وأريحاء» (Бухари 2338). Ат-Табари относит раздел Хайбара к 20 году хиджры: «وفيها قسم عمر خيبر بين المسلمين، وأجلى اليهود منها», а о Наджране в том же году говорит со слов аль-Вакиди (Табари 4:112).

Где границы. Саид ибн Абд аль-Азиз: «جزيرة العرب ما بين الوادي إلى أقصى اليمن إلى تخوم العراق إلى البحر» (Абу Дауд 3033). Аль-Мугира ибн Абд ар-Рахман: «مكة، والمدينة، واليمامة، واليمن» (Бухари 3053). О Тайме рассказы расходятся. Аль-Вакиди: «ولم يخرج أهل تيماء ووادي القرى، لأنهما داخلتان في أرض الشام» (Вакиди 2:711). У аль-Балазури: «أجلى أهل فدك وتيماء وخيبر» (Футух 1:44).$p$,
    $p$Собрано 23.12.2026 по текстам библиотеки, по наводке из архива автора. Подбор цитат и формулировки специалист не проверял. В библиотеке нет исследований об этом выселении (например, работ Сета Уорда и Гарри Манта), толкований ан-Навави и Ибн Хаджара к этим хадисам и книг джафаритского права о жизни иноверцев в Хиджазе — их нужно добавить с источниками. Чем закончилась жизнь иудеев и христиан в Аравии после Умара, тема не показывает.$p$
  );

  INSERT INTO topic_refs (topic_id, role, address, position)
  SELECT tid, v.role, v.address::extensions.ltree, v.pos
  FROM (VALUES
    ('main', 'bukhari.4431', 0),
    ('main', 'muslim.1767.1', 1),
    ('main', 'ahmad.1691', 2),
    ('main', 'ahmad.26352', 3),
    ('main', 'bukhari.2338', 4),
    ('main', 'bukhari.2730', 5),
    ('main', 'kafi.35.8.21', 6),
    ('circumstances', 'quran.59.2', 0),
    ('circumstances', 'quran.59.3', 1),
    ('circumstances', 'bukhari.4028', 2),
    ('circumstances', 'bukhari.6944', 3),
    ('circumstances', 'kharaj_abu_yusuf.1.85.1', 4),
    ('circumstances', 'abu_dawud.3041', 5),
    ('circumstances', 'bukhari.2916', 6),
    ('circumstances', 'tarikh_tabari.4.112.2', 7),
    ('circumstances', 'abu_dawud.3033', 8),
    ('circumstances', 'bukhari.3053', 9),
    ('circumstances', 'maghazi_waqidi.2.711.1', 10),
    ('circumstances', 'futuh_buldan.1.44.1', 11),
    ('circumstances', 'tafsir_ibn_kathir.59.1', 12),
    ('related', 'quran.60.8', 0),
    ('related', 'quran.9.28', 1),
    ('related', 'quran.9.29', 2),
    ('related', 'futuh_buldan.1.43.2', 3),
    ('related', 'iqtida_sirat.1.454.1', 4),
    ('related', 'ahkam_dhimma.1.397.1', 5)
  ) AS v(role, address, pos);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Хадисы: кого велено изгнать$p$, 'tradition',
    $p$Предсмертное завещание у аль-Бухари говорит о многобожниках: «أخرجوا المشركين من جزيرة العرب» (Бухари 4431). Умар передаёт слова пророка об иудеях и христианах: «لأخرجن اليهود والنصارى من جزيرة العرب حتى لا أدع إلا مسلما» (Муслим 1767). Ат-Тирмизи о таком же хадисе: «هذا حديث حسن صحيح» (Тирмизи 1607). В одной передаче у Ахмада это слова самого Умара: «لئن عشت إن شاء الله، لأخرجن اليهود والنصارى من جزيرة العرب» (Ахмад 215).

Абу Убайда называет последними такие слова пророка: «أخرجوا يهود أهل الحجاز، وأهل نجران من جزيرة العرب» (Ахмад 1691). Аиша — такие: «لا يترك بجزيرة العرب دينان» (Ахмад 26352). У Ибн аль-Мусайяба передатчик не уверен, о какой земле речь: «لا يجتمع بأرض العرب، أو قال: بأرض الحجاز دينان» (Мусаннаф 9984).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Последними словами пророка названы разные слова; о самих последних минутах есть отдельная тема. Как хадисоведы согласуют «многобожников» с «иудеями и христианами», нужно добавить.$p$, 0
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bukhari.4431', 'muslim.1767.1', 'tirmidhi.1607.1', 'ahmad.215', 'ahmad.219', 'ahmad.1691', 'ahmad.26352', 'musannaf.9984']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн Исхак и аз-Зухри: Умар исполнил завещание$p$, 'tradition',
    $p$Умару передали слова пророка о двух религиях, и он стал их проверять: «ففحص عمر ذلك، حتى بلغه الثبت». Иудеям он объявил: «إن الله عز وجل قد أذن في جلائكم» (Ибн Хишам 2:356). Договор с пророком давал право остаться: «فأجلى عمر من لم يكن عنده عهد من رسول الله صلى الله عليه وسلم منهم» (Ибн Хишам 2:357). Аз-Зухри: «فلذلك أجلاهم عمر» (Мусаннаф 9984).

О Наджране ат-Табари приводит рассказ Сайфа ибн Умара. Приказ Умара: «ائتهم ولا تفتنهم عن دينهم، ثم أجلهم، من أقام منهم على دينه». Взамен обещана земля: «ثم نعطيهم أرضا كأرضهم» (Табари 3:446). Об этом Сайфе ад-Захаби приводит оценку: «وقال أبو حاتم: متروك» (Мизан 2:255).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Аз-Зухри приводит слова пророка через Ибн аль-Мусайяба, который не называет сподвижника; связная цепочка есть у Ахмада от Аиши (Ахмад 26352).$p$, 1
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['ibn_hisham.2.356.2', 'ibn_hisham.2.357.1', 'musannaf.9984', 'musannaf.9990', 'maghazi_waqidi.2.717.1', 'tarikh_tabari.3.446.1', 'mizan_itidal.2.255.3']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Те же книги называют и другие причины$p$, 'tradition',
    $p$Хайбар: нападение и условие договора. После ночного нападения на сына Умар сказал о жителях Хайбара: «هم عدونا وتهمتنا وقد رأيت إجلاءهم». За плоды им заплатили: «وأعطاهم قيمة ما كان لهم من الثمر» (Бухари 2730). Он сослался и на договор: «على أنا نخرجهم إذا شئنا» (Абу Дауд 3007). Аль-Балазури называет хозяйственную причину: «كثر المال في أيدي المسلمين وقووا على عمارة الأرض أجلى اليهود إلى الشام» (Футух 1:35).

Наджран: опасения, лихва, раздоры. Абу Юсуф: «أجلاهم لأنه خافهم على المسلمين، وقد كانوا اتخذوا الخيل والسلاح في بلادهم» (Харадж 1:87). Аль-Балазури: «أصابوا الربا وكثر فخافهم على الإسلام فأجلاهم» (Футух 1:73). В другом рассказе они поссорились между собой и сами попросили: «فقالوا: أجلنا», потом пожалели, но Умар не отменил решения (Футух 1:74).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Эти причины и завещание пророка могли действовать вместе: у аль-Вакиди Умар говорит и о нападениях, и о словах пророка (Вакиди 2:717).$p$, 2
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['bukhari.2730', 'abu_dawud.3007', 'futuh_buldan.1.35.1', 'kharaj_abu_yusuf.1.86.1', 'kharaj_abu_yusuf.1.87.1', 'futuh_buldan.1.73.1', 'futuh_buldan.1.74.1', 'maghazi_waqidi.2.717.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Малик: выселять из всей земли арабов$p$, 'tradition',
    $p$Слова Малика у Ибн аль-Каййима: «أرى أن يجلوا من أرض العرب كلها» (Ахкам 1:392). Но Тайму он к ней не относит: «ولم يجلوا من تيماء لأنها ليست من بلاد العرب» (Абу Дауд 3033). Ибн Касир видит в завещании пророка возвышение Мекки: «وما ذاك إلا تشريف أكناف المسجد الحرام» (Ибн Касир 2:114). Ханафит аль-Маргинани этими же словами обосновывает запрет возводить церкви: «وفي أرض العرب يمنعون من ذلك في أمصارها وقراها» (Хидая 2:405).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Мнение Малика дано по чужой книге: маликитских книг права об этом в библиотеке нет.$p$, 3
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['ahkam_dhimma.1.392.1', 'mughni.9.356.3', 'mughni.9.357.1', 'abu_dawud.3033', 'tafsir_ibn_kathir.2.114', 'hidaya.2.405.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Аш-Шафии и Ахмад: запрет — о Хиджазе$p$, 'tradition',
    $p$Аш-Шафии: «ولا يجوز صلح ذمي على أن يسكن الحجاز بحال»; Хиджазом он называет Мекку, Медину и аль-Ямаму с их округами (Умм 4:187). Йемен сюда не входит: «ولم أعلم أحدا أجلى أحدا من أهل الذمة من اليمن» (Умм 4:188). Ханбалит Ибн Кудама: «فكأن جزيرة العرب في تلك الأحاديث أريد بها الحجاز» (Мугни 9:357). Торговцам въезд открыт, но ненадолго: правитель «لا يأذن لهم في الإقامة أكثر من ثلاثة أيام» (Мугни 9:358).

Слово «многобожники» в завещании Ахмад, по передаче аль-Маррузи, понимал так: «هم الذين قاتلوا النبي - صلى الله عليه وسلم - ليست لهم ذمة، ليس هم مثل اليهود والنصارى». Дальше там же пояснено, что иудеев и христиан выселяют из Мекки и Медины (Ахкам 1:377). Ибн аль-Каййим о Йемене: «فلم يعرف عن إمام أنه أجلاهم من اليمن» (Ахкам 1:393).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Некоторые шафииты включали Йемен в полуостров; Ибн аль-Каййим называет это ошибкой (Ахкам 1:393).$p$, 4
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['umm_shafii.4.187.2', 'umm_shafii.4.188.1', 'mughni.9.357.1', 'mughni.9.358.1', 'ahkam_dhimma.1.377.1', 'ahkam_dhimma.1.378.1', 'ahkam_dhimma.1.393.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Абу Ханифа, по Ибн Хубайре: жить в Хиджазе не запрещают$p$, 'tradition',
    $p$Ибн Хубайра спрашивает, запрещать ли неверующему и зиммию селиться в Хиджазе, и приводит ответы: «فقال أبو حنيفة: لا يمنع. وقال الشافعي وأحمد ومالك: يمنع» (Ихтиляф 2:336). О заповедной земле Мекки Ибн Кудама передаёт от Абу Ханифы: «لهم دخوله كالحجاز كله، ولا يستوطنون به» (Мугни 9:358).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Мнение Абу Ханифы передают чужие книги; из его школы здесь только аль-Маргинани, и он говорит о церквях, а не о жилье. По Ибн Хубайре, это мнение одного из четырёх имамов против трёх.$p$, 5
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['ikhtilaf_aimma.2.336.1', 'mughni.9.358.2']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$Ибн аль-Каййим и Ибн Таймия: как это сочеталось с договорами$p$, 'tradition',
    $p$Ибн аль-Каййим сам ставит вопрос: как пророк мог велеть изгнать жителей Наджрана, если сам заключил с ними мир? Ответ: «الصلح كان معهم بشروط فلم يفوا بها، فأمر بإخراجهم» (Ахкам 1:385). О Хайбаре: слова «пока мы хотим» дают правителю право расторгнуть мир, «بعد أن ينبذ إليهم على سواء» (Ахкам 1:388).

В «Муснаде» есть и слова пророка к Али: «يا علي، إن أنت وليت الأمر بعدي، فأخرج أهل نجران من جزيرة العرب» (Ахмад 661). Ибн аль-Каййим считает этот хадис «غير محفوظ»: иначе Али не ответил бы людям Наджрана ссылкой на Умара. Но он допускает и другое: Али забыл хадис или хотел прекратить спор (Ахкам 1:384). Этот ответ есть у Абу Юсуфа: «ويحك إن عمر كان رشيد الأمر» (Харадж 1:87).

Ибн Таймия: при жизни пророка запрета жить в Хиджазе ещё не было, «لأن هذا الحكم لم يكن شرع بعد» (Сарим 1:260).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Хадис к Али есть и у Абд ар-Раззака, с другой цепочкой (Мусаннаф 9994).$p$, 6
  FROM position_sides s WHERE s.slug = 'sunni' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['ahkam_dhimma.1.384.1', 'ahkam_dhimma.1.385.1', 'ahkam_dhimma.1.388.1', 'ahmad.661', 'musannaf.9994', 'kharaj_abu_yusuf.1.87.1', 'sarim_maslul.1.260.1']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_positions (topic_id, side_id, locale, holder, recognition, text, source_note, position)
  SELECT tid, s.id, 'ru', $p$«Аль-Кафи»: Али вернул бы жителей Наджрана$p$, 'tradition',
    $p$Сулайм ибн Кайс передаёт проповедь Али о правителях до него: «قد عملت الولاة قبلي أعمالا خالفوا فيها رسول الله (صلى الله عليه وآله) متعمدين لخلافه». Он перечисляет, что исправил бы, и среди прочего: «ورددت أهل نجران إلى مواضعهم». Почему не исправил: «إذا لتفرقوا عني» (аль-Кафи 35.8.21).

Договор пророка с Наджраном есть и у аль-Муфида: «لهم بذلك جوار الله وذمة (محمد بن عبد الله) (2)، فمن أكل الربا منهم بعد عامهم هذا فذمتي منه بريئة» (Иршад 1:169). О Хайбаре Джафар ас-Садык говорит только, что землю отдали её жителям за половину урожая (аль-Кафи 17.129.2). Есть и резкий хадис: «شر اليهود يهود بيسان وشر النصارى نصارى نجران» (аль-Кафи 11.92.5).$p$,
    $p$Подобрано по текстам библиотеки 23.12.2026; специалистом не проверено. Этот рассказ противоречит суннитскому, где Али отказался отменять решение Умара (Харадж 1:87). Хадиса об изгнании с полуострова в трёх шиитских книгах библиотеки не нашлось; что говорят другие шиитские книги, нужно добавить. Оценку цепочки Сулайма ибн Кайса шиитскими хадисоведами тоже нужно добавить.$p$, 7
  FROM position_sides s WHERE s.slug = 'shia' RETURNING id INTO pid;
  INSERT INTO topic_refs (topic_id, role, position_id, address, position)
  SELECT tid, 'position', pid, a::extensions.ltree, o
  FROM unnest(ARRAY['kafi.35.8.21', 'irshad_mufid.1.169.1', 'kafi.17.129.2', 'kafi.11.92.5']) WITH ORDINALITY AS u(a, o);

  INSERT INTO topic_relations (topic_id, related_id)
  SELECT tid, t.id FROM topics t WHERE t.slug IN ('dhimma-conditions', 'khaybar-safiyya-kinana', 'jizya-verse', 'last-illness', 'no-compulsion', 'non-combatants')
  UNION ALL
  SELECT t.id, tid FROM topics t WHERE t.slug IN ('dhimma-conditions', 'khaybar-safiyya-kinana', 'jizya-verse', 'last-illness', 'no-compulsion', 'non-combatants');

  INSERT INTO topic_places (topic_id, place_id) SELECT tid, id FROM places WHERE slug IN ('madina', 'khaybar') ON CONFLICT DO NOTHING;

  -- The claim of the same archive find («Правда ли, что…») leads to the topic.
  UPDATE claims SET topic = 'arabia-expulsion', updated_by = 'migration:133' WHERE slug = 'arabia-expulsion' AND topic IS NULL;

  INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
  VALUES ('topic', tid::text, 'created', jsonb_build_object('slug', 'arabia-expulsion', 'status', 'draft', 'positions', 8),
          'Черновик собран по текстам библиотеки по наводке из архива автора; специалистом не проверен.', 'migration:133');
END $$;
