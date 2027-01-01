/* EL MAESTRO, the rules. A football IQ test played as a match: makes the challenges, decides the goals and works out
   the IQ. Pure logic, no screen and no clock. The pitch is 100 wide and 120 long; the other team's goal is at y = 0. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TB_MAESTRO = factory();
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';

const RULES = {
  ROW: 2,                              // right answers in a row for a goal, wrong ones in a row to let one in
  BONUS: 2,                            // seconds won for the second half with each right answer at half-time
  SHOUTS: 3,                           // how often a teammate shouts an answer in a match
  TRUTH: { smart: 0.9, guess: 0.5, wrong: 0.1 },         // how often each kind of teammate is right
  SECONDS: { pass: [7, 6, 5], offside: [6, 5, 4], memory: [9, 8, 7], quick: [12, 11, 10], odd: [16, 15, 14], coach: [22, 20, 18], name: [20, 20, 20] },
  LOOK: [3.4, 2.8, 2.3],               // memory: how long the team is shown
  CLUE: 4,                             // name him: seconds until the next clue
  KICK: 2.1,                           // offside: seconds until the ball is kicked
  AFTER: [0, 0.25, 0.42],              // offside: how long play goes on after the kick
  NEAR: [14, 12.5, 11]                 // memory: how close a tap must be
};
const SKILL = { pass: 'eyes', offside: 'eyes', memory: 'eyes', quick: 'knowledge', name: 'knowledge', odd: 'knowledge', coach: 'decisions' };
const WEIGHT = [1, 1.4, 1.8];
const MINUTES = [6, 15, 24, 33, 42, 45, 45, 45, 55, 68, 80, 90];
const CAN_SHOUT = ['pass', 'offside', 'name', 'odd', 'coach'];

/* ---------------- Small tools. r is a random function, so tests can repeat a match. ---------------- */
const between = (r, a, b) => a + r() * (b - a);
const pick = (r, list) => list[Math.floor(r() * list.length)];
function shuffle(r, list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* How far p is from the straight line between a and b. */
function off(p, a, b){
  const dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
}
function until(make){ for (let i = 0; i < 4000; i++){ const x = make(); if (x) return x; } throw new Error('El Maestro: no challenge found'); }
/* n spots at least `far` from each other. */
function spread(r, n, far, box){
  const out = [];
  for (let i = 0; i < 400 && out.length < n; i++){
    const p = { x: between(r, box[0], box[1]), y: between(r, box[2], box[3]) };
    if (out.every(o => gap(o, p) >= far)) out.push(p);
  }
  return out.length === n ? out : null;
}
/* Where a player runs from to reach his spot when play freezes. */
function from(r, p, run){
  const a = between(r, 0, Math.PI * 2), d = between(r, run * 0.5, run);
  return { x: Math.max(4, Math.min(96, p.x + Math.cos(a) * d)), y: Math.max(8, Math.min(112, p.y + Math.sin(a) * d)) };
}

/* ---------------- The challenges: { kind, d (0 easy to 2 hard), ...what the screen draws, right } ---------------- */
/* One teammate is free: a defender stands in the way of every other pass. */
const LANE = { shut: [1.5, 2.6, 3.6], open: [13, 11, 9] };
function makePass(r, d){
  const n = [3, 4, 4][d], extra = [1, 1, 2][d];
  return until(() => {
    const me = { x: between(r, 32, 68), y: between(r, 98, 108) };
    const mates = spread(r, n, 19, [10, 90, 24, 78]);
    if (!mates || mates.some(m => gap(m, me) < 30)) return null;
    const right = Math.floor(r() * n), to = mates[right];
    if (mates.some((m, i) => i !== right && off(m, me, to) < LANE.open[d])) return null;
    const foes = [];
    for (let i = 0; i < n; i++){
      if (i === right) continue;
      const m = mates[i], k = between(r, 0.38, 0.72), len = gap(m, me), side = between(r, -1, 1) * LANE.shut[d];
      foes.push({ x: me.x + (m.x - me.x) * k - (m.y - me.y) / len * side, y: me.y + (m.y - me.y) * k + (m.x - me.x) / len * side });
    }
    for (let i = 0; i < extra; i++) foes.push({ x: between(r, 8, 92), y: between(r, 26, 84) });
    /* deep enough that nobody in the picture is offside */
    foes.push({ x: between(r, 24, 76), y: Math.min(...mates.map(m => m.y)) - between(r, 5, 8) });
    const everyone = [me].concat(mates, foes);
    if (foes.some(f => off(f, me, to) < LANE.open[d])) return null;
    if (everyone.some((a, i) => everyone.some((b, j) => j > i && gap(a, b) < 10.5))) return null;
    foes.push({ x: between(r, 44, 56), y: 6 });
    return { kind: 'pass', d, me, mates, foes, start: { me: from(r, me, 8), mates: mates.map(m => from(r, m, 24)), foes: foes.map((f, i) => (i === foes.length - 1 ? f : from(r, f, 20))) },
      options: mates.map((m, i) => i), right };
  });
}
/* Who cuts out a pass to this teammate: the index of the defender, or -1. */
function cutter(c, i){
  let best = -1, far = 5;
  c.foes.forEach((f, k) => { const o = off(f, c.me, c.mates[i]); if (o < far){ far = o; best = k; } });
  return best;
}

/* The line is the second-last defender (the goalkeeper is the last). All spots are where players are at the kick. */
function makeOffside(r, d){
  const margin = between(r, [9, 6, 4][d], [13, 8.5, 5.5][d]), isOff = r() < 0.5;
  return until(() => {
    const line = between(r, 36, 52);
    const last = { x: between(r, 18, 82), y: line };
    const foes = [last];
    const more = spread(r, 3, 15, [10, 90, line + 3, line + 24]);
    if (!more) return null;
    more.forEach(p => foes.push(p));
    const runner = { x: between(r, 14, 86), y: line + (isOff ? -margin : margin) };
    const passer = { x: between(r, 25, 75), y: between(r, 88, 104) };
    const mates = spread(r, 2, 20, [10, 90, line + 16, 84]);
    if (!mates) return null;
    const all = [runner, passer].concat(foes, mates);
    if (all.some((a, i) => all.some((b, j) => j > i && gap(a, b) < 10.5))) return null;
    foes.push({ x: between(r, 44, 56), y: 6 });
    const speed = { runner: { x: between(r, -3, 3), y: -between(r, 11, 15) }, foes: foes.map((f, i) => (i === 4 ? { x: 0, y: 0 } : { x: between(r, -2, 2), y: between(r, -3, 3) })), mates: mates.map(() => ({ x: between(r, -4, 4), y: -between(r, 2, 7) })), passer: { x: between(r, -3, 3), y: -between(r, 3, 6) } };
    return { kind: 'offside', d, runner, passer, foes, mates, speed, line, after: RULES.AFTER[d], options: ['on', 'off'], right: isOff ? 'off' : 'on' };
  });
}

function makeMemory(r, d){
  const n = [6, 7, 9][d];
  return until(() => {
    const team = spread(r, n, 20, [10, 90, 14, 108]);
    return team && { kind: 'memory', d, team, missing: Math.floor(r() * n), look: RULES.LOOK[d], near: RULES.NEAR[d], right: null };
  });
}

/* A number question with three numbers to choose from. The right one is as often the smallest as the largest. */
function makeQuick(r, d, q){
  const a = q.a, year = a > 1850 && a < 2100 && Number.isInteger(a);
  const step = year ? 4 : Math.max(1, Math.round(a * [0.3, 0.22, 0.16][d]));
  let from = pick(r, [-2, -1, 0]);
  while (a + from * step < (a === 0 ? 0 : 1)) from++;
  const options = [0, 1, 2].map(i => Math.round((a + (from + i) * step) * 100) / 100);
  return { kind: 'quick', d, id: q.id, q, options, right: a };
}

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

function isRight(c, answer){
  if (c.kind === 'memory') return !!answer && gap(answer, c.team[c.missing]) <= c.near;
  return answer === c.right;
}

/* ---------------- The match ---------------- */
const MATES = ['sami', 'bako', 'tito'];
/* Who is smart, who is always wrong and who is guessing. Stays the same for a career. */
function newMates(r){
  const kinds = shuffle(r, ['smart', 'wrong', 'guess']);
  return MATES.map((id, i) => ({ id, kind: kinds[i], right: 0, said: 0 }));
}
function newMatch(r, mates){
  const eyes = shuffle(r, ['pass', 'offside', 'memory', 'pass', 'offside']);
  const plan = eyes.concat(['quick', 'quick', 'quick'], shuffle(r, ['name', 'odd', 'coach']), ['last']);
  const can = plan.map((k, i) => (CAN_SHOUT.includes(k) ? i : -1)).filter(i => i >= 0);
  const who = shuffle(r, mates.map(m => m.id)), shouts = {};
  shuffle(r, can).slice(0, RULES.SHOUTS).forEach((i, n) => { shouts[i] = who[n]; });
  return { plan, shouts, at: 0, us: 0, them: 0, good: 0, bad: 0, level: 0, bonus: 0, log: [], over: false, pens: false };
}
const part = m => (m.pens ? 'pens' : m.at < 5 ? 'first' : m.at < 8 ? 'half' : m.at < 11 ? 'second' : 'last');
const minute = m => MINUTES[Math.min(m.at, 11)];
const difficulty = m => (m.plan[m.at] === 'last' && !m.pens ? 2 : Math.max(0, Math.min(2, Math.round(m.level))));
const seconds = (m, c) => RULES.SECONDS[c.kind][c.d] + (m.at >= 8 ? m.bonus : 0);

/* What a teammate shouts for this challenge: { who, says } or null. */
function shout(r, m, c, mates){
  const who = !m.pens && m.shouts[m.at], mate = who && mates.find(x => x.id === who);
  if (!mate) return null;
  const truth = r() < RULES.TRUTH[mate.kind];
  return { who, says: truth ? c.right : pick(r, c.options.filter(o => o !== c.right)) };
}
/* left: the share of the time that was left, 0 to 1. Returns what happened: { ok, goal: 'us' | 'them' | null }. */
function answer(m, c, ok, left, said, mates){
  const where = part(m), entry = { kind: c.kind, d: c.d, ok, left: Math.max(0, Math.min(1, left || 0)), where };
  if (said){
    const mate = mates.find(x => x.id === said.who), truth = said.says === c.right;
    mate.said++; if (truth) mate.right++;
    Object.assign(entry, { who: said.who, truth, followed: said.followed });
  }
  m.log.push(entry);
  m.level = Math.max(0, Math.min(2, m.level + (ok ? 0.5 : -0.5)));
  let goal = null;
  if (where === 'half'){ if (ok) m.bonus += RULES.BONUS; }
  else if (where === 'last' || where === 'pens') goal = ok ? 'us' : 'them';
  else if (ok){ m.bad = 0; if (++m.good === RULES.ROW){ goal = 'us'; m.good = 0; } }
  else { m.good = 0; if (++m.bad === RULES.ROW){ goal = 'them'; m.bad = 0; } }
  if (goal) m[goal]++;
  step(m);
  return { ok, goal };
}
/* Last minute: keep the score as it is. */
function keep(m){ m.kept = true; step(m); }
function step(m){
  m.at++;
  if (m.at < 12) return;
  if (m.us === m.them) m.pens = true; else m.over = true;
}

/* ---------------- The football IQ ---------------- */
const worth = e => (e.ok ? WEIGHT[e.d] * (0.75 + 0.25 * e.left) : 0);
const percent = list => (list.length ? Math.round(100 * list.reduce((s, e) => s + (e.ok ? 0.75 + 0.25 * e.left : 0), 0) / list.length) : 0);
function result(m){
  const n = m.log.length, s = n ? m.log.reduce((a, e) => a + worth(e), 0) / (n * 1.4) : 0;
  const of = skill => percent(m.log.filter(e => SKILL[e.kind] === skill));
  /* decisions: the coach's calls, the moments with a shout and the last minute */
  const choices = m.log.filter(e => e.kind === 'coach' || e.who || e.where === 'last' || e.where === 'pens');
  return { iq: Math.max(60, Math.min(160, Math.round(60 + 85 * s))), eyes: of('eyes'), knowledge: of('knowledge'), decisions: percent(choices), won: m.us > m.them };
}
const LEVELS = [80, 100, 120, 140];
const levelOf = iq => LEVELS.filter(x => iq >= x).length;

/* What the scout noticed, most telling first: keys for the sentences in maestro-text.js. */
function scout(m){
  const rate = f => { const l = m.log.filter(f); return l.length ? l.filter(e => e.ok).length / l.length : null; };
  const notes = [], fooled = m.log.find(e => e.who && e.followed && !e.truth && !e.ok), last = m.log.find(e => e.where === 'last' || e.where === 'pens');
  const kinds = ['pass', 'offside', 'memory', 'quick'], by = kinds.map(k => [k, rate(e => e.kind === k)]);
  const best = by.filter(x => x[1] === 1).map(x => x[0]), worst = by.filter(x => x[1] === 0).map(x => x[0]);
  if (best.length) notes.push({ key: best[0] + 'Good' });
  if (worst.length) notes.push({ key: worst[0] + 'Bad' });
  if (fooled) notes.push({ key: 'fooled', who: fooled.who });
  else if (m.log.some(e => e.who && !e.truth && e.ok)) notes.push({ key: 'notFooled', who: m.log.find(e => e.who && !e.truth && e.ok).who });
  if (last) notes.push({ key: last.ok ? 'lastGood' : 'lastBad' });
  else notes.push({ key: m.us > m.them ? 'keptWin' : 'keptLoss' });
  return notes;
}

return { RULES, SKILL, MATES, makePass, makeOffside, makeMemory, makeQuick, makeOdd, makeName, makeCoach, cutter, off, gap, isRight, shuffle,
  newMates, newMatch, part, minute, difficulty, seconds, shout, answer, keep, result, levelOf, scout };
});
