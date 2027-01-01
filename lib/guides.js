'use strict';
const fs = require('fs');
const path = require('path');
/* A page for each game, in English and Arabic: what it is, how to play, tips, and a Play button.
   These are what search engines can read; the games themselves are in index.html.
   Served by site.js at /<slug> and /ar/<slug>. The Play button opens /?play=<slug> (see app.js).
   was: the page's old address, which sends people on to the new one.
   Text: paragraphs are strings, lists are arrays. Pictures: public/guides/<slug>-<lang>.webp. */

const GUIDES = [
  {
    slug: 'el-maestro',
    en: {
      name: 'El Maestro', title: 'El Maestro: Free Football IQ Test You Play as a Match',
      desc: 'How high is your football IQ? Play a match of passes, offsides, puzzles and football questions, get your score, and climb to the Champions League final. Free, no sign-up.',
      h1: 'El Maestro: the football IQ test', play: 'Play El Maestro',
      intro: 'You are 17 and the coach gives you your first match. Every challenge you get right pushes your team forward, and at full time you see your football IQ.',
      parts: [
        ['How to play', ['Each match has twelve challenges and a last minute.', 'Two right answers in a row and your team scores. Two wrong in a row and the other team scores.', 'Your teammates shout answers at you. One is nearly always right and one is nearly always wrong, so work out who to trust.', 'In the last minute you can take one more challenge or keep the score.']],
        ['On the pitch', 'Time the killer pass behind the defence, follow your men while everybody runs, find who was offside in the VAR room, build up through the press, and pass to a teammate after the lights go out.'],
        ['At half-time', 'Two logic puzzles, such as which shirt is missing or who is lying, and two football questions: line-ups of famous finals, players who changed clubs, and decisions for the referee.'],
        ['The road to the final', 'Five matches, from the neighbourhood derby to the Champions League final. Each opponent after the first has a trick, such as less time or a high line. Your rival Nero answers the same challenges, and his level follows yours.'],
        ['How is the football IQ worked out?', 'Each challenge has a difficulty, and hard ones count for more. 100 is the middle of the scale. The game shows the range your IQ is most likely in, and it gets more exact with every match. It’s a game about football, not a medical or school IQ test.']
      ]
    },
    ar: {
      name: 'المايسترو', title: 'المايسترو: اختبار الذكاء الكروي المجاني في مباراة',
      desc: 'كم يبلغ ذكاؤك الكروي؟ العب مباراة من التمريرات والتسلل والألغاز وأسئلة كرة القدم، واعرف نتيجتك، واصعد إلى نهائي دوري الأبطال. مجانًا وبلا تسجيل.',
      h1: 'المايسترو: اختبار الذكاء الكروي', play: 'العب المايسترو',
      intro: 'عمرك 17 سنة والمدرب يمنحك مباراتك الأولى. كل تحدٍّ تنجح فيه يدفع فريقك إلى الأمام، وفي نهاية المباراة تعرف ذكاءك الكروي.',
      parts: [
        ['كيف تلعب؟', ['في كل مباراة اثنا عشر تحديًا ودقيقة أخيرة.', 'إجابتان صحيحتان متتاليتان ويسجل فريقك. وإجابتان خاطئتان متتاليتان ويسجل الخصم.', 'زملاؤك يصرخون لك بالإجابات. أحدهم على حق غالبًا وآخر مخطئ غالبًا، فاكتشف بمن تثق.', 'في الدقيقة الأخيرة يمكنك خوض تحدٍّ إضافي أو الاحتفاظ بالنتيجة.']],
        ['في الملعب', 'مرّر الكرة القاتلة خلف الدفاع في اللحظة المناسبة، وراقب لاعبيك بينما يركض الجميع، واكتشف المتسلل في غرفة الفيديو، وابنِ الهجمة تحت الضغط، ومرّر إلى زميلك بعد انطفاء الأضواء.'],
        ['بين الشوطين', 'لغزان منطقيان، مثل: أي قميص ناقص؟ أو من يكذب؟ وسؤالان عن كرة القدم: تشكيلات نهائيات مشهورة، ولاعبون غيّروا أنديتهم، وقرارات للحكم.'],
        ['الطريق إلى النهائي', 'خمس مباريات من ديربي الحي إلى نهائي دوري الأبطال. لكل خصم بعد الأول حيلة، مثل وقت أقل أو دفاع متقدم. وخصمك نيرو يجيب عن التحديات نفسها، ومستواه يتبع مستواك.'],
        ['كيف يُحسب الذكاء الكروي؟', 'لكل تحدٍّ درجة صعوبة، والتحديات الصعبة ترفعك أكثر. 100 هو منتصف المقياس. تعرض اللعبة المدى الأرجح لذكائك، ويصبح أدق مع كل مباراة. إنها لعبة عن كرة القدم وليست اختبار ذكاء طبيًا أو مدرسيًا.']
      ]
    }
  },
  {
    slug: 'mercato',
    en: {
      name: 'Mercato', title: 'Mercato: Free Football Auction Game With Friends',
      desc: 'A free football auction game for 1 to 8 players. Bid for footballers live, build your team on a budget, then watch the teams play a cup. Online with friends or against the computer.',
      h1: 'Mercato: the football auction game', play: 'Play Mercato now',
      intro: 'A footballer comes up, and everyone in the room can bid for him. Spend your millions wisely, fill every position, and then your team plays a cup against your friends’ teams.',
      parts: [
        ['How to play', ['Everyone starts with the same money: 20 million for each place in the team.', 'You get 3 seconds to look at each footballer before the bidding opens.', 'Bid 1, 3 or 5 million more, or tap “Out” if you don’t want him.', 'Each new bid gives everyone 8 more seconds. The highest bid gets him.', 'When the teams are full, the cup begins.']],
        ['The cup', 'Every team meets every other team, and the top two play the final. You see the matches live, with goals, saves and a table that changes with every goal. The stronger team usually wins, but not always.'],
        ['How to build a strong team', 'Don’t spend everything on one superstar. A weak goalkeeper or defence costs goals, so look at every position. Footballers who share a club or a country make the whole team stronger, so two good former teammates can be worth more than one bigger name.'],
        ['Tips for the auction', 'Watch how much money the others have left and which positions they still need. When your rivals already have a goalkeeper, the next good one can be cheap. And if a friend really wants a footballer, you can push the price up, but be careful: you may end up paying for him.'],
        ['Alone or with friends', 'Play against computer managers at three levels, or open a room for up to 8 people, each on their own phone. Teams can have 5, 7 or 11 footballers; bigger groups play with smaller teams. It’s free, with no download and no account.']
      ]
    },
    ar: {
      name: 'ميركاتو', title: 'ميركاتو: لعبة مزاد لاعبي كرة القدم مع الأصدقاء',
      desc: 'لعبة مزاد كرة قدم مجانية من لاعب واحد إلى 8. زايد على اللاعبين مباشرة، وابنِ فريقك بميزانية محدودة، ثم شاهد الفرق تلعب كأسًا. أونلاين مع أصدقائك أو ضد الكمبيوتر.',
      h1: 'ميركاتو: لعبة مزاد كرة القدم', play: 'العب ميركاتو الآن',
      intro: 'يظهر لاعب ويمكن لكل من في الغرفة المزايدة عليه. أنفق ملايينك بذكاء، واملأ كل المراكز، ثم يلعب فريقك كأسًا ضد فرق أصدقائك.',
      parts: [
        ['كيف تلعب؟', ['يبدأ الجميع بالمبلغ نفسه: 20 مليونًا لكل مركز في الفريق.', 'لديك 3 ثوانٍ للنظر إلى كل لاعب قبل بدء المزايدة.', 'زايد بمليون أو 3 أو 5 ملايين، أو اضغط «انسحاب» إن لم تكن تريده.', 'كل عرض جديد يمنح الجميع 8 ثوانٍ أخرى. وصاحب أعلى عرض يأخذ اللاعب.', 'عندما تكتمل الفرق تبدأ الكأس.']],
        ['الكأس', 'يواجه كل فريق بقية الفرق، ويلعب أول فريقين النهائي. تشاهد المباريات مباشرة بأهدافها وتصدياتها، وجدول يتغير مع كل هدف. الفريق الأقوى يفوز غالبًا، لكن ليس دائمًا.'],
        ['كيف تبني فريقًا قويًا؟', 'لا تنفق كل شيء على نجم واحد. الحارس الضعيف أو الدفاع الضعيف يكلفك أهدافًا، فاهتم بكل المراكز. واللاعبون الذين يجمعهم نادٍ أو منتخب يجعلون الفريق كله أقوى، فقد يكون زميلان سابقان جيدان أفضل من اسم واحد أكبر.'],
        ['نصائح للمزاد', 'راقب ما بقي من المال مع الآخرين والمراكز التي يحتاجونها. إذا كان لدى خصومك حراس، فقد يكون الحارس الجيد التالي رخيصًا. وإذا كان صديقك يريد لاعبًا بشدة يمكنك رفع السعر، لكن انتبه: قد تدفع ثمنه أنت.'],
        ['وحدك أو مع أصدقائك', 'العب ضد الكمبيوتر بثلاثة مستويات، أو افتح غرفة لما يصل إلى 8 أشخاص، كل واحد على هاتفه. يضم الفريق 5 أو 7 أو 11 لاعبًا، والمجموعات الكبيرة تلعب بفرق أصغر. مجانًا وبلا تحميل وبلا حساب.']
      ]
    }
  },
  {
    slug: 'el-ultimo', was: 'link-up',
    en: {
      name: 'El Último', title: 'El Último: Free Football Card Game Online, Like UNO',
      desc: 'A free football card game for 2 to 8 players. Every card must connect to the last one: players, clubs, countries, coaches and trophies. Play online with friends or against the computer.',
      h1: 'El Último: the football card game', play: 'Play El Último now',
      intro: 'El Último plays a little like UNO, but with football knowledge instead of colours and numbers. Every card you drop must have a real connection to the card on the table. The first player with an empty hand wins. The game used to be called Link-Up.',
      parts: [
        ['How to play', ['Each player gets 5, 7 or 10 cards: footballers, coaches, clubs, countries, leagues and trophies.', 'On your turn, play a card that connects to the last one.', 'No card fits? Take one from the deck. If it connects, you can play it straight away.', 'With one card left, press “Last card!” before someone catches you, or you draw 2.', 'Your last card can’t be a special card.']],
        ['What counts as a connection?', 'Messi connects to Barcelona, because he played there. Barcelona connects to “Champions League winner”, because the club has won it. That connects to Real Madrid, which connects to Carlo Ancelotti, who coached there. Two people also connect when they share a club, even one without its own card, such as Harry Kane and Antonio Conte through Tottenham.'],
        ['Special cards', ['Red card: the next player misses a turn.', 'Substitution: the direction changes.', 'Penalty: the next player draws 2, unless they answer with their own.', 'Transfer: swap your whole hand with another player.', 'Wild card: connects to anything.']],
        ['Tips to win', 'Keep your league and trophy cards for later, because they connect to many others. Play a footballer with only one big club early, while his club is on the table. And save one normal card for the end, since you can’t finish with a special one.'],
        ['Play alone or with friends', 'Start in one tap against the computer, or open a room and send your friends the link. Up to 8 people can play, each on their own phone. It’s free, with no download and no account.']
      ]
    },
    ar: {
      name: 'الأولتيمو', title: 'الأولتيمو: لعبة بطاقات كرة قدم أونلاين مجانية مثل أونو',
      desc: 'لعبة بطاقات كرة قدم مجانية من لاعبين إلى 8. كل بطاقة يجب أن ترتبط بالأخيرة: لاعبون وأندية ومنتخبات ومدربون وبطولات. العب أونلاين مع أصدقائك أو ضد الكمبيوتر.',
      h1: 'الأولتيمو: لعبة بطاقات كرة القدم', play: 'العب الأولتيمو الآن',
      intro: 'لعبة الأولتيمو تشبه أونو، لكن بمعلومات كرة القدم بدل الألوان والأرقام. كل بطاقة تلعبها يجب أن ترتبط فعلًا بالبطاقة الموجودة على الطاولة. وأول من ينهي بطاقاته يفوز. كان اسم اللعبة سابقًا لينك أب.',
      parts: [
        ['كيف تلعب؟', ['يحصل كل لاعب على 5 أو 7 أو 10 بطاقات: لاعبون ومدربون وأندية ومنتخبات ودوريات وبطولات.', 'في دورك، العب بطاقة ترتبط بالأخيرة.', 'لا تملك بطاقة مناسبة؟ اسحب من الرزمة، وإذا ارتبطت يمكنك لعبها فورًا.', 'عندما تبقى لك بطاقة واحدة، اضغط «آخر بطاقة!» قبل أن يكشفك أحد، وإلا تسحب بطاقتين.', 'لا يمكن أن تكون بطاقتك الأخيرة بطاقة خاصة.']],
        ['ما الذي يُعدّ ارتباطًا؟', 'يرتبط ميسي ببرشلونة لأنه لعب له. ويرتبط برشلونة ببطاقة «بطل دوري أبطال أوروبا» لأنه فاز بها. وهذه ترتبط بريال مدريد، الذي يرتبط بكارلو أنشيلوتي لأنه درّبه. ويرتبط شخصان أيضًا إذا جمعهما نادٍ واحد، حتى لو لم تكن له بطاقة، مثل هاري كين وأنطونيو كونتي عبر توتنهام.'],
        ['البطاقات الخاصة', ['بطاقة حمراء: اللاعب التالي يخسر دوره.', 'تبديل: يتغير اتجاه اللعب.', 'ركلة جزاء: اللاعب التالي يسحب بطاقتين، إلا إذا ردّ ببطاقة مثلها.', 'انتقال: بدّل كل بطاقاتك مع لاعب آخر.', 'بطاقة حرة: ترتبط بأي بطاقة.']],
        ['نصائح للفوز', 'احتفظ ببطاقات الدوريات والبطولات لوقت لاحق لأنها ترتبط ببطاقات كثيرة. والعب مبكرًا اللاعب الذي لعب لنادٍ كبير واحد فقط ما دام ناديه على الطاولة. واترك بطاقة عادية للنهاية، فلا يمكنك الفوز ببطاقة خاصة.'],
        ['وحدك أو مع أصدقائك', 'ابدأ بضغطة واحدة ضد الكمبيوتر، أو افتح غرفة وأرسل الرابط لأصدقائك. يمكن أن يلعب حتى 8 أشخاص، كل واحد على هاتفه. مجانًا وبلا تحميل وبلا حساب.']
      ]
    }
  },
  {
    slug: 'mind-reader',
    en: {
      name: 'Mind Reader', title: 'Football Mind Reader: Think of a Player, It Guesses Who',
      desc: 'Think of any footballer and answer a few questions. The Professor knows more than 17,000 players and tries to guess yours, like Akinator for football. Free, no sign-up.',
      h1: 'Mind Reader: can it guess your footballer?', play: 'Challenge the Professor',
      intro: 'Think of any footballer, famous or forgotten. The Professor asks you simple questions, one by one, then says the name. If you like Akinator, this is the same idea made only for football.',
      parts: [
        ['How to play', ['Think of a footballer and keep the name to yourself.', 'Answer each question honestly: yes, no, probably, or I don’t know.', 'Tapped the wrong answer? Undo it.', 'The Professor gets 3 guesses. If he misses all of them, you win.']],
        ['What does he ask about?', 'Clubs, countries, positions, trophies, World Cups and height. Sometimes he asks about teammates, such as whether your footballer played with Lionel Messi at a club.'],
        ['How to beat him', 'He knows more than 17,000 footballers, so superstars are easy for him. Try a player from a smaller national team, a reserve goalkeeper, or someone who stayed at one club all his career. One wrong answer usually doesn’t fool him, and at the end he shows you which answers didn’t match his facts.'],
        ['Who can play?', 'You can play alone, or pass one phone around and choose a footballer together. After your first game online, it also works without internet. It’s free and needs no account.']
      ]
    },
    ar: {
      name: 'قارئ الأفكار', title: 'قارئ الأفكار: فكّر في لاعب كرة قدم وسيعرفه',
      desc: 'فكّر في أي لاعب كرة قدم وأجب عن بضعة أسئلة. البروفيسور يعرف أكثر من 17 ألف لاعب ويحاول معرفة لاعبك، مثل المارد الأزرق لكن لكرة القدم. مجانًا وبلا تسجيل.',
      h1: 'قارئ الأفكار: هل يعرف لاعبك؟', play: 'تحدَّ البروفيسور',
      intro: 'فكّر في أي لاعب كرة قدم، مشهورًا كان أو منسيًا. يسألك البروفيسور أسئلة بسيطة واحدًا بعد الآخر، ثم يقول الاسم. إذا كنت تحب لعبة المارد الأزرق (أكيناتور)، فهذه الفكرة نفسها لكن لكرة القدم فقط.',
      parts: [
        ['كيف تلعب؟', ['فكّر في لاعب واحتفظ باسمه لنفسك.', 'أجب بصدق عن كل سؤال: نعم أو لا أو ربما أو لا أعرف.', 'ضغطت إجابة خاطئة؟ يمكنك التراجع.', 'لدى البروفيسور 3 تخمينات. إذا أخطأ فيها كلها تفوز أنت.']],
        ['عمّ يسأل؟', 'عن الأندية والمنتخبات والمراكز والبطولات وكأس العالم والطول. وأحيانًا يسأل عن الزملاء، مثل: هل لعب مع ليونيل ميسي في نادٍ؟'],
        ['كيف تهزمه؟', 'يعرف أكثر من 17 ألف لاعب، لذلك النجوم الكبار سهلون عليه. جرّب لاعبًا من منتخب أصغر، أو حارسًا احتياطيًا، أو لاعبًا قضى مسيرته كلها في نادٍ واحد. إجابة خاطئة واحدة لا تخدعه عادة، وفي النهاية يريك الإجابات التي لم تطابق معلوماته.'],
        ['من يمكنه اللعب؟', 'العب وحدك، أو مرّروا هاتفًا واحدًا واختاروا اللاعب معًا. وبعد أول لعبة مع الإنترنت، تعمل أيضًا بدون إنترنت. مجانًا وبلا حساب.']
      ]
    }
  },
  {
    slug: 'football-impostor',
    en: {
      name: 'Football Impostor', title: 'Football Impostor Game: Play Online With Friends, Free',
      desc: 'Everyone sees the same footballer except one: the impostor. Give short clues, spot the bluff and vote. Free online football impostor (imposter) game for 3 to 8 friends.',
      h1: 'Football Impostor: find who is bluffing', play: 'Play Football Impostor',
      intro: 'Everyone in the room sees the name of the same footballer, except one person. That person is the impostor, and has to pretend. Listen to the clues, then vote for the one who doesn’t know.',
      parts: [
        ['How to play', ['Open a room and share the link or QR code. You need 3 to 8 players, each on their own phone.', 'Everyone secretly sees the footballer, except the impostor.', 'Take turns giving one short clue about him.', 'When the clue rounds end, everyone votes.', 'A caught impostor gets a last chance: name the footballer and they still win.']],
        ['How to give a good clue', 'If your clue is too clear, the impostor learns who it is. If it’s too vague, your friends suspect you. For a legend like Zidane, “bald” gives everything away, while “headers” only makes sense to those who know the name.'],
        ['How to survive as the impostor', 'Listen to the first clues and repeat the idea in other words. Words such as “fast” or “a leader” fit many players. While you bluff, keep working out who it is, because a correct guess at the end wins you the match even if you’re caught.'],
        ['Same room or far away', 'It works on a sofa with everyone’s phones, or on a call with friends in other cities, because the clues are typed in the game. Choose easy, normal or hard to decide how famous the footballers are.']
      ]
    },
    ar: {
      name: 'الدخيل الكروي', title: 'الدخيل الكروي: لعبة الدخيل في كرة القدم أونلاين',
      desc: 'الجميع يرى اللاعب نفسه إلا واحدًا: الدخيل. أعطوا تلميحات قصيرة، اكشفوا من يخادع، ثم صوّتوا. لعبة مجانية أونلاين من 3 إلى 8 أصدقاء.',
      h1: 'الدخيل الكروي: اكشف من يخادع', play: 'العب الدخيل الكروي',
      intro: 'كل من في الغرفة يرى اسم لاعب كرة القدم نفسه، إلا شخصًا واحدًا. هذا الشخص هو الدخيل وعليه أن يتظاهر بأنه يعرف. استمع إلى التلميحات ثم صوّت على من لا يعرف.',
      parts: [
        ['كيف تلعب؟', ['افتح غرفة وشارك الرابط أو رمز QR. تحتاجون من 3 إلى 8 لاعبين، كل واحد على هاتفه.', 'يرى الجميع اسم اللاعب سرًا، إلا الدخيل.', 'يعطي كل واحد في دوره تلميحًا قصيرًا عنه.', 'بعد انتهاء جولات التلميح يصوّت الجميع.', 'إذا كُشف الدخيل فلديه فرصة أخيرة: إن عرف اسم اللاعب يفوز.']],
        ['كيف تعطي تلميحًا جيدًا؟', 'إذا كان تلميحك واضحًا جدًا عرف الدخيل اللاعب، وإذا كان غامضًا جدًا شكّ فيك أصدقاؤك. مع أسطورة مثل زيدان، كلمة «أصلع» تكشف كل شيء، أما «ضربات الرأس» فلا يفهمها إلا من يعرف الاسم.'],
        ['كيف تنجو إذا كنت الدخيل؟', 'استمع إلى التلميحات الأولى وكرّر الفكرة بكلمات أخرى. كلمات مثل «سريع» أو «قائد» تناسب لاعبين كثيرين. وأثناء ذلك حاول معرفة اللاعب، لأن التخمين الصحيح في النهاية يمنحك الفوز حتى لو كُشفت.'],
        ['في الغرفة نفسها أو عن بُعد', 'تصلح اللعبة لجلسة مع الأصدقاء أو لمكالمة مع أصدقاء في مدن أخرى، لأن التلميحات تُكتب داخل اللعبة. واختاروا المستوى سهلًا أو متوسطًا أو صعبًا لتحديد شهرة اللاعبين.']
      ]
    }
  },
  {
    slug: 'mystery-star',
    en: {
      name: 'Mystery Star', title: 'Mystery Star: Guess the Footballer With Yes or No Questions',
      desc: 'Guess the secret footballer with yes or no questions. A free “guess who” football game for two players on one phone, or 2 to 8 friends online.',
      h1: 'Mystery Star: guess the secret footballer', play: 'Play Mystery Star',
      intro: 'It’s the classic “guess who” game, with footballers. Ask yes or no questions, rule players out, and name the secret star before your rival does.',
      parts: [
        ['How to play a duel', ['Each of the two players secretly picks any footballer.', 'On your turn, ask one yes or no question about your rival’s star.', 'Each question can be used only once in the whole duel, by either player.', 'After the answer, guess the star or end your turn.', 'A correct guess wins. A wrong guess loses at once.']],
        ['With 3 to 8 players', 'Online, a bigger group plays together: the game hides one footballer and everyone hunts him. You ask in turn, everybody sees the answers, and a wrong guess puts you out of the match.'],
        ['Which questions are best?', 'Start with questions that cut the list in half, such as the continent, the position, or whether he has won the Champions League. Keep a question about one club for when you already have a name in mind. The game gives the answers from its own data, so nobody can get one wrong.'],
        ['One phone or two', 'Play face to face by passing one phone, or open a room and play online. It’s free, in English and Arabic, with no account.']
      ]
    },
    ar: {
      name: 'النجم الغامض', title: 'النجم الغامض: خمّن لاعب كرة القدم بأسئلة نعم أو لا',
      desc: 'خمّن لاعب كرة القدم السري بأسئلة نعم أو لا. لعبة «من هو اللاعب؟» مجانية لشخصين على هاتف واحد، أو من 2 إلى 8 أصدقاء أونلاين.',
      h1: 'النجم الغامض: خمّن اللاعب السري', play: 'العب النجم الغامض',
      intro: 'إنها لعبة «من هو؟» المعروفة، لكن مع لاعبي كرة القدم. اسأل أسئلة بنعم أو لا، واستبعد اللاعبين، واعرف النجم السري قبل خصمك.',
      parts: [
        ['كيف تلعب مبارزة؟', ['يختار كل من اللاعبين سرًا أي لاعب كرة قدم.', 'في دورك، اسأل سؤالًا واحدًا بنعم أو لا عن نجم خصمك.', 'كل سؤال يُستخدم مرة واحدة فقط طوال المبارزة، من أي لاعب.', 'بعد الإجابة، خمّن النجم أو أنهِ دورك.', 'التخمين الصحيح يفوز، والخاطئ يخسر فورًا.']],
        ['من 3 إلى 8 لاعبين', 'أونلاين، تلعب المجموعة الأكبر معًا: تخفي اللعبة لاعبًا واحدًا ويبحث عنه الجميع. تسألون بالتناوب، ويرى الجميع الإجابات، والتخمين الخاطئ يخرجك من المباراة.'],
        ['ما أفضل الأسئلة؟', 'ابدأ بأسئلة تقسم القائمة إلى نصفين، مثل القارة أو المركز أو هل فاز بدوري أبطال أوروبا. واحتفظ بالسؤال عن نادٍ محدد حتى يكون في ذهنك اسم. اللعبة تعطي الإجابات من بياناتها، فلا يخطئ أحد في الإجابة.'],
        ['هاتف واحد أو أكثر', 'العبا وجهًا لوجه بتمرير هاتف واحد، أو افتحا غرفة والعبا أونلاين. مجانًا وبلا حساب، بالعربية والإنجليزية.']
      ]
    }
  },
  {
    slug: 'career-path',
    en: {
      name: 'Career Path', title: 'Career Path: Guess the Footballer From Their Clubs',
      desc: 'Clubs appear one by one, from first to last. Be the first to name the footballer. Free online career path quiz for 2 to 8 friends, with a daily version to play alone.',
      h1: 'Career Path: guess the footballer from their clubs', play: 'Play Career Path',
      intro: 'You see a footballer’s first club, then the next, then the next. How many do you need before you know the name? Everyone in the room is racing you.',
      parts: [
        ['How to play', ['Open a room for 2 to 8 players and share the link.', 'A footballer’s clubs appear one by one, in order.', 'Type the name as soon as you know it. The game suggests spellings, so you don’t lose on a typo.', 'The first correct answer scores.', 'A wrong guess makes you wait for the next club.']],
        ['When should you guess?', 'The first clubs are often small ones, so a brave early guess can beat everybody. But a wrong answer locks you out just when the next clue may give it away. If two names fit, wait for one more club.'],
        ['Look for the turning points', 'Watch for unusual moves: a loan, a return to an old club, or a jump from a small team straight to a giant. Those are easier to remember than the big clubs that hundreds of footballers have in common.'],
        ['Playing alone?', 'Tap Play now to race computer players at three levels. Or try Daily Career on the home page. It’s one footballer a day, the same for everyone, and each miss shows one more club.']
      ]
    },
    ar: {
      name: 'مسيرة نجم', title: 'مسيرة نجم: اعرف لاعب كرة القدم من أنديته',
      desc: 'تظهر الأندية واحدًا تلو الآخر من الأول إلى الأخير. كن أول من يعرف اللاعب. لعبة مجانية أونلاين من 2 إلى 8 أصدقاء، ومعها تحدٍّ يومي للعب وحدك.',
      h1: 'مسيرة نجم: اعرف اللاعب من أنديته', play: 'العب مسيرة نجم',
      intro: 'ترى أول نادٍ لعب له اللاعب، ثم الذي بعده، ثم الذي بعده. كم ناديًا تحتاج لتعرف الاسم؟ كل من في الغرفة يسابقك.',
      parts: [
        ['كيف تلعب؟', ['افتح غرفة من 2 إلى 8 لاعبين وشارك الرابط.', 'تظهر أندية اللاعب واحدًا تلو الآخر بالترتيب.', 'اكتب الاسم فور معرفته. تقترح عليك اللعبة الكتابة الصحيحة حتى لا تخسر بسبب خطأ إملائي.', 'أول إجابة صحيحة تسجّل نقطة.', 'التخمين الخاطئ يجعلك تنتظر النادي التالي.']],
        ['متى تخمّن؟', 'غالبًا ما تكون الأندية الأولى صغيرة، لذلك قد يهزم التخمين المبكر الجميع. لكن الإجابة الخاطئة توقفك في اللحظة التي قد يكشف فيها التلميح التالي كل شيء. إذا كان هناك اسمان مناسبان، فانتظر ناديًا آخر.'],
        ['ابحث عن نقاط التحول', 'انتبه إلى الانتقالات الغريبة: إعارة، أو عودة إلى نادٍ قديم، أو قفزة من فريق صغير إلى نادٍ عملاق. تذكّرها أسهل من الأندية الكبيرة التي يشترك فيها مئات اللاعبين.'],
        ['تلعب وحدك؟', 'اضغط «العب الآن» لتسابق الكمبيوتر بثلاثة مستويات. أو جرّب «مسيرة اليوم» في الصفحة الرئيسية: لاعب واحد كل يوم، هو نفسه للجميع، وكل خطأ يكشف ناديًا آخر.']
      ]
    }
  },
  {
    slug: 'football-quiz',
    en: {
      name: 'Numbers Quiz', title: 'Football Numbers Quiz: Free Trivia Game for 1 to 8 Players',
      desc: 'How many goals? What year? Every answer is a number and the closest guess scores. Free football trivia quiz with over 300 questions, on one phone or online.',
      h1: 'Numbers Quiz: football trivia where close counts', play: 'Play the football quiz',
      intro: 'How many goals? What year? How many finals? Every answer in this football quiz is a number, so you never sit there with nothing to say. The closest guess scores.',
      parts: [
        ['How to play', ['Play alone against the computer, share one phone, or open a room online with up to 8 players.', 'Read the question and type a number before the clock runs out.', 'The closest guess scores 1 goal. An exact answer scores 2.', 'Once a match, play your Captain to double your goals.', 'Choose 5, 7 or 10 rounds.']],
        ['What are the questions about?', 'World Cups, the Champions League, the Euro, Copa América, the Africa Cup of Nations, the big leagues, records and famous players. There are more than 300 questions, and your phone remembers the ones you’ve seen so new ones come first.'],
        ['When to use your Captain', 'Save it for a question where you’re almost sure of the exact number, because an exact answer with the Captain is worth 4 goals. Don’t wait too long, though: an unused Captain is worth nothing.'],
        ['Easy or for experts', 'Pick easy for famous facts, normal for a mix, or hard if your friends think they know everything. It’s free, in English and Arabic, with no account.']
      ]
    },
    ar: {
      name: 'اختبار الأرقام', title: 'اختبار كرة القدم بالأرقام: أسئلة مجانية من 1 إلى 8 لاعبين',
      desc: 'كم هدفًا؟ في أي سنة؟ كل إجابة رقم والأقرب يسجّل. أسئلة كرة قدم مجانية فيها أكثر من 300 سؤال، على هاتف واحد أو أونلاين.',
      h1: 'اختبار الأرقام: أسئلة كرة قدم يفوز فيها الأقرب', play: 'ابدأ أسئلة كرة القدم',
      intro: 'كم هدفًا؟ في أي سنة؟ كم نهائيًا؟ كل إجابة في هذا الاختبار رقم، لذلك لديك دائمًا ما تقوله. والتخمين الأقرب يسجّل.',
      parts: [
        ['كيف تلعب؟', ['العب وحدك ضد الكمبيوتر، أو العبوا على هاتف واحد، أو افتحوا غرفة أونلاين حتى 8 لاعبين.', 'اقرأ السؤال واكتب رقمًا قبل انتهاء الوقت.', 'الأقرب يسجّل هدفًا، والإجابة المضبوطة تساوي هدفين.', 'مرة واحدة في المباراة، استخدم القائد لمضاعفة أهدافك.', 'اختاروا 5 أو 7 أو 10 جولات.']],
        ['عمّ تدور الأسئلة؟', 'كأس العالم ودوري أبطال أوروبا واليورو وكوبا أمريكا وكأس أمم أفريقيا والدوريات الكبرى والأرقام القياسية والنجوم. فيها أكثر من 300 سؤال، ويتذكر هاتفك ما رأيته حتى تظهر الأسئلة الجديدة أولًا.'],
        ['متى تستخدم القائد؟', 'احتفظ به لسؤال تكون شبه متأكد من رقمه، لأن الإجابة المضبوطة مع القائد تساوي 4 أهداف. لكن لا تنتظر طويلًا، فالقائد الذي لم يُستخدم لا يساوي شيئًا.'],
        ['سهل أو للخبراء', 'اختر السهل للمعلومات المشهورة، أو المتوسط لمزيج منها، أو الصعب إذا ظن أصدقاؤك أنهم يعرفون كل شيء. مجانًا وبلا حساب، بالعربية والإنجليزية.']
      ]
    }
  },
  {
    slug: 'daily-football-games',
    en: {
      name: 'Daily football games', title: 'Daily Football Games: Guess Today’s Footballer, Like Wordle',
      desc: 'Two free football puzzles every day. Guess the Daily Star in six tries with colour clues, and name today’s footballer from their clubs. A new pair every day.',
      h1: 'Daily football games: two new footballers every day', play: 'Play today’s games',
      intro: 'Like Wordle, but for football fans. Every day there are two new secret footballers, the same for everyone in the world. Guess them, keep your streak, and send your result to your friends.',
      parts: [
        ['Daily Star', ['You have six guesses to find the secret footballer.', 'Pick any footballer to start. You can choose from more than 17,000.', 'Green means a match, yellow means they share some, and red means nothing in common.', 'The clues cover country, position, clubs, leagues and trophies.']],
        ['Daily Career', ['You see the footballer’s first club.', 'Guess now, or show the next club.', 'Every miss shows one more club. The fewer you need, the better.']],
        ['A good first guess', 'Start with someone who has played for several big clubs in different leagues. One guess then tests many clubs at once, and even the red answers help you rule out a lot of footballers.'],
        ['When do new games arrive?', 'Every day at midnight UTC. Your streak is saved on your phone, and you can share your result without spoiling the answer. It’s free and needs no account.']
      ]
    },
    ar: {
      name: 'ألعاب كرة القدم اليومية', title: 'ألعاب كرة قدم يومية: خمّن لاعب اليوم',
      desc: 'لغزان مجانيان في كرة القدم كل يوم. خمّن نجم اليوم في ست محاولات بتلميحات ملونة، واعرف لاعب اليوم من أنديته. لاعبان جديدان كل يوم.',
      h1: 'ألعاب يومية: لاعبان جديدان كل يوم', play: 'العب ألعاب اليوم',
      intro: 'مثل لعبة ووردل، لكن لعشاق كرة القدم. كل يوم هناك لاعبان سريان جديدان، هما نفسهما للجميع في العالم. اعرفهما وحافظ على سلسلتك وأرسل نتيجتك لأصدقائك.',
      parts: [
        ['نجم اليوم', ['لديك ستة تخمينات لمعرفة اللاعب السري.', 'ابدأ بأي لاعب، ويمكنك الاختيار من أكثر من 17 ألف لاعب.', 'الأخضر يعني تطابقًا، والأصفر تشابهًا جزئيًا، والأحمر لا شيء مشترك.', 'التلميحات عن البلد والمركز والأندية والدوريات والبطولات.']],
        ['مسيرة اليوم', ['ترى أول نادٍ لعب له اللاعب.', 'خمّن الآن أو اكشف النادي التالي.', 'كل خطأ يكشف ناديًا آخر. وكلما احتجت إلى أندية أقل كان أفضل.']],
        ['تخمين أول جيد', 'ابدأ بلاعب لعب لعدة أندية كبيرة في دوريات مختلفة. هكذا يختبر تخمين واحد أندية كثيرة، وحتى الإجابات الحمراء تساعدك على استبعاد لاعبين كثيرين.'],
        ['متى تصل الألعاب الجديدة؟', 'كل يوم عند منتصف الليل بتوقيت UTC. تُحفظ سلسلتك على هاتفك، ويمكنك مشاركة نتيجتك دون كشف الإجابة. مجانًا وبلا حساب.']
      ]
    }
  }
];

