/* MIND READER, the screen: the Professor asks, you answer, he names your footballer. One phone, no server.
   The thinking is in mind-engine.js. */
(function(){
'use strict';
const { t, L, getLang, pickLine } = window.TB_I18N;
const TB = window.TB, M = window.TB_MYSTERY, B = window.TB_MIND;
const { $, esc, toast, loadJSON, saveJSON, pick, Sound, Confetti } = TB;

const STORE_SCORE = 'rakcha_mind_v1';                          // { prof, you, best }
const FILES = ['footballers-file', 'mind-file'];
const LOAD_MS = 120000, THINK_MS = 650, SPIN = 22;                               // how long he thinks, and names shown before a guess
const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

/* step: intro, loading, failed, ask, think, spin, guess, won (he found him), lost (you beat him) */
let step = 'intro', game = null, now = null, path = [], line = '', guessed = null, turn = 0;
let query = '', picked = null, told = null;

const LINES = {
  intro: { en: ['Think of any footballer. I already hear his name…', 'Pick a footballer. Don’t say it out loud!'], ar: ['فكّر في أي لاعب. بدأت أسمع اسمه…', 'اختر لاعباً في سرّك، ولا تنطق اسمه!'] },
  start: { en: ['Let’s warm up the brain.', 'Look into my glasses…', 'Easy one first.'], ar: ['لنسخّن العقل قليلاً.', 'انظر إلى نظارتي…', 'نبدأ بسؤال سهل.'] },
  cold: { en: ['Hmm, so many footballers…', 'Interesting. Go on.', 'You are hiding him well.', 'My scouts are searching.'], ar: ['همم، اللاعبون كثيرون…', 'مثير للاهتمام. أكمل.', 'أنت تخفيه جيداً.', 'كشّافوني يبحثون.'] },
  warm: { en: ['I can see his boots…', 'The fog is lifting.', 'I hear the fans singing his name.', 'Getting warmer!'], ar: ['أرى حذاءه الآن…', 'الضباب ينقشع.', 'أسمع الجماهير تهتف باسمه.', 'أقترب منه!'] },
  hot: { en: ['He is on the tip of my tongue!', 'I can almost see his face!', 'One more and he’s mine.', 'You’re sweating. I’m close!'], ar: ['اسمه على طرف لساني!', 'أكاد أرى وجهه!', 'سؤال آخر ويقع في يدي.', 'أراك متوتراً. لقد اقتربت!'] },
  unsure: { en: ['No idea? I’ll try something else.', 'Fine, keep your secret.'], ar: ['لا تعرف؟ سأجرّب شيئاً آخر.', 'حسناً، احتفظ بسرّك.'] },
  twist: { en: ['Wait… that changes everything!', 'What? I did not expect that!'], ar: ['مهلاً… هذا يغيّر كل شيء!', 'ماذا؟ لم أتوقع هذا!'] },
  again: { en: ['Not him? Give me another moment.', 'Offside! Let me look again.'], ar: ['ليس هو؟ امنحني لحظة أخرى.', 'تسلل! دعني أنظر مجدداً.'] },
  won: { en: ['Too easy. Bring me a harder one!', 'Nobody hides from the Professor!', 'I read you like a team sheet.'], ar: ['سهل جداً. هات لاعباً أصعب!', 'لا أحد يختبئ من البروفيسور!', 'قرأتك مثل تشكيلة الفريق.'] },
  lost: { en: ['Impossible! You beat the Professor!', 'I need a new pair of glasses…'], ar: ['مستحيل! هزمت البروفيسور!', 'أحتاج إلى نظارة جديدة…'] }
};
const MOODS = { intro: 'idle', loading: 'think', failed: 'sad', think: 'think', spin: 'think', guess: 'sure', won: 'proud', lost: 'shock' };

/* ---------------- The Professor ---------------- */
const PROFESSOR = `<svg class="mr-prof" viewBox="0 0 240 232" aria-hidden="true">
  <defs>
    <radialGradient id="mr-lens" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#eafffb"/><stop offset=".55" stop-color="#7df3dd"/><stop offset="1" stop-color="#1f9d8b"/></radialGradient>
    <linearGradient id="mr-coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b4dff"/><stop offset="1" stop-color="#3a1f96"/></linearGradient>
  </defs>
  <g class="mr-waves" fill="none" stroke="#7df3dd" stroke-width="3" stroke-linecap="round">
    <path d="M88 26a38 38 0 0 1 64 0"/><path d="M76 16a54 54 0 0 1 88 0"/><path d="M64 6a70 70 0 0 1 112 0"/>
  </g>
  <path d="M34 232c2-40 34-56 86-56s84 16 86 56z" fill="url(#mr-coat)"/>
  <path d="M96 176l24 30 24-30-24-8z" fill="#fff"/><path d="M114 186l6 8 6-8 4 34-10 12-10-12z" fill="#ffd34d"/>
  <g class="mr-head">
    <g fill="#f3f6ff"><path d="M56 112c-26-6-30-34-12-44-8-20 14-34 28-24 8-18 34-20 48-10 14-10 40-8 48 10 14-10 36 4 28 24 18 10 14 38-12 44z"/><circle cx="50" cy="116" r="17"/><circle cx="190" cy="116" r="17"/></g>
    <path d="M62 104c0-34 26-52 58-52s58 18 58 52v24c0 34-26 56-58 56s-58-22-58-56z" fill="#f2c49b"/>
    <path d="M62 100c4-30 28-46 58-46s54 16 58 46c-18-14-36-20-58-20s-40 6-58 20z" fill="#ffd9b5"/>
    <g class="mr-cap"><path d="M80 62c10-16 70-16 80 0l-6 8c-16-8-52-8-68 0z" fill="#1c2b4a"/><path d="M120 52V38" stroke="#1c2b4a" stroke-width="6"/>
      <g class="mr-ball"><circle cx="120" cy="28" r="15" fill="#fff" stroke="#1c2b4a" stroke-width="2.5"/><path d="M120 20l7.5 5.5-2.9 9h-9.200l-2.900-9z" fill="#1c2b4a"/><path d="M120 20v-6M127.500 25.500l6-2M124.600 34.500l4 5M115.400 34.500l-4 5M112.500 25.500l-6-2" stroke="#1c2b4a" stroke-width="2.200"/></g></g>
    <g class="mr-brows" stroke="#f3f6ff" stroke-width="8" stroke-linecap="round"><path class="mr-brow-l" d="M76 90l26-3"/><path class="mr-brow-r" d="M138 87l26 3"/></g>
    <circle class="mr-lens" cx="91" cy="116" r="23" fill="url(#mr-lens)" stroke="#2b1a08" stroke-width="5"/><circle class="mr-lens" cx="149" cy="116" r="23" fill="url(#mr-lens)" stroke="#2b1a08" stroke-width="5"/>
    <path d="M114 114q6-6 12 0" fill="none" stroke="#2b1a08" stroke-width="5"/>
    <g class="mr-eyes" fill="#10231f"><circle cx="91" cy="117" r="8"/><circle cx="149" cy="117" r="8"/><circle cx="94" cy="114" r="2.600" fill="#fff"/><circle cx="152" cy="114" r="2.600" fill="#fff"/></g>
    <path d="M112 130q8 12 16 0" fill="#e2a67a"/>
    <ellipse class="mr-mouth" cx="120" cy="163" rx="11" ry="4" fill="#7a2331"/>
    <path class="mr-tash" d="M120 145c-10-9-32-6-42 10 14 4 32 4 42-4 10 8 28 8 42 4-10-16-32-19-42-10z" fill="#f3f6ff"/>
  </g>
</svg>`;

/* ---------------- Getting ready ---------------- */
function loadFile(id){
  if (id === 'footballers-file') return new Promise(resolve => { if (M.wide()) resolve(); else window.TB_SEARCH.load(resolve); });
  if (window.TB_MIND_DATA) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = $(id).href;
    s.onload = resolve;
    s.onerror = () => { s.remove(); reject(new Error(id)); };
    document.head.appendChild(s);
  });
}
function start(){
  const mine = ++turn;
  now = null; line = pickLine(LINES.start);
  go('loading');
  if (navigator.onLine === false && !(M.wide() && window.TB_MIND_DATA)) later(1500).then(() => { if (mine === turn && step === 'loading') go('failed'); });
  Promise.race([Promise.all(FILES.map(loadFile)), later(LOAD_MS).then(() => { throw new Error('too slow'); })]).then(() => later(60)).then(() => {
    if (mine !== turn) return;
    const awake = B.awake();
    if (!awake || awake.lang !== getLang()) B.wake(window.TB_MIND_DATA, window.TB_SEARCH, getLang());
    game = B.newGame(); path = []; guessed = null; query = ''; picked = null; told = null;
    think('start', true);
  }).catch(e => { console.warn(e); if (mine === turn) go('failed'); });
}
const later = ms => new Promise(resolve => setTimeout(resolve, ms));

