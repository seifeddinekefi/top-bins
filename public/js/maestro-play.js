/* EL MAESTRO, the live challenges: who runs where, and what really happens to a pass. Pure logic, no drawing.
   Metres: x goes across the pitch (0 to 68), y is the distance from the other team's goal line. Times are seconds.
   Every path is { p: [[t, x, y], ...] }: straight between the points, standing still after the last one. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TB_MAESTRO_PLAY = factory();
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';
const W = 68;
const BALL = { slow: 7, roll: 3, max: 27 };                        // m/s lost per second, metres it rolls past the tap, top speed
const MAN = { mate: { v: 7.6, react: 0.12, reach: 0.9 }, foe: { v: 6.2, react: 0.6, reach: 0.8 }, keeper: { v: 6.4, react: 0.3, reach: 1.3 } };
const ASLEEP = 0.9;                                                 // seconds until a teammate who isn't running sees the ball coming
const LATE = 2.2;                                                   // how long players still chase a ball that has stopped

const between = (r, a, b) => a + r() * (b - a);
const pick = (r, list) => list[Math.floor(r() * list.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function shuffle(r, list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function at(path, t){
  const p = path.p;
  if (t <= p[0][0]) return { x: p[0][1], y: p[0][2] };
  for (let i = 1; i < p.length; i++) if (t <= p[i][0]){
    const a = p[i - 1], b = p[i], k = (t - a[0]) / (b[0] - a[0]);
    return { x: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k };
  }
  const e = p[p.length - 1];
  return { x: e[1], y: e[2] };
}
function speed(path, t){ const a = at(path, t - 0.05), b = at(path, t + 0.05); return { x: (b.x - a.x) * 10, y: (b.y - a.y) * 10 }; }
/* How far p is from the line between a and b. */
function off(p, a, b){
  const dx = b.x - a.x, dy = b.y - a.y, k = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - a.x - k * dx, p.y - a.y - k * dy);
}
function until(make, tries){ for (let i = 0; i < (tries || 4000); i++){ const x = make(i); if (x) return x; } throw new Error('El Maestro: no challenge found'); }

/* ---------------- THE KILLER PASS: one runner, one gap, one moment ---------------- */
/* The line: the second-last defender, the goalkeeper included. */
const lineOf = spots => spots.map(p => p.y).sort((a, b) => a - b)[1];
/* A rolling ball from a towards aim. */
function roll(a, aim){
  const d = Math.max(1, gap(a, aim)), v = Math.min(BALL.max, Math.sqrt(2 * BALL.slow * (d + BALL.roll))), stop = v / BALL.slow, ux = (aim.x - a.x) / d, uy = (aim.y - a.y) / d;
  return { stop, where(t){ const k = Math.min(t, stop), s = v * k - BALL.slow * k * k / 2; return { x: a.x + ux * s, y: a.y + uy * s }; } };
}
/* What happens when the ball is played at t0 to the spot aim. Whoever can be first on the ball gets it.
   why: in (through!), offside, cut, keeper, feet (received in front of the defence), nobody */
