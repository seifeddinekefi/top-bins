/* EL MAESTRO, half-time: real IQ puzzles in football clothes, and ball knowledge. Pure logic and its words, no screen.
   Every puzzle is made new and has one answer, worked out by trying all the others (tools/test-maestro.js checks it).
   Line-ups and goals are in maestro-finals.js. Rules of the game: checked against the Laws on thefa.com. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./maestro-finals.js'));
  else root.TB_MAESTRO_LOGIC = factory(root.TB_MAESTRO_FINALS);
})(typeof self !== 'undefined' ? self : this, function(FINALS){
'use strict';
const { ELEVENS, GOALS, ARABIC } = FINALS;
const pick = (r, list) => list[Math.floor(r() * list.length)];
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
function shuffle(r, list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function until(make){ for (let i = 0; i < 5000; i++){ const x = make(); if (x) return x; } throw new Error('El Maestro: no puzzle found'); }

/* ---------------- THE MISSING SHIRT: nine shirts, three rows, one is missing ---------------- */
const PATTERNS = ['stripes', 'halves', 'band', 'sides', 'plain', 'checks'];
const COLOURS = [['#e0352f', '#ffffff'], ['#1f6fe0', '#ffffff'], ['#f2c21a', '#16233a'], ['#17995a', '#ffffff'], ['#7a3cc8', '#ffffff'], ['#f07a1a', '#16233a']];
/* A shirt is [pattern, colour, number]. Each of the three has its own rule:
   row: the same along a row. latin: every row and every column has each of them once. step: grows by the same amount along a row.
   sum: the third is the first two together. */
function makeShirts(r, d){
  const pats = shuffle(r, PATTERNS).slice(0, 3), cols = shuffle(r, [0, 1, 2, 3, 4, 5]).slice(0, 3);
  const latin = (set, turn) => (row, col) => set[(row * turn + col) % 3], same = set => row => set[row];
  const t1 = pick(r, [1, 2]), rules = d === 0 ? ['latin', 'row', 'step'] : d === 1 ? ['latin', 'latin', 'step'] : ['latin', 'latin', 'sum'];
  const pat = latin(pats, t1), col = rules[1] === 'row' ? same(cols) : latin(cols, 3 - t1);
  const steps = shuffle(r, [1, 2, 3]), first = [int(r, 1, 5), int(r, 2, 9), int(r, 3, 12)], a = [int(r, 1, 9), int(r, 2, 9), int(r, 3, 12)], b = [int(r, 2, 9), int(r, 1, 9), int(r, 4, 11)];
  const step = d === 0 ? [steps[0], steps[0], steps[0]] : steps;
  const num = rules[2] === 'step' ? (row, c) => first[row] + step[row] * c : (row, c) => (c === 0 ? a[row] : c === 1 ? b[row] : a[row] + b[row]);
  const cells = [];
  for (let row = 0; row < 3; row++) for (let c = 0; c < 3; c++) cells.push([pat(row, c), col(row, c), num(row, c)]);
  const right = cells.pop(), other = (list, x) => pick(r, list.filter(y => y !== x));
  /* Every look, colour and number is on exactly half of the answers. Otherwise the right shirt is simply the one that looks
     most like all the others, and nobody needs the rows. The wrong number is the one you get with the wrong rule. */
  const wrong = [other(pats, right[0]), other(cols, right[1]), rules[2] === 'sum' ? pick(r, [Math.abs(2 * b[2] - a[2]) || right[2] + 2, right[2] - 1, right[2] + 1]) : pick(r, [right[2] + 1, right[2] - 1, right[2] + step[2]])];
  if (wrong[2] === right[2]) wrong[2]++;
  const list = [0, 1, 2, 3, 4, 5, 6, 7].map(i => right.map((v, k) => (i >> k & 1 ? wrong[k] : v)));
  const all = shuffle(r, list);
  return { kind: 'shirts', d, cells, rules, shirts: all, options: all.map((x, i) => i), right: all.indexOf(list[0]) };
}

/* ---------------- THE GROUP: who finished where? ---------------- */
const TEAMS = ['TN', 'MA', 'BR', 'AR', 'FR', 'ES', 'PT', 'DE', 'NL', 'EN', 'SN', 'JP'];
const NAMES = { TN: ['Tunisia', 'تونس'], MA: ['Morocco', 'المغرب'], BR: ['Brazil', 'البرازيل'], AR: ['Argentina', 'الأرجنتين'], FR: ['France', 'فرنسا'], ES: ['Spain', 'إسبانيا'], PT: ['Portugal', 'البرتغال'],
  DE: ['Germany', 'ألمانيا'], NL: ['Netherlands', 'هولندا'], EN: ['England', 'إنجلترا'], SN: ['Senegal', 'السنغال'], JP: ['Japan', 'اليابان'] };
const orders = (() => { const go = l => (l.length < 2 ? [l] : [].concat(...l.map((x, i) => go(l.slice(0, i).concat(l.slice(i + 1))).map(y => [x].concat(y))))); return n => go(Array.from({ length: n }, (x, i) => i)); })();
/* place: place[team] = 0 for first */
const SAYS = {
  above: (p, a, b) => p[a] < p[b],
  just: (p, a, b) => p[b] - p[a] === 1,
  between: (p, a, b) => Math.abs(p[a] - p[b]) === 2,
  apart: (p, a, b) => Math.abs(p[a] - p[b]) !== 1,
  notFirst: (p, a) => p[a] !== 0,
  notLast: (p, a, b, n) => p[a] !== n - 1
};
function makeOrder(r, d){
  const n = [4, 5, 5][d], count = [3, 4, 4][d], all = orders(n), teams = shuffle(r, TEAMS).slice(0, n);
  return until(() => {
    const truth = shuffle(r, all[0]), clues = [], kinds = d === 2 ? ['above', 'between', 'apart', 'notFirst', 'notLast'] : ['above', 'just', 'between', 'notFirst', 'notLast'];
    while (clues.length < count){
      const [a, b] = shuffle(r, all[0]), say = pick(r, kinds), one = say === 'notFirst' || say === 'notLast';
      if (one && clues.some(c => c.b === null)) continue;
      if (SAYS[say](truth, a, b, n) && !clues.some(c => c.a === a && (one || c.b === b) && c.say === say)) clues.push({ say, a, b: one ? null : b });
    }
    const fits = list => all.filter(p => list.every(c => SAYS[c.say](p, c.a, c.b, n)));
    const ask = int(r, 0, n - 1), who = list => new Set(fits(list).map(p => p.indexOf(ask)));
    /* one answer, and every clue is needed for it */
    if (who(clues).size !== 1 || clues.some((c, i) => who(clues.filter((x, j) => j !== i)).size === 1)) return null;
    /* not a gift: at least two teams are still possible after any two clues */
    if (d > 0 && clues.some((c, i) => clues.some((e, j) => j > i && who([c, e]).size < (d === 2 ? 3 : 2)))) return null;
    return { kind: 'order', d, teams, clues, ask, options: teams.map((x, i) => i), right: truth.indexOf(ask), truth };
  });
}

