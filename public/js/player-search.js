/* TYPE A NAME — finds any footballer as you type, used wherever a game asks for one.
   The long list (footballers.js) is only downloaded when a game first needs it. Until it arrives, or
   with no signal and no saved copy, the search covers the footballers in mystery-data.js. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./mystery-data.js'));
  else root.TB_SEARCH = factory(root.TB_MYSTERY);
})(typeof self !== 'undefined' ? self : this, function(M){
'use strict';
const MIN_LETTERS = 2, MAX_SHOWN = 8;
const LETTERS = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ß: 'ss', ı: 'i', æ: 'ae', œ: 'oe', ə: 'e',
  أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ئ: 'ي', ؤ: 'و', ة: 'ه', گ: 'ك', ڤ: 'ف', پ: 'ب', چ: 'ج' };

/* Same spelling for everyone: no accents, no Arabic vowel marks, no punctuation. */
function fold(s){
  return String(s).toLowerCase().replace(/[أإآٱىئؤةگڤپچøłđðþßıæœə]/g, c => LETTERS[c]).normalize('NFD')
    .replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, '').replace(/['’‘`ʻ.]/g, '').replace(/[^a-z0-9\u0621-\u064a]+/g, ' ').trim();
}

let index = null, size = 0;
function entries(){
  const all = M.everyone();                                  // most famous first
  if (!index || size !== all.length){
    size = all.length;
    index = all.map(p => ({ id: p.id, names: [fold(p.en), fold(p.ar)].map(n => ({ full: n, words: n.split(' ') })) }));
  }
  return index;
}
/* Is `word` the start of `of`, allowing one wrong, missing, extra or swapped letter? */
function nearly(word, of){
  if (word[0] !== of[0]) return false;
  let i = 1;
  while (i < word.length && word[i] === of[i]) i++;
  if (i >= word.length) return true;
  const rest = word.slice(i);
  return of.startsWith(rest.slice(1), i + 1) || of.startsWith(rest, i + 1) || of.startsWith(rest.slice(1), i)
    || (rest.length > 1 && rest[0] === of[i + 1] && rest[1] === of[i] && of.startsWith(rest.slice(2), i + 2));
}
/* 3 the name starts like this, 2 every word starts a word of the name, 1 the same with a small mistake, 0 no. */
function score(name, q, words, loose){
  if (name.full.startsWith(q)) return 3;
  if (words.every(w => name.words.some(n => n.startsWith(w)))) return 2;
  return loose && words.every(w => name.words.some(n => (w.length > 3 ? nearly(w, n) : n.startsWith(w)))) ? 1 : 0;
}
/* Ids of the best matches. skip: ids to leave out. */
function find(query, skip){
  const q = fold(query);
  if (q.length < MIN_LETTERS) return [];
  const words = q.split(' '), look = loose => {
    const found = [[], [], [], []];
    entries().forEach((e, at) => {
      const s = Math.max(score(e.names[0], q, words, loose), score(e.names[1], q, words, loose));
      if (s && found[s].length < MAX_SHOWN && !(skip && skip.includes(e.id))) found[s].push({ id: e.id, at });
    });
    /* a famous surname beats an unknown first name */
    const good = found[3].concat(found[2]).sort((a, b) => a.at - b.at);
    return good.concat(found[1]).slice(0, MAX_SHOWN).map(x => x.id);
  };
  const exact = look(false);
  return exact.length ? exact : look(true);
}
const ready = query => fold(query).length >= MIN_LETTERS;

/* ---------------- Browser: the long list ---------------- */
let state = M.wide() ? 'ready' : 'none';
const waiting = [];
/* Runs done() once the list is in, or straight away if it already is. */
function load(done){
  if (state === 'ready'){ return; }
  if (done && !waiting.includes(done)) waiting.push(done);
  if (state === 'loading') return;
  state = 'loading';
  const s = document.createElement('script');
  s.src = document.getElementById('footballers-file').href;
  s.onload = () => { state = 'ready'; waiting.splice(0).forEach(f => f()); };
  s.onerror = () => { state = 'none'; s.remove(); setTimeout(() => { if (waiting.length) load(); }, 8000); };
  document.head.appendChild(s);
}
return { find, fold, ready, load, loading: () => state !== 'ready' };
});
