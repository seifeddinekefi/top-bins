/* WHAT'S NEW: the updates players are told about, newest first.
   Only new things and changes to a game belong here, never bug fixes, and each line says what was added.
   A new id opens the note once on every phone. To change today's note without opening it again, keep its id.
   id: unique, made of the date. items: an emoji, then [title, text] in English and in Arabic, and when there is
   a list worth opening, all: { en: [[heading, names], …], ar: … }. */
(function(){
'use strict';
const UPDATES = [
  { id: '2027-01-02', date: '2027-01-02', items: [
    { ico: '🎮', en: ['All the games at the top', 'A row of pictures on the home page shows all ten games. Tap one to go straight to it.'],
      ar: ['كل الألعاب في الأعلى', 'صف من الصور في الصفحة الرئيسية يعرض الألعاب العشر كلها. اضغط على لعبة لتنتقل إليها مباشرة.'] },
    { ico: '🖼️', en: ['Rooms: pick your game from pictures', 'When you create a room, every game now has its picture and how many can play.'],
      ar: ['الغرف: اختر لعبتك من الصور', 'عند إنشاء غرفة، لكل لعبة الآن صورتها وعدد من يمكنهم اللعب.'] }
  ] },
  { id: '2027-01-01-4', date: '2027-01-01', items: [
    { ico: '🧠', en: ['New game: El Maestro', 'Find out your football IQ in a match you play alone. Play the killer pass, judge offsides in the VAR room, solve IQ puzzles and answer football questions.'],
      ar: ['لعبة جديدة: المايسترو', 'اعرف ذكاءك الكروي في مباراة تلعبها وحدك. مرّر الكرة القاتلة، واحكم على التسلل في غرفة الفيديو، وحلّ ألغاز الذكاء، وأجب عن أسئلة كرة القدم.'] },
    { ico: '⚽', en: ['El Maestro: more than 800 new questions', 'A new question, "Who scored?", with goals from 89 finals. Missing men from 75 finals, from the World Cup to the Africa Cup of Nations, plus new cases for the referee and new moments for the coach.'],
      ar: ['المايسترو: أكثر من 800 سؤال جديد', 'سؤال جديد: «من سجّل؟» عن أهداف 89 نهائيًا. ولاعبون مفقودون من 75 نهائيًا، من كأس العالم إلى كأس أمم أفريقيا، مع حالات جديدة للحكم ومواقف جديدة للمدرب.'] },
    { ico: '🏆', en: ['El Maestro: the road to the final', 'Five matches from the neighbourhood derby to the Champions League final, and your rival Nero answers every challenge too.'],
      ar: ['المايسترو: الطريق إلى النهائي', 'خمس مباريات من ديربي الحي إلى نهائي دوري الأبطال، وخصمك نيرو يجيب عن كل تحدٍّ أيضًا.'] },
    { ico: '⏱️', en: ['El Maestro: a new killer pass', 'Time slows down when a teammate starts his run. Find the one with a gap in front of him and play him through.'],
      ar: ['المايسترو: تمريرة قاتلة جديدة', 'يتباطأ الوقت عندما ينطلق زميلك. ابحث عن زميل أمامه ثغرة ومرّر له الكرة خلف الدفاع.'] },
    { ico: '📈', en: ['El Maestro: an IQ that learns', 'Right and wrong answers from all players, without names, now teach the game how hard each challenge really is.'],
      ar: ['المايسترو: ذكاء يتعلّم', 'الإجابات الصحيحة والخاطئة من كل اللاعبين، بدون أسماء، تعلّم اللعبة الآن مدى صعوبة كل تحدٍّ.'] },
    { ico: '🧭', en: ['Career Path: 287 new footballers', 'Cruyff, Suárez, Roberto Carlos, Di María, Marmoush and many more. There are now 391 careers to guess.'],
      ar: ['مسيرة نجم: 287 لاعبًا جديدًا', 'كرويف وسواريز وروبرتو كارلوس ودي ماريا ومرموش وغيرهم الكثير. أصبح هناك 391 مسيرة للتخمين.'] },
    { ico: '🃏', en: ['El Último: 83 new cards', '62 footballers, 11 coaches, 8 clubs and 2 countries.'],
      ar: ['الأولتيمو: 83 بطاقة جديدة', '62 لاعبًا و11 مدربًا و8 أندية ومنتخبان.'],
      all: {
        en: [
          ['Clubs', 'Tottenham Hotspur, Bayer Leverkusen, Sevilla, Valencia, Fiorentina, Monaco, Benfica, Sporting CP'],
          ['Countries', 'Morocco, Uruguay'],
          ['Coaches', 'Mikel Arteta, Julian Nagelsmann, Mauricio Pochettino, Jupp Heynckes, Fabio Capello, Marcello Lippi, Louis van Gaal, Rafael Benítez, Unai Emery, Luis de la Fuente, Walid Regragui'],
          ['Footballers', 'David de Gea, Hugo Lloris, Emiliano Martínez, Peter Schmeichel, Dani Carvajal, Pepe, Patrice Evra, Vincent Kompany, Marquinhos, Nuno Mendes, Diego Godín, Medhi Benatia, Florian Wirtz, Jamal Musiala, Cole Palmer, Declan Rice, Martin Ødegaard, Federico Valverde, Vitinha, Frenkie de Jong, Bruno Fernandes, Bernardo Silva, Xabi Alonso, Michael Ballack, Pavel Nedvěd, Ruud Gullit, Frank Rijkaard, Michel Platini, Claude Makélélé, Ivan Rakitić, Bastian Schweinsteiger, Deco, Eden Hazard, Hakim Ziyech, Brahim Díaz, Son Heung-min, Bukayo Saka, Raphinha, Romelu Lukaku, Edinson Cavani, Diego Forlán, Alessandro Del Piero, Marco van Basten, Dennis Bergkamp, Robin van Persie, Eusébio, Alfredo Di Stéfano, Ferenc Puskás, Roberto Baggio, Eric Cantona, Romário, Rivaldo, Michael Owen, Mario Mandžukić, Olivier Giroud, Khvicha Kvaratskhelia, Julián Alvarez, Pierre-Emerick Aubameyang, Rabah Madjer, Gerd Müller, Marcus Rashford, Michael Olise']
        ],
        ar: [
          ['الأندية', 'توتنهام هوتسبير، باير ليفركوزن، إشبيلية، فالنسيا، فيورنتينا، موناكو، بنفيكا، سبورتينغ لشبونة'],
          ['المنتخبات', 'المغرب، الأوروغواي'],
          ['المدربون', 'ميكيل أرتيتا، يوليان ناغلسمان، ماوريسيو بوتشيتينو، يوب هاينكس، فابيو كابيلو، مارتشيلو ليبي، لويس فان خال، رافاييل بينيتيز، أوناي إيمري، لويس دي لا فوينتي، وليد الركراكي'],
          ['اللاعبون', 'دافيد دي خيا، هيغو لوريس، إيميليانو مارتينيز، بيتر شمايكل، داني كارفاخال، بيبي، باتريس إيفرا، فنسنت كومباني، ماركينيوس، نونو مينديش، دييغو غودين، المهدي بنعطية، فلوريان فيرتز، جمال موسيالا، كول بالمر، ديكلان رايس، مارتين أوديغارد، فيديريكو فالفيردي، فيتينيا، فرينكي دي يونغ، برونو فيرنانديز، برناردو سيلفا، تشابي ألونسو، مايكل بالاك، بافل نيدفيد، رود خوليت، فرانك رايكارد، ميشيل بلاتيني، كلود ماكيليلي، إيفان راكيتيتش، باستيان شفاينشتايغر، ديكو، إدين هازارد، حكيم زياش، إبراهيم دياز، سون هيونغ مين، بوكايو ساكا، رافينيا، روميلو لوكاكو، إدينسون كافاني، دييغو فورلان، أليساندرو دل بييرو، ماركو فان باستن، دينيس بيركامب، روبين فان بيرسي، أوزيبيو، ألفريدو دي ستيفانو، فيرينتس بوشكاش، روبرتو باجو، إيريك كانتونا، روماريو، ريفالدو، مايكل أوين، ماريو ماندجوكيتش، أوليفييه جيرو، خفيتشا كفاراتسخيليا، خوليان ألفاريز، بيير إيميريك أوباميانغ، رابح ماجر، غيرد مولر، ماركوس راشفورد، مايكل أوليسه']
        ]
      } }
  ] },
  { id: '2026-12-29', date: '2026-12-29', items: [
    { ico: '📅', en: ['Weekly leaderboard', 'Win an online match against friends and your name goes on the home page.'],
      ar: ['ترتيب أسبوعي', 'افز بمباراة أونلاين على أصدقائك ليظهر اسمك في الصفحة الرئيسية.'] },
    { ico: '📊', en: ['Tournament table', 'Open it at any time, even during a match.'],
      ar: ['جدول الدورة', 'افتحه في أي وقت، حتى أثناء المباراة.'] }
  ] }
];
if (typeof module !== 'undefined' && module.exports) module.exports = UPDATES;
else window.TB_NEWS = UPDATES;
})();