/* ---------------- THE TABLE: find the score of one match ---------------- */
const points = (x, y) => (x > y ? 'w' : x === y ? 'd' : 'l');
function tableOf(ab, ac, bc){
  const row = (...g) => ({ w: g.filter(x => points(...x) === 'w').length, d: g.filter(x => points(...x) === 'd').length, l: g.filter(x => points(...x) === 'l').length, f: g[0][0] + g[1][0], a: g[0][1] + g[1][1] });
  const flip = g => [g[1], g[0]];
  return [row(ab, ac), row(flip(ab), bc), row(flip(ac), flip(bc))];
}
/* Every score of A against B that fits this table. */
function scoresFor(t){
  const out = [];
  for (let x = 0; x <= Math.min(t[0].f, t[1].a); x++) for (let y = 0; y <= Math.min(t[0].a, t[1].f); y++){
    const ac = [t[0].f - x, t[0].a - y], bc = [t[1].f - y, t[1].a - x];
    if (JSON.stringify(tableOf([x, y], ac, bc)) === JSON.stringify(t)) out.push([x, y]);
  }
  return out;
}
function makeTable(r, d){
  const top = [2, 3, 3][d], g = () => [int(r, 0, top), int(r, 0, top)];
  return until(() => {
    const ab = g(), t = tableOf(ab, g(), g()), fit = scoresFor(t);
    if (fit.length !== 1 || ab[0] + ab[1] === 0 || t.some(x => x.f === 0)) return null;
    /* the easy one has a team with only wins or only defeats to hold on to, the hard one has not */
    const handle = t.some(x => x.w === 2 || x.l === 2);
    if (d === 0 ? !handle : d === 2 && handle) return null;
    /* two by two, so that the right score is not simply the one in the middle */
    const step = v => (v === 0 ? 1 : v + pick(r, [-1, 1])), x = step(ab[0]), y = step(ab[1]);
    const scores = shuffle(r, [ab, [x, ab[1]], [ab[0], y], [x, y]]);
    return { kind: 'table', d, teams: shuffle(r, TEAMS).slice(0, 3), table: t, scores, options: [0, 1, 2, 3], right: scores.indexOf(ab) };
  });
}

/* ---------------- THE DRESSING ROOM: who scored? Only some of them tell the truth ---------------- */
const SQUAD = [['Sami', 'سامي'], ['Bako', 'باكو'], ['Tito', 'تيتو'], ['Karim', 'كريم'], ['Yanis', 'يانيس'], ['Leo', 'ليو']];
const TELLS = { me: (who, me) => who === me, notMe: (who, me) => who !== me, he: (who, me, x) => who === x, notHe: (who, me, x) => who !== x };
function makeLiars(r, d){
  const n = [3, 4, 4][d], truths = [1, 1, 2][d], men = shuffle(r, SQUAD).slice(0, n);
  return until(() => {
    const says = men.map((x, i) => { const say = pick(r, ['me', 'notMe', 'he', 'notHe', 'he', 'notHe']), other = pick(r, men.map((y, j) => j).filter(j => j !== i)); return { say, x: say === 'he' || say === 'notHe' ? other : null }; });
    if (new Set(says.map(s => s.say)).size < 3 || says.filter(s => s.say === 'me').length > 1) return null;
    const fit = men.map((x, who) => who).filter(who => says.filter((s, me) => TELLS[s.say](who, me, s.x)).length === truths);
    return fit.length === 1 ? { kind: 'liars', d, men, says, truths, options: men.map((x, i) => i), right: fit[0] } : null;
  });
}

/* ---------------- No repeats ---------------- */
/* The next question from a list of { id, d, group }. seen: the ids this phone has had, oldest first. Nobody gets a question
   again before all the others: first a new one at the right level, then a new one at the nearest level, and when everything
   has been asked, the one from longest ago. Of the new ones, first those about a match or a pair we have not touched yet. */
function fresh(r, items, seen, d){
  const had = new Set(seen), left = items.filter(x => !had.has(x.id));
  if (!left.length){ const at = new Map(seen.map((id, i) => [id, i])); return items.reduce((a, b) => (at.get(b.id) < at.get(a.id) ? b : a)); }
  const far = Math.min(...left.map(x => Math.abs(x.d - d))), near = left.filter(x => Math.abs(x.d - d) === far);
  const groups = new Set(items.filter(x => x.group && had.has(x.id)).map(x => x.group)), open = near.filter(x => !groups.has(x.group));
  return pick(r, open.length ? open : near);
}

/* ---------------- THE MISSING MAN: a famous eleven without one of them ---------------- */
function makeEleven(r, q){
  const fits = shuffle(r, q.bench.filter(x => x.plays === q.plays).slice(0, 4)), rest = q.bench.filter(x => !fits.includes(x));
  return { kind: 'eleven', d: q.d, id: q.id, team: q, options: shuffle(r, fits.concat(rest).slice(0, 3).map(x => x.name).concat(q.right)), right: q.right };
}
/* ---------------- WHO SCORED: one of four scored in this final ---------------- */
function makeGoal(r, q){ return { kind: 'goal', d: q.d, id: q.id, goal: q, options: shuffle(r, shuffle(r, q.others.slice(0, 5)).slice(0, 3).concat(q.right)), right: q.right }; }

/* ---------------- THE NEXT MOVE: where did he play after that club? ---------------- */
const many = (people, pool) => { const has = {}; pool.forEach(id => new Set(people[id]).forEach(c => { (has[c] = has[c] || []).push(id); })); return has; };
/* Every move we can ask about. Left out: men who came back to a club, because then there are two answers. */
function moves(people, famous){
  const has = many(people, Object.keys(people)), known = new Set(famous), out = [];
  Object.keys(people).forEach(id => {
    const path = people[id];
    if (path.length < 3 || new Set(path).size < path.length) return;
    path.slice(1).forEach((c, i) => out.push({ id: id + '>' + path[i], group: id, d: !known.has(id) ? 2 : has[c].length >= 15 ? 0 : 1, who: id, from: path[i], right: c }));
  });
  return out;
}
function makeNext(r, q, people){
  const has = many(people, Object.keys(people)), path = people[q.who];
  /* his other clubs first: knowing that he once played there is not enough */
  const own = shuffle(r, path.filter(c => c !== q.from && c !== q.right)), big = shuffle(r, Object.keys(has).filter(c => has[c].length >= (q.d === 2 ? 8 : 20) && !path.includes(c)));
  return { kind: 'next', d: q.d, id: q.id, who: q.who, from: q.from, options: shuffle(r, own.slice(0, 2).concat(big).slice(0, 3).concat(q.right)), right: q.right };
}

