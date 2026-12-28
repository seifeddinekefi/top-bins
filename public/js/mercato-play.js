/* MERCATO, the football between the goals: who has the ball, where everyone stands, what the numbers say.
   No drawing here (mercato-cup.js does that) and nothing random: the same match gives the same passes on every phone.
   Places are in % of the pitch: side 0 attacks to the right, side 1 to the left. */
(function(root, make){
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.TB_MERCATO_PLAY = make();
})(this, function(){
'use strict';
const DEEP = { GK: 5, DF: 20, MF: 34, FW: 45 };       // where each line stands at kick-off
const LEAN = { GK: 0.05, DF: 0.45, MF: 0.62, FW: 0.72 }; // how far each line follows an attack
const BACK = { GK: 0.05, DF: 0.26, MF: 0.42, FW: 0.24 }; // and comes back to defend
const FRONT = { GK: 0, DF: 0.3, MF: 0.65, FW: 1 };
const SHOOTS = { GK: 74, DF: 79, MF: 82, FW: 86 };     // how close to the goal each of them shoots from
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function dice(text){
  let h = 7;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
}
/* teams: two lists of { id, pos }. events: goals and chances in order. step: minutes between two passes. */
function create({ key, teams, events, step }){
  const rnd = dice(key), dots = [[], []];
  teams.forEach((team, side) => {
    const lines = {};
    team.forEach(p => { (lines[p.pos] = lines[p.pos] || []).push(p); });
    team.forEach((p, i) => { const line = lines[p.pos]; dots[side].push({ id: p.id, pos: p.pos, i, lane: p.pos === 'GK' ? 50 : (line.indexOf(p) + 1) / (line.length + 1) * 100 }); });
  });
  /* The tide: how far the game has moved towards one goal. Built together with the passes. */
  const touches = [], tide = [[0, 50]], runs = [];
  const flow = min => {
    let i = 1; while (i < tide.length && tide[i][0] <= min) i++;
    const a = tide[i - 1], b = tide[i] || a, f = b[0] > a[0] ? (min - a[0]) / (b[0] - a[0]) : 1;
    return a[1] + (b[1] - a[1]) * clamp(f, 0, 1);
  };
  const near = side => dots[side].reduce((m, d, i) => (FRONT[d.pos] > FRONT[dots[side][m].pos] ? i : m), 0);
  /* The next man: further forward as the attack goes on, never the same one twice. */
  function next(side, last, far){
    const list = dots[side].map((d, i) => ({ i, w: i === last ? 0 : 0.08 + Math.max(0, 1 - Math.abs(FRONT[d.pos] - far) * 1.6) * (d.pos === 'GK' ? 0.25 : 1) }));
    let r = rnd() * list.reduce((n, x) => n + x.w, 0);
    return (list.find(x => (r -= x.w) < 0) || list[list.length - 1]).i;
  }
  const towards = (side, far) => (side ? 100 - far : far);
  let min = 0, side = rnd() < 0.5 ? 0 : 1, last = near(side);
  touches.push({ min: 0, side, i: last });
  events.filter(e => !e.half).concat({ min: 90, stop: true }).forEach(e => {
    const shooter = e.stop ? -1 : Math.max(0, dots[e.side].findIndex(d => d.id === e.id));
    const gap = e.min - min, n = Math.max(e.stop ? 1 : gap < 3 ? 2 : 4, Math.round(gap / step)), build = e.stop ? 0 : Math.min(4, Math.ceil(n * 0.7));
    let spell = 2 + Math.floor(rnd() * 4), far = 0.35;
    for (let k = 1; k < n; k++){
      const at = min + gap * k / n, ready = n - k < build;
      if (ready && side !== e.side){ side = e.side; last = -1; far = 0.4; spell = 9; }
      else if (!ready && --spell < 0){ side = 1 - side; last = -1; far = 0.25; spell = 2 + Math.floor(rnd() * 4); }
      far = Math.min(1, far + 0.16 + rnd() * 0.12);
      last = next(side, ready && n - k === 1 ? shooter : last, ready ? 0.6 : far);
      if (ready && n - k === 1 && last === shooter && dots[side].length > 1) last = (shooter + 1) % dots[side].length;
      touches.push({ min: at, side, i: last });
      tide.push([at, towards(side, ready ? 80 - (n - k) * 7 : 34 + far * 34 + rnd() * 8)]);
    }
    if (e.stop) return;
    touches.push({ min: e.min, side: e.side, i: shooter, shot: true });
    tide.push([e.min, towards(e.side, 88)]);
    runs.push({ min: e.min, side: e.side, i: shooter, at: [towards(e.side, SHOOTS[dots[e.side][shooter].pos]), 34 + rnd() * 32] });
    /* Afterwards: kick-off for the other team, or their goalkeeper has it. */
    side = 1 - e.side; min = e.min;
    const keeper = dots[side].findIndex(d => d.pos === 'GK');
    last = e.goal || keeper < 0 ? near(side) : keeper;
    tide.push([e.min + step * 0.6, e.goal ? 50 : towards(e.side, 66)]);
    touches.push({ min: e.min + 1e-4, side, i: last, restart: !!e.goal });
  });
  touches.sort((a, b) => a.min - b.min);
  tide.sort((a, b) => a[0] - b[0]);

  /* Where one footballer stands at a minute. */
  function spot(side, i, min){
    const d = dots[side][i], x = flow(min), wave = Math.sin(min * 0.8 + i * 2.1 + side * 3) * (d.pos === 'GK' ? 0.6 : 3), home = side ? 100 - DEEP[d.pos] : DEEP[d.pos];
    const edge = d.pos === 'GK' ? 4 : 11, at = [clamp(home + (x - 50) * ((x > 50) === !side ? LEAN : BACK)[d.pos] + wave, edge, 100 - edge), clamp(d.lane + Math.cos(min * 0.6 + i * 1.7 + side) * (d.pos === 'GK' ? 3 : 7), 8, 90)];
    /* The one who is about to shoot runs to his place in time. */
    const run = runs.filter(r => r.side === side && r.i === i && Math.abs(r.min - min) < step * 1.4).sort((a, b) => Math.abs(a.min - min) - Math.abs(b.min - min))[0];
    if (!run) return at;
    const w = 1 - Math.abs(run.min - min) / (step * 1.4), near = w * w * (3 - 2 * w);
    return [at[0] + (run.at[0] - at[0]) * near, at[1] + (run.at[1] - at[1]) * near];
  }
  const holderAt = min => { let k = 0; while (k + 1 < touches.length && touches[k + 1].min <= min) k++; return k; };
  /* The ball in open play: at somebody's feet, then on its way to the next one. */
  function ball(min){
    const k = holderAt(min), a = touches[k], b = touches[k + 1], from = a.restart && min - a.min < step * 0.5 ? [50, 50] : spot(a.side, a.i, min);
    const feet = p => [clamp(p[0] + (a.side ? -2.4 : 2.4), 1, 99), p[1] + 2];
    if (!b) return { at: feet(from), side: a.side, i: a.i };
    const f = clamp((min - a.min) / (b.min - a.min || 1), 0, 1), go = clamp((f - 0.45) / 0.55, 0, 1), to = spot(b.side, b.i, b.min), p = feet(from), q = [clamp(to[0] + (b.side ? -2.4 : 2.4), 1, 99), to[1] + 2];
    return { at: [p[0] + (q[0] - p[0]) * go, p[1] + (q[1] - p[1]) * go], side: a.side, i: go > 0 ? -1 : a.i };
  }
  /* What the score graphic says at a minute: possession in %, shots and shots on target. */
  function numbers(min, seen){
    const own = [15, 15], shots = [0, 0], target = [0, 0];
    touches.forEach((a, k) => { if (a.min < min) own[a.side] += Math.min(min, (touches[k + 1] || { min: 90 }).min) - a.min; });
    events.slice(0, seen).forEach(e => { if (e.half) return; shots[e.side]++; if (e.goal || e.how === 'save') target[e.side]++; });
    const all = own[0] + own[1], home = Math.round(own[0] / all * 100);
    return { ball: [home, 100 - home], shots, target };
  }
  return { dots, touches, spot, ball, numbers, flow };
}
/* What a goal means, in one word: hat, lead, level, back (one behind again) or more. */
function meaning(goals){
  const g = goals[goals.length - 1], own = goals.filter(x => x.side === g.side).length, other = goals.length - own;
  if (goals.filter(x => x.id === g.id && x.side === g.side).length === 3) return 'hat';
  if (own === other) return 'level';
  if (own === other + 1) return goals.length === 1 ? 'first' : 'lead';
  return own < other ? (other - own === 1 ? 'back' : 'hope') : 'more';
}
return { create, dice, meaning };
});