/* ---------------- Playing ---------------- */
function go(to){
  step = to;
  line = LINES[to] ? pickLine(LINES[to]) : line;
  if (TB.screen() === 'screen-mind') render();
}
function think(mood, first){
  const mine = ++turn, before = now;
  go('think');
  later(first || calm() ? 250 : THINK_MS).then(() => {
    if (mine !== turn) return;
    now = B.next(game);
    path[game.answers.length] = now.left;
    if (now.lost) return lost();
    if (now.guess) return spin();
    const last = game.answers.length ? game.answers[game.answers.length - 1][1] : '';
    line = pickLine(LINES[mood || (last === 'unknown' ? 'unsure' : before && now.left > before.left * 3 && now.left > 30 ? 'twist' : now.left > 400 ? 'cold' : now.left > 25 ? 'warm' : 'hot')]);
    step = 'ask';
    render();
  });
}
function reply(value){
  if (step !== 'ask') return;
  Sound.key();
  B.answer(game, now.ask.id, value);
  think();
}
function undo(){
  if (step !== 'ask' || !game.answers.length) return;
  Sound.pop();
  game.answers.pop(); path.length = game.answers.length + 1;
  if (game.lastGuess > game.answers.length) game.lastGuess = game.answers.length;
  think();
}
/* Names fly past, slower and slower, and stop on his guess. */
function spin(){
  const mine = ++turn, everyone = M.everyone(), end = now.guess;
  guessed = end;
  go('spin');
  Sound.riser();
  const el = $('mr-spin'), show = i => {
    if (mine !== turn || step !== 'spin') return;
    if (i >= (calm() ? 1 : SPIN)){ Sound.lock(); go('guess'); return; }
    if (el) el.textContent = nameOf(pick(everyone.slice(0, 600)).id);
    if (i > 6) Sound.tick();
    setTimeout(() => show(i + 1), 45 + Math.pow(i / SPIN, 3) * 330);
  };
  show(0);
}
function verdict(right){
  if (step !== 'guess') return;
  if (!right){
    Sound.timeUp();
    B.reject(game, guessed);
    think('again');
    return;
  }
  const s = score();
  s.prof++; s.best = s.best ? Math.min(s.best, game.answers.length) : game.answers.length;
  saveJSON(STORE_SCORE, s);
  turn++; go('won');
  Sound.win();
  Confetti.burst({ count: 110, x: 0.5, y: 0.3, power: 13, life: 2.5 });
}
function lost(){
  const s = score();
  s.you++;
  saveJSON(STORE_SCORE, s);
  turn++; go('lost');
  Sound.goal(true);
  Confetti.burst({ count: 150, x: 0.5, y: 0.3, power: 14, life: 2.8 });
}
const score = () => Object.assign({ prof: 0, you: 0, best: 0 }, loadJSON(STORE_SCORE, null));
const nameOf = id => { const p = M.findPlayer(id); return p ? M.playerName(p, getLang()) : ''; };