const UI = {
  en: { site: 'RAKCHA KOURAA', home: '/', root: '', other: 'العربية', free: 'Free · No download · English and Arabic', more: 'More football games', privacy: 'Privacy', all: 'All games',
    privacyDesc: 'What RAKCHA KOURAA keeps when you play, in plain words.', lost: 'Offside!', lostText: 'This page doesn’t exist, or the link was typed wrong. The games are all still here.', lostPlay: 'Go to the games' },
  ar: { site: 'ركشة كورة', home: '/ar', root: '/ar', other: 'English', free: 'مجانًا · بلا تحميل · بالعربية والإنجليزية', more: 'ألعاب كرة قدم أخرى', privacy: 'الخصوصية', all: 'كل الألعاب',
    privacyDesc: 'ما الذي يحفظه موقع ركشة كورة عندما تلعب، بكلمات بسيطة.', lost: 'تسلل!', lostText: 'هذه الصفحة غير موجودة، أو في الرابط خطأ. كل الألعاب ما زالت هنا.', lostPlay: 'اذهب إلى الألعاب' }
};
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pathOf = (slug, lang) => UI[lang].root + '/' + slug;

/* The same look as the games: colours, fonts and top bar. asset(url) gives a file's address with its version, or '' when there is no such file. */
const css = asset => `@font-face{font-family:'Barlow Condensed';font-weight:500 800;font-display:swap;src:url(${asset('/fonts/barlow-condensed-800.woff2')}) format('woff2')}
@font-face{font-family:'Barlow Condensed';font-weight:900;font-display:swap;src:url(${asset('/fonts/barlow-condensed-900.woff2')}) format('woff2')}
@font-face{font-family:'Manrope';font-weight:200 800;font-display:swap;src:url(${asset('/fonts/manrope.woff2')}) format('woff2')}
@font-face{font-family:'Cairo';font-weight:200 1000;font-display:swap;src:url(${asset('/fonts/cairo-arabic.woff2')}) format('woff2');unicode-range:U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC}
*{box-sizing:border-box}html{background:#04110c}
body{margin:0;min-height:100vh;color:#eef6ef;font:500 17px/1.7 Manrope,Cairo,system-ui,sans-serif;background:repeating-linear-gradient(90deg,rgba(255,255,255,.028) 0 76px,transparent 76px 152px),radial-gradient(120% 700px at 50% 0,#0d3325,#071c14 48%,#04110c)}
main,header,footer{max-width:760px;margin:0 auto;padding:0 18px}a{color:#c6ff3a}
header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-top:18px}
.logo{font:italic 900 clamp(2rem,9.6vw,3.2rem)/.86 'Barlow Condensed','Arial Narrow',Impact,sans-serif;color:#eef6ef;text-decoration:none;direction:ltr}.logo span{display:block;color:#c6ff3a}
.pill{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#eef6ef;font-weight:800;font-size:.85rem;text-decoration:none}
h1,h2{font-family:'Barlow Condensed',Cairo,'Arial Narrow',sans-serif;font-weight:900}
h1{font-size:clamp(2rem,7.4vw,3rem);line-height:1.08;margin:26px 0 12px;text-wrap:balance}h2{font-size:1.55rem;line-height:1.2;margin:30px 0 6px;color:#ffd34d}
[lang=ar] h1{font-size:clamp(1.6rem,6vw,2.3rem);line-height:1.4}[lang=ar] h2{font-size:1.25rem;line-height:1.5}
p,ul{margin:0 0 12px}ul{padding-inline-start:22px}li{margin:4px 0}.free{color:#a6c6b6;font-size:.9rem;text-align:center}
.play{display:block;text-align:center;font:800 1.45rem/1.2 'Barlow Condensed',Cairo,sans-serif;letter-spacing:.03em;color:#2a1f00;background:linear-gradient(180deg,#ffe58a,#ffd34d 45%,#f0b21e);box-shadow:0 5px 0 #9c6c00;text-decoration:none;border-radius:16px;padding:18px 20px;margin:20px 0 16px}[lang=ar] .play{letter-spacing:0;font-size:1.2rem}
.shot{display:block;width:min(100%,320px);height:auto;margin:22px auto;border-radius:20px;border:1px solid #2b4236}
.more{display:flex;flex-wrap:wrap;gap:10px;padding:0;list-style:none}.more a{display:block;padding:10px 16px;border:1px solid #2b4236;border-radius:999px;text-decoration:none;color:#eef6ef;background:rgba(255,255,255,.05)}
footer{padding-top:14px;padding-bottom:40px}footer a{display:inline-block;padding:10px 0;margin-inline-end:18px}.lost{text-align:center;padding:8vh 0 2vh}.lost b{font-size:4rem;line-height:1}
a:focus-visible{outline:3px solid #c6ff3a;outline-offset:3px;border-radius:10px}`;

