/* EL MAESTRO, the rules. A football IQ test played as a match: the order of the challenges, the goals, the shouts and the
   notebook. Pure logic, no screen and no clock. The live challenges are made in maestro-play.js, half-time in maestro-logic.js and
   the IQ itself in maestro-iq.js. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./maestro-iq.js'));
  else root.TB_MAESTRO = factory(root.TB_MAESTRO_IQ);
})(typeof self !== 'undefined' ? self : this, function(IQ){
'use strict';

const RULES = {
  ROW: 2,                              // right answers in a row for a goal, wrong ones in a row to let one in
  BONUS: 2,                            // seconds won for the second half with each right answer at half-time
  SHOUTS: 3,                           // how often a teammate shouts an answer in a match
  TRUTH: { smart: 0.9, guess: 0.5, wrong: 0.1 },         // how often each kind of teammate is right
  /* time to answer. The killer pass has none: play goes on and the moment passes. */
  SECONDS: { track: [9, 9, 9], var: [12, 10, 8], plan: [24, 22, 24], blind: [5, 4.5, 4], shirts: [40, 45, 50], order: [45, 50, 55], table: [50, 55, 60], liars: [45, 50, 55],
    eleven: [20, 20, 20], next: [18, 18, 18], both: [18, 17, 16], law: [20, 18, 18], odd: [16, 15, 14], coach: [22, 20, 18], name: [20, 20, 20] },
  CLUE: 4                              // name him: seconds until the next clue
};
const SKILL = { track: 'eyes', var: 'eyes', blind: 'eyes', plan: 'logic', shirts: 'logic', order: 'logic', table: 'logic', liars: 'logic',
  eleven: 'knowledge', both: 'knowledge', next: 'knowledge', law: 'knowledge', name: 'knowledge', odd: 'knowledge', killer: 'decisions', coach: 'decisions' };
const SKILLS = ['eyes', 'logic', 'knowledge', 'decisions'];
const HALF = 5, SECOND = 9, LAST = 12;                       // where the match stops for half-time, the second half and the last minute
const MINUTES = [6, 15, 24, 33, 42, 45, 45, 45, 45, 56, 68, 80, 90];
const CAN_SHOUT = ['var', 'eleven', 'both', 'next', 'law', 'name', 'odd', 'coach'];