function pass(s, t0, aim){
  const from = at(s.me, t0), ball = roll({ x: from.x, y: from.y - 0.9 }, aim), end = ball.stop + LATE;
  const men = s.mates.map((m, i) => ({ kind: 'mate', i, path: m })).concat(s.foes.map((m, i) => ({ kind: i === s.foes.length - 1 ? 'keeper' : 'foe', i, path: m })));
  men.forEach(m => {
    const k = MAN[m.kind], p = at(m.path, t0), v = speed(m.path, t0);
    m.slow = m.kind === 'mate' && !(m.path.run && t0 >= m.path.p[1][0]) ? ASLEEP : k.react;
    m.start = p; m.free = { x: p.x + v.x * m.slow, y: p.y + v.y * m.slow }; m.t = Infinity;
  });
  const line = lineOf(men.filter(m => m.kind !== 'mate').map(m => m.start));
  let first = null;
  for (let t = 0.05; t <= end && !first; t += 0.05){
    const b = ball.where(t);
    if (b.y < 0 || b.x < 0 || b.x > W) break;
    for (const m of men){
      const k = MAN[m.kind];
      if (m.kind === 'keeper' && b.y > 17) continue;
      if (m.kind === 'mate' && m.path.run && aim.y < line - 2 && b.y > line - 1.6) continue;      // on his way through, he lets the ball run past him
      const near = t < m.slow ? { x: m.start.x + (m.free.x - m.start.x) * t / m.slow, y: m.start.y + (m.free.y - m.start.y) * t / m.slow } : m.free;
      const need = gap(near, b) - k.reach - Math.max(0, t - m.slow) * k.v;
      if (need <= 0 && (!first || need < first.need)) first = { m, t, spot: b, need };
    }
  }
  const out = { t0, aim, from, ball, line, men, end: first ? first.t : Math.min(end, ball.stop + 0.6) };
  if (!first) return Object.assign(out, { ok: false, why: 'nobody', spot: ball.where(out.end) });
  const m = first.m;
  Object.assign(out, { who: m.kind, i: m.i, spot: first.spot });
  out.why = m.kind === 'keeper' ? 'keeper' : m.kind === 'foe' ? 'cut' : m.start.y < line - 0.05 ? 'offside' : first.spot.y > line - 1.5 ? 'feet' : 'in';
  out.ok = out.why === 'in';
  return out;
}
/* A finger is not a boot, so the tap says who you mean: on a running teammate, or on the way in front of him, is a pass into the
   space he runs to. Anywhere else the ball goes to the spot itself. Tapped a little early, number 8 keeps the ball for a moment.
   When to play it, and to whom, is still up to you. */
function helped(s, t0, aim){
  const plain = pass(s, t0, aim), far = KILLER.help[s.d];
  if (plain.ok) return plain;
  const way = m => { const p = at(m, t0), v = speed(m, t0); return { p, v, to: y => ({ x: clamp(p.x + v.x / (v.y || -1) * (y - p.y), 2, W - 2), y }) }; };
  const meant = s.mates.filter(m => { if (!m.run || t0 < m.p[1][0]) return false; const k = way(m); return k.v.y < -1 && off(aim, k.p, k.to(3)) <= far; });
  for (let wait = 0; wait <= KILLER.wait[s.d] + 0.01 && t0 + wait < s.T; wait += 0.15){
    const line = lineOf(s.foes.map(f => at(f, t0 + wait)));
    for (const m of meant) for (let y = line - 5; y >= 5; y -= 2.5){ const r = pass(s, t0 + wait, way(m).to(y)); if (r.ok) return r; }
  }
  return plain;
}
/* slow: how fast time runs while a teammate starts his run, for SLOWED seconds of play. help: metres a tap may be off. wait: how long he keeps the ball.
   fair: how often a person with normal reactions should get it right */