/* ---------------- BOTH SHIRTS: who played for these two clubs? ---------------- */
function pairs(people, famous){
  const out = [], had = new Set();
  [[famous, 14], [famous, 9], [Object.keys(people), 6]].forEach(([pool, least], d) => {
    const has = many(people, pool), big = c => has[c] && has[c].length >= least, only = (x, y) => has[x].filter(id => !people[id].includes(y));
    pool.forEach(id => {
      const mine = Array.from(new Set(people[id])).filter(big).sort();
      mine.forEach((a, i) => mine.slice(i + 1).forEach(b => {
        const key = a + '+' + b + ':' + id;
        if (had.has(key) || only(a, b).length < 2 || only(b, a).length < 2) return;
        had.add(key); out.push({ id: key, group: a + '+' + b, d, clubs: [a, b], right: id, pool });
      }));
    });
  });
  return out;
}
function makeBoth(r, q, people){
  /* the others played for one of the two, so knowing one club is not enough */
  const has = many(people, q.pool), [a, b] = shuffle(r, q.clubs), only = (x, y) => shuffle(r, has[x].filter(id => !people[id].includes(y))), A = only(a, b), B = only(b, a), n = pick(r, [1, 2]);
  return { kind: 'both', d: q.d, id: q.id, clubs: [a, b], options: shuffle(r, A.slice(0, n).concat(B.slice(0, 3 - n), q.right)), right: q.right };
}