/* ---------------- Small tools. r is a random function, so tests can repeat a match. ---------------- */
const between = (r, a, b) => a + r() * (b - a);
const pick = (r, list) => list[Math.floor(r() * list.length)];
function shuffle(r, list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function until(make){ for (let i = 0; i < 4000; i++){ const x = make(); if (x) return x; } throw new Error('El Maestro: no challenge found'); }
/* ---------------- Who is who: { kind, d (0 easy to 2 hard), ...what the screen draws, options, right } ---------------- */
/* people: { id: [club keys in order] }. Three played for the same club, the fourth never did. */
function makeOdd(r, d, people, pool, seen){
  const has = {};
  pool.forEach(id => new Set(people[id]).forEach(c => { (has[c] = has[c] || []).push(id); }));
  const clubs = Object.keys(has).filter(c => has[c].length >= [12, 5, 3][d]);
  return until(() => {
    const club = pick(r, clubs), fresh = has[club].filter(id => !seen.has(id));
    const three = shuffle(r, fresh.length >= 3 ? fresh : has[club]).slice(0, 3);
    const odd = pick(r, pool);
    if (three.includes(odd) || people[odd].includes(club)) return null;
    const four = three.concat(odd), count = {};
    four.forEach(id => new Set(people[id]).forEach(c => { count[c] = (count[c] || 0) + 1; }));
    if (Object.keys(count).some(c => c !== club && count[c] >= 3)) return null;       // another club would make a second right answer
    /* harder: the odd one was a teammate's teammate somewhere else */
    if (d > 0 && !Object.keys(count).some(c => count[c] === 2 && people[odd].includes(c))) return null;
    return { kind: 'odd', d, club, options: shuffle(r, four), right: odd };
  });
}

/* Clubs in order, then the country. info(id) gives { nat, pos }. */
function makeName(r, d, people, pool, info, seen){
  const fresh = pool.filter(id => !seen.has(id)), from = fresh.length ? fresh : pool;
  return until(() => {
    const right = pick(r, from), path = people[right].filter((c, i, a) => a.indexOf(c) === i);
    if (path.length < 2) return null;
    let clubs = path;
    while (clubs.length > 4) clubs = clubs.filter((c, i) => i !== 1 + Math.floor(clubs.length / 2));
    const me = info(right);
    const others = shuffle(r, pool.filter(id => id !== right && info(id).pos === me.pos && !clubs.every(c => people[id].includes(c))));
    /* at least one who shares a club, so one clue is not always enough */
    const close = others.filter(id => clubs.some(c => people[id].includes(c)));
    const three = Array.from(new Set(close.slice(0, d + 1).concat(others))).slice(0, 3);
    if (three.length < 3) return null;
    return { kind: 'name', d, clubs, nat: me.nat, clues: clubs.length + 1, options: shuffle(r, three.concat(right)), right };
  });
}

function makeCoach(r, d, moment){ return { kind: 'coach', d, id: moment.id, moment, options: shuffle(r, moment.en.o.map((x, i) => i)), right: 0 }; }

/* ---------------- The match ---------------- */
const MATES = ['sami', 'bako', 'tito'];
/* Who is smart, who is always wrong and who is guessing. Stays the same for a career. */
function newMates(r){
  const kinds = shuffle(r, ['smart', 'wrong', 'guess']);
  return MATES.map((id, i) => ({ id, kind: kinds[i], right: 0, said: 0 }));
}
/* past: the answers of the matches before this one, so that the level fits the player from the first challenge */
/* rules: what is special about the opponent (maestro-road.js). */
function newMatch(r, mates, past, rules){
  rules = rules || {};
  const live = shuffle(r, rules.live || ['killer', 'track', 'var', 'plan', 'killer']);
  const half = shuffle(r, ['shirts', pick(r, ['order', 'table', 'liars'])]).concat(shuffle(r, ['eleven', pick(r, ['both', 'next']), 'law']).slice(0, 2));
  const plan = live.concat(half, shuffle(r, [rules.live ? 'track' : 'blind', 'coach', pick(r, ['name', 'odd'])]), ['last']);
  const can = plan.map((k, i) => (CAN_SHOUT.includes(k) ? i : -1)).filter(i => i >= 0);
  const who = shuffle(r, mates.map(m => m.id)), shouts = {};
  shuffle(r, can).slice(0, RULES.SHOUTS).forEach((i, n) => { shouts[i] = who[n]; });
  return { plan, shouts, rules, at: 0, us: rules.ahead || 0, them: rules.behind || 0, good: 0, bad: 0, bonus: 0, log: [], answers: [], past: [].concat(...(past || []).slice(1 - IQ.KEEP)), over: false, pens: false };
}
const part = m => (m.pens ? 'pens' : m.at < HALF ? 'first' : m.at < SECOND ? 'half' : m.at < LAST ? 'second' : 'last');
const minute = m => MINUTES[Math.min(m.at, LAST)];
const difficulty = (m, kind) => (m.plan[m.at] === 'last' && !m.pens ? 2 : IQ.level(kind || m.plan[m.at], m.past.concat(m.answers)));
const seconds = (m, c) => Math.round((RULES.SECONDS[c.kind] || [0, 0, 0])[c.d] * (m.rules.time || 1)) + (m.at >= SECOND ? m.bonus : 0);

/* What a teammate shouts for this challenge: { who, says } or null. */
function shout(r, m, c, mates){
  const who = !m.pens && m.shouts[m.at], mate = who && mates.find(x => x.id === who);
  if (!mate) return null;
  const truth = r() < RULES.TRUTH[mate.kind];
  return { who, says: truth ? c.right : pick(r, c.options.filter(o => o !== c.right)) };
}
/* share: how much of it was right, when it was not all (two of three men). unseen: clues that were still hidden.
   Returns what happened: { ok, goal: 'us' | 'them' | null }. */
function answer(m, c, ok, said, mates, share, unseen){
  const where = part(m), entry = { kind: c.kind, d: c.d, ok, where };
  /* with a shout in the ear a right answer says less: it counts like a choice between two */
  m.answers.push([c.kind, c.d, ok ? 1 : share || 0, said ? 2 : (c.options || []).length, (unseen || 0) + (m.rules.time && c.kind !== 'killer' ? 0.5 : 0)]);      // less time makes it harder
  if (said){
    const mate = mates.find(x => x.id === said.who), truth = said.says === c.right;
    mate.said++; if (truth) mate.right++;
    Object.assign(entry, { who: said.who, truth, followed: said.followed });
  }
  m.log.push(entry);
  let goal = null;
  if (where === 'half'){ if (ok) m.bonus += RULES.BONUS; }
  else if (where === 'last' || where === 'pens') goal = ok ? 'us' : 'them';
  else if (ok){ m.bad = 0; if (++m.good === RULES.ROW){ goal = 'us'; m.good = 0; } }
  else { m.good = 0; if (++m.bad >= (m.rules.punish && where === 'second' ? 1 : RULES.ROW)){ goal = 'them'; m.bad = 0; } }
  if (goal) m[goal]++;
  step(m);
  return { ok, goal };
}
/* Last minute: keep the score as it is. */
function keep(m){ m.kept = true; step(m); }
function step(m){
  m.at++;
  if (m.at <= LAST) return;
  if (m.us === m.them) m.pens = true; else m.over = true;
}

/* ---------------- The football IQ ---------------- */
const result = (m, before) => Object.assign(IQ.report((before || []).concat([m.answers]), SKILLS, SKILL), { won: m.us > m.them });
const LEVELS = [85, 100, 115, 130];
const levelOf = iq => LEVELS.filter(x => iq >= x).length;

/* What the scout noticed, most telling first: keys for the sentences in maestro-text.js. */
function scout(m){
  const rate = f => { const l = m.log.filter(f); return l.length ? l.filter(e => e.ok).length / l.length : null; };
  const notes = [], fooled = m.log.find(e => e.who && e.followed && !e.truth && !e.ok), last = m.log.find(e => e.where === 'last' || e.where === 'pens');
  const groups = { killer: ['killer'], track: ['track'], var: ['var'], blind: ['blind'], logic: ['shirts', 'order', 'table', 'liars', 'plan'], ball: ['eleven', 'both', 'next', 'name', 'odd'], law: ['law'] };
  const by = Object.keys(groups).map(k => [k, rate(e => groups[k].includes(e.kind))]);
  const best = by.filter(x => x[1] === 1).map(x => x[0]), worst = by.filter(x => x[1] === 0).map(x => x[0]);
  best.slice(0, 2).forEach(k => notes.push({ key: k + 'Good' }));
  worst.slice(0, 2).forEach(k => notes.push({ key: k + 'Bad' }));
  if (fooled) notes.push({ key: 'fooled', who: fooled.who });
  else if (m.log.some(e => e.who && !e.truth && e.ok)) notes.push({ key: 'notFooled', who: m.log.find(e => e.who && !e.truth && e.ok).who });
  if (last) notes.push({ key: last.ok ? 'lastGood' : 'lastBad' });
  else notes.push({ key: m.us > m.them ? 'keptWin' : 'keptLoss' });
  return notes;
}

return { RULES, SKILL, SKILLS, HALF, SECOND, LAST, MATES, makeOdd, makeName, makeCoach, shuffle, pick,
  newMates, newMatch, part, minute, difficulty, seconds, shout, answer, keep, result, levelOf, scout };
});
