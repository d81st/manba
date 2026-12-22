-- 121: «Правда ли, что…» (docs/PLAN.md, 22.12.2026): what people say about Islam
-- and where it stands: in the Quran, in the hadith, nowhere in the collections
-- of this library, or not said directly. The verdict is about the texts only.
-- A reader sees a claim once it is published in the admin panel.
CREATE TABLE IF NOT EXISTS claims (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z][a-z0-9-]*$'),
  claim       TEXT NOT NULL CHECK (claim <> ''),   -- goes on from «Правда ли, что»
  claim_en    TEXT NOT NULL DEFAULT '',
  verdict     TEXT NOT NULL CHECK (verdict IN ('quran', 'hadith', 'mixed', 'absent')),
  note        TEXT NOT NULL DEFAULT '',            -- what exactly the texts say, with addresses
  note_en     TEXT NOT NULL DEFAULT '',
  searched    TEXT NOT NULL DEFAULT '',            -- the Arabic words looked for and not found
  topic       TEXT,                                -- slug of a topic, linked once it is published
  hard        BOOLEAN NOT NULL DEFAULT false,
  sort        INTEGER NOT NULL DEFAULT 0,
  status      TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('draft', 'review', 'published', 'retired')),
  created_by  TEXT NOT NULL,
  updated_by  TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (verdict <> 'absent' OR searched <> '')
);
SELECT close_to_public('claims');

-- No reference to addresses, as in migration 118.
CREATE TABLE IF NOT EXISTS claim_refs (
  claim_id  BIGINT NOT NULL REFERENCES claims (id) ON DELETE CASCADE,
  position  SMALLINT NOT NULL CHECK (position > 0),
  section   TEXT NOT NULL CHECK (section IN ('direct', 'limits', 'context')),
  address   extensions.ltree NOT NULL,
  PRIMARY KEY (claim_id, position),
  UNIQUE (claim_id, address)
);
SELECT close_to_public('claim_refs');

CREATE TEMP TABLE new_claims (slug text, verdict text, claim text, claim_en text, note text, note_en text, searched text, hard boolean, sort int);
CREATE TEMP TABLE new_claim_refs (slug text, position int, section text, address text);