const KILLER = { T: [6.6, 7, 6.6], runs: [1, 2, 2], slow: [0.45, 0.55, 0.7], help: [5, 4, 3], wait: [0.6, 0.45, 0.45], fair: [[0.58, 0.8], [0.42, 0.62], [0.24, 0.44]] };
const SLOWED = 1.3;
const goes = s => s.mates.filter(m => m.run).map(m => m.p[1][0]);
/* The clock on the wall and the clock of the play: { total, play(seconds on the wall), wall(seconds of play) } */
function clock(s){
  const starts = goes(s), slow = KILLER.slow[s.d], line = [[0, 0]];
  for (let t = 0, w = 0; t < s.T - 1e-6; t += 0.05){ w += 0.05 / (starts.some(g => t >= g - 1e-6 && t < g + SLOWED) ? slow : 1); line.push([w, Math.min(s.T, t + 0.05)]); }
  const turn = (v, a, b) => { const i = line.findIndex(p => p[a] >= v); if (i < 0) return line[line.length - 1][b]; if (!i) return 0; const p = line[i - 1], q = line[i]; return p[b] + (q[b] - p[b]) * (v - p[a]) / (q[a] - p[a] || 1); };
  return { total: line[line.length - 1][0], play: w => turn(w, 0, 1), wall: t => turn(t, 1, 0) };
}
/* Somebody who does what the instructions say: sees a run start, needs a moment, and taps in front of the runner. */
function person(r, s, c, m){
  const n = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const quick = r(), t = Math.min(s.T - 0.05, c.play(c.wall(m.p[1][0]) + Math.max(0.3, 0.45 + quick * 0.75 + n() * 0.25))), p = at(m, t);
  return { t, aim: { x: p.x + n() * 2.3, y: Math.max(3, p.y - 7 + n() * 3.5) } };
}
function drawKiller(r, d){
    const T = KILLER.T[d];
    const L = between(r, 22, 26), me = { p: [[0, between(r, 25, 43), between(r, 45, 48)]] };
    me.p.push([T, me.p[0][1] + between(r, -3, 3), me.p[0][2] - 2.5]);
    /* the back four moves sideways together and steps up or drops */
    const mid = between(r, 31, 37), xs = [-18, -6.5, 6.5, 18].map(x => mid + x + between(r, -2.2, 2.2)), t1 = between(r, 1.6, 2.6), t2 = between(r, 3.4, 4.4);
    const sway = between(r, -3, 3), step1 = between(r, -1.5, 2), step2 = between(r, -2, 1.5);
    const foes = xs.map(x => { const y = L + between(r, -0.5, 0.9); return { p: [[0, x, y], [t1, x + sway, y + step1], [t2, x + sway * 0.3, y + step1 + step2], [T, x + sway * 0.6, y + step1 + step2 - 0.8]] }; });
    /* two in front of them, in the way of the easy pass */
    for (let i = 0; i < 2; i++){ const x = between(r, 14, 54), y = L + between(r, 8, 13); foes.push({ p: [[0, x, y], [T / 2, x + between(r, -5, 5), y + between(r, -1, 2)], [T, x + between(r, -5, 5), y]] }); }
    foes.push({ p: [[0, 34, 4], [T, 34 + sway * 0.4, 5]] });
    /* each runner waits some metres in front of the line, moves sideways, then bursts through it: that is the sign to wait for.
       The others only come to ask for the ball. */
    const when = shuffle(r, d ? [1.5, 3.9] : [between(r, 1.6, 3)]), all = when.length + (d ? 1 : 2), mates = [];
    for (let i = 0; i < all; i++){
      const run = i < when.length, x = between(r, 9, 59), y = L + between(r, 6.5, 9.5), drift = between(r, -6, 6);
      if (!run){ mates.push({ p: [[0, x, y + 2], [T / 2, clamp(x + drift, 8, 60), y + 3], [T, clamp(x + drift * 0.4, 8, 60), y + 4]] }); continue; }
      const go = when[i] + between(r, -0.2, 0.3), dx = between(r, -2.2, 2.2), v = between(r, 6, 7), far = Math.min(T - go, 2.6);
      mates.push({ run: true, p: [[0, x, y], [go, clamp(x + drift, 8, 60), y + between(r, -0.4, 1)], [go + far, clamp(x + drift + dx * far, 5, 63), y - v * far]] });
    }
    return { kind: 'killer', d, T, me, mates, foes };
}
/* Is it a fair one? Played by invented people with normal reactions. Slow: done once by tools/build-maestro-scenes.js. */
function checkKiller(s, r){
  const d = s.d, mates = s.mates, runs = mates.filter(m => m.run), c = clock(s), N = 60;
  if (mates.some((m, i) => mates.some((n, j) => j > i && [0, 1, 2, 3, 4, 5].some(t => gap(at(m, t), at(n, t)) < 4)))) return null;
  /* offside comes late enough after the start of the run to see it, think and tap */
  if (runs.some(m => at(m, m.p[1][0] + 0.7).y < lineOf(s.foes.map(f => at(f, m.p[1][0] + 0.7))))) return null;
  const won = [];
  for (let i = 0; i < N; i++){
    if (i === 15 && won.length / 15 < KILLER.fair[d][0] - 0.3) return null;
    const a = person(r, s, c, runs[i % runs.length]), x = helped(s, a.t, a.aim); if (x.ok) won.push({ t: a.t, x: x.aim.x, y: x.aim.y });
  }
  if (won.length / N < KILLER.fair[d][0] || won.length / N > KILLER.fair[d][1]) return null;
  /* a pass before anybody runs must not be the trick */
  const first = Math.min(...goes(s)); let early = 0;
  for (let i = 0; i < 24; i++) if (helped(s, between(r, 0.3, first - 0.25), { x: between(r, 8, 60), y: between(r, 6, 22) }).ok) early++;
  if (early > 2) return null;
  /* the best pass: the one with the most good ones around it */
  const score = g => won.filter(h => Math.abs(h.t - g.t) < 0.2 && gap(h, g) < 4).length;
  const best = won.filter(g => pass(s, Math.round(g.t * 10) / 10, { x: Math.round(g.x), y: Math.round(g.y) }).ok).reduce((a, g) => { const n = score(g); return n > a.n ? Object.assign({ n }, g) : a; }, { n: 0 });
  return best.n ? [Math.round(best.t * 10), Math.round(best.x), Math.round(best.y)] : null;
}