function share(){
  const n = game.answers.length, text = (step === 'won' ? t('mr.shareLost', { name: nameOf(guessed), n }) : t(told ? 'mr.shareWonName' : 'mr.shareWon', { name: told ? nameOf(told) : '' })) + '\n' + location.origin;
  const copy = () => (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(t('dy.copied'))).catch(() => toast(t('dy.noCopy')));
  if (navigator.share) navigator.share({ text }).catch(e => { if (e.name !== 'AbortError') copy(); });
  else copy();
}

/* ---------------- Screen ---------------- */
const fmt = n => Number(n).toLocaleString('en-US');
function meterHTML(){
  if (!now || !['ask', 'think', 'spin', 'guess'].includes(step) || !game) return '';
  const all = M.everyone().length, read = game.answers.length ? Math.max(3, Math.min(99, Math.round(100 * Math.max(1 - Math.log(now.left) / Math.log(all), now.sure)))) : 0;
  return `<div class="mr-meter"><div class="mr-meter-top"><span>${esc(t('mr.read', { n: read }))}</span><span>${esc(t('mr.left', { n: fmt(now.left) }))}</span></div>
    <div class="mr-bar"><i style="width:${read}%"></i></div></div>`;
}
function cardHTML(id){
  const p = M.findPlayer(id), words = [L(M.NATIONS[p.nat]), L(M.POSITIONS[p.pos])].concat(p.born ? t('mr.born', { y: p.born }) : []);
  return `<div class="mr-card"><h2 class="mr-name">${esc(nameOf(id))}</h2><p>${words.map(esc).join(' · ')}</p></div>`;
}
/* How the crowd in his head shrank, answer by answer. */
function storyHTML(){
  const all = Math.log(M.everyone().length);
  return `<details class="gc-how mr-story"><summary>${esc(t('mr.story'))}</summary><ol>${game.answers.map(([id, a], i) => {
    const left = path[i + 1] || path[i] || 1;
    return `<li><span class="mr-q">${esc(L(B.question(id)))}</span><b class="mr-a mr-a-${a}">${esc(t(`mr.${a}`))}</b><i style="width:${Math.max(2, 100 * Math.log(left + 1) / all).toFixed(0)}%"></i><small>${esc(t('mr.left', { n: fmt(left) }))}</small></li>`;
  }).join('')}</ol></details>`;
}
function surprisesHTML(id){
  const list = B.surprises(game, id);
  if (!list.length) return `<p class="ms-note">${esc(t('mr.noSurprise'))}</p>`;
  return `<p class="ms-note">${esc(t('mr.surprise'))}</p><ul class="mr-surprises">${list.map(s => `<li><span>${esc(L(s.question))}</span> <small>${esc(t('mr.saidHave', { said: t(`mr.${s.said}`), have: t(s.truth ? 'mr.yes' : 'mr.no') }))}</small></li>`).join('')}</ul>`;
}
function scoreHTML(){
  const s = score();
  return `<div class="mr-score"><span>${esc(t('mr.prof'))} <b>${s.prof}</b></span><span class="mr-dash">–</span><span><b>${s.you}</b> ${esc(t('mr.you'))}</span></div>`;
}
const button = (act, key, kind, extra) => `<button class="btn ${kind || 'btn-ghost'}" type="button" data-mr="${act}" ${extra || ''}>${esc(t(key))}</button>`;