INSERT INTO new_claims VALUES
  ('china', 'absent', 'пророк говорил: «Ищите знание, даже если оно в Китае»', 'the Prophet said: “Seek knowledge, even in China”',
   'Эти слова приводит аз-Захаби в «Мизан аль-итидаль» (1:107 и 2:335) — книге о слабых передатчиках, среди сообщений таких людей.',
   'Al-Dhahabi quotes these words in Mizan al-i''tidal (1:107 and 2:335), a book on weak transmitters, among the reports of such people.', 'اطلبوا العلم ولو بالصين', false, 10),
  ('wine-benefit', 'quran', 'Коран говорит, что в вине есть и польза', 'the Quran says that there is some benefit in wine',
   '',
   '', '', false, 20),
  ('virgins-72', 'hadith', 'Коран обещает мученику 72 девы', 'the Quran promises a martyr 72 virgins',
   'В Коране сказано о гуриях, но число не названо. «Семьдесят две» — слова хадисов.',
   'The Quran speaks of houris but gives no number. “Seventy-two” is in the hadith.', '', true, 30),
  ('iblis-angel', 'mixed', 'шайтан Иблис был ангелом', 'the devil Iblis was an angel',
   'В 2:34 Иблис назван рядом с ангелами, которым велели пасть ниц. В 18:50 сказано: «он был из джиннов».',
   'In 2:34 Iblis is mentioned beside the angels who were told to bow down. In 18:50 it says: “he was one of the jinn”.', '', false, 40),
  ('mary-sura', 'quran', 'в Коране есть сура, названная именем Марии, матери Иисуса', 'a sura of the Quran is named after Mary, the mother of Jesus',
   'Это сура 19, «Марьям».',
   'It is sura 19, “Maryam”.', '', false, 50),
  ('mothers-feet', 'hadith', 'пророк говорил, что рай — под ногами матери', 'the Prophet said that Paradise is under a mother''s feet',
   '',
   '', '', false, 60),
  ('homeland', 'absent', 'пророк говорил: «Любовь к родине — часть веры»', 'the Prophet said: “Love of one''s homeland is part of faith”',
   '',
   '', 'حب الوطن من الإيمان', false, 70),
  ('stoning', 'hadith', 'Коран велит побивать камнями за прелюбодеяние', 'the Quran commands stoning for adultery',
   'В Коране за прелюбодеяние названо сто ударов (24:2). О побивании камнями говорят хадисы; два из них утверждают, что это повеление было ниспослано, но в тексте Корана его нет.',
   'The Quran names a hundred lashes (24:2). Stoning is in the hadith; two of them say that the command was revealed, but it is not in the text of the Quran.', '', true, 80),
  ('christians-closest', 'quran', 'Коран называет христиан самыми расположенными к верующим', 'the Quran calls Christians the closest in affection to the believers',
   '',
   '', '', false, 90),
  ('five-prayers', 'hadith', 'Коран велит молиться пять раз в день', 'the Quran commands prayer five times a day',
   'Коран называет время молитв, но числа «пять» в нём нет. Число стоит в хадисах; один из них выводит все пять молитв из аятов.',
   'The Quran names the times of prayer, but the number five is not in it. The number is in the hadith; one of them derives all five prayers from the ayahs.', '', false, 100),
  ('not-crucified', 'quran', 'по Корану, Иисуса не распяли', 'according to the Quran, Jesus was not crucified',
   '',
   '', '', false, 110),
  ('rib', 'hadith', 'в Коране сказано, что женщина создана из ребра', 'the Quran says that woman was created from a rib',
   'В Коране сказано «из неё её пару» (4:1); слова «ребро» в этих аятах нет.',
   'The Quran says “from it its mate” (4:1); the word “rib” is not in these ayahs.', '', false, 120),
  ('music', 'mixed', 'Коран запрещает музыку', 'the Quran forbids music',
   'Слова «музыка» в Коране нет. В 31:6 речь о «праздных речах»: в «аль-Кафи» их объясняют как пение. Хадисы есть и осуждающие, и допускающие.',
   'The word “music” is not in the Quran. 31:6 speaks of “idle talk”, which al-Kafi explains as singing. Some hadith condemn music and some allow it.', '', true, 130),
  ('pork-need', 'quran', 'Коран позволяет съесть свинину, если человек вынужден', 'the Quran lets a person eat pork when forced by need',
   '',
   '', '', false, 140),
  ('cradle', 'absent', 'пророк говорил: «Ищите знание от колыбели до могилы»', 'the Prophet said: “Seek knowledge from the cradle to the grave”',
   '',
   '', 'من المهد إلى اللحد', false, 150),
  ('cut-hand', 'quran', 'Коран велит отрубать руку за кражу', 'the Quran commands cutting off the hand for theft',
   '',
   '', '', true, 160),
  ('smile', 'hadith', 'пророк говорил, что улыбка — это милостыня', 'the Prophet said that a smile is charity',
   '',
   '', '', false, 170),
  ('apple', 'absent', 'в Коране Адам и Ева съели яблоко', 'in the Quran, Adam and Eve ate an apple',
   'Коран говорит о дереве, но не называет его.',
   'The Quran speaks of a tree but does not name it.', 'تفاح', false, 180),
  ('jesus-bird', 'quran', 'в Коране Иисус делает из глины птицу, и она оживает', 'in the Quran, Jesus makes a bird of clay and it comes alive',
   '',
   '', '', false, 190),
  ('apostasy', 'hadith', 'Коран велит казнить за выход из ислама', 'the Quran commands death for leaving Islam',
   'В аятах о вероотступниках (2:217, 3:90, 4:137) казнь не названа; она названа в хадисах. Аят 4:89 велит убивать отвернувшихся — кого он имеет в виду, читайте в самом тексте и в аяте после него.',
   'The ayahs on those who leave the faith (2:217, 3:90, 4:137) do not name execution; the hadith do. Ayah 4:89 commands killing those who turn away: read in the text itself, and in the ayah after it, whom it means.', '', true, 200),
  ('sun-spring', 'quran', 'в Коране солнце заходит в илистый источник', 'in the Quran, the sun sets in a muddy spring',
   'Это рассказ о Зу-ль-Карнайне: «увидел, что оно заходит в илистый источник».',
   'It is the story of Dhu al-Qarnayn: he “found it setting” in a muddy spring.', '', false, 210),
  ('sacrifice', 'mixed', 'в Коране сказано, что в жертву приносили Исмаила', 'the Quran says that Ishmael was the son to be sacrificed',
   'Имя сына в этом рассказе не названо. Исхак назван после него, в 37:112.',
   'The son is not named in this story. Isaac is named after it, in 37:112.', '', false, 220),
  ('swords', 'hadith', 'пророк говорил, что рай — под сенью мечей', 'the Prophet said that Paradise is under the shade of swords',
   'В том же хадисе перед этими словами: «Не желайте встречи с врагом и просите у Аллаха благополучия».',
   'In the same hadith, just before these words: “Do not wish to meet the enemy, and ask Allah for safety”.', '', true, 230),
  ('useful-people', 'absent', 'пророк говорил: «Лучший из людей — самый полезный людям»', 'the Prophet said: “The best of people are the most useful to people”',
   'Эти слова приводит аз-Захаби в «Мизан аль-итидаль» (3:248) — книге о слабых передатчиках.',
   'Al-Dhahabi quotes these words in Mizan al-i''tidal (3:248), a book on weak transmitters.', 'خير الناس أنفعهم للناس', false, 240),
  ('rivers-wine', 'quran', 'в раю, описанном в Коране, текут реки вина', 'in the Paradise of the Quran there are rivers of wine',
   '',
   '', '', false, 250),
  ('gold-silk', 'hadith', 'Коран запрещает мужчинам золото и шёлк', 'the Quran forbids men gold and silk',
   'В Коране золото и шёлк упомянуты среди наград Рая. Запрет для мужчин — в хадисах.',
   'In the Quran, gold and silk are among the rewards of Paradise. The ban for men is in the hadith.', '', false, 260),
  ('friends', 'mixed', 'Коран запрещает дружить с иудеями и христианами', 'the Quran forbids friendship with Jews and Christians',
   'В 5:51 — «не берите покровителями». Другие аяты говорят о доброте к тем, кто не воюет, и о браке с их женщинами.',
   '5:51 says “do not take as protectors”. Other ayahs speak of kindness to those who do not fight and of marrying their women.', '', true, 270),
  ('four-wives', 'quran', 'Коран разрешает мужчине четырёх жён', 'the Quran allows a man four wives',
   '',
   '', '', false, 280),
  ('know-yourself', 'absent', 'пророк говорил: «Кто познал себя, тот познал Господа»', 'the Prophet said: “Whoever knows himself knows his Lord”',
   '',
   '', 'من عرف نفسه', false, 290),
  ('munkar-nakir', 'hadith', 'имена ангелов могилы, Мункара и Накира, названы в Коране', 'the angels of the grave, Munkar and Nakir, are named in the Quran',
   '',
   '', '', false, 300),
  ('strike-wife', 'quran', 'Коран разрешает мужу ударить жену', 'the Quran allows a husband to strike his wife',
   'В 4:34 стоит слово «واضربوهن». В показанном переводе — «наказывайте их», у Саблукова — «делайте им побои», у Абу Аделя — «побивайте их».',
   '4:34 has the word “واضربوهن”. The Russian translations give it as “punish them”, “give them blows” and “beat them”.', '', true, 310),
  ('six-days', 'quran', 'Коран говорит, что мир создан за шесть дней', 'the Quran says that the world was created in six days',
   '',
   '', '', false, 320),
  ('half-faith', 'hadith', 'пророк говорил, что чистота — половина веры', 'the Prophet said that purity is half of faith',
   '',
   '', '', false, 330),
  ('face-veil', 'mixed', 'Коран велит женщинам закрывать лицо', 'the Quran commands women to cover their faces',
   'Слова «лицо» в этих аятах нет: 24:31 говорит о покрывалах на вырезах одежды, 33:59 — об опускании покрывал на себя. Два хадиса называют, что может быть видно.',
   'The word “face” is not in these ayahs: 24:31 speaks of veils over the neckline, 33:59 of drawing garments over oneself. Two hadith name what may be seen.', '', true, 340),
  ('disagreement', 'absent', 'пророк говорил: «Разногласия в моей общине — милость»', 'the Prophet said: “Disagreement in my community is a mercy”',
   '',
   '', 'اختلاف أمتي رحمة', false, 350),
  ('apes', 'quran', 'Коран говорит о людях, которым велели стать обезьянами', 'the Quran speaks of people who were told to become apes',
   'Речь о тех, кто нарушил запрет субботы.',
   'It is about those who broke the Sabbath.', '', true, 360),
  ('black-dog', 'hadith', 'пророк называл чёрную собаку шайтаном', 'the Prophet called a black dog a devil',
   '',
   '', '', true, 370),
  ('no-compulsion', 'quran', 'в Коране сказано: «Нет принуждения в религии»', 'the Quran says: “There is no compulsion in religion”',
   '',
   '', '', true, 380),
  ('buraq', 'hadith', 'Коран рассказывает о Бураке, на котором пророк совершил ночной путь', 'the Quran tells of Buraq, on whom the Prophet made his night journey',
   'Коран говорит о ночном переносе (17:1), но Бурака не называет.',
   'The Quran speaks of the night journey (17:1) but does not mention Buraq.', '', false, 390),
  ('live-forever', 'absent', 'пророк говорил: «Трудись для этой жизни так, будто будешь жить вечно»', 'the Prophet said: “Work for this life as if you will live forever”',
   '',
   '', 'لدنياك كأنك تعيش أبدا', false, 400),
  ('kill-one', 'quran', 'по Корану, убить одного человека — как убить всех людей', 'according to the Quran, killing one person is like killing all people',
   'В самом аяте есть исключение: «не за убийство другого человека или за беззаконие на земле».',
   'The ayah itself has an exception: “not for another person, or for corruption on earth”.', '', false, 410),
  ('mahdi', 'hadith', 'о Махди говорится в Коране', 'the Mahdi is mentioned in the Quran',
   'Слова «Махди» в Коране нет.',
   'The word “Mahdi” is not in the Quran.', '', false, 420),
  ('mutah', 'mixed', 'Коран разрешает временный брак', 'the Quran allows temporary marriage',
   'Спорят о словах 4:24. В шиитском «аль-Кафи» сказано, что о муте был ниспослан Коран; в суннитском хадисе у Муслима — что пророк её запретил.',
   'The dispute is about the words of 4:24. The Shia al-Kafi says that the Quran was revealed about it; a Sunni hadith in Muslim says that the Prophet forbade it.', '', true, 430),
  ('last-prophet', 'quran', 'Коран называет Мухаммада печатью пророков', 'the Quran calls Muhammad the seal of the prophets',
   '',
   '', '', false, 440),
  ('circumcision', 'hadith', 'Коран велит делать обрезание', 'the Quran commands circumcision',
   'Слова «обрезание» в Коране нет.',
   'The word “circumcision” is not in the Quran.', '', false, 450),
  ('religion-dealing', 'absent', 'пророк говорил: «Религия — это отношение к людям»', 'the Prophet said: “Religion is how you deal with people”',
   'Есть похожие по форме слова: «Религия — это искренность».',
   'There are words of a similar form: “Religion is sincerity”.', 'الدين المعاملة', false, 460),
  ('slave-women', 'quran', 'Коран разрешает мужчине близость с рабынями', 'the Quran allows a man intimacy with slave women',
   '',
   '', '', true, 470),
  ('wisdom', 'hadith', 'пророк говорил: «Мудрость — потерянная вещь верующего»', 'the Prophet said: “Wisdom is the lost property of the believer”',
   'Сам ат-Тирмизи пишет, что один из передатчиков этого хадиса слаб.',
   'Al-Tirmidhi himself writes that one of its transmitters is weak.', '', false, 480),
  ('eve-name', 'hadith', 'Ева названа в Коране по имени', 'Eve is mentioned by name in the Quran',
   'В Коране она — «супруга» Адама. Имя Хавва стоит в хадисах.',
   'In the Quran she is Adam''s “spouse”. The name Hawwa is in the hadith.', '', false, 490),
  ('kill-wherever', 'quran', 'Коран велит убивать неверных, где бы их ни встретили', 'the Quran commands killing unbelievers wherever they are found',
   'Такие слова есть в 9:5 и 2:191. В 9:5 речь о многобожниках, когда истекут запретные месяцы; рядом — о тех, с кем есть договор (9:4), и о тех, кто просит защиты (9:6). Перед 2:191 стоит: «сражайтесь с теми, которые сражаются с вами».',
   'Such words are in 9:5 and 2:191. 9:5 is about polytheists after the sacred months; beside it are those with a treaty (9:4) and those who ask for protection (9:6). Just before 2:191 it says: “fight those who fight you”.', '', true, 500),
  ('fasting-sleep', 'absent', 'пророк говорил: «Сон постящегося — поклонение»', 'the Prophet said: “The sleep of one who fasts is worship”',
   '',
   '', 'نوم الصائم عبادة', false, 510),
  ('jesus-messiah', 'quran', 'Коран называет Иисуса Мессией', 'the Quran calls Jesus the Messiah',
   '',
   '', '', false, 520),
  ('aisha-age', 'hadith', 'возраст Аиши при замужестве назван в Коране', 'Aisha''s age at marriage is given in the Quran',
   'Возраст называют хадисы: шесть лет при заключении брака и девять, когда он начал с ней жить; в одной передаче — семь и девять.',
   'The hadith give the age: six at the marriage contract and nine when he began to live with her; in one narration, seven and nine.', '', true, 530),
  ('greater-jihad', 'hadith', 'пророк назвал борьбу с собой великим джихадом', 'the Prophet called the struggle with oneself the greater jihad',
   'Нашлось в шиитском «аль-Кафи». В суннитских сборниках этого сайта таких слов нет.',
   'Found in the Shia al-Kafi. These words are not in the Sunni collections of this site.', '', false, 540),
  ('images', 'hadith', 'Коран запрещает рисовать людей', 'the Quran forbids drawing people',
   '',
   '', '', false, 550),
  ('jinn-believers', 'quran', 'по Корану, некоторые джинны уверовали', 'according to the Quran, some of the jinn believed',
   '',
   '', '', false, 560);

