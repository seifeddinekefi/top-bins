/* TOP BINS — UI strings (English + Arabic) and language helpers. */
(function(){
'use strict';
const STORE_LANG = 'topbins_lang_v1';

const STR = {
  /* ---------- global ---------- */
  'app.title': ['TOP BINS — Football Party Games', 'توب بنز — ألعاب كرة القدم'],
  'g.back': ['Back', 'رجوع'],
  'g.home': ['Home', 'الرئيسية'],
  'g.cancel': ['Cancel', 'إلغاء'],
  'g.you': ['You', 'أنت'],
  'g.host': ['Host', 'المضيف'],
  'g.waiting': ['Waiting…', 'في الانتظار…'],
  'g.or': ['or', 'أو'],
  'g.close': ['Close', 'إغلاق'],
  'g.kitColour': ['Change kit colour', 'تغيير لون الزي'],
  'g.remove': ['Remove', 'إزالة'],

  /* ---------- home ---------- */
  'home.chipMain': ['⭐ Main game', '⭐ اللعبة الرئيسية'],
  'home.chipDuel': ['⚔️ 1 v 1 duel', '⚔️ مبارزة ١ ضد ١'],
  'home.chipSecret': ['🕵️ Guess the secret star', '🕵️ خمّن النجم السري'],
  'home.chipOnline': ['📱 Friends join by QR', '📱 الأصدقاء ينضمون عبر QR'],
  'home.tagline': ['Three football party games for you and your mates.', 'ثلاث ألعاب كرة قدم حماسية لك ولأصدقائك.'],
  'home.subtag': ['The main event is <b>Mystery Star</b> — a head-to-head guessing duel. Or try the <b>Link-Up</b> card game and the classic <b>Top Bins</b> number quiz.', 'اللعبة الرئيسية هي <b>النجم الغامض</b> — مبارزة تخمين وجهاً لوجه. أو جرّب لعبة البطاقات <b>لينك أب</b> واختبار الأرقام الكلاسيكي <b>توب بنز</b>.'],
  'home.mainBadge': ['MAIN GAME', 'اللعبة الرئيسية'],
  'home.msTitle': ['MYSTERY STAR', 'النجم الغامض'],
  'home.msSub': ['Pick a secret footballer. Ask one yes/no question per turn. Guess your rival’s star before they guess yours.', 'اختر نجمًا سريًا، واسأل سؤالًا واحدًا بنعم أو لا في كل دور، ثم خمّن نجم خصمك قبل أن يخمّن نجمك.'],
  'home.msRule': ['One question per turn · once a question is asked, neither player can ask it again', 'سؤال واحد لكل دور · السؤال المطروح لا يمكن لأي لاعب تكراره'],
  'home.msLocal': ['Pass & play', 'لعب على جهاز واحد'],
  'home.msLocalSub': ['2 players · one device', 'لاعبان · جهاز واحد'],
  'home.msOnline': ['Play online', 'العب أونلاين'],
  'home.msOnlineSub': ['2 to 8 players · each on their phone', '2 إلى 8 لاعبين · كل واحد على هاتفه'],
  'home.tbTitle': ['TOP BINS Quiz', 'اختبار توب بنز'],
  'home.tbSub': ['The football number quiz for 2–8 players. Closest guess scores 1 goal, an exact guess is a TOP BINS and scores 2.', 'اختبار الأرقام الكروي من 2 إلى 8 لاعبين. الأقرب يسجّل هدفًا، والتخمين المضبوط «توب بنز» بهدفين.'],
  'home.tbLocal': ['Pass & play', 'لعب بالتناوب'],
  'home.tbOnline': ['Play online', 'العب أونلاين'],
  'home.cdTitle': ['LINK-UP Cards', 'بطاقات لينك أب'],
  'home.cdSub': ['The football card game for 2–8 players. Every card must connect to the last one: a player to his club, a club to its trophies. First to empty their hand wins.', 'لعبة بطاقات كروية من 2 إلى 8 لاعبين. كل بطاقة يجب أن ترتبط بالتي قبلها: لاعب بناديه، ونادٍ بألقابه. أول من ينهي بطاقاته يفوز.'],
  'home.joinTitle': ['Joining a room?', 'لديك رمز غرفة؟'],
  'home.joinSub': ['Enter the code from the host — you’ll play on your own phone against everyone else.', 'أدخل الرمز من المضيف — ستلعب على هاتفك ضد الجميع.'],
  'home.joinName': ['Your name', 'اسمك'],
  'home.joinCode': ['Room code', 'رمز الغرفة'],
  'home.joinBtn': ['Join room', 'انضم للغرفة'],
  'home.howTitle': ['How Mystery Star works', 'كيف تلعب النجم الغامض؟'],
  'home.step1Title': ['Pick secretly', 'اختر سرًا'],
  'home.step1': ['Both players choose a secret star from 64 footballers. Don’t let your rival see!', 'يختار كل لاعب نجمًا سريًا من 64 لاعبًا. لا تدع خصمك يراه!'],
  'home.step2Title': ['Ask one question', 'اسأل سؤالًا واحدًا'],
  'home.step2': ['In your turn ask one yes/no question: position, nationality, club, honours, era and more.', 'في دورك اسأل سؤالًا واحدًا بنعم أو لا: المركز، الجنسية، النادي، الألقاب، الحقبة وغيرها.'],
  'home.step3Title': ['No repeats', 'لا تكرار'],
  'home.step3': ['A question is crossed off for both players once it has been asked — your rival can’t ask it again, and neither can you.', 'السؤال يُشطب للاعبين معًا بمجرد طرحه — لا يستطيع خصمك تكراره ولا أنت.'],
  'home.step4Title': ['Guess to win', 'خمّن لتفوز'],
  'home.step4': ['After the answer, guess your rival’s star or end your turn. Correct guess wins. Wrong guess loses!', 'بعد سماع الإجابة، خمّن نجم خصمك أو أنهِ دورك. التخمين الصحيح يفوز، والخاطئ يخسر فورًا!'],
  'home.hofTitle': ['🏆 Club Legends', '🏆 أساطير النادي'],
  'home.footNote': ['No downloads · local play works offline', 'بدون تحميل · اللعب المحلي يعمل دون إنترنت'],
  'home.needName': ['Enter your name first.', 'أدخل اسمك أولًا.'],
  'home.needCode': ['Enter the room code.', 'أدخل رمز الغرفة.'],
  'home.connecting': ['Connecting…', 'جارٍ الاتصال…'],

  /* ---------- language / sound ---------- */
  'lang.switch': ['العربية', 'English'],
  'lang.aria': ['Switch language', 'تغيير اللغة'],
  'sound.on': ['🔊 Sound on', '🔊 الصوت مفعّل'],
  'sound.off': ['🔇 Sound off', '🔇 الصوت مكتوم'],
  'sound.onAria': ['Sound on — tap to mute', 'الصوت مفعّل — اضغط للكتم'],
  'sound.offAria': ['Sound off — tap to unmute', 'الصوت مكتوم — اضغط للتشغيل'],

  /* ---------- mystery local setup ---------- */
  'ms.setupTitle': ['Mystery Star Duel', 'مبارزة النجم الغامض'],
  'ms.setupLead': ['Enter the two players. Then each of you will secretly pick a star.', 'أدخل اسمي اللاعبين، ثم يختار كلٌّ منكما نجمه السري.'],
  'ms.p1': ['Player 1', 'اللاعب 1'],
  'ms.p2': ['Player 2', 'اللاعب 2'],
  'ms.namePlaceholder': ['Name', 'الاسم'],
  'ms.startBtn': ['Choose secret stars', 'اختيار النجوم السرية'],
  'ms.rulesTitle': ['Rules', 'القواعد'],
  'ms.rule1': ['Each player secretly picks one footballer from the roster.', 'يختار كل لاعب سرًا لاعبًا واحدًا من القائمة.'],
  'ms.rule2': ['On your turn, ask ONE unused yes/no question about your rival’s star.', 'في دورك، اسأل سؤالًا واحدًا غير مستخدم بنعم أو لا عن نجم خصمك.'],
  'ms.rule3': ['Each question can be asked only once in the whole duel — by either player.', 'كل سؤال يُطرح مرة واحدة فقط طوال المبارزة — من أي لاعب.'],
  'ms.rule4': ['After the answer, guess your rival’s star or end your turn. A correct guess wins the duel; a wrong guess loses it immediately.', 'بعد معرفة الإجابة، خمّن نجم خصمك أو أنهِ دورك. التخمين الصحيح يفوز بالمبارزة، والخاطئ يخسرها فورًا.'],

  /* ---------- mystery picker ---------- */
  'ms.secretPick': ['Secret pick', 'الاختيار السري'],
  'ms.pickTitle': ['{name}, pick your secret star', '{name}، اختر نجمك السري'],
  'ms.pickTitleP2': ['{name}, now it’s your turn to pick', '{name}، حان دورك لاختيار نجمك السري'],
  'ms.pickNote': ['Make sure {other} isn’t looking! 👀', 'تأكد أن {other} لا ينظر! 👀'],
  'ms.pickConfirm': ['Lock in {name}', 'تثبيت {name}'],
  'ms.pickHint': ['Tap a footballer to select', 'اضغط على لاعب لاختياره'],
  'ms.pickNeedPick': ['Select a footballer first.', 'اختر لاعبًا أولًا.'],
  'ms.pickSaved': ['Secret saved! Pass the device.', 'تم حفظ السر! مرّر الجهاز.'],
  'ms.pickAllDone': ['Both secrets are in. Let the duel begin!', 'السرّان جاهزان. لتبدأ المبارزة!'],
  'ms.pickGoP2': ['Pass to {name}', 'مرّر الجهاز إلى {name}'],
  'ms.pickBegin': ['Start the duel', 'ابدأ المبارزة'],
  'ms.searchPlayer': ['Search footballer…', 'ابحث عن لاعب…'],
  'ms.posAll': ['All', 'الكل'],
  'ms.noResults': ['No footballers match.', 'لا يوجد لاعب مطابق.'],

  /* ---------- mystery handoff / turn ---------- */
  'ms.handoffKicker': ['Pass the device', 'مرّر الجهاز'],
  'ms.handoffTo': ['Give the device to', 'أعطِ الجهاز إلى'],
  'ms.handoffNote': ['{other}, no peeking! 👀', '{other}، لا تنظر! 👀'],
  'ms.handoffBtn': ['I’m {name} — let’s go', 'أنا {name} — لنبدأ'],
  'ms.turnLabel': ['Turn {n}', 'الدور {n}'],
  'ms.yourTurn': ['{name}’s turn', 'دور {name}'],
  'ms.rivalLabel': ['Rival', 'الخصم'],
  'ms.askTitle': ['Ask one question', 'اسأل سؤالًا واحدًا'],
  'ms.askSub': ['Pick an unused question about {name}’s secret star.', 'اختر سؤالًا غير مستخدم عن نجم {name} السري.'],
  'ms.makeGuess': ['Make a guess 🎯', 'خمّن الآن 🎯'],
  'ms.askedLogTitle': ['Questions asked', 'الأسئلة المطروحة'],
  'ms.noQuestionsYet': ['No questions yet — the first one is yours.', 'لا أسئلة بعد — أول سؤال لك.'],
  'ms.answerYes': ['YES', 'نعم'],
  'ms.answerNo': ['NO', 'لا'],
  'ms.answerTitle': ['The answer is…', 'الإجابة هي…'],
  'ms.answerAbout': ['About {name}’s secret star', 'عن نجم {name} السري'],
  'ms.afterAsk': ['Guess now — or end your turn and pass the device.', 'خمّن الآن — أو أنهِ دورك ومرّر الجهاز.'],
  'ms.endTurn': ['End turn', 'إنهاء الدور'],
  'ms.guessNow': ['Guess the star 🎯', 'خمّن النجم 🎯'],

  /* ---------- mystery guess ---------- */
  'ms.guessKicker': ['Final answer', 'الإجابة النهائية'],
  'ms.guessTitle': ['{name}, who is {other}’s secret star?', '{name}، من هو نجم {other} السري؟'],
  'ms.guessWarn': ['Careful! A wrong guess loses the duel immediately.', 'انتبه! التخمين الخاطئ يخسرك المبارزة فورًا.'],
  'ms.guessConfirm': ['Final answer: {name}', 'إجابتي النهائية: {name}'],
  'ms.guessNeedPick': ['Select a footballer first.', 'اختر لاعبًا أولًا.'],

  /* ---------- mystery game over ---------- */
  'ms.overWin': ['{name} wins!', '{name} يفوز!'],
  'ms.overCorrect': ['Cracked the code! {winner} guessed {star} correctly.', 'فكّ الشفرة! {winner} خمّن {star} بشكل صحيح.'],
  'ms.overWrong': ['{winner} wins! {loser} guessed {guess}, but the secret star was {secret}.', '{winner} يفوز! خمّن {loser} النجم {guess}، لكن النجم السري كان {secret}.'],
  'ms.overLeft': ['{winner} wins — {loser} left the duel.', '{winner} يفوز — {loser} غادر المبارزة.'],
  'ms.overRematch': ['Rematch 🔁', 'إعادة المبارزة 🔁'],
  'ms.overChange': ['Change players', 'تغيير اللاعبين'],
  'ms.secretOf': ['{name}’s secret star', 'نجم {name} السري'],
  'ms.statsQuestions': ['{n} questions asked', '{n} سؤالًا طُرح'],
  'ms.matchNotes': ['Match notes', 'دفتر المباراة'],
  'ms.crackedByGuess': ['Guessed it!', 'خمّنها!'],
  'ms.wasTheSecret': ['Was the secret star', 'كان النجم السري'],
  'ms.waitingOpponent': ['Waiting for {name}…', 'بانتظار {name}…'],
  'ms.youAre': ['You are', 'أنت'],

  /* ---------- quiz setup ---------- */
  'quiz.title': ['Team Sheet', 'قائمة الفرق'],
  'quiz.lead': ['Add <b>2–8 players</b>. Tap a crest to change kit colour.', 'أضف <b>من 2 إلى 8 لاعبين</b>. اضغط على الشعار لتغيير لون الزي.'],
  'quiz.playerPlaceholder': ['Player name', 'اسم اللاعب'],
  'quiz.add': ['Add', 'إضافة'],
  'quiz.full': ['Full', 'ممتلئ'],
  'quiz.matchLength': ['Match length', 'طول المباراة'],
  'quiz.quick': ['Quick', 'سريع'], 'quiz.quickSub': ['5 rounds', '5 جولات'],
  'quiz.classic': ['Classic', 'كلاسيكي'], 'quiz.classicSub': ['7 rounds', '7 جولات'],
  'quiz.marathon': ['Marathon', 'ماراثون'], 'quiz.marathonSub': ['10 rounds', '10 جولات'],
  'quiz.clock': ['Shot clock', 'مؤقّت التسديد'],
  'quiz.clockOn': ['On', 'مفعّل'], 'quiz.clockOnSub': ['20 seconds', '20 ثانية'],
  'quiz.clockRelaxed': ['Relaxed', 'مريح'], 'quiz.clockRelaxedSub': ['45 seconds', '45 ثانية'],
  'quiz.clockOff': ['Off', 'بدون'], 'quiz.clockOffSub': ['no rush', 'بلا استعجال'],
  'quiz.start': ['Start Match ⚽', 'ابدأ المباراة ⚽'],
  'quiz.needTwo': ['Add at least 2 players', 'أضف لاعبين اثنين على الأقل'],
  'quiz.squadFull': ['Squad full — 8 players max.', 'القائمة ممتلئة — 8 لاعبين كحد أقصى.'],
  'quiz.dupName': ['That name’s already on the team sheet.', 'هذا الاسم موجود بالفعل في القائمة.'],
  'quiz.needTwoToast': ['You need at least 2 players to kick off.', 'تحتاج لاعبين اثنين على الأقل للبدء.'],

  /* ---------- quiz flow ---------- */
  'quiz.roundOf': ['Round {n} of {total}', 'الجولة {n} من {total}'],
  'quiz.suddenDeath': ['Extra Time · Sudden Death {n}', 'الوقت الإضافي · الموت المفاجئ {n}'],
  'quiz.suddenDeath1': ['Extra Time · Sudden Death', 'الوقت الإضافي · الموت المفاجئ'],
  'quiz.derby': ['🔥 Derby Day — double goals this round!', '🔥 يوم الديربي — نقاط مضاعفة هذه الجولة!'],
  'quiz.passTo': ['Pass the phone to', 'مرّر الهاتف إلى'],
  'quiz.noPeeking': ['No peeking, everyone else. 👀', 'لا نظر من الباقين. 👀'],
  'quiz.suddenNote': ['Sudden death! A goal here could win it. 👀', 'الموت المفاجئ! هدف هنا قد يحسمها. 👀'],
  'quiz.freshQuestion': ['Fresh question. No peeking, everyone else. 👀', 'سؤال جديد. لا نظر من الباقين. 👀'],
  'quiz.imReady': ['I’m Ready', 'أنا جاهز'],
  'quiz.isGuessing': ['{name} is guessing', '{name} يخمّن'],
  'quiz.yourGuess': ['Your guess · {unit}', 'تخمينك · {unit}'],
  'quiz.captain': ['Captain’s armband', 'شريط القائد'],
  'quiz.captainSub': ['Double your goals this round · once per match', 'ضاعف نقاطك هذه الجولة · مرة واحدة في المباراة'],
  'quiz.captainUsed': ['Already used this match', 'استخدمته بالفعل في هذه المباراة'],
  'quiz.captainOff': ['OFF', 'إيقاف'], 'quiz.captainOn': ['ON', 'تشغيل'], 'quiz.captainUsedTag': ['USED', 'مستخدم'],
  'quiz.lockIn': ['Lock In 🔒', 'تثبيت 🔒'],
  'quiz.timeUpNoShot': ['⏱ Time’s up! No shot taken.', '⏱ انتهى الوقت! لم تقدّم أي تخمين.'],
  'quiz.timeUpShot': ['⏱ Time’s up! Shot fired.', '⏱ انتهى الوقت! تم تثبيت تخمينك.'],
  'quiz.lockedIn': ['Locked in ✓', 'تم التثبيت ✓'],
  'quiz.allIn': ['All guesses are in! 🔒', 'وصلت جميع التخمينات! 🔒'],
  'quiz.revealAnswer': ['Reveal the answer 👀', 'اكشف الإجابة 👀'],
  'quiz.revealWhoWins': ['Reveal — who wins it? 👀', 'اكشف — من يحسمها؟ 👀'],
  'quiz.doubleGoals': ['🔥 Double goals', '🔥 نقاط مضاعفة'],
  'quiz.topBinsTag': ['TOP BINS', 'توب بنز'],
  'quiz.closest': ['Closest', 'الأقرب'],
  'quiz.captainTagWin': ['🎖 Captain ×2', '🎖 القائد ×2'],
  'quiz.captainTagUsed': ['🎖 Captain used', '🎖 القائد مستخدم'],
  'quiz.doubleTag': ['🔥 Double', '🔥 مضاعفة'],
  'quiz.guessedExact': ['Guessed <b>{v}</b> · exact! 🎯', 'خمّن <b>{v}</b> · بالضبط! 🎯'],
  'quiz.guessedOff': ['Guessed <b>{v}</b> · off by {d}', 'خمّن <b>{v}</b> · الفرق {d}'],
  'quiz.noGuessShort': ['No guess', 'لا تخمين'],
  'quiz.pointsUnit': ['goal', 'هدف'],
  'quiz.nextRound': ['Next Round →', 'الجولة التالية ←'],
  'quiz.extraTimeBtn': ['Extra Time ⏱', 'الوقت الإضافي ⏱'],
  'quiz.fullTimeBtn': ['Full Time 🏆', 'نهاية المباراة 🏆'],
  'quiz.fullTime': ['Full Time', 'نهاية المباراة'],
  'quiz.afterET': ['Full Time · after extra time', 'نهاية المباراة · بعد الوقت الإضافي'],
  'quiz.champion': ['Champion', 'البطل'],
  'quiz.finalTable': ['Final Table', 'الترتيب النهائي'],
  'quiz.rematch': ['Rematch 🔁', 'إعادة المباراة 🔁'],
  'quiz.changePlayers': ['Change players', 'تغيير اللاعبين'],
  'quiz.awardSniper': ['Sniper', 'القنّاص'],
  'quiz.awardSniperSub': ['{n} Top Bins exact hits', '{n} إصابات دقيقة في توب بنز'],
  'quiz.awardCaptain': ['Captain Fantastic', 'القائد الخارق'],
  'quiz.awardCaptainSub': ['{n} goals with the armband on', '{n} أهداف بشريط القائد'],
  'quiz.awardWoodwork': ['Woodwork', 'قائم المرمى'],
  'quiz.awardWoodworkSub': ['Closest without winning the round ×{n}', 'الأقرب دون فوز بالجولة ×{n}'],
  'quiz.awardSpray': ['Spray & Pray', 'تسديد عشوائي'],
  'quiz.awardSpraySub': ['Biggest average miss: {n}', 'أكبر متوسط خطأ: {n}'],
  'quiz.tableStats': ['{exact} Top Bins · {shots} · avg miss {avg}', '{exact} توب بنز · {shots} · متوسط الخطأ {avg}'],
  'quiz.shot': ['shot', 'تسديدة'], 'quiz.shots': ['shots', 'تسديدات'],
  'quiz.win': ['win', 'فوز'], 'quiz.wins': ['wins', 'فوز'],
  'quiz.etToast': ['Extra Time! Sudden death — next goal wins.', 'الوقت الإضافي! الموت المفاجئ — الهدف القادم يحسمها.'],
  'quiz.genericWin': ['{name} wins the quiz!', '{name} يفوز بالاختبار!'],
  'quiz.goalsCount': ['{n} goals', '{n} هدف'],
  'quiz.goalsCount1': ['1 goal', 'هدف واحد'],
  'quiz.ftShot': ['shot', 'تسديدة'],

  /* ---------- online ---------- */
  'on.title': ['Online Room', 'غرفة أونلاين'],
  'on.createTitle': ['Create a room', 'إنشاء غرفة'],
  'on.nameLabel': ['Your name', 'اسمك'],
  'on.gameLabel': ['Game', 'اللعبة'],
  'on.gameMystery': ['Mystery Star — 2 to 8 players', 'النجم الغامض — 2 إلى 8 لاعبين'],
  'on.gameQuiz': ['Top Bins Quiz — 2 to 8 players', 'اختبار توب بنز — 2 إلى 8 لاعبين'],
  'on.gameCards': ['Link-Up Cards — 2 to 8 players', 'بطاقات لينك أب — 2 إلى 8 لاعبين'],
  'on.createBtn': ['Create room', 'إنشاء الغرفة'],
  'on.joinTitle': ['Join with a code', 'انضم برمز الغرفة'],
  'on.codeLabel': ['Room code', 'رمز الغرفة'],
  'on.joinBtn': ['Join room', 'انضم للغرفة'],
  'on.wifiHint': ['Everyone plays on their own phone. Be on the same Wi-Fi: one player creates a room, the others scan the QR code or type the room code.', 'كل لاعب يلعب على هاتفه. كونوا على نفس شبكة الواي فاي: لاعب ينشئ غرفة، والباقون يمسحون رمز QR أو يكتبون رمز الغرفة.'],
  'on.connecting': ['Connecting to the server…', 'جارٍ الاتصال بالخادم…'],
  'on.tryAgain': ['Try again', 'حاول مجددًا'],
  'on.roomCode': ['Room code', 'رمز الغرفة'],
  'on.scanQr': ['Scan to join', 'امسح الرمز للانضمام'],
  'on.copyLink': ['Copy link', 'نسخ الرابط'],
  'on.linkCopied': ['Link copied!', 'تم نسخ الرابط!'],
  'on.linkLabel': ['Or type this address in the phone browser', 'أو اكتب هذا العنوان في متصفح الهاتف'],
  'on.players': ['Players', 'اللاعبون'],
  'on.needMore': ['Waiting for players… need at least {n}.', 'بانتظار لاعبين… نحتاج {n} على الأقل.'],
  'on.startDuel': ['Start the duel ⚔️', 'ابدأ المبارزة ⚔️'],
  'on.startQuiz': ['Start the match ⚽', 'ابدأ المباراة ⚽'],
  'on.waitingHost': ['Waiting for the host to start…', 'بانتظار المضيف ليبدأ…'],
  'on.leave': ['Leave room', 'مغادرة الغرفة'],
  'on.host': ['HOST', 'المضيف'],
  'on.you': ['YOU', 'أنت'],
  'on.settings': ['Match settings', 'إعدادات المباراة'],
  'on.shareHintDuel': ['Show this QR to your opponent — they scan it with their phone camera.', 'أظهر رمز QR لخصمك — يمسحه بكاميرا هاتفه.'],
  'on.shareHintQuiz': ['Show this QR to your friends — they scan it with their phone camera.', 'أظهر رمز QR لأصدقائك — يمسحونه بكاميرا هواتفهم.'],
  'on.rematch': ['Rematch 🔁', 'إعادة المباراة 🔁'],
  'on.rematchWaiting': ['Waiting for the host to start a rematch…', 'بانتظار المضيف لبدء إعادة المباراة…'],
  'on.hostOnlyRematch': ['Only the host can start a rematch.', 'المضيف فقط يمكنه بدء إعادة المباراة.'],
  'on.badName': ['Enter your name.', 'أدخل اسمك.'],
  'on.pleaseWait': ['Please wait…', 'يرجى الانتظار…'],
  'on.errRoomNotFound': ['Room not found. Check the code.', 'لم يتم العثور على الغرفة. تحقق من الرمز.'],
  'on.errRoomFull': ['This room is full.', 'هذه الغرفة ممتلئة.'],
  'on.errStarted': ['That room’s match has already started.', 'المباراة في هذه الغرفة بدأت بالفعل.'],
  'on.errGeneric': ['Something went wrong. Try again.', 'حدث خطأ ما. حاول مجددًا.'],
  'on.roomClosed': ['The room was closed.', 'تم إغلاق الغرفة.'],
  'on.disconnected': ['Connection lost. Check your internet and try again.', 'انقطع الاتصال. تحقق من الإنترنت وحاول مجددًا.'],
  'on.netHint': ['Everyone plays on their own phone, from anywhere: one player creates a room, the others open the link, scan the QR code or type the room code.', 'كل لاعب يلعب على هاتفه من أي مكان: لاعب ينشئ غرفة، والباقون يفتحون الرابط أو يمسحون رمز QR أو يكتبون رمز الغرفة.'],
  'on.reconnecting': ['Reconnecting…', 'جارٍ إعادة الاتصال…'],
  'on.reconnectingSub': ['Your seat is saved. Hang on a moment.', 'مكانك محفوظ. انتظر لحظة.'],
  'on.seatGone': ['That room has closed or your seat has expired.', 'أُغلقت الغرفة أو انتهت صلاحية مكانك.'],
  'on.replaced': ['You opened this room in another tab.', 'فتحت هذه الغرفة في نافذة أخرى.'],
  'on.playerAway': ['{name} lost connection', 'انقطع اتصال {name}'],
  'on.playerBack': ['{name} is back', 'عاد {name}'],
  'on.waitingBack': ['{name} lost connection. We’re holding their seat for up to a minute.', 'انقطع اتصال {name}. سنحتفظ بمكانه لمدة تصل إلى دقيقة.'],
  'on.away': ['Away', 'غير متصل'],
  'on.nextGame': ['Next game', 'اللعبة التالية'],
  'on.scoreboard': ['Tonight’s scoreboard', 'ترتيب الليلة'],
  'on.nextMatch': ['Back to the room ▶', 'العودة إلى الغرفة ▶'],
  'on.nextMatchWaiting': ['Waiting for the host to open the next match…', 'بانتظار المضيف لفتح المباراة التالية…'],
  'on.startHunt': ['Start the hunt 🔎', 'ابدأ البحث 🔎'],
  'on.duelNote': ['2 players: a duel. Each of you hides a star. With 3 or more, everyone hunts the same hidden star.', 'لاعبان: مبارزة، وكل منكما يخفي نجمًا. مع 3 لاعبين أو أكثر، يبحث الجميع عن النجم الخفي نفسه.'],
  'on.huntNote': ['Everyone hunts one hidden star. Take turns asking, and everybody hears the answers. A wrong guess knocks you out.', 'الجميع يبحث عن نجم خفي واحد. اسألوا بالتناوب والكل يسمع الإجابات. التخمين الخاطئ يخرجك من الجولة.'],
  'oh.begin': ['The star is hidden. {name} starts!', 'النجم مخفي. {name} يبدأ!'],
  'oh.askSub': ['About the hidden star. Everyone sees the answer, and each question can be asked once.', 'عن النجم الخفي. الجميع يرى الإجابة، وكل سؤال يُطرح مرة واحدة.'],
  'oh.guessTitle': ['Who is the hidden star?', 'من هو النجم الخفي؟'],
  'oh.guessWarn': ['Careful! A wrong guess knocks you out.', 'انتبه! التخمين الخاطئ يخرجك من الجولة.'],
  'oh.missToast': ['{name} guessed {guess}. Wrong, and out!', '{name} خمّن {guess}. خطأ، وخرج من الجولة!'],
  'oh.guessedBy': ['Wrong guess · {name}', 'تخمين خاطئ · {name}'],
  'oh.timeUp': ['Time’s up. Your turn passed.', 'انتهى الوقت. انتقل دورك.'],
  'oh.youAreOut': ['You’re out of this one. Watch how it ends!', 'خرجت من هذه الجولة. تابع كيف تنتهي!'],
  'oh.clues': ['Clues so far', 'الأدلة حتى الآن'],
  'oh.starWas': ['The hidden star', 'النجم الخفي'],
  'oh.wins': ['🏆 {name} wins the hunt!', '🏆 {name} يفوز بالبحث!'],
  'oh.youWin': ['🏆 You win the hunt!', '🏆 أنت تفوز بالبحث!'],
  'oh.overCorrect': ['{name} found the star: {star}.', '{name} اكتشف النجم: {star}.'],
  'oh.overLast': ['{name} is the last one standing. The star was {star}.', '{name} آخر من بقي. النجم كان {star}.'],
  'oh.overLeft': ['{name} wins because everyone else left. The star was {star}.', '{name} يفوز لأن الجميع غادروا. النجم كان {star}.'],
  'cd.note': ['Play a card that connects to the last one. Can’t? Draw one. 🟥 skips the next player, 🔄 changes direction, 🃏 connects to anything.', 'العب بطاقة ترتبط بالأخيرة. لا تملك واحدة؟ اسحب بطاقة. 🟥 تتخطى اللاعب التالي، 🔄 تعكس الاتجاه، 🃏 ترتبط بأي بطاقة.'],
  'cd.handSize': ['Cards each', 'عدد البطاقات لكل لاعب'],
  'cd.hints': ['Hints', 'التلميحات'],
  'cd.hintsOn': ['Hints on', 'التلميحات مفعّلة'],
  'cd.hintsOnSub': ['Cards that fit light up', 'البطاقات المناسبة تضيء'],
  'cd.hintsOff': ['Hints off', 'بدون تلميحات'],
  'cd.hintsOffSub': ['Wrong card: draw 1, lose your turn', 'بطاقة خاطئة: اسحب واحدة واخسر دورك'],
  'cd.optSummary': ['{n} cards each', '{n} بطاقات لكل لاعب'],
  'cd.connectTo': ['Connect to', 'اربط مع'],
  'cd.firstCard': ['The first card is on the table.', 'البطاقة الأولى على الطاولة.'],
  'cd.pick': ['Pick a card', 'اختر بطاقة'],
  'cd.play': ['Play {card}', 'العب {card}'],
  'cd.draw': ['Draw a card', 'اسحب بطاقة'],
  'cd.pass': ['End turn', 'إنهاء الدور'],
  'cd.played': ['{name} played {card}.', '{name} لعب {card}.'],
  'cd.drew': ['{name}: drew a card.', '{name}: سحب بطاقة.'],
  'cd.passed': ['{name}: no card to play.', '{name}: لا بطاقة للعب.'],
  'cd.timeUp': ['{name}: out of time.', '{name}: انتهى الوقت.'],
  'cd.wrong': ['{name}: {card} doesn’t connect to {top}. One extra card!', '{name}: {card} لا ترتبط مع {top}. بطاقة إضافية!'],
  'cd.skipped': ['Skipped: {name}.', 'تم تخطي: {name}.'],
  'cd.reversed': ['Direction changed.', 'تغيّر الاتجاه.'],
  'cd.lastCard': ['{name} has one card left!', 'بقيت بطاقة واحدة مع {name}!'],
  'cd.lastCardYou': ['One card left!', 'بقيت لك بطاقة واحدة!'],
  'cd.ending': ['{n} turns left, then the fewest cards wins.', 'الأدوار المتبقية: {n}، ثم يفوز صاحب أقل عدد من البطاقات.'],
  'cd.endingNow': ['Level! The next player to lead on fewest cards wins.', 'تعادل! أول من ينفرد بأقل عدد من البطاقات يفوز.'],
  'cd.youLeft': ['You were away too long. You can join the next match.', 'غبت طويلًا. يمكنك اللعب في المباراة القادمة.'],
  'cd.wins': ['🏆 {name} wins!', '🏆 {name} يفوز!'],
  'cd.youWin': ['🏆 You win!', '🏆 أنت الفائز!'],
  'cd.overEmpty': ['{name} played every card.', '{name} لعب كل بطاقاته.'],
  'cd.overFewest': ['Turns ran out and {name} had the fewest cards.', 'انتهت الأدوار وكان {name} صاحب أقل عدد من البطاقات.'],
  'cd.overLeft': ['Everyone else left.', 'غادر جميع اللاعبين الآخرين.'],
  'cd.kind_player': ['Player', 'لاعب'],
  'cd.kind_club': ['Club', 'نادٍ'],
  'cd.kind_nation': ['Country', 'منتخب'],
  'cd.kind_league': ['League', 'دوري'],
  'cd.kind_honour': ['Achievement', 'إنجاز'],
  'cd.kind_red': ['Skip', 'تخطٍّ'],
  'cd.kind_sub': ['Reverse', 'عكس'],
  'cd.kind_wild': ['Wild', 'حرة'],
  'cd.how_same': ['Same card.', 'البطاقة نفسها.'],
  'cd.how_both_club': ['{a} and {b} both played for {x}.', '{a} و{b} لعبا لنادي {x}.'],
  'cd.how_both_nation': ['{a} and {b} share a country: {x}.', '{a} و{b} من البلد نفسه: {x}.'],
  'cd.how_both_played': ['{a} and {b} both played in: {x}.', '{a} و{b} لعبا في: {x}.'],
  'cd.how_both_league': ['{a} and {b} share a league: {x}.', '{a} و{b} في الدوري نفسه: {x}.'],
  'cd.how_player_club': ['{a} played for {b}.', '{a} لعب لنادي {b}.'],
  'cd.how_player_nation': ['{a} is from {b}.', '{a} من {b}.'],
  'cd.how_player_league': ['{a} played in: {b}.', '{a} لعب في: {b}.'],
  'cd.how_player_honour': ['On the honours list of {a}: {b}.', 'من إنجازات {a}: {b}.'],
  'cd.how_club_nation': ['{a} is a club from {b}.', '{a} نادٍ من {b}.'],
  'cd.how_club_league': ['{a} plays in: {b}.', '{a} يلعب في: {b}.'],
  'cd.how_club_honour': ['On the honours list of {a}: {b}.', 'من إنجازات {a}: {b}.'],
  'cd.how_nation_league': ['{b} is the league of {a}.', '{b} هو دوري {a}.'],
  'cd.how_nation_honour': ['On the honours list of {a}: {b}.', 'من إنجازات {a}: {b}.'],
  'on.goHome': ['Back to home', 'العودة للرئيسية'],
  'on.roomChip': ['ROOM {code}', 'غرفة {code}'],
  'on.shareLink': ['Invite more players — share this link:', 'ادعُ المزيد من اللاعبين — شارك هذا الرابط:'],
  'on.optionsSummary': ['{rounds} rounds · {clock}', '{rounds} جولات · {clock}'],
  'on.noClock': ['No shot clock', 'بدون مؤقّت تسديد'],
  'on.seconds': ['{n}s', '{n} ثانية'],
  'on.leaveConfirm': ['Leave the room? A match is in progress — you might lose it.', 'مغادرة الغرفة؟ هناك مباراة جارية — قد تخسرها.'],

  /* online mystery */
  'om.pickTitle': ['{name}, pick your secret star', '{name}، اختر نجمك السري'],
  'om.pickNote': ['Only you can see this screen. {other} can’t see your phone!', 'أنت فقط ترى هذه الشاشة. {other} لا يرى هاتفك!'],
  'om.pickWaiting': ['Secret locked in! Waiting for {name} to pick…', 'تم تثبيت السر! بانتظار {name} ليختار…'],
  'om.pickHint': ['Tap a footballer, then lock in your choice.', 'اضغط على لاعب ثم ثبّت اختيارك.'],
  'om.duelBegin': ['Both stars are set. {name} starts!', 'النجمان جاهزان. {name} يبدأ!'],
  'om.yourTurn': ['Your turn', 'دورك'],
  'om.theirTurn': ['{name}’s turn', 'دور {name}'],
  'om.yourTurnSub': ['Ask one question, then guess or end your turn.', 'اسأل سؤالًا واحدًا، ثم خمّن أو أنهِ دورك.'],
  'om.theirTurnSub': ['Waiting for {name} to ask a question…', 'بانتظار {name} ليطرح سؤالًا…'],
  'om.askTitle': ['Ask one question', 'اسأل سؤالًا واحدًا'],
  'om.askSub': ['About {name}’s secret star. Used questions are locked for both of you.', 'عن نجم {name} السري. الأسئلة المستخدمة مقفلة عليكما.'],
  'om.askedTitle': ['Questions asked', 'الأسئلة المطروحة'],
  'om.noQuestions': ['No questions yet.', 'لا أسئلة بعد.'],
  'om.answerAbout': ['About {name}’s secret star', 'عن نجم {name} السري'],
  'om.secretLabel': ['Secret star of {name}', 'النجم السري لـ {name}'],
  'om.youAsked': ['You', 'أنت'],
  'om.yourAnswer': ['Answer', 'الإجابة'],
  'om.makeGuess': ['Make a guess 🎯', 'خمّن الآن 🎯'],
  'om.endTurn': ['End turn', 'إنهاء الدور'],
  'om.afterAskYou': ['Got it! Guess now — or end your turn.', 'تم! خمّن الآن — أو أنهِ دورك.'],
  'om.afterAskThem': ['Waiting for {name} to guess or end the turn…', 'بانتظار {name} ليخمّن أو ينهي دوره…'],
  'om.waitingGuess': ['{name} is deciding…', '{name} يفكر في تخمينه…'],
  'om.guessTitle': ['Who is {name}’s secret star?', 'من هو نجم {name} السري؟'],
  'om.guessWarn': ['Careful! A wrong guess loses the duel immediately.', 'انتبه! التخمين الخاطئ يخسرك المبارزة فورًا.'],
  'om.guessConfirm': ['Final answer: {name}', 'إجابتي النهائية: {name}'],
  'om.guessBack': ['Back to my turn', 'عودة إلى دوري'],
  'om.guessWait': ['Locking in your answer…', 'جارٍ تثبيت إجابتك…'],
  'om.guessNeedPick': ['Select a footballer first.', 'اختر لاعبًا أولًا.'],
  'om.overWin': ['🏆 {name} wins the duel!', '🏆 {name} يفوز بالمبارزة!'],
  'om.overYouWin': ['🏆 You win the duel!', '🏆 أنت تفوز بالمبارزة!'],
  'om.overCorrect': ['{winner} guessed {star} correctly.', '{winner} خمّن {star} بشكل صحيح.'],
  'om.overWrong': ['{loser} guessed {guess} — but the secret star was {secret}.', 'خمّن {loser} النجم {guess} — لكن النجم السري كان {secret}.'],
  'om.overLeft': ['{winner} wins — {loser} left the duel.', '{winner} يفوز — {loser} غادر المبارزة.'],
  'om.secretOf': ['Secret star', 'النجم السري'],
  'om.revealStars': ['The secret stars', 'النجمان السريان'],
  'om.notes': ['Questions asked', 'الأسئلة المطروحة'],
  'om.opponentLeftToast': ['Your opponent left the room.', 'غادر خصمك الغرفة.'],

  /* online quiz */
  'oq.waitingStart': ['Waiting for the host…', 'بانتظار المضيف…'],
  'oq.roundOf': ['Round {n} of {total}', 'الجولة {n} من {total}'],
  'oq.et': ['Extra Time · Sudden Death', 'الوقت الإضافي · الموت المفاجئ'],
  'oq.derby': ['🔥 Derby Day — double goals!', '🔥 يوم الديربي — نقاط مضاعفة!'],
  'oq.getReady': ['Get ready…', 'استعد…'],
  'oq.yourGuess': ['Your guess · {unit}', 'تخمينك · {unit}'],
  'oq.lockIn': ['Lock In 🔒', 'تثبيت 🔒'],
  'oq.captain': ['Captain’s armband', 'شريط القائد'],
  'oq.captainSub': ['Double your goals this round · once per match', 'ضاعف نقاطك هذه الجولة · مرة واحدة في المباراة'],
  'oq.captainUsed': ['Already used this match', 'استخدمته بالفعل في هذه المباراة'],
  'oq.captainOff': ['OFF', 'إيقاف'], 'oq.captainOn': ['ON', 'تشغيل'], 'oq.captainUsedTag': ['USED', 'مستخدم'],
  'oq.timeUp': ['⏱ Time’s up!', '⏱ انتهى الوقت!'],
  'oq.timeUpNoShot': ['⏱ Time’s up! No guess submitted.', '⏱ انتهى الوقت! لم تقدّم تخمينًا.'],
  'oq.submitted': ['Locked in!', 'تم التثبيت!'],
  'oq.waitingOthers': ['Waiting for the other players…', 'بانتظار بقية اللاعبين…'],
  'oq.progress': ['{n} of {total} locked in', '{n} من {total} ثبّتوا تخمينهم'],
  'oq.reveal': ['Reveal', 'كشف الإجابة'],
  'oq.answerIs': ['The answer is', 'الإجابة هي'],
  'oq.continue': ['Continue →', 'متابعة ←'],
  'oq.waitingReady': ['Waiting for the others to continue…', 'بانتظار الباقين للمتابعة…'],
  'oq.waitingHostNext': ['Waiting for the host to continue…', 'بانتظار المضيف للمتابعة…'],
  'oq.nextRound': ['Next round', 'الجولة التالية'],
  'oq.nextET': ['Extra Time', 'الوقت الإضافي'],
  'oq.nextFinal': ['Full Time', 'نهاية المباراة'],
  'oq.youAsked': ['You', 'أنت'],
  'oq.totalLabel': ['{n} of {total} players locked in', '{n} من {total} لاعبًا ثبّتوا تخمينهم'],
  'oq.youAreChampion': ['🏆 You are the champion!', '🏆 أنت البطل!'],
  'oq.championIs': ['🏆 {name} is the champion!', '🏆 {name} هو البطل!'],
  'oq.finalKicker': ['Full Time', 'نهاية المباراة'],
  'oq.finalKickerET': ['Full Time · after extra time', 'نهاية المباراة · بعد الوقت الإضافي'],
  'oq.rematchHost': ['Rematch 🔁', 'إعادة المباراة 🔁'],
  'oq.liveTable': ['Live table', 'الترتيب المباشر'],
  'oq.championLabel': ['Champion', 'البطل']
};

/* Dictionary of commentary lines & quips lives with the quiz module (LINES / QUIPS). */
let lang = 'en';
const listeners = [];

function loadLang(){
  try { const v = localStorage.getItem(STORE_LANG); if (v === 'ar' || v === 'en') return v; } catch (e) {}
  try { if (navigator.language && navigator.language.toLowerCase().indexOf('ar') === 0) return 'ar'; } catch (e) {}
  return 'en';
}
function getLang(){ return lang; }
function isRTL(){ return lang === 'ar'; }
function setLang(next, silent){
  if (next !== 'ar' && next !== 'en') next = 'en';
  lang = next;
  try { localStorage.setItem(STORE_LANG, lang); } catch (e) {}
  try {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  } catch (e) {}
  applyStaticI18n();
  if (!silent) listeners.forEach(fn => { try { fn(lang); } catch (e) { console.error(e); } });
}
function onLangChange(fn){ listeners.push(fn); }

function t(key, vars){
  const row = STR[key];
  let s;
  if (!row){ console.warn('i18n missing key:', key); return key; }
  s = lang === 'ar' ? row[1] : row[0];
  if (vars){
    s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] == null ? '' : String(vars[k])));
  }
  return s;
}
/* Pick a bilingual field from data objects: {en, ar} */
function L(obj){
  if (!obj) return '';
  return lang === 'ar' ? (obj.ar != null ? obj.ar : obj.en) : obj.en;
}
/* Picks one of many bilingual lines inline */
function pickLine(lines){
  const arr = lang === 'ar' ? (lines.ar || lines.en) : lines.en;
  return arr[Math.floor(Math.random() * arr.length)];
}
function applyStaticI18n(root){
  const scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const row = STR[key];
    if (row) el.innerHTML = lang === 'ar' ? row[1] : row[0];
  });
  scope.querySelectorAll('[data-i18n-ph]').forEach(el => {
    const key = el.getAttribute('data-i18n-ph');
    const row = STR[key];
    if (row) el.setAttribute('placeholder', lang === 'ar' ? row[1] : row[0]);
  });
  scope.querySelectorAll('[data-i18n-aria]').forEach(el => {
    const key = el.getAttribute('data-i18n-aria');
    const row = STR[key];
    if (row) el.setAttribute('aria-label', lang === 'ar' ? row[1] : row[0]);
  });
  if (document.title) document.title = t('app.title');
}

lang = loadLang();
window.TB_I18N = { t, L, pickLine, getLang, setLang, isRTL, onLangChange, applyStaticI18n, loadLang, STR };
})();