/* ---------------- MAN MARKING: follow your men through the crowd ---------------- */
const TRACK = { all: [8, 9, 10], mine: [3, 3, 4], show: 2.2, run: [5.5, 6.5, 7], v: [5.2, 6.4, 7.2] };
function makeTrack(r, d){
  const n = TRACK.all[d], box = [13, 55, 7, 39], T = TRACK.show + TRACK.run[d], dt = 0.1;
  return until(() => {
    const men = [];
    for (let i = 0; i < 300 && men.length < n; i++){ const p = { x: between(r, box[0], box[1]), y: between(r, box[2], box[3]) }; if (men.every(m => gap(m, p) > 5)) men.push(p); }
    if (men.length < n) return null;
    men.forEach(m => { const a = between(r, 0, 6.283); m.a = a; m.turn = between(r, -0.8, 0.8); m.path = [[0, m.x, m.y], [TRACK.show, m.x, m.y]]; });
    for (let t = TRACK.show + dt; t < T + dt / 2; t += dt){
      const v = TRACK.v[d] * Math.min(1, (t - TRACK.show) / 0.5) * Math.min(1, (T - t) / 0.4 + 0.1);
      men.forEach((m, i) => {
        if (r() < 0.05) m.turn = between(r, -1.3, 1.3);
        m.a += m.turn * dt;
        let vx = Math.cos(m.a), vy = Math.sin(m.a);
        /* keep apart and inside, so that nobody is ever lost inside somebody else */
        men.forEach((o, j) => { if (j !== i){ const g = gap(m, o); if (g < 5){ vx += (m.x - o.x) / g * (5 - g) * 0.9; vy += (m.y - o.y) / g * (5 - g) * 0.9; } } });
        if (m.x < box[0]) vx += 1.5; if (m.x > box[1]) vx -= 1.5; if (m.y < box[2]) vy += 1.5; if (m.y > box[3]) vy -= 1.5;
        const l = Math.hypot(vx, vy) || 1; m.a = Math.atan2(vy, vx); m.nx = m.x + vx / l * v * dt; m.ny = m.y + vy / l * v * dt;
      });
      men.forEach(m => { m.x = m.nx; m.y = m.ny; m.path.push([t, m.x, m.y]); });
      if (men.some((m, i) => men.some((o, j) => j > i && gap(m, o) < 2.2))) return null;
    }
    return { kind: 'track', d, T, show: TRACK.show, men: men.map(m => ({ p: m.path })), mine: shuffle(r, men.map((m, i) => i)).slice(0, TRACK.mine[d]).sort((a, b) => a - b) };
  });
}