INSERT INTO new_claim_refs VALUES
  ('china', 1, 'context', 'ibn_majah.224'), ('china', 2, 'context', 'kafi.2.1.1'), ('china', 3, 'context', 'quran.20.114'), ('wine-benefit', 1, 'direct', 'quran.2.219'),
  ('wine-benefit', 2, 'limits', 'quran.5.90'), ('wine-benefit', 3, 'limits', 'quran.5.91'), ('virgins-72', 1, 'direct', 'tirmidhi.1663.1'), ('virgins-72', 2, 'direct', 'ibn_majah.4337'),
  ('virgins-72', 3, 'limits', 'quran.56.22'), ('virgins-72', 4, 'limits', 'quran.44.54'), ('virgins-72', 5, 'context', 'quran.55.72'), ('iblis-angel', 1, 'direct', 'quran.2.34'),
  ('iblis-angel', 2, 'direct', 'quran.18.50'), ('iblis-angel', 3, 'context', 'quran.7.12'), ('mary-sura', 1, 'direct', 'quran.19.16'), ('mary-sura', 2, 'direct', 'quran.3.42'),
  ('mary-sura', 3, 'context', 'quran.19.20'), ('mary-sura', 4, 'context', 'quran.19.21'), ('mothers-feet', 1, 'direct', 'nasai.3104.1'), ('mothers-feet', 2, 'direct', 'bukhari.5971'),
  ('mothers-feet', 3, 'context', 'quran.31.14'), ('mothers-feet', 4, 'context', 'quran.46.15'), ('mothers-feet', 5, 'context', 'kafi.5.69.9'), ('stoning', 1, 'direct', 'bukhari.6819'),
  ('stoning', 2, 'direct', 'bukhari.6829'), ('stoning', 3, 'direct', 'kafi.30.2.3'), ('stoning', 4, 'limits', 'quran.24.2'), ('christians-closest', 1, 'direct', 'quran.5.82'),
  ('christians-closest', 2, 'limits', 'quran.5.51'), ('christians-closest', 3, 'context', 'quran.60.8'), ('five-prayers', 1, 'direct', 'muslim.11.1'), ('five-prayers', 2, 'direct', 'kafi.12.3.1'),
  ('five-prayers', 3, 'limits', 'quran.11.114'), ('five-prayers', 4, 'limits', 'quran.17.78'), ('five-prayers', 5, 'context', 'quran.2.238'), ('five-prayers', 6, 'context', 'quran.30.17'),
  ('five-prayers', 7, 'context', 'quran.30.18'), ('not-crucified', 1, 'direct', 'quran.4.157'), ('not-crucified', 2, 'direct', 'quran.4.158'), ('not-crucified', 3, 'context', 'quran.3.55'),
  ('rib', 1, 'direct', 'bukhari.3331'), ('rib', 2, 'direct', 'bukhari.5186'), ('rib', 3, 'limits', 'quran.4.1'), ('rib', 4, 'context', 'quran.7.189'),
  ('music', 1, 'direct', 'quran.31.6'), ('music', 2, 'direct', 'bukhari.5590'), ('music', 3, 'direct', 'kafi.25.36.4'), ('music', 4, 'limits', 'bukhari.949'),
  ('music', 5, 'limits', 'bukhari.952'), ('music', 6, 'limits', 'tirmidhi.3690.1'), ('music', 7, 'context', 'abu_dawud.4924'), ('pork-need', 1, 'direct', 'quran.2.173'),
  ('pork-need', 2, 'direct', 'quran.5.3'), ('pork-need', 3, 'context', 'quran.6.145'), ('pork-need', 4, 'context', 'quran.16.115'), ('cradle', 1, 'context', 'ibn_majah.224'),
  ('cradle', 2, 'context', 'kafi.2.1.1'), ('cut-hand', 1, 'direct', 'quran.5.38'), ('cut-hand', 2, 'direct', 'bukhari.3475'), ('cut-hand', 3, 'limits', 'quran.5.39'),
  ('cut-hand', 4, 'limits', 'kafi.30.35.1'), ('smile', 1, 'direct', 'tirmidhi.1956.1'), ('apple', 1, 'context', 'quran.7.19'), ('apple', 2, 'context', 'quran.7.22'),
  ('apple', 3, 'context', 'quran.20.120'), ('apple', 4, 'context', 'quran.20.121'), ('jesus-bird', 1, 'direct', 'quran.3.49'), ('jesus-bird', 2, 'direct', 'quran.5.110'),
  ('apostasy', 1, 'direct', 'bukhari.6922'), ('apostasy', 2, 'direct', 'kafi.30.61.17'), ('apostasy', 3, 'limits', 'quran.2.217'), ('apostasy', 4, 'limits', 'quran.3.90'),
  ('apostasy', 5, 'limits', 'quran.4.137'), ('apostasy', 6, 'context', 'quran.4.89'), ('apostasy', 7, 'context', 'quran.4.90'), ('apostasy', 8, 'context', 'quran.2.256'),
  ('sun-spring', 1, 'direct', 'quran.18.86'), ('sun-spring', 2, 'context', 'abu_dawud.4002'), ('sacrifice', 1, 'direct', 'quran.37.101'), ('sacrifice', 2, 'direct', 'quran.37.102'),
  ('sacrifice', 3, 'direct', 'quran.37.103'), ('sacrifice', 4, 'direct', 'quran.37.107'), ('sacrifice', 5, 'limits', 'quran.37.112'), ('swords', 1, 'direct', 'bukhari.2966'),
  ('useful-people', 1, 'context', 'quran.5.2'), ('rivers-wine', 1, 'direct', 'quran.47.15'), ('rivers-wine', 2, 'context', 'quran.5.90'), ('rivers-wine', 3, 'context', 'quran.37.45'),
  ('rivers-wine', 4, 'context', 'quran.37.46'), ('rivers-wine', 5, 'context', 'quran.37.47'), ('gold-silk', 1, 'direct', 'ibn_majah.3595'), ('gold-silk', 2, 'limits', 'quran.22.23'),
  ('gold-silk', 3, 'context', 'quran.18.31'), ('friends', 1, 'direct', 'quran.5.51'), ('friends', 2, 'limits', 'quran.60.8'), ('friends', 3, 'limits', 'quran.60.9'),
  ('friends', 4, 'limits', 'quran.5.5'), ('friends', 5, 'context', 'quran.5.82'), ('four-wives', 1, 'direct', 'quran.4.3'), ('four-wives', 2, 'limits', 'quran.4.129'),
  ('munkar-nakir', 1, 'direct', 'tirmidhi.1071.1'), ('munkar-nakir', 2, 'direct', 'kafi.11.88.12'), ('munkar-nakir', 3, 'context', 'quran.14.27'), ('strike-wife', 1, 'direct', 'quran.4.34'),
  ('strike-wife', 2, 'direct', 'abu_dawud.2146'), ('strike-wife', 3, 'limits', 'bukhari.5204'), ('strike-wife', 4, 'limits', 'kafi.18.150.1'), ('strike-wife', 5, 'limits', 'quran.4.19'),
  ('strike-wife', 6, 'context', 'quran.4.35'), ('six-days', 1, 'direct', 'quran.7.54'), ('six-days', 2, 'direct', 'quran.32.4'), ('six-days', 3, 'context', 'quran.41.9'),
  ('six-days', 4, 'context', 'quran.41.10'), ('six-days', 5, 'context', 'quran.41.11'), ('six-days', 6, 'context', 'quran.41.12'), ('half-faith', 1, 'direct', 'muslim.223.1'),
  ('half-faith', 2, 'context', 'quran.2.222'), ('face-veil', 1, 'direct', 'quran.24.31'), ('face-veil', 2, 'direct', 'quran.33.59'), ('face-veil', 3, 'limits', 'abu_dawud.4104'),
  ('face-veil', 4, 'limits', 'kafi.18.159.2'), ('face-veil', 5, 'context', 'quran.24.60'), ('disagreement', 1, 'context', 'quran.3.103'), ('apes', 1, 'direct', 'quran.2.65'),
  ('apes', 2, 'direct', 'quran.7.166'), ('apes', 3, 'context', 'quran.7.163'), ('apes', 4, 'context', 'quran.5.60'), ('black-dog', 1, 'direct', 'muslim.510.1'),
  ('black-dog', 2, 'limits', 'bukhari.173'), ('black-dog', 3, 'limits', 'quran.18.18'), ('black-dog', 4, 'context', 'quran.5.4'), ('no-compulsion', 1, 'direct', 'quran.2.256'),
  ('no-compulsion', 2, 'direct', 'quran.10.99'), ('no-compulsion', 3, 'limits', 'quran.9.5'), ('no-compulsion', 4, 'limits', 'quran.9.29'), ('no-compulsion', 5, 'context', 'abu_dawud.2682'),
  ('buraq', 1, 'direct', 'tirmidhi.3131.1'), ('buraq', 2, 'limits', 'quran.17.1'), ('live-forever', 1, 'context', 'quran.28.77'), ('kill-one', 1, 'direct', 'quran.5.32'),
  ('kill-one', 2, 'limits', 'quran.5.33'), ('kill-one', 3, 'context', 'kafi.31.1.6'), ('mahdi', 1, 'direct', 'abu_dawud.4284'), ('mahdi', 2, 'direct', 'abu_dawud.4285'),
  ('mutah', 1, 'direct', 'quran.4.24'), ('mutah', 2, 'direct', 'kafi.18.93.5'), ('mutah', 3, 'limits', 'muslim.1407.3'), ('mutah', 4, 'context', 'bukhari.4518'),
  ('last-prophet', 1, 'direct', 'quran.33.40'), ('last-prophet', 2, 'context', 'bukhari.3535'), ('last-prophet', 3, 'context', 'muslim.2404.1'), ('circumcision', 1, 'direct', 'bukhari.5891'),
  ('circumcision', 2, 'context', 'quran.16.123'), ('religion-dealing', 1, 'context', 'muslim.55.1'), ('slave-women', 1, 'direct', 'quran.23.5'), ('slave-women', 2, 'direct', 'quran.23.6'),
  ('slave-women', 3, 'direct', 'quran.4.24'), ('slave-women', 4, 'limits', 'quran.24.33'), ('slave-women', 5, 'limits', 'quran.4.25'), ('slave-women', 6, 'context', 'quran.4.3'),
  ('wisdom', 1, 'direct', 'tirmidhi.2687.1'), ('wisdom', 2, 'direct', 'ibn_majah.4169'), ('wisdom', 3, 'direct', 'kafi.35.36.186'), ('eve-name', 1, 'direct', 'bukhari.3330'),
  ('eve-name', 2, 'limits', 'quran.7.19'), ('eve-name', 3, 'context', 'quran.2.35'), ('kill-wherever', 1, 'direct', 'quran.9.5'), ('kill-wherever', 2, 'direct', 'quran.2.191'),
  ('kill-wherever', 3, 'limits', 'quran.9.4'), ('kill-wherever', 4, 'limits', 'quran.9.6'), ('kill-wherever', 5, 'limits', 'quran.2.190'), ('kill-wherever', 6, 'context', 'quran.60.8'),
  ('kill-wherever', 7, 'context', 'quran.8.61'), ('kill-wherever', 8, 'context', 'quran.9.29'), ('fasting-sleep', 1, 'context', 'quran.2.183'), ('jesus-messiah', 1, 'direct', 'quran.3.45'),
  ('jesus-messiah', 2, 'direct', 'quran.4.171'), ('aisha-age', 1, 'direct', 'bukhari.5133'), ('aisha-age', 2, 'direct', 'muslim.1422.1'), ('aisha-age', 3, 'direct', 'muslim.1422.3'),
  ('greater-jihad', 1, 'direct', 'kafi.16.3.3'), ('greater-jihad', 2, 'context', 'quran.9.73'), ('images', 1, 'direct', 'bukhari.5951'), ('images', 2, 'direct', 'kafi.26.65.6'),
  ('images', 3, 'limits', 'quran.34.13'), ('images', 4, 'limits', 'kafi.26.65.8'), ('jinn-believers', 1, 'direct', 'quran.72.1'), ('jinn-believers', 2, 'direct', 'quran.72.2'),
  ('jinn-believers', 3, 'context', 'quran.46.29');

