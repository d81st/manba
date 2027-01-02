-- 141: the six drafts of «Истоки и связи» get what publishing asks for (asked
-- by the author, 02.01.2027): the basis in a study and both readings. The
-- studies are old books in the public domain (Geiger, Hirschfeld, Tisdall,
-- Muir, Goldziher, Hughes), every quotation read on the scan of its page; the
-- tradition speaks from the books of the library. What was not found is said
-- in the notes. The links stay drafts: the author publishes. A link edited in
-- the admin since is left alone (the md5 of its basis). Runs after the import
-- on a new database.
DO $mig$
DECLARE
  pid bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM change_log WHERE actor = 'migration:141')
     OR (SELECT count(*) FROM library.addresses WHERE address::text = ANY (ARRAY[
       'ahmad.9242', 'bukhari.3578', 'bukhari.3938', 'bukhari.4101', 'bukhari.4102', 'ighathat_lahfan.2.328.1', 'mishnah.31.8.1', 'mishnah.34.7.3', 'muslim.2569.1', 'muslim.27.2', 'nt.1.12.18', 'nt.1.12.19', 'nt.1.12.20', 'nt.1.12.21', 'nt.4.2.1', 'nt.4.2.10', 'nt.4.2.11', 'nt.4.2.2', 'nt.4.2.3', 'nt.4.2.4', 'nt.4.2.5', 'nt.4.2.6', 'nt.4.2.7', 'nt.4.2.8', 'nt.4.2.9', 'tafsir_ibn_kathir.21.105', 'tafsir_ibn_kathir.5.41', 'tafsir_ibn_kathir.5.45', 'tafsir_ibn_kathir.5.48', 'tafsir_ibn_kathir.7.157', 'tanakh.12.61.1', 'tanakh.27.37.11', 'tanakh.27.37.29'
     ])) < 33
  THEN
    RETURN;
  END IF;

  SELECT p.id INTO pid FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru'
  WHERE p.slug = 'eye-for-eye' AND p.status <> 'published' AND md5(x.basis_note) = 'f0f33eca4d8e15e40e37757ae96bdfd4' AND x.research_reading = '';
  IF pid IS NOT NULL THEN
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    SELECT 'parallel', pid::text, 'updated',
           jsonb_build_object('basis', p.basis, 'basisNote', x.basis_note, 'traditionReading', x.tradition_reading, 'traditionNote', x.tradition_note, 'researchReading', x.research_reading, 'researchNote', x.research_note),
           jsonb_build_object('basis', 'both'),
           'Основание и обе трактовки: традиция — по книгам библиотеки, исследование — по сканам книг в общественном достоянии.', 'migration:141'
    FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru' WHERE p.id = pid;
    UPDATE parallel_texts SET
      basis_note = $p$Указание в тексте: аят 5:45 говорит о том, что предписано «в ней» — в Торе, о которой идёт речь в 5:43–44. Ибн Касир к этому аяту: «فإن عندهم في نص التوراة: أن النفس بالنفس».

Исследование: А. Гейгер (1833) называет место Торы, о котором, по его мнению, говорит аят, — Исход 21:23 и дальше (англ. пер. 1898, с. 160). Левит 24:17–20 и Второзаконие 19:21 подобраны нами по совпадению слов; специалистом не проверены.$p$,
      tradition_reading = $p$Ибн Касир видит в аяте упрёк: правило «душа за душу» есть в Торе самих иудеев, «وهم يخالفون ذلك عمدا وعنادا». Он имеет в виду два иудейских племени, надир и курайза: «ويقيدون النضري من القرظي، ولا يقيدون القرظي من النضري، بل يعدلون إلى الدية» (Ибн Касир 5:45).