/* ---------------- VAR ROOM: who was offside when the ball was played? ---------------- */
const VAR = { gap: [[1.5, 2.4], [0.95, 1.5], [0.6, 0.95]], after: [0.8, 0.8, 0.8], kick: 2.6 };
function makeVar(r, d){
  const K = VAR.kick, T = K + VAR.after[d], good = r() < 0.25, n = 3;
  return until(() => {
    const line = between(r, 20, 28), who = good ? -1 : Math.floor(r() * n), xs = shuffle(r, [14, 29, 44, 56]).slice(0, n);
    const go = (x, y, vx, vy) => ({ p: [[0, x - vx * K, y - vy * K], [T, x + vx * (T - K), y + vy * (T - K)]], k: { x, y } });
    /* the one who was offside slows down and somebody else sprints, so the last picture often points at the wrong man */
    const fast = pick(r, [0, 1, 2].filter(i => i !== who)), trick = r() < 0.8;
    const mates = xs.map((x, i) => { const m = between(r, VAR.gap[d][0], VAR.gap[d][1]), v = trick && i === fast ? between(r, 6, 7.4) : trick && i === who ? between(r, 0, 1.5) : between(r, 1.5, 5); return go(x + between(r, -1.5, 1.5), i === who ? line - m : line + m + (i !== fast && r() < 0.35 ? between(r, 0, 2.5) : 0), between(r, -1.2, 1.2), -v); });
    const last = between(r, 18, 50), foes = [go(last, line, between(r, -0.8, 0.8), between(r, -1.6, 1.4))];
    for (let i = 0; i < 3; i++) foes.push(go(between(r, 12, 58), line + between(r, 0.7, 4.5), between(r, -0.8, 0.8), between(r, -1.6, 1.4)));
    const passer = go(between(r, 20, 48), line + between(r, 15, 19), between(r, -1, 1), -1.5);
    const all = mates.concat(foes, passer);
    if (all.some((a, i) => all.some((b, j) => j > i && gap(a.k, b.k) < 3))) return null;
    foes.push(go(between(r, 31, 37), 3, 0, 0));
    return { kind: 'var', d, T, kick: K, mates, foes, passer, line, options: [0, 1, 2, -1], right: who };
  });
}

/* ---------------- BUILD-UP: reach number 9 in a few passes. Every red player cuts out a ball that passes close. ---------------- */
const PLAN = { mates: [6, 7, 7], foes: [6, 7, 10], steps: [3, 3, 4], cut: 2, sure: [1.85, 2.2] };
const cutBy = (s, a, b) => s.foes.findIndex(f => off(f, s.nodes[a], s.nodes[b]) < PLAN.cut);
function drawPlan(r, d){
  const n = PLAN.mates[d], nodes = [{ x: between(r, 20, 48), y: between(r, 43, 46) }], goal = { x: between(r, 22, 46), y: between(r, 7, 12) };
  for (let i = 0; i < 60 && nodes.length < n; i++){ const p = { x: between(r, 8, 60), y: between(r, 13, 42) }; if (nodes.concat(goal).every(q => gap(p, q) > 8)) nodes.push(p); }
  nodes.push(goal);
  const foes = [];
  for (let i = 0; i < 60 && foes.length < PLAN.foes[d]; i++){ const p = { x: between(r, 8, 60), y: between(r, 9, 42) }; if (nodes.every(q => gap(p, q) > 3.8) && foes.every(q => gap(p, q) > 4)) foes.push(p); }
  return { kind: 'plan', d, nodes, foes, steps: PLAN.steps[d], goal: n };
}
/* One way that is short enough, two at most, a wrong turn to take, and no pass that is too close to call. Gives that way. */
function checkPlan(s){
  const n = s.goal, nodes = s.nodes;
  if (nodes.length !== PLAN.mates[s.d] + 1 || s.foes.length < PLAN.foes[s.d]) return null;
  const open = nodes.map(() => []);
  for (let a = 0; a <= n; a++) for (let b = a + 1; b <= n; b++){
    const near = Math.min(...s.foes.map(f => off(f, nodes[a], nodes[b])));
    if (near > PLAN.sure[0] && near < PLAN.sure[1]) return null;
    if (near >= PLAN.cut){ open[a].push(b); open[b].push(a); }
  }
  const dist = nodes.map(() => 99), ways = nodes.map(() => 0); dist[0] = 0; ways[0] = 1;
  for (let q = [0]; q.length;){ const a = q.shift(); open[a].forEach(b => { if (dist[b] === 99){ dist[b] = dist[a] + 1; q.push(b); } if (dist[b] === dist[a] + 1) ways[b] += ways[a]; }); }
  if (dist[n] !== s.steps || ways[n] > 2 || open[0].length < 2) return null;
  const way = [n];
  for (let a = n; a; ){ const b = open[a].find(q => dist[q] === dist[a] - 1); way.unshift(b); a = b; }
  return way;
}