WITH added AS (
  INSERT INTO claims (slug, verdict, claim, claim_en, note, note_en, searched, hard, sort, created_by, updated_by)
  SELECT slug, verdict, claim, claim_en, note, note_en, searched, hard, sort, 'migration:121', 'migration:121' FROM new_claims ORDER BY sort
  ON CONFLICT (slug) DO NOTHING RETURNING id, slug
), refs AS (
  INSERT INTO claim_refs (claim_id, position, section, address)
  SELECT a.id, r.position, r.section, r.address::extensions.ltree FROM added a JOIN new_claim_refs r USING (slug)
)
INSERT INTO change_log (entity, entity_id, action, new_value, reason, actor)
SELECT 'claim', id::text, 'created', jsonb_build_object('slug', slug), 'Первые утверждения раздела «Правда ли, что…», на проверку автору (22.12.2026)', 'migration:121' FROM added;

DROP TABLE new_claims, new_claim_refs;

-- The weekly snapshot has them too (docs/BACKUP.md).
CREATE OR REPLACE FUNCTION take_editorial_snapshot(why text DEFAULT 'weekly') RETURNS bigint
  LANGUAGE plpgsql SET search_path = public, library, extensions
AS $$
DECLARE
  editorial text[] := ARRAY[
    'terms', 'term_texts', 'term_definitions', 'term_refs', 'term_relations',
    'position_sides', 'position_side_texts',
    'topics', 'topic_texts', 'topic_positions', 'topic_refs', 'topic_terms', 'topic_relations',
    'topic_places', 'topic_sira_events', 'topic_version_points', 'topic_version_cells', 'topic_review_checks',
    'hadith_link_reviews',
    'places', 'place_texts', 'sira_events', 'sira_event_texts', 'sira_event_dates',
    'sira_people', 'sira_person_texts', 'sira_relations',
    'parallels', 'parallel_texts', 'parallel_refs',
    'history_events', 'history_event_texts', 'history_event_dates',
    'quiz_questions', 'quiz_question_texts', 'quiz_options', 'quiz_option_texts', 'quiz_refs',
    'assistant_synonyms', 'assistant_answers', 'assistant_answer_refs', 'claims', 'claim_refs',
    'findings',
    'videos', 'video_refs', 'video_topics',
    'change_log'];
  name text;
  rows jsonb;
  result jsonb := '{}';
  new_id bigint;
BEGIN
  FOREACH name IN ARRAY editorial LOOP
    IF to_regclass(name) IS NOT NULL THEN
      EXECUTE format('SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]'') FROM %I t', name) INTO rows;
      result := result || jsonb_build_object(name, rows);
    END IF;
  END LOOP;
  INSERT INTO editorial_snapshots (reason, tables) VALUES (why, result) RETURNING id INTO new_id;
  -- Weekly copies and the copies taken before migrations or by hand are kept
  -- apart, so a run of deploys does not push the weekly history out.
  DELETE FROM editorial_snapshots s
  WHERE (s.reason = 'weekly') = (why = 'weekly')
    AND s.id NOT IN (
      SELECT id FROM editorial_snapshots
      WHERE (reason = 'weekly') = (why = 'weekly')
      ORDER BY id DESC LIMIT 8);
  RETURN new_id;
END $$;