/* ---------------- YOU ARE THE REFEREE: the first option is right ---------------- */
const LAWS = [
  ['throwin', 0, 'A player takes a throw-in and the ball flies straight into the other team’s goal. Nobody touched it.', ['Goal kick', 'Goal', 'The throw is taken again'], 'You can’t score straight from a throw-in.', 'لاعب ينفّذ رمية تماس فتدخل الكرة مباشرة في مرمى الخصم دون أن يلمسها أحد.', ['ركلة مرمى', 'هدف', 'تعاد الرمية'], 'لا يُحتسب هدف مباشر من رمية تماس.'],
  ['offthrow', 0, 'A striker stands alone behind the whole defence and gets the ball straight from a throw-in. He scores.', ['Goal', 'Offside', 'The throw is taken again'], 'There is no offside straight from a throw-in, a goal kick or a corner.', 'مهاجم يقف وحده خلف كل المدافعين وتصله الكرة مباشرة من رمية تماس فيسجل.', ['هدف', 'تسلل', 'تعاد الرمية'], 'لا تسلل مباشرة من رمية تماس أو ركلة مرمى أو ركنية.'],
  ['level', 0, 'When the pass is played, the striker is exactly level with the second-last defender.', ['Play on', 'Offside', 'Drop ball'], 'Level is onside.', 'لحظة التمرير كان المهاجم على خط واحد تماماً مع المدافع قبل الأخير.', ['يستمر اللعب', 'تسلل', 'إسقاط الكرة'], 'من كان على الخط نفسه ليس متسللاً.'],
  ['arm', 1, 'Only the striker’s arm is past the last defender when the pass is played. Everything else is level.', ['Onside', 'Offside', 'Offside only if he scores'], 'Hands and arms don’t count for offside.', 'ذراع المهاجم وحدها تجاوزت آخر مدافع لحظة التمرير، وبقية جسمه على الخط نفسه.', ['ليس تسللاً', 'تسلل', 'تسلل فقط إن سجّل'], 'اليدان والذراعان لا تُحتسب في التسلل.'],
  ['half', 0, 'The pass is played while the striker is still in his own half. He runs alone past everybody and scores.', ['Goal', 'Offside', 'Offside if the goalkeeper came out'], 'Nobody is offside in his own half.', 'تُلعب التمريرة والمهاجم ما زال في نصف ملعبه، فينطلق وحده ويسجل.', ['هدف', 'تسلل', 'تسلل إن خرج الحارس'], 'لا تسلل على لاعب في نصف ملعبه.'],
  ['owncorner', 2, 'A defender plays a free kick back to his goalkeeper, who misses it. The ball rolls straight into their own goal.', ['Corner', 'Own goal', 'The free kick is taken again'], 'Nobody can score against himself straight from his own free kick. The other team gets a corner.', 'مدافع يلعب ركلة حرة إلى حارسه، فيخطئها الحارس وتدخل الكرة مباشرة مرماهم.', ['ركلة ركنية', 'هدف عكسي', 'تعاد الركلة الحرة'], 'لا يُحتسب هدف عكسي مباشر من ركلة حرة، بل ركنية للخصم.'],
  ['indirect', 0, 'An indirect free kick goes straight into the other team’s goal. Nobody touched it.', ['Goal kick', 'Goal', 'The kick is taken again'], 'From an indirect free kick, somebody else must touch the ball first.', 'ركلة حرة غير مباشرة تدخل مباشرة مرمى الخصم دون أن يلمسها أحد.', ['ركلة مرمى', 'هدف', 'تعاد الركلة'], 'في الركلة غير المباشرة يجب أن يلمس الكرة لاعب آخر أولاً.'],
  ['rebound', 1, 'A penalty hits the post. The same player gets the ball back, with nobody else touching it, and scores.', ['No goal, indirect free kick', 'Goal', 'The penalty is taken again'], 'The penalty taker can’t play the ball twice. Somebody else must touch it first.', 'ركلة جزاء ترتد من القائم إلى المسدد نفسه دون أن يلمسها أحد، فيسجل.', ['لا هدف، ركلة حرة غير مباشرة', 'هدف', 'تعاد ركلة الجزاء'], 'لا يحق للمسدد لعب الكرة مرتين قبل أن يلمسها لاعب آخر.'],
  ['backheel', 2, 'The penalty taker backheels the ball forward to a teammate, who runs in from outside the area after the kick and scores.', ['Goal', 'The penalty is taken again', 'Indirect free kick'], 'A penalty can be passed, and a backheel is fine, as long as the ball goes forward.', 'مسدد ركلة الجزاء يمرر الكرة بالكعب إلى الأمام لزميل يدخل المنطقة بعد الركلة ويسجل.', ['هدف', 'تعاد ركلة الجزاء', 'ركلة حرة غير مباشرة'], 'يجوز تمرير ركلة الجزاء، وحتى بالكعب، ما دامت الكرة تتحرك إلى الأمام.'],
  ['backpass', 0, 'A defender passes the ball to his goalkeeper with his foot on purpose. The goalkeeper picks it up.', ['Indirect free kick', 'Penalty', 'Play on'], 'The goalkeeper can’t handle a deliberate kick from a teammate.', 'مدافع يمرر الكرة بقدمه عمداً إلى حارسه، فيمسكها الحارس بيديه.', ['ركلة حرة غير مباشرة', 'ركلة جزاء', 'يستمر اللعب'], 'لا يجوز للحارس أن يمسك كرة ركلها إليه زميله عمداً.'],
  ['throwback', 1, 'A defender takes a throw-in to his own goalkeeper, who catches it.', ['Indirect free kick', 'Play on', 'The throw is taken again'], 'The goalkeeper can’t handle a throw-in from a teammate either.', 'مدافع يرمي رمية تماس إلى حارس فريقه، فيمسكها بيديه.', ['ركلة حرة غير مباشرة', 'يستمر اللعب', 'تعاد الرمية'], 'لا يجوز للحارس أن يمسك رمية تماس من زميله أيضاً.'],
  ['eight', 1, 'The goalkeeper holds the ball in his hands for more than eight seconds. Nobody is in his way.', ['Corner', 'Indirect free kick', 'Yellow card and play on'], 'A newer rule: more than eight seconds gives the other team a corner.', 'الحارس يمسك الكرة بيديه أكثر من ثماني ثوانٍ ولا أحد يعيقه.', ['ركلة ركنية', 'ركلة حرة غير مباشرة', 'بطاقة صفراء ويستمر اللعب'], 'قاعدة جديدة: أكثر من ثماني ثوانٍ تمنح الخصم ركلة ركنية.'],
  ['dogso', 1, 'The last defender tries to play the ball in his own area, misses it and brings the striker down in front of goal.', ['Penalty and yellow card', 'Penalty and red card', 'Penalty and no card'], 'If he really tried to play the ball in the area, the red card becomes a yellow.', 'آخر مدافع يحاول لعب الكرة داخل منطقته فيخطئها ويُسقط المهاجم المنفرد بالمرمى.', ['ركلة جزاء وبطاقة صفراء', 'ركلة جزاء وبطاقة حمراء', 'ركلة جزاء دون بطاقة'], 'إن حاول فعلاً لعب الكرة داخل المنطقة تصبح الحمراء صفراء.'],
  ['shirt', 1, 'A player scores and takes his shirt off. Then VAR says the goal doesn’t count.', ['The yellow card stays', 'The yellow card is taken back', 'He gets a red card'], 'The card for the celebration stays, even when the goal goes.', 'لاعب يسجل ويخلع قميصه، ثم تلغي تقنية الفيديو الهدف.', ['تبقى البطاقة الصفراء', 'تُلغى البطاقة الصفراء', 'يحصل على بطاقة حمراء'], 'بطاقة الاحتفال تبقى حتى لو أُلغي الهدف.'],
  ['holding', 2, 'A defender starts to hold the striker outside the area and is still holding him inside it.', ['Penalty', 'Free kick outside the area', 'Drop ball'], 'If the holding goes on inside the area, it’s a penalty.', 'مدافع يبدأ بشد المهاجم خارج المنطقة ويستمر في شده داخلها.', ['ركلة جزاء', 'ركلة حرة خارج المنطقة', 'إسقاط الكرة'], 'إذا استمر الشد داخل المنطقة فهي ركلة جزاء.'],
  ['off', 2, 'A defender steps off the pitch behind his own goal line to leave the striker offside. The pass comes.', ['He counts as standing on the goal line', 'He doesn’t count, so offside', 'Play stops at once'], 'A defender who leaves without permission still counts, as if he stood on the line.', 'مدافع يخرج خلف خط مرماه عمداً ليوقع المهاجم في التسلل، ثم تأتي التمريرة.', ['يُحسب كأنه على خط المرمى', 'لا يُحسب، فهو تسلل', 'يتوقف اللعب فوراً'], 'المدافع الذي يخرج دون إذن يُحسب كأنه واقف على الخط.'],
  ['goalkick', 2, 'The goalkeeper takes a goal kick, and the ball flies straight into the other team’s goal.', ['Goal', 'Goal kick for the other team', 'The kick is taken again'], 'A goal kick can score, but only against the other team.', 'الحارس ينفّذ ركلة مرمى فتدخل الكرة مباشرة مرمى الخصم.', ['هدف', 'ركلة مرمى للخصم', 'تعاد الركلة'], 'يجوز التسجيل من ركلة المرمى، لكن في مرمى الخصم فقط.'],
  ['wall', 2, 'Four defenders make a wall. An attacker stands right next to it, touching it, when the free kick is taken.', ['Indirect free kick to the defenders', 'Play on', 'The free kick is taken again'], 'With a wall of three or more, attackers must stay one metre away.', 'أربعة مدافعين يشكلون جداراً، ومهاجم يقف ملاصقاً له لحظة تنفيذ الركلة الحرة.', ['ركلة حرة غير مباشرة للمدافعين', 'يستمر اللعب', 'تعاد الركلة الحرة'], 'مع جدار من ثلاثة أو أكثر يجب أن يبتعد المهاجمون متراً واحداً.'],
  ['throwown', 2, 'A defender takes a throw-in towards his goalkeeper. Nobody touches the ball, and it rolls into their own goal.', ['Corner', 'Own goal', 'Goal kick'], 'A throw-in can’t score at either end. Into your own goal it is a corner for the other team.', 'مدافع يرمي رمية تماس نحو حارسه، فلا يلمسها أحد وتدخل مرماهم.', ['ركلة ركنية', 'هدف عكسي', 'ركلة مرمى'], 'لا هدف مباشراً من رمية تماس في أي مرمى. في مرماك تكون ركنية للخصم.'],
  ['wind', 2, 'The goalkeeper takes a goal kick in a storm. The wind blows the ball back into his own goal before anybody touches it.', ['Corner', 'Own goal', 'The kick is taken again'], 'A goal kick can only score against the other team. Here it is a corner.', 'الحارس ينفّذ ركلة مرمى في عاصفة، فتعيد الريح الكرة إلى مرماه قبل أن يلمسها أحد.', ['ركلة ركنية', 'هدف عكسي', 'تعاد الركلة'], 'ركلة المرمى تُسجَّل في مرمى الخصم فقط، وهنا تكون ركنية.'],
  ['twice', 1, 'The goalkeeper takes a goal kick, runs after the ball and kicks it again before anybody else has touched it.', ['Indirect free kick', 'Play on', 'The goal kick is taken again'], 'Whoever takes the kick can’t play the ball again before somebody else touches it.', 'الحارس ينفّذ ركلة مرمى ثم يلحق بالكرة ويركلها ثانيةً قبل أن يلمسها غيره.', ['ركلة حرة غير مباشرة', 'يستمر اللعب', 'تعاد ركلة المرمى'], 'من ينفّذ الركلة لا يلعب الكرة ثانيةً قبل أن يلمسها لاعب آخر.'],
  ['onefoot', 1, 'The goalkeeper saves a penalty. When it was taken, he had one foot on the line and the other in front of it.', ['The save counts', 'The penalty is taken again', 'The penalty is taken again and he is booked'], 'One foot on the line, or part of it, is enough.', 'الحارس يصد ركلة جزاء. لحظة التسديد كانت إحدى قدميه على الخط والأخرى أمامه.', ['الصدة صحيحة', 'تعاد ركلة الجزاء', 'تعاد ركلة الجزاء وينال بطاقة'], 'يكفي أن تكون قدم واحدة، أو جزء منها، على الخط.'],
  ['pulled', 0, 'The striker is alone in front of goal, inside the area. The last defender pulls him back by the shirt.', ['Penalty and red card', 'Penalty and yellow card', 'Penalty and no card'], 'Pulling a shirt is not an attempt to play the ball, so the card stays red.', 'المهاجم وحده أمام المرمى داخل المنطقة، وآخر مدافع يشده من قميصه.', ['ركلة جزاء وبطاقة حمراء', 'ركلة جزاء وبطاقة صفراء', 'ركلة جزاء دون بطاقة'], 'شد القميص ليس محاولة للعب الكرة، فتبقى البطاقة حمراء.'],
  ['offcorner', 0, 'A corner goes straight to an attacker who stands alone on the goal line, behind every defender. He scores.', ['Goal', 'Offside', 'The corner is taken again'], 'There is no offside straight from a corner.', 'ركلة ركنية تصل مباشرة إلى مهاجم يقف وحده على خط المرمى خلف كل المدافعين، فيسجل.', ['هدف', 'تسلل', 'تعاد الركنية'], 'لا تسلل مباشرة من ركلة ركنية.'],
  /* checked against the Laws for 2026/27 on theifab.com, January 2027 */
  ['cornerin', 0, 'A corner curls straight into the other team’s goal. Nobody touched it.', ['Goal', 'Goal kick', 'The corner is taken again'], 'You can score straight from a corner.', 'ركلة ركنية تلتف وتدخل مباشرة مرمى الخصم دون أن يلمسها أحد.', ['هدف', 'ركلة مرمى', 'تعاد الركنية'], 'يجوز التسجيل مباشرة من الركلة الركنية.'],
  ['kickoff', 1, 'At kick-off a player sees the goalkeeper far out and shoots from the centre spot. The ball goes straight in.', ['Goal', 'The kick-off is taken again', 'Goal kick'], 'You can score straight from the kick-off.', 'عند ضربة البداية يرى لاعب أن الحارس متقدم، فيسدد من نقطة المنتصف وتدخل الكرة مباشرة.', ['هدف', 'تعاد ضربة البداية', 'ركلة مرمى'], 'يجوز التسجيل مباشرة من ضربة البداية.'],
  ['seven', 1, 'A team gets its fourth red card and has seven players left.', ['The match goes on', 'The match is stopped for good', 'They may bring on a substitute'], 'Seven is the minimum. With six the match can’t go on.', 'فريق ينال بطاقته الحمراء الرابعة ويبقى معه سبعة لاعبين.', ['تستمر المباراة', 'تُوقف المباراة نهائياً', 'يحق له إدخال بديل'], 'سبعة هو الحد الأدنى. بستة لاعبين لا تستمر المباراة.'],
  ['flagpost', 0, 'The ball hits the corner flag and bounces back onto the pitch.', ['Play on', 'Corner', 'Throw-in'], 'The flag, the posts and the bar are part of the pitch.', 'الكرة تصطدم براية الزاوية وترتد إلى داخل الملعب.', ['يستمر اللعب', 'ركلة ركنية', 'رمية تماس'], 'الراية والقائمان والعارضة جزء من الملعب.'],
  ['halfball', 0, 'Three quarters of the ball are over the goal line when the defender kicks it away.', ['No goal', 'Goal', 'Drop ball'], 'The whole ball must cross the line.', 'ثلاثة أرباع الكرة تجاوزت خط المرمى حين أبعدها المدافع.', ['لا هدف', 'هدف', 'إسقاط الكرة'], 'يجب أن تتجاوز الكرة كلها الخط.'],
  ['footup', 0, 'A player lifts one foot off the ground while taking a throw-in, and the ball goes onto the pitch.', ['Throw-in to the other team', 'He throws again', 'Indirect free kick'], 'Both feet must touch the ground. The other team gets the throw.', 'لاعب يرفع قدماً عن الأرض وهو ينفذ رمية تماس، وتدخل الكرة الملعب.', ['رمية تماس للخصم', 'يعيد الرمية', 'ركلة حرة غير مباشرة'], 'يجب أن تلمس القدمان الأرض، وإلا فالرمية للخصم.'],
  ['gkthrow', 2, 'The goalkeeper throws the ball with his hands, and the wind carries it straight into the other team’s goal.', ['Goal kick', 'Goal', 'Indirect free kick'], 'A goalkeeper can’t score with a throw.', 'الحارس يرمي الكرة بيديه فتحملها الريح مباشرة إلى مرمى الخصم.', ['ركلة مرمى', 'هدف', 'ركلة حرة غير مباشرة'], 'لا يُحتسب هدف من رمية الحارس بيديه.'],
  ['refgoal', 1, 'A shot hits the referee and goes straight into the goal.', ['No goal, drop ball', 'Goal', 'The shot is taken again'], 'When the ball goes in off the referee, play stops and restarts with a drop ball.', 'تسديدة ترتطم بالحكم وتدخل المرمى مباشرة.', ['لا هدف، إسقاط الكرة', 'هدف', 'تعاد التسديدة'], 'إذا دخلت الكرة المرمى بعد لمس الحكم يتوقف اللعب ويُستأنف بإسقاط الكرة.'],
  ['handscorer', 1, 'The ball touches the striker’s arm by accident and drops in front of him. He scores at once.', ['No goal, free kick', 'Goal', 'No goal and yellow card'], 'You can’t score right after the ball touched your own arm, even by accident.', 'الكرة تلمس ذراع المهاجم دون قصد وتسقط أمامه فيسجل فوراً.', ['لا هدف، ركلة حرة', 'هدف', 'لا هدف وبطاقة صفراء'], 'لا يجوز أن تسجل فوراً بعد أن تلمس الكرة ذراعك، حتى دون قصد.'],
  ['handmate', 2, 'The ball touches a winger’s arm by accident, his arm close to his body. It falls to a teammate, who scores.', ['Goal', 'No goal, free kick', 'Drop ball'], 'The accidental touch only matters when that same player scores.', 'الكرة تلمس ذراع جناح دون قصد وذراعه قريبة من جسمه، فتصل إلى زميله الذي يسجل.', ['هدف', 'لا هدف، ركلة حرة', 'إسقاط الكرة'], 'اللمسة غير المقصودة تلغي الهدف فقط إن سجل اللاعب نفسه.'],
  ['gkoutside', 0, 'The goalkeeper runs out of his penalty area and catches the ball with his hands.', ['Direct free kick', 'Indirect free kick', 'Penalty'], 'Outside his area the goalkeeper is a player like any other.', 'الحارس يخرج من منطقة جزائه ويمسك الكرة بيديه.', ['ركلة حرة مباشرة', 'ركلة حرة غير مباشرة', 'ركلة جزاء'], 'خارج منطقته الحارس لاعب مثل غيره.'],
  ['ownpunch', 2, 'While the ball is in play, a defender punches his own teammate inside their penalty area.', ['Penalty and red card', 'Drop ball and red card', 'Indirect free kick and red card'], 'Hitting a teammate counts the same as hitting an opponent.', 'والكرة في اللعب، مدافع يلكم زميله داخل منطقة جزائهما.', ['ركلة جزاء وبطاقة حمراء', 'إسقاط الكرة وبطاقة حمراء', 'ركلة حرة غير مباشرة وبطاقة حمراء'], 'ضرب الزميل يُعاقب مثل ضرب الخصم.'],
  ['highfoot', 1, 'A defender lifts his foot next to an opponent’s head. He doesn’t touch him, but the opponent pulls back.', ['Indirect free kick', 'Direct free kick', 'Play on'], 'Dangerous play without contact is an indirect free kick.', 'مدافع يرفع قدمه قرب رأس خصمه دون أن يلمسه، فيتراجع الخصم خوفاً.', ['ركلة حرة غير مباشرة', 'ركلة حرة مباشرة', 'يستمر اللعب'], 'اللعب الخطر دون تلامس عقوبته ركلة حرة غير مباشرة.'],
  ['quickfk', 2, 'A player takes a quick free kick. An opponent, who had no time to move away and is five metres from the ball, intercepts it.', ['Play on', 'The free kick is taken again', 'Yellow card for the opponent'], 'Whoever takes it quickly accepts that opponents are still close.', 'لاعب ينفذ ركلة حرة سريعة، فيقطعها خصم على بعد خمسة أمتار لم يجد وقتاً ليبتعد.', ['يستمر اللعب', 'تعاد الركلة الحرة', 'بطاقة صفراء للخصم'], 'من ينفذها بسرعة يقبل أن الخصوم ما زالوا قريبين.'],
  ['wrongtaker', 2, 'The referee is told that number 9 takes the penalty. Number 10 runs up instead and scores.', ['No goal, indirect free kick', 'Goal', 'The penalty is taken again'], 'Only the named player may take it. Number 10 also gets a yellow card.', 'أُبلغ الحكم أن رقم 9 سينفذ ركلة الجزاء، فيركض رقم 10 بدلاً منه ويسجل.', ['لا هدف، ركلة حرة غير مباشرة', 'هدف', 'تعاد ركلة الجزاء'], 'اللاعب المعيّن وحده ينفذها، وينال رقم 10 بطاقة صفراء أيضاً.'],
  ['earlymate', 2, 'A teammate of the penalty taker runs into the area too early. He disturbs nobody and doesn’t touch the ball. The penalty goes in.', ['Goal', 'The penalty is taken again', 'Indirect free kick'], 'Running in early only counts when it has an effect.', 'زميل منفذ ركلة الجزاء يدخل المنطقة مبكراً، لا يزعج أحداً ولا يلمس الكرة، وتدخل الركلة المرمى.', ['هدف', 'تعاد ركلة الجزاء', 'ركلة حرة غير مباشرة'], 'الدخول المبكر لا يُعاقب إلا إن كان له تأثير.'],
  ['penrebound', 0, 'During the match, the goalkeeper saves a penalty. The ball comes back to the taker, who scores.', ['Goal', 'Indirect free kick', 'The penalty is taken again'], 'The goalkeeper touched the ball, so the taker may play it again.', 'أثناء المباراة يصد الحارس ركلة جزاء فترتد الكرة إلى المنفذ الذي يسجل.', ['هدف', 'ركلة حرة غير مباشرة', 'تعاد ركلة الجزاء'], 'لمس الحارس الكرة، فيحق للمنفذ أن يلعبها ثانيةً.'],
  ['shootrebound', 1, 'In a penalty shoot-out the goalkeeper saves the kick. The taker scores from the rebound.', ['No goal', 'Goal', 'The kick is taken again'], 'In a shoot-out each player has one kick and no rebound.', 'في ركلات الترجيح يصد الحارس الركلة، فيسجل المنفذ من الكرة المرتدة.', ['لا هدف', 'هدف', 'تعاد الركلة'], 'في ركلات الترجيح لكل لاعب ركلة واحدة دون متابعة.'],
  ['linemiss', 2, 'The goalkeeper leaves his line too early, but the taker isn’t bothered and shoots over the bar.', ['Goal kick', 'The penalty is taken again', 'Yellow card for the goalkeeper'], 'After a miss it is only taken again if the goalkeeper clearly disturbed the taker.', 'الحارس يترك خطه مبكراً، لكن المنفذ لم يتأثر وسدد فوق العارضة.', ['ركلة مرمى', 'تعاد ركلة الجزاء', 'بطاقة صفراء للحارس'], 'إذا ضاعت الركلة فلا تعاد إلا إن أثّر الحارس بوضوح على المنفذ.'],
  ['linegoal', 1, 'The goalkeeper leaves his line too early at a penalty, but the ball goes in.', ['Goal', 'The penalty is taken again', 'Goal and yellow card for the goalkeeper'], 'The goal counts. His mistake didn’t help him.', 'الحارس يترك خطه مبكراً في ركلة جزاء، لكن الكرة تدخل المرمى.', ['هدف', 'تعاد ركلة الجزاء', 'هدف وبطاقة صفراء للحارس'], 'الهدف صحيح، فخطؤه لم يفده.'],
  ['twofeet', 2, 'The penalty taker slips and kicks the ball against his own other foot by accident. It goes in.', ['The penalty is taken again', 'Goal', 'No goal, indirect free kick'], 'A newer rule: if it goes in like that by accident, the kick is taken again.', 'منفذ ركلة الجزاء ينزلق فتلمس الكرة قدمه الأخرى دون قصد وتدخل المرمى.', ['تعاد ركلة الجزاء', 'هدف', 'لا هدف، ركلة حرة غير مباشرة'], 'قاعدة جديدة: إذا دخلت هكذا دون قصد تعاد الركلة.'],
  ['feint', 1, 'The penalty taker finishes his run, stops, waits for the goalkeeper to dive, and then scores.', ['No goal and yellow card', 'Goal', 'The penalty is taken again'], 'You may slow down during the run, but not stop after it. The defenders get an indirect free kick.', 'منفذ ركلة الجزاء ينهي ركضه ثم يتوقف حتى يرتمي الحارس، وبعدها يسجل.', ['لا هدف وبطاقة صفراء', 'هدف', 'تعاد ركلة الجزاء'], 'الخداع أثناء الركض مسموح، لا بعد انتهائه. وللمدافعين ركلة حرة غير مباشرة.'],
  ['penback', 1, 'The penalty taker passes the ball backwards to a teammate, who shoots and scores.', ['No goal, indirect free kick', 'Goal', 'The penalty is taken again'], 'A penalty must go forward.', 'منفذ ركلة الجزاء يمرر الكرة إلى الخلف لزميل يسدد ويسجل.', ['لا هدف، ركلة حرة غير مباشرة', 'هدف', 'تعاد ركلة الجزاء'], 'يجب أن تتحرك ركلة الجزاء إلى الأمام.'],
  ['gkswap', 2, 'The goalkeeper and a defender swap places during a break in play without telling the referee. He notices it during play.', ['Play on, then two yellow cards', 'Indirect free kick at once', 'Two red cards'], 'The referee waits until the ball goes out and then books both.', 'الحارس ومدافع يتبادلان المكانين أثناء توقف اللعب دون إبلاغ الحكم، فيلاحظ ذلك أثناء اللعب.', ['يستمر اللعب ثم بطاقتان صفراوان', 'ركلة حرة غير مباشرة فوراً', 'بطاقتان حمراوان'], 'ينتظر الحكم خروج الكرة ثم ينذر اللاعبين.'],
  ['twelfth', 2, 'A team scores. Before the kick-off the referee sees that a substitute of that team was on the pitch and got in a defender’s way.', ['No goal, direct free kick', 'Goal and yellow card', 'No goal, drop ball'], 'An extra man of the scoring team who interfered cancels the goal.', 'فريق يسجل. قبل استئناف اللعب يلاحظ الحكم أن بديلاً من الفريق نفسه كان في الملعب وأعاق مدافعاً.', ['لا هدف، ركلة حرة مباشرة', 'هدف وبطاقة صفراء', 'لا هدف، إسقاط الكرة'], 'لاعب زائد من الفريق المسجل أثّر في اللعب يلغي الهدف.'],
  ['twelfthother', 2, 'A team scores. The referee then sees that the team that let it in had twelve players on the pitch.', ['Goal', 'No goal, drop ball', 'The match is played again'], 'The extra man was on the other side, so the goal stands.', 'فريق يسجل، ثم يلاحظ الحكم أن الفريق الذي استقبل الهدف كان معه اثنا عشر لاعباً.', ['هدف', 'لا هدف، إسقاط الكرة', 'تعاد المباراة'], 'اللاعب الزائد كان مع الفريق الآخر، فيُحتسب الهدف.'],
  ['dropgoal', 2, 'After a drop ball the player runs forward with the ball and scores. Nobody else has touched it.', ['Goal kick', 'Goal', 'The ball is dropped again'], 'After a drop ball two players must touch the ball before a goal counts.', 'بعد إسقاط الكرة ينطلق اللاعب بها ويسجل دون أن يلمسها أحد غيره.', ['ركلة مرمى', 'هدف', 'تُسقط الكرة ثانيةً'], 'بعد إسقاط الكرة يجب أن يلمسها لاعبان قبل أن يُحتسب الهدف.'],
  ['dropbox', 1, 'The attackers have the ball in the penalty area when the referee stops play because of a head injury.', ['Drop ball for the goalkeeper', 'Drop ball for the attackers', 'Indirect free kick to the attackers'], 'If play stops inside the area, the ball is dropped for the defending goalkeeper.', 'المهاجمون يملكون الكرة داخل منطقة الجزاء حين يوقف الحكم اللعب بسبب إصابة في الرأس.', ['إسقاط الكرة للحارس', 'إسقاط الكرة للمهاجمين', 'ركلة حرة غير مباشرة للمهاجمين'], 'إذا توقف اللعب داخل المنطقة تُسقط الكرة لحارس الفريق المدافع.'],
  ['slowsub', 1, 'A player who is being replaced walks off slowly and needs more than ten seconds.', ['His substitute has to wait', 'Yellow card for the substitute', 'The change is cancelled'], 'A newer rule: the substitute must wait at least a minute, until the next stoppage.', 'لاعب يتم استبداله يخرج ببطء ويحتاج إلى أكثر من عشر ثوانٍ.', ['على بديله أن ينتظر', 'بطاقة صفراء للبديل', 'يُلغى التبديل'], 'قاعدة جديدة: ينتظر البديل دقيقة على الأقل، حتى أول توقف بعدها.'],
  ['slowthrow', 1, 'A player wastes time with a throw-in. The referee counts down five seconds, and he still hasn’t thrown.', ['Throw-in to the other team', 'Yellow card, same throw-in', 'Indirect free kick'], 'A newer rule: when the countdown ends, the other team gets the throw.', 'لاعب يضيع الوقت في رمية تماس. يعدّ الحكم خمس ثوانٍ ولم يرمِ بعد.', ['رمية تماس للخصم', 'بطاقة صفراء والرمية نفسها', 'ركلة حرة غير مباشرة'], 'قاعدة جديدة: عند انتهاء العد تنتقل الرمية إلى الخصم.'],
  ['slowgoalkick', 1, 'The goalkeeper wastes time with a goal kick. The referee counts down five seconds, and he still hasn’t kicked.', ['Corner', 'Indirect free kick', 'Yellow card, same goal kick'], 'A newer rule: when the countdown ends, the other team gets a corner.', 'الحارس يضيع الوقت في ركلة مرمى. يعدّ الحكم خمس ثوانٍ ولم يركل بعد.', ['ركلة ركنية', 'ركلة حرة غير مباشرة', 'بطاقة صفراء وركلة المرمى نفسها'], 'قاعدة جديدة: عند انتهاء العد يحصل الخصم على ركنية.'],
  ['dogsogoal', 2, 'The last defender trips a striker who is alone in front of goal. The referee plays advantage, and the striker still scores.', ['Goal and no card', 'Goal and yellow card', 'Goal and red card'], 'A newer rule: the chance wasn’t taken away, so there is no card for it.', 'آخر مدافع يعرقل مهاجماً منفرداً بالمرمى. يترك الحكم اللعب مستمراً فيسجل المهاجم.', ['هدف دون بطاقة', 'هدف وبطاقة صفراء', 'هدف وبطاقة حمراء'], 'قاعدة جديدة: الفرصة لم تضع، فلا بطاقة عليها.'],
  ['trick', 2, 'A defender flicks the ball up with his foot and heads it back, only so that his goalkeeper may catch it.', ['Indirect free kick and yellow card', 'Play on', 'Penalty'], 'A trick to get around the back-pass rule is punished, even if the goalkeeper doesn’t touch the ball.', 'مدافع يرفع الكرة بقدمه ثم يعيدها برأسه فقط كي يمسكها حارسه بيديه.', ['ركلة حرة غير مباشرة وبطاقة صفراء', 'يستمر اللعب', 'ركلة جزاء'], 'الحيلة للالتفاف على قاعدة التمرير إلى الحارس تُعاقب حتى لو لم يلمس الكرة.'],
  ['headback', 0, 'A cross comes in. A defender heads the ball back to his goalkeeper, who catches it.', ['Play on', 'Indirect free kick', 'Yellow card for the defender'], 'Only a deliberate kick with the foot is forbidden. A header is fine.', 'كرة عرضية يعيدها مدافع برأسه إلى حارسه فيمسكها بيديه.', ['يستمر اللعب', 'ركلة حرة غير مباشرة', 'بطاقة صفراء للمدافع'], 'الممنوع هو التمرير المتعمد بالقدم. الرأس مسموح.'],
  ['savedoff', 1, 'A striker is in an offside position when his teammate shoots. The goalkeeper saves, and the ball falls to him.', ['Offside', 'Play on', 'Offside only if he touched the goalkeeper'], 'A save doesn’t cancel the offside. He was ahead when the shot was taken.', 'مهاجم في موقف تسلل لحظة تسديد زميله. يصد الحارس الكرة فتصل إليه.', ['تسلل', 'يستمر اللعب', 'تسلل فقط إن لمس الحارس'], 'صدة الحارس لا تلغي التسلل، فقد كان متقدماً لحظة التسديد.'],
  ['misplay', 2, 'A defender has time, controls the ball and plays a bad pass to a striker who stands in an offside position.', ['Play on', 'Offside', 'Drop ball'], 'The defender played the ball deliberately, so it isn’t offside.', 'مدافع لديه الوقت، يسيطر على الكرة ثم يمررها خطأً إلى مهاجم يقف في موقف تسلل.', ['يستمر اللعب', 'تسلل', 'إسقاط الكرة'], 'المدافع لعب الكرة بإرادته، فلا تسلل.'],
  ['blockview', 1, 'A long shot goes in. A striker in an offside position stood right in front of the goalkeeper and blocked his view.', ['Offside', 'Goal', 'Goal if he didn’t touch the ball'], 'Blocking the goalkeeper’s view is enough, even without touching the ball.', 'تسديدة بعيدة تدخل المرمى، ومهاجم في موقف تسلل يقف أمام الحارس ويحجب رؤيته.', ['تسلل', 'هدف', 'هدف إن لم يلمس الكرة'], 'حجب رؤية الحارس يكفي حتى دون لمس الكرة.'],
  ['postoff', 1, 'A shot hits the post and comes back to a striker who was in an offside position when it was taken. He scores.', ['Offside', 'Goal', 'Drop ball'], 'The post changes nothing: he was ahead when his teammate shot.', 'تسديدة ترتد من القائم إلى مهاجم كان في موقف تسلل لحظة التسديد، فيسجل.', ['تسلل', 'هدف', 'إسقاط الكرة'], 'القائم لا يغير شيئاً: كان متقدماً لحظة تسديد زميله.'],
  ['ownhalfoff', 2, 'A striker stands offside in the other half when the pass is played. He runs back and gets the ball in his own half.', ['Offside', 'Play on', 'Throw-in to the other team'], 'What counts is where he stood when the pass was played. The free kick is taken in his own half.', 'مهاجم في موقف تسلل في نصف ملعب الخصم لحظة التمرير، يعود ويستلم الكرة في نصف ملعبه.', ['تسلل', 'يستمر اللعب', 'رمية تماس للخصم'], 'المهم مكانه لحظة التمرير. وتُنفذ الركلة الحرة في نصف ملعبه.'],
  ['shinpad', 2, 'A defender throws his shin pad at the ball inside his own area and hits it.', ['Penalty', 'Indirect free kick', 'Drop ball'], 'Throwing an object at the ball is a direct free kick, and in his own area a penalty.', 'مدافع يرمي واقي ساقه على الكرة داخل منطقة جزائه فيصيبها.', ['ركلة جزاء', 'ركلة حرة غير مباشرة', 'إسقاط الكرة'], 'رمي شيء على الكرة عقوبته ركلة حرة مباشرة، وفي منطقته ركلة جزاء.'],
  ['shootyellow', 2, 'A player was booked during the match. In the penalty shoot-out he gets another yellow card.', ['He stays on', 'Red card', 'He may not take a kick'], 'Yellow cards from the match don’t count in the shoot-out.', 'لاعب نال بطاقة صفراء في المباراة، ثم نال أخرى أثناء ركلات الترجيح.', ['يبقى في الملعب', 'بطاقة حمراء', 'لا يحق له التسديد'], 'بطاقات المباراة الصفراء لا تُحسب في ركلات الترجيح.'],
  ['earlywhistle', 2, 'The referee gives a goal by mistake before the whole ball has crossed the line. He sees his mistake at once.', ['Drop ball', 'Goal', 'Goal kick'], 'The whistle stopped play too early, so it restarts with a drop ball.', 'الحكم يعلن هدفاً بالخطأ قبل أن تتجاوز الكرة كلها الخط، وينتبه لخطئه فوراً.', ['إسقاط الكرة', 'هدف', 'ركلة مرمى'], 'الصافرة أوقفت اللعب مبكراً، فيُستأنف بإسقاط الكرة.'],
  ['treated', 1, 'A midfielder twists his ankle without a foul and is treated on the pitch. Now he wants to play on.', ['He waits off the pitch for a minute', 'He may stay on', 'He must be replaced'], 'A newer rule: after treatment he leaves and comes back one minute after play restarts.', 'لاعب وسط يلتوي كاحله دون خطأ من أحد ويُعالج في الملعب، ثم يريد المتابعة.', ['ينتظر دقيقة خارج الملعب', 'يحق له البقاء', 'يجب استبداله'], 'قاعدة جديدة: بعد العلاج يخرج ويعود بعد دقيقة من استئناف اللعب.'],
  ['redwarmup', 2, 'A player from the starting eleven is sent off during the warm-up, before kick-off.', ['A named substitute replaces him', 'The team starts with ten', 'The match is postponed'], 'Before kick-off he may be replaced, and it doesn’t cost a substitution.', 'لاعب من التشكيلة الأساسية يُطرد أثناء الإحماء قبل ضربة البداية.', ['يحل مكانه أحد البدلاء', 'يبدأ الفريق بعشرة', 'تؤجل المباراة'], 'قبل البداية يجوز تعويضه، ولا يُحسب ذلك من التبديلات.'],
  ['timeup', 0, 'The referee gives a penalty, and the time is up before it can be taken.', ['The penalty is still taken', 'The match ends at once', 'It becomes a drop ball'], 'The half is extended until the penalty is finished.', 'الحكم يحتسب ركلة جزاء، وينتهي الوقت قبل تنفيذها.', ['تُنفذ ركلة الجزاء', 'تنتهي المباراة فوراً', 'تتحول إلى إسقاط كرة'], 'يُمدد الشوط حتى انتهاء ركلة الجزاء.'],
  ['gksecond', 1, 'The goalkeeper holds the ball, puts it on the ground, dribbles a few metres and picks it up again.', ['Indirect free kick', 'Play on', 'Corner'], 'Once he has let it go, somebody else must touch the ball first.', 'الحارس يمسك الكرة ثم يضعها على الأرض ويجري بها أمتاراً ويمسكها بيديه ثانيةً.', ['ركلة حرة غير مباشرة', 'يستمر اللعب', 'ركلة ركنية'], 'بعد أن يتركها يجب أن يلمسها لاعب آخر أولاً.'],
  ['throwout', 1, 'A throw-in flies along the line and never enters the pitch.', ['The same team throws again', 'Throw-in to the other team', 'Drop ball'], 'The ball was never in play, so the same team throws again.', 'رمية تماس تطير بمحاذاة الخط ولا تدخل الملعب أبداً.', ['يعيد الفريق نفسه الرمية', 'رمية تماس للخصم', 'إسقاط الكرة'], 'الكرة لم تدخل اللعب، فيعيد الفريق نفسه الرمية.'],
  ['cornerpost', 1, 'A corner hits the near post and bounces back to the taker, who crosses it again.', ['Indirect free kick', 'Play on', 'The corner is taken again'], 'The taker can’t touch the ball twice. The post doesn’t count as a player.', 'ركلة ركنية ترتد من القائم القريب إلى منفذها فيرسلها عرضية ثانيةً.', ['ركلة حرة غير مباشرة', 'يستمر اللعب', 'تعاد الركنية'], 'لا يلمس المنفذ الكرة مرتين، والقائم ليس لاعباً.']
].map(x => ({ id: x[0], d: x[1], en: { s: x[2], o: x[3], f: x[4] }, ar: { s: x[5], o: x[6], f: x[7] } }));
function makeLaw(r, law){ return { kind: 'law', d: law.d, id: law.id, law, options: shuffle(r, [0, 1, 2]), right: 0 }; }

return { COLOURS, NAMES, SAYS, TELLS, ELEVENS, GOALS, ARABIC, LAWS, fresh, moves, pairs, tableOf, scoresFor, orders, makeShirts, makeOrder, makeTable, makeLiars, makeEleven, makeGoal, makeNext, makeBoth, makeLaw };
});
