'use strict';
/* EL MAESTRO, how hard the challenges really are: learned from players' right and wrong answers.
   maestro-iq.js starts from our own estimates. After each match a phone sends its answers, without a name or an id, and this
   file works out how much harder or easier each kind of challenge is than we thought (marginal maximum likelihood, one small
   step for each match). Only running totals are kept: nothing in them belongs to one player.
   Like the weekly leaderboard, the totals live in memory and in signed copies on visitors' phones, because the free host
   forgets everything when it restarts. */
const crypto = require('crypto');
const IQ = require('../public/js/maestro-iq.js');
const KINDS = IQ.KINDS, N = KINDS.length, VERSION = 2;              // a new VERSION starts again: needed when our estimates or the kinds change
const DOUBT = 0.4;                                                  // how far off our estimates may well be, in steps of 15 points
const MOST = 1.2, MAX_COPY = 8000, MAX_ANSWERS = 16, PER_MINUTE = 40;

const empty = () => ({ n: 0, info: Array.from({ length: N }, () => Array(N).fill(0)), pull: Array(N).fill(0) });
const copyOf = t => ({ n: t.n, info: t.info.map(r => r.slice()), pull: t.pull.slice() });
function addTo(a, b){
  a.n += b.n;
  for (let i = 0; i < N; i++){ a.pull[i] += b.pull[i]; for (let j = 0; j < N; j++) a.info[i][j] += b.info[i][j]; }
  return a;
}
/* Solves (info + doubt) x = pull. */
function solve(t){
  const a = t.info.map((r, i) => r.map((x, j) => x + (i === j ? 1 / (DOUBT * DOUBT) : 0)).concat(t.pull[i]));
  for (let i = 0; i < N; i++) for (let k = i + 1; k < N; k++){ const f = a[k][i] / a[i][i]; for (let j = i; j <= N; j++) a[k][j] -= f * a[i][j]; }
  const x = Array(N).fill(0);
  for (let i = N - 1; i >= 0; i--){ let s = a[i][N]; for (let j = i + 1; j < N; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; }
  return x;
}
/* Only what the game itself can have written. */
const whole = (x, from, to) => Number.isInteger(x) && x >= from && x <= to;
const okAnswer = a => Array.isArray(a) && a.length === 5 && KINDS.includes(a[0]) && whole(a[1], 0, 2) && typeof a[2] === 'number' && a[2] >= 0 && a[2] <= 1 && whole(a[3], 0, 12) && typeof a[4] === 'number' && a[4] >= 0 && a[4] <= 15;      // clues not seen: some careers are long
const okMatch = m => Array.isArray(m) && m.length > 0 && m.length <= MAX_ANSWERS && m.every(okAnswer);

function create(opts){
  const o = opts || {}, now = o.now || Date.now, key = o.key || crypto.randomBytes(32).toString('hex'), boot = crypto.randomBytes(6).toString('hex');
  const sign = body => crypto.createHmac('sha256', key).update('maestro:' + body).digest('base64url');
  let base = empty(), since = empty(), copy = null, minute = 0, taken = 0;        // from a copy, and counted since this start
  const total = () => addTo(copyOf(base), since);
  function tune(){
    copy = null;
    IQ.tune(Object.fromEntries(solve(total()).map((x, i) => [KINDS[i], Math.round(Math.max(-MOST, Math.min(MOST, x)) * 1000) / 1000])));
  }
  tune();

  /* match: this match's answers. past: the same player's matches before it, which say how good they already were. */
  function add(match, past){
    if (!okMatch(match) || !Array.isArray(past) || past.length >= IQ.KEEP || !past.every(okMatch)) return false;
    const m = Math.floor(now() / 60000);
    if (m !== minute){ minute = m; taken = 0; }
    if (++taken > (o.perMinute || PER_MINUTE)) return false;          // more than could be playing: somebody is sending made-up matches
    const at = KINDS.map(k => IQ.shift()[k] || 0), push = Array(N).fill(0);
    /* what this match adds: what all the answers say together, less what the earlier ones already said */
    const count = (list, sign) => IQ.pushes(list).forEach((x, i) => { push[KINDS.indexOf(list[i][0])] += sign * x; }), before = [].concat(...past);
    count(before.concat(match), 1); count(before, -1);
    const lean = push.reduce((s, x, i) => s + x * at[i], 0);
    for (let i = 0; i < N; i++){ since.pull[i] += push[i] + push[i] * lean; for (let j = 0; j < N; j++) since.info[i][j] += push[i] * push[j]; }
    since.n++;
    tune();
    return true;
  }
  function pack(){
    if (copy) return copy;
    const t = total(), cut = x => Math.round(x * 1000) / 1000;
    const body = Buffer.from(JSON.stringify({ v: VERSION, boot, n: t.n, info: t.info.map((r, i) => r.slice(0, i + 1).map(cut)), pull: t.pull.map(cut) })).toString('base64url');
    return (copy = body + '.' + sign(body));
  }
  /* Takes back a copy signed here before a restart. The one with the most matches wins. Copies are never added together,
     because most of them count the same matches. */
  function restore(text){
    if (typeof text !== 'string' || text.length > MAX_COPY) return false;
    const [body, mark] = text.split('.'), right = sign(body);
    if (!mark || mark.length !== right.length || !crypto.timingSafeEqual(Buffer.from(mark), Buffer.from(right))) return false;
    const s = JSON.parse(Buffer.from(body, 'base64url'));
    if (s.v !== VERSION || s.boot === boot || s.n <= base.n) return false;
    /* a copy from before a new kind of challenge was added: nothing is known about that one yet */
    while (s.pull.length < N){ s.pull.push(0); s.info.push(Array(s.pull.length).fill(0)); }
    base = { n: s.n, pull: s.pull, info: s.info.map((r, i) => Array.from({ length: N }, (x, j) => (j <= i ? r[j] : s.info[j][i]))) };
    tune();
    return true;
  }
  const view = () => ({ shift: IQ.shift(), matches: base.n + since.n, copy: pack() });
  return { add, restore, view };
}
module.exports = { create, MAX_COPY };