function bodyHTML(){
  if (step === 'intro') return `${scoreHTML()}<div class="panel mr-panel"><ol class="rule-list"><li>${esc(t('mr.rule1'))}</li><li>${esc(t('mr.rule2'))}</li><li>${esc(t('mr.rule3', { n: B.RULES.MAX_GUESSES }))}</li></ol></div>${button('start', 'mr.start', 'btn-gold btn-xl')}`;
  if (step === 'loading') return `<p class="mr-wait" role="status">${esc(t('mr.loading'))}</p>`;
  if (step === 'failed') return `<div class="panel mr-panel"><p class="ms-note" role="alert">${esc(t('mr.failed'))}</p></div>${button('start', 'dy.retry', 'btn-gold')}`;
  if (step === 'ask' || step === 'think'){
    const off = step === 'think' ? 'disabled' : '', q = now && now.ask;
    return `${meterHTML()}<div class="panel mr-panel mr-ask" aria-live="polite"><p class="kicker">${esc(t('mr.question', { n: game.answers.length + (step === 'ask' ? 1 : 0) || 1 }))}</p>
      <h2 class="mr-text">${step === 'ask' ? esc(L(q)) : '<span class="mr-dots"><i></i><i></i><i></i></span>'}</h2></div>
      <div class="mr-answers">${button('yes', 'mr.yes', 'mr-yes', off)}${button('no', 'mr.no', 'mr-no', off)}
      ${button('probably', 'mr.probably', 'btn-ghost', off)}${button('unlikely', 'mr.unlikely', 'btn-ghost', off)}${button('unknown', 'mr.unknown', 'btn-ghost mr-wide', off)}</div>
      <button class="mr-undo" type="button" data-mr="undo" ${off || (game.answers.length ? '' : 'disabled')}>${esc(t('mr.undo'))}</button>`;
  }
  if (step === 'spin') return `${meterHTML()}<div class="panel mr-panel mr-reveal"><p class="kicker">${esc(t('mr.isee'))}</p><div class="mr-spin" id="mr-spin" aria-hidden="true"></div></div>`;
  if (step === 'guess') return `${meterHTML()}<div class="panel mr-panel mr-reveal mr-pop" role="status"><p class="kicker">${esc(t('mr.isit'))}</p>${cardHTML(guessed)}</div>
      <div class="mr-answers">${button('right', 'mr.right', 'mr-yes')}${button('wrong', 'mr.wrong', 'mr-no')}</div>`;
  if (step === 'won') return `<div class="panel mr-panel mr-reveal" role="status"><p class="kicker">${esc(t('mr.wonIn', { n: game.answers.length }))}</p>${cardHTML(guessed)}${scoreHTML()}</div>
      <div class="mr-answers">${button('start', 'mr.again', 'btn-gold')}${button('share', 'mr.share')}</div>${storyHTML()}<button class="foot-link" type="button" data-report="mind reader">${esc(t('rp.open'))}</button>`;
  const ask = told ? `${cardHTML(told)}${surprisesHTML(told)}` : `<p class="ms-note">${esc(t('mr.who'))}</p>
      <div class="ms-tools"><input id="mr-search" type="search" placeholder="${esc(t('pk.ph'))}" aria-label="${esc(t('ms.searchPlayer'))}" autocomplete="off" spellcheck="false" value="${esc(query)}"></div><div class="ms-roster" id="mr-roster">${rosterHTML()}</div>`;
  return `<div class="panel mr-panel mr-reveal"><p class="kicker">${esc(t('mr.youWin'))}</p>${scoreHTML()}${ask}</div>
      <div class="mr-answers">${button('start', 'mr.again', 'btn-gold')}${button('share', 'mr.share')}</div>${storyHTML()}<button class="foot-link" type="button" data-report="mind reader">${esc(t('rp.open'))}</button>`;
}
const rosterHTML = () => (window.TB_SEARCH.ready(query) ? TB.suggestHTML(query, null, { skip: game.wrong }) : '');
function render(){
  const stage = $('mr-stage');
  if (!stage.firstChild) stage.innerHTML = PROFESSOR;
  const hot = now && now.left <= 25;
  stage.className = `mr-stage mood-${step === 'ask' ? (hot ? 'sure' : 'idle') : MOODS[step]}`;
  $('mr-line').textContent = line;
  $('mr-body').innerHTML = bodyHTML();
}
function open(){
  turn++; step = 'intro'; now = null; game = null; line = pickLine(LINES.intro);
  TB.show('screen-mind');
  render();
}