/* One page outside the game: head, top bar, body and footer. otherPath: the same page in the other language. */
function shell({ lang, title, desc, head, otherPath, body }, asset){
  const ui = UI[lang], other = lang === 'ar' ? 'en' : 'ar', counter = asset('/js/counter.js');
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#05130d">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${head}
<link rel="icon" type="image/svg+xml" href="/icons/icon.svg">
<style>${css(asset)}</style>
${counter && `<script defer src="${counter}"></script>`}
</head>
<body>
<header><a class="logo" href="${ui.home}" aria-label="${ui.site}">RAKCHA <span>KOURAA</span></a><a class="pill" href="${otherPath}" lang="${other}"><span aria-hidden="true">🌐</span> ${ui.other}</a></header>
<main>
${body}
</main>
<footer><a href="${ui.home}">${ui.all}</a><a href="${pathOf('privacy', lang)}">${ui.privacy}</a></footer>
</body>
</html>
`;
}

function guidePage(g, lang, origin, asset){
  const x = g[lang], ui = UI[lang], url = origin + pathOf(g.slug, lang);
  const shot = asset(`/guides/${g.slug}-${lang}.webp`);
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: ui.site, item: origin + ui.home }, { '@type': 'ListItem', position: 2, name: x.name, item: url }] };
  const head = `<link rel="canonical" href="${url}">
${languageLinks(origin, l => pathOf(g.slug, l))}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${ui.site}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(x.title)}">
<meta property="og:description" content="${esc(x.desc)}">
<meta property="og:image" content="${origin}/icons/share.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>`;
  const body = `<h1>${esc(x.h1)}</h1>
<p>${esc(x.intro)}</p>
<a class="play" href="${ui.home}?play=${g.slug}" rel="nofollow">${esc(x.play)}</a>
<p class="free">${ui.free}</p>
${shot && `<img class="shot" src="${shot}" width="390" height="780" alt="${esc(x.h1)}">`}
${x.parts.map(([h, text]) => `<h2>${esc(h)}</h2>\n${Array.isArray(text) ? `<ul>${text.map(li => `<li>${esc(li)}</li>`).join('')}</ul>` : `<p>${esc(text)}</p>`}`).join('\n')}
<h2>${ui.more}</h2>
<ul class="more">${GUIDES.filter(o => o !== g).map(o => `<li><a href="${pathOf(o.slug, lang)}">${esc(o[lang].name)}</a></li>`).join('')}</ul>`;
  return shell({ lang, title: x.title, desc: x.desc, head, otherPath: pathOf(g.slug, lang === 'ar' ? 'en' : 'ar'), body }, asset);
}
/* The words are in lib/pages/privacy-<lang>.html. */
function privacyPage(lang, origin, asset){
  const ui = UI[lang];
  return shell({ lang, title: `${ui.privacy} · ${ui.site}`, desc: ui.privacyDesc, otherPath: pathOf('privacy', lang === 'ar' ? 'en' : 'ar'),
    head: `<link rel="canonical" href="${origin}${pathOf('privacy', lang)}">\n${languageLinks(origin, l => pathOf('privacy', l))}`,
    body: fs.readFileSync(path.join(__dirname, 'pages', `privacy-${lang}.html`), 'utf8') }, asset);
}
/* For an address that doesn't exist. */
function lostPage(lang, asset){
  const ui = UI[lang];
  return shell({ lang, title: `${ui.lost} · ${ui.site}`, desc: ui.lostText, head: '<meta name="robots" content="noindex">', otherPath: UI[lang === 'ar' ? 'en' : 'ar'].home,
    body: `<div class="lost"><b aria-hidden="true">🚩</b><h1>${ui.lost}</h1><p>${ui.lostText}</p></div>
<a class="play" href="${ui.home}">${ui.lostPlay}</a>
<h2>${ui.all}</h2>
<ul class="more">${GUIDES.map(o => `<li><a href="${pathOf(o.slug, lang)}">${esc(o[lang].name)}</a></li>`).join('')}</ul>` }, asset);
}
/* The same page in the other language, for search engines. */
function languageLinks(origin, path){
  return [['en', 'en'], ['ar', 'ar'], ['x-default', 'en']].map(([code, l]) => `<link rel="alternate" hreflang="${code}" href="${origin}${path(l)}">`).join('\n');
}

module.exports = { GUIDES, guidePage, privacyPage, lostPage, languageLinks, pathOf, HOME: { en: UI.en.home, ar: UI.ar.home } };