/* ---------------- Scenes that were checked before: maestro-scenes.js keeps only the number each one grows from ---------------- */
function dice(seed){ let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function flip(s){
  const p = q => { if (q) q.x = W - q.x; }, path = m => m.p.forEach(k => { k[1] = W - k[1]; });
  if (s.kind === 'killer'){ path(s.me); s.mates.concat(s.foes).forEach(path); p(s.best); } else s.nodes.concat(s.foes).forEach(p);
  return s;
}
/* row: [seed, ...best] for a killer pass, [seed] for a build-up. Half of them are turned left to right. */
function scene(kind, d, row, turned){
  const s = (kind === 'killer' ? drawKiller : drawPlan)(dice(row[0]), d);
  if (kind === 'killer') s.best = { t: row[1] / 10, x: row[2], y: row[3] }; else s.way = checkPlan(s);
  return turned ? flip(s) : s;
}

/* ---------------- BLIND PASS: look over your shoulder, then play it without looking ---------------- */
const BLIND = { look: [2.6, 2.3, 2], dark: [1.5, 1.7, 1.9], near: [5.2, 4.4, 3.7], mates: [3, 4, 4], foes: [4, 5, 5] };
function makeBlind(r, d){
  const A = BLIND.look[d], T = A + BLIND.dark[d];
  return until(() => {
    const go = v => { const a = between(r, 0, 6.283), x = between(r, 9, 59), y = between(r, 9, 38), vx = Math.cos(a) * v, vy = Math.sin(a) * v; return { p: [[0, x, y], [T, x + vx * T, y + vy * T]] }; };
    const all = [], n = BLIND.mates[d], times = [0, A / 2, A, (A + T) / 2, T];
    const fits = (m, i) => { const e = at(m, T); return e.x > 7 && e.x < 61 && e.y > 6 && e.y < 40 && all.every((o, j) => times.every(t => gap(at(m, t), at(o, t)) > (i < n && j < n ? 9 : 3.5))); };
    for (let i = 0; i < n + BLIND.foes[d]; i++){
      let m = null;
      for (let k = 0; k < 80 && !m; k++){ const x = i < n ? go(between(r, 3.2, 5)) : go(between(r, 1, 3.5)); if (fits(x, i)) m = x; }
      if (!m) return null;
      all.push(m);
    }
    const mates = all.slice(0, n), foes = all.slice(n);
    const ask = Math.floor(r() * n);
    if (gap(at(mates[ask], A), at(mates[ask], T)) < BLIND.near[d] + 0.4) return null;      // where he was last seen is not good enough
    return { kind: 'blind', d, look: A, T, mates, foes, me: { x: 34, y: 47 }, ask, near: BLIND.near[d] };
  });
}

return { W, MAN, KILLER, SLOWED, PLAN, at, speed, gap, off, pass, helped, clock, person, goes, lineOf, cutBy, shuffle, roll, drawKiller, checkKiller, drawPlan, checkPlan, dice, scene, makeTrack, makeVar, makeBlind };
});