Там же он пишет, что многие знатоки права опираются на этот аят, когда доказывают «أن شرع من قبلنا شرع لنا، إذا حكي مقررا ولم ينسخ», и приводит слова аль-Хасана аль-Басри: «هي عليهم وعلى الناس عامة».$p$,
      tradition_note = $p$$p$,
      research_reading = $p$А. Гейгер пишет: «The passage of Scripture which Muḥammad here has in mind is in Exodus» — место Писания, которое Мухаммад здесь имеет в виду, находится в книге Исход. В сноске он указывает Исход 21:23 и дальше.

Тех, кто, по словам аята, не судит по ниспосланному, он понимает как иудеев: они «extend to all cases the permission to make atonement with money, which is given only when the injured party agrees to it» — распространяют на все случаи разрешение откупиться деньгами, а оно даётся, только если пострадавший согласен. Рядом он приводит Мишну (Мишна Бава кама 8:1) о том, как оценивают увечье.$p$,
      research_note = $p$А. Гейгер, «Judaism and Islam» (английский перевод книги 1833 года), Мадрас, 1898, с. 159–160 (скан: https://archive.org/details/cu31924029170236/page/n176/mode/2up ). Общественное достояние. Аяты у Гейгера — по счёту Флюгеля: его «Sura V. 49» — наш 5:45. Русский пересказ цитат — наш; специалистом не проверен. Это мнение одного исследователя позапрошлого века; новые работы о том же пока не подобраны.$p$
    WHERE parallel_id = pid AND locale = 'ru';
    DELETE FROM parallel_refs WHERE parallel_id = pid AND role IN ('tradition', 'research');
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, v.position FROM (VALUES ('tradition', 'tafsir_ibn_kathir.5.45', 0), ('research', 'mishnah.31.8.1', 0)) AS v(role, address, position);
    UPDATE parallels SET basis = 'both', updated_by = 'migration:141', updated_at = now() WHERE id = pid;
  END IF;

  SELECT p.id INTO pid FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru'
  WHERE p.slug = 'stoning-in-torah' AND p.status <> 'published' AND md5(x.basis_note) = '604c251fba2536791f075eee7e6b7d57' AND x.research_reading = '';
  IF pid IS NOT NULL THEN
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    SELECT 'parallel', pid::text, 'updated',
           jsonb_build_object('basis', p.basis, 'basisNote', x.basis_note, 'traditionReading', x.tradition_reading, 'traditionNote', x.tradition_note, 'researchReading', x.research_reading, 'researchNote', x.research_note),
           jsonb_build_object('basis', 'both'),
           'Основание и обе трактовки: традиция — по книгам библиотеки, исследование — по сканам книг в общественном достоянии.', 'migration:141'
    FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru' WHERE p.id = pid;
    UPDATE parallel_texts SET
      basis_note = $p$Указание в тексте: в хадисе (Бухари 3635, Муслим 1699) пророк спрашивает иудеев: «ما تجدون في التوراة في شأن الرجم». Они отвечают, что позорят виновных и бьют их плетьми. Но в принесённой Торе находят другое: «فإذا فيها آية الرجم». Ибн Касир к 5:45: «كما خالفوا حكم التوراة المنصوص عندهم في رجم الزاني المحصن».

Исследование: хадис не называет место Торы. Г. Хиршфельд (1902, с. 137) указывает Левит 20:10: там сказано о смерти за прелюбодеяние, но не сказано, какой. О побивании камнями говорит Второзаконие 22:24 — об измене обручённой девушки. Стихи Второзакония подобраны нами по смыслу; специалистом не проверены.$p$,
      tradition_reading = $p$Ибн Касир собирает эти хадисы к аяту 5:41 и делает из них вывод: «أن رسول الله صلى الله عليه وسلم حكم بموافقة حكم التوراة». При этом пророк, по его словам, не следовал чужой книге: «ولكن هذا بوحي خاص من الله، عز وجل». Иудеев он спросил, «ليقررهم على ما بأيديهم» (Ибн Касир 5:41).

Ибн аль-Каййим говорит об иудеях: «وقد اتفقوا على تعطيل الرجم للزانى، وهو نص التوراة» (Игаса 2:328).

Место в Торе показал Абдуллах ибн Салям, иудей, принявший ислам. Когда это случилось, аль-Бухари передаёт так: «أن عبد الله بن سلام، بلغه مقدم النبي صلى الله عليه وسلم المدينة فأتاه» — и, получив ответы на свои вопросы, он произнёс свидетельство веры (Бухари 3938).$p$,
      tradition_note = $p$$p$,
      research_reading = $p$Г. Хиршфельд считает рассказ недостоверным: «This tradition is most unreliable for various reasons» — это предание крайне ненадёжно по разным причинам. Он называет две. Когда Абдуллах ибн Салям принял ислам, иудеев, по мнению Хиршфельда, из Медины уже полностью изгнали, и они не могли обратиться к Мухаммаду за судом. А Мишна (Мишна Санхедрин 7:3), по его словам, не оставляет сомнений, как поступать в таком деле.

Его вывод: «it is pretty clear that the whole tradition was fabricated in order to justify Omar's course of action» — довольно ясно, что всё предание придумано, чтобы оправдать действия Умара. По преданию, Умар говорил, что в Коране был аят о побивании камнями (Бухари 6830).$p$,
      research_note = $p$Г. Хиршфельд, «New Researches into the Composition and Exegesis of the Qoran», Лондон, 1902, с. 137 (скан: https://archive.org/details/newreasearchers00hirsuoft/page/n152/mode/2up ). Общественное достояние. Мишна Санхедрин 7:3 в издании библиотеки говорит о казни мечом и удушением, а кого побивают камнями, перечислено дальше, в 7:4. Время принятия ислама Ибн Салямом у Хиршфельда и у аль-Бухари разное: сайт приводит оба. Русский пересказ цитат — наш; специалистом не проверен. Это мнение одного исследователя начала прошлого века; новые работы о том же пока не подобраны.$p$
    WHERE parallel_id = pid AND locale = 'ru';
    DELETE FROM parallel_refs WHERE parallel_id = pid AND role IN ('tradition', 'research');
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, v.position FROM (VALUES ('tradition', 'tafsir_ibn_kathir.5.41', 0), ('tradition', 'ighathat_lahfan.2.328.1', 1), ('tradition', 'bukhari.3938', 2), ('research', 'mishnah.34.7.3', 0)) AS v(role, address, position);
    UPDATE parallels SET basis = 'both', updated_by = 'migration:141', updated_at = now() WHERE id = pid;
  END IF;

  SELECT p.id INTO pid FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru'
  WHERE p.slug = 'servant-in-isaiah' AND p.status <> 'published' AND md5(x.basis_note) = 'fb0b6f5bba592b4df4f20a198632c780' AND x.research_reading = '';
  IF pid IS NOT NULL THEN
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    SELECT 'parallel', pid::text, 'updated',
           jsonb_build_object('basis', p.basis, 'basisNote', x.basis_note, 'traditionReading', x.tradition_reading, 'traditionNote', x.tradition_note, 'researchReading', x.research_reading, 'researchNote', x.research_note),
           jsonb_build_object('basis', 'both'),
           'Основание и обе трактовки: традиция — по книгам библиотеки, исследование — по сканам книг в общественном достоянии.', 'migration:141'
    FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru' WHERE p.id = pid;
    UPDATE parallel_texts SET
      basis_note = $p$Указание в тексте: Абдуллах ибн Амр (Бухари 2125, 4838) приводит описание пророка «в Торе»: «والله إنه لموصوف في التوراة ببعض صفته في القرآن», в том числе «ليس بفظ ولا غليظ، ولا سخاب في الأسواق». Ибн Касир к 33:45 приводит слова Вахба ибн Мунаббиха о том, что это было открыто пророку Исайе: «إن الله أوحى إلى نبي من أنبياء بني إسرائيل -يقال له: شعياء», и в его пересказе: «لو يمر إلى جنب سراج لم يطفئه، من سكينته، ولو يمشي على القصب لم يسمع من تحت قدميه». Почему здесь названа Тора, а не книга Исаии, объясняет Ибн Касир к 7:157: «ويقع في كلام كثير من السلف إطلاق "التوراة" على كتب أهل الكتاب».

Исследование: У. Мюир (1894, с. 508) возводит эти слова к Исаии, главам 42 и 61. Стихи 42:1–4 («не возопиет… трости надломленной не переломит, и льна курящегося не угасит») подобраны нами по совпадению слов; специалистом не проверены.$p$,
      tradition_reading = $p$Традиция видит здесь не заимствование, а предсказание о Мухаммаде. Ибн Касир об аяте 7:157, где сказано, что люди Писания находят пророка записанным у себя в Торе и Евангелии: «وهذه صفة محمد صلى الله عليه وسلم في كتب الأنبياء». И дальше: «ولم تزل صفاته موجودة في كتبهم يعرفها علماؤهم وأحبارهم» (Ибн Касир 7:157).$p$,
      tradition_note = $p$$p$,
      research_reading = $p$У. Мюир приводит это описание пророка и замечает: «These are evident accommodations of passages in Isaiah xlii. and lxi.» — это явные переложения мест из Исаии 42 и 61.

Есть и предания от Аиши, где те же слова названы пророчеством из Евангелия. Мюир пишет, что в Евангелии (Матфей 12:18) они действительно приведены, но «as applying to Jesus» — как сказанные об Иисусе.$p$,
      research_note = $p$У. Мюир, «The Life of Mahomet», 3-е изд., Лондон, 1894, с. 508 (скан: https://archive.org/details/lifeofmahometfro00muir/page/n633/mode/2up ). Общественное достояние. Мюир берёт описание из Ибн Сада («секретарь аль-Вакиди»), слова там немного другие, чем у аль-Бухари. Русский пересказ цитат — наш; специалистом не проверен. Это мнение одного исследователя позапрошлого века; новые работы о том же пока не подобраны.$p$
    WHERE parallel_id = pid AND locale = 'ru';
    DELETE FROM parallel_refs WHERE parallel_id = pid AND role IN ('tradition', 'research');
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, v.position FROM (VALUES ('tradition', 'tafsir_ibn_kathir.7.157', 0), ('research', 'tanakh.12.61.1', 0), ('research', 'nt.1.12.18', 1), ('research', 'nt.1.12.19', 2), ('research', 'nt.1.12.20', 3), ('research', 'nt.1.12.21', 4)) AS v(role, address, position);
    UPDATE parallels SET basis = 'both', updated_by = 'migration:141', updated_at = now() WHERE id = pid;
  END IF;

  SELECT p.id INTO pid FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru'
  WHERE p.slug = 'righteous-inherit-land' AND p.status <> 'published' AND md5(x.basis_note) = '0fff413d98faf9e127279f0576016cb0' AND x.research_reading = '';
  IF pid IS NOT NULL THEN
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    SELECT 'parallel', pid::text, 'updated',
           jsonb_build_object('basis', p.basis, 'basisNote', x.basis_note, 'traditionReading', x.tradition_reading, 'traditionNote', x.tradition_note, 'researchReading', x.research_reading, 'researchNote', x.research_note),
           jsonb_build_object('basis', 'both'),
           'Основание и обе трактовки: традиция — по книгам библиотеки, исследование — по сканам книг в общественном достоянии.', 'migration:141'
    FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru' WHERE p.id = pid;
    UPDATE parallel_texts SET
      basis_note = $p$Указание в тексте: аят 21:105 говорит, что это написано «в Забуре» (في الزبور); Забур, по Корану, дан Давуду (4:163, 17:55).

Исследование: Г. Хиршфельд (1902, с. 68) считает, что аят приводит Псалом 37:29, а У. Сент-Клэр Тисдалл (1905, с. 114–115) — что Псалом 37:11 и 29. Стихи 9 и 22 добавлены нами по совпадению слов; специалистом не проверены. В Синодальном переводе это Псалом 36.$p$,
      tradition_reading = $p$Ибн Касир понимает аят как обещание праведникам, которое «مكتوب مسطور في الكتب الشرعية والقدرية». О том, что такое «Забур» и что такое «земля», он приводит разные мнения (Ибн Касир 21:105).

«Забур». Ибн Аббас, аш-Шааби, аль-Хасан, Катада и другие: «الزبور: الذي أنزل على داود، والذكر: التوراة». Саид ибн Джубайр: «فقال الزبور: التوراة، والإنجيل، والقرآن». Муджахид: «الزبور: الكتب بعد الذكر، والذكر: أم الكتاب عند الله»; это мнение выбрал ат-Табари.

«Земля». Ибн Аббас в передаче Муджахида и многие другие: «أرض الجنة». Ибн Аббас в передаче Али ибн Абу Тальхи: Аллах сообщил в Торе и Забуре, что Он решил «أن يورث أمة محمد صلى الله عليه وسلم الأرض ويدخلهم الجنة».$p$,
      tradition_note = $p$$p$,
      research_reading = $p$Г. Хиршфельд: «In v. 105 Muhammed shows his acquaintance with the Psalms by quoting Ps. xxxvii. 29» — в аяте 105 Мухаммад показывает, что знаком с Псалмами: он приводит Псалом 37:29.

У. Сент-Клэр Тисдалл тоже видит здесь Псалом 37 и добавляет: «This is the only text in the Old Testament which is actually quoted in the Qur'ân» — это единственное место Ветхого Завета, которое в Коране действительно приведено.$p$,
      research_note = $p$Г. Хиршфельд, «New Researches into the Composition and Exegesis of the Qoran», Лондон, 1902, с. 68 (скан: https://archive.org/details/newreasearchers00hirsuoft/page/n83/mode/2up ). У. Сент-Клэр Тисдалл, «The Original Sources of the Qur'ân», Лондон, издание 1905 года, перепечатка 1911, с. 114–115 (скан: https://archive.org/details/theoriginalsourc00tisduoft/page/n115/mode/2up ); книгу выпустило христианское общество (Society for Promoting Christian Knowledge). Обе — общественное достояние. Русский пересказ цитат — наш; специалистом не проверен. Это мнения исследователей начала прошлого века; новые работы о том же пока не подобраны.$p$
    WHERE parallel_id = pid AND locale = 'ru';
    DELETE FROM parallel_refs WHERE parallel_id = pid AND role IN ('tradition', 'research');
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, v.position FROM (VALUES ('tradition', 'tafsir_ibn_kathir.21.105', 0), ('research', 'tanakh.27.37.11', 0), ('research', 'tanakh.27.37.29', 1)) AS v(role, address, position);
    UPDATE parallels SET basis = 'both', updated_by = 'migration:141', updated_at = now() WHERE id = pid;
  END IF;

  SELECT p.id INTO pid FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru'
  WHERE p.slug = 'multiplication-of-food' AND p.status <> 'published' AND md5(x.basis_note) = '06b24bd3d5fc01c279e4303006af4d3e' AND x.research_reading = '';
  IF pid IS NOT NULL THEN
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    SELECT 'parallel', pid::text, 'updated',
           jsonb_build_object('basis', p.basis, 'basisNote', x.basis_note, 'traditionReading', x.tradition_reading, 'traditionNote', x.tradition_note, 'researchReading', x.research_reading, 'researchNote', x.research_note),
           jsonb_build_object('basis', 'research'),
           'Основание и обе трактовки: традиция — по книгам библиотеки, исследование — по сканам книг в общественном достоянии.', 'migration:141'
    FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru' WHERE p.id = pid;
    UPDATE parallel_texts SET
      basis_note = $p$Исследование: И. Гольдциер (1890, с. 382–383) ставит предания о том, как пророк умножал воду и пищу, рядом с евангельскими рассказами о чудесах Иисуса. Образцом он называет рассказ Джабира о битве у рва (Бухари 4101, 4102). Хадисы этой связи — о походе на Табук (Муслим 27b) и об угощении у Абу Тальхи (Бухари 3578) — он здесь отдельно не разбирает.

Евангельские места (Матфей 14:15–21, Марк 6:35–44, Лука 9:12–17, Иоанн 6:5–13) и 4 Царств 4:42–44 подобраны нами по сходству рассказов; специалистом не проверены.$p$,
      tradition_reading = $p$Для традиции это знак пророчества. Рассказ Анаса (Бухари 3578) аль-Бухари поместил в главу «باب علامات النبوة في الإسلام». Хадис у Муслима кончается словами пророка: «أشهد أن لا إله إلا الله وأني رسول الله لا يلقى الله بهما عبد غير شاك فيحجب عن الجنة» (Муслим 27b).

Довод в пользу достоверности приводит кади Ияд. Мы знаем его только в пересказе Гольдциера: такие случаи передали больше десяти сподвижников, происходили они на людях, и свидетели не промолчали бы, будь это неправдой.$p$,
      tradition_note = $p$Кади Ияд, «аш-Шифа», т. I, с. 243–252 — по пересказу И. Гольдциера, «Muhammedanische Studien», т. II, с. 383. Самой книги и толкований хадиса (например, ан-Навави) в библиотеке нет.$p$,
      research_reading = $p$И. Гольдциер считает, что такие рассказы складывались под влиянием христианских: «Unbewusst herrschte die Tendenz vor, ein Bild von Muhammed zu entwerfen, das dem christlichen Bilde von Jesus nicht nachzustehen habe» — неосознанно преобладало стремление создать образ Мухаммада, который не уступал бы христианскому образу Иисуса.

Образцом для рассказов об умножении воды он называет чудо в Кане (Иоанн 2:1–11) и продолжает: «Dasselbe Wunder übt er auch mit Bezug auf Vermehrung unzureichender Speisen» — то же чудо он совершает, умножая пищу, которой не хватает.$p$,
      research_note = $p$И. Гольдциер, «Muhammedanische Studien», т. II, Галле, 1890, с. 382–383, раздел «Ḥadîth und Neues Testament» (скан: https://archive.org/details/muhammedanisches00gold/page/n687/mode/2up ). Общественное достояние. Русский пересказ цитат — наш; специалистом не проверен. Это мнение одного исследователя позапрошлого века; новые работы о том же пока не подобраны.$p$
    WHERE parallel_id = pid AND locale = 'ru';
    DELETE FROM parallel_refs WHERE parallel_id = pid AND role IN ('tradition', 'research');
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, v.position FROM (VALUES ('tradition', 'muslim.27.2', 0), ('tradition', 'bukhari.3578', 1), ('research', 'bukhari.4101', 0), ('research', 'bukhari.4102', 1), ('research', 'nt.4.2.1', 2), ('research', 'nt.4.2.2', 3), ('research', 'nt.4.2.3', 4), ('research', 'nt.4.2.4', 5), ('research', 'nt.4.2.5', 6), ('research', 'nt.4.2.6', 7), ('research', 'nt.4.2.7', 8), ('research', 'nt.4.2.8', 9), ('research', 'nt.4.2.9', 10), ('research', 'nt.4.2.10', 11), ('research', 'nt.4.2.11', 12)) AS v(role, address, position);
    UPDATE parallels SET basis = 'research', updated_by = 'migration:141', updated_at = now() WHERE id = pid;
  END IF;

  SELECT p.id INTO pid FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru'
  WHERE p.slug = 'sick-visited-matthew-25' AND p.status <> 'published' AND md5(x.basis_note) = '5fad9967ec89a809778f25cbf087234d' AND x.research_reading = '';
  IF pid IS NOT NULL THEN
    INSERT INTO change_log (entity, entity_id, action, old_value, new_value, reason, actor)
    SELECT 'parallel', pid::text, 'updated',
           jsonb_build_object('basis', p.basis, 'basisNote', x.basis_note, 'traditionReading', x.tradition_reading, 'traditionNote', x.tradition_note, 'researchReading', x.research_reading, 'researchNote', x.research_note),
           jsonb_build_object('basis', 'research'),
           'Основание и обе трактовки: традиция — по книгам библиотеки, исследование — по сканам книг в общественном достоянии.', 'migration:141'
    FROM parallels p JOIN parallel_texts x ON x.parallel_id = p.id AND x.locale = 'ru' WHERE p.id = pid;
    UPDATE parallel_texts SET
      basis_note = $p$Исследование: Т. П. Хьюз (1895, с. 56) приводит этот хадис среди преданий, похожих на места Нового Завета, и отсылает к Матфею 25. В книге напечатан стих 21, но о больном, которого посетили, говорят стихи 25:31–46; их подобрали мы по смыслу, специалистом не проверено.

В хадисе Аллах в День воскресения говорит: «يا بن آدم مرضت فلم تعدني» — и объясняет: «أما علمت أن عبدي فلانا مرض فلم تعده أما علمت أنك لو عدته لوجدتني عنده» (Муслим 2569).$p$,
      tradition_reading = $p$Слова «Я болел» объясняет сам хадис: болел раб Аллаха, а не Аллах. В передаче Ахмада это сказано прямо. На вопрос «أتمرض يا رب؟» следует ответ: «يمرض العبد من عبادي ممن في الأرض، فلا يعاد، فلو عاده، كان ما يعوده لي» (Ахмад 9242). В сборнике Муслима хадис стоит в главе «باب فضل عيادة المريض».

О сходстве с Евангелием книги библиотеки не говорят. Общий взгляд на прежние Писания Ибн Касир передаёт словами Ибн Джурайджа, но это сказано о Коране, а не о хадисах: «القرآن أمين على الكتب المتقدمة، فما وافقه منها فهو حق، وما خالفه منها فهو باطل» (Ибн Касир 5:48).$p$,
      tradition_note = $p$Толкований хадиса (например, ан-Навави) в библиотеке нет.$p$,
      research_reading = $p$Т. П. Хьюз пишет, что в преданиях о словах Мухаммада есть «about six apparent plagiarisms from the New Testament» — около шести мест, по виду взятых из Нового Завета, — и приводит среди них этот хадис.

Кто их взял, он не решает: «whether they are the plagiarisms of Muḥammad himself or of those who profess to record his sayings, it is impossible to tell» — сам Мухаммад или те, кто утверждает, что записал его слова, сказать невозможно.$p$,
      research_note = $p$Т. П. Хьюз, «A Dictionary of Islam», Лондон, 1895, с. 56, статья «Christianity» (скан: https://archive.org/details/dictionaryislam00hughuoft/page/n69/mode/2up ). Общественное достояние. Хьюз был христианским священником и миссионером в Пешаваре. Русский пересказ цитат — наш; специалистом не проверен. Это мнение одного исследователя позапрошлого века; новые работы о том же пока не подобраны.$p$
    WHERE parallel_id = pid AND locale = 'ru';
    DELETE FROM parallel_refs WHERE parallel_id = pid AND role IN ('tradition', 'research');
    INSERT INTO parallel_refs (parallel_id, role, address, position)
    SELECT pid, v.role, v.address::extensions.ltree, v.position FROM (VALUES ('tradition', 'muslim.2569.1', 0), ('tradition', 'ahmad.9242', 1), ('tradition', 'tafsir_ibn_kathir.5.48', 2)) AS v(role, address, position);
    UPDATE parallels SET basis = 'research', updated_by = 'migration:141', updated_at = now() WHERE id = pid;
  END IF;
END $mig$;