const ACTS = {
  start(){ if (step === 'loading') return; Sound.unlock(); Sound.whistle('double'); try { window.scrollTo(0, 0); } catch (e) {} start(); },
  undo, share, right: () => verdict(true), wrong: () => verdict(false)
};
$('mr-body').addEventListener('click', e => {
  const b = e.target.closest('[data-mr]'), p = e.target.closest('[data-pid]');
  if (p && step === 'lost'){ Sound.pop(); told = p.dataset.pid; render(); }
  else if (b && !b.disabled) (ACTS[b.dataset.mr] || (() => reply(b.dataset.mr)))();
});
$('mr-body').addEventListener('input', e => { if (e.target.id === 'mr-search'){ query = e.target.value; $('mr-roster').innerHTML = rosterHTML(); } });
$('btn-mr-play').addEventListener('click', () => { Sound.unlock(); Sound.pop(); open(); });
$('btn-mr-back').addEventListener('click', () => { turn++; TB.show('screen-home'); });
window.TB_MIND_SCREEN = { PROFESSOR, rerender(){ if (TB.screen() !== 'screen-mind') return; if (LINES[step]) line = pickLine(LINES[step]); else line = pickLine(LINES[now && now.left <= 25 ? 'hot' : 'cold']); if (step !== 'spin') render(); } };
})();
