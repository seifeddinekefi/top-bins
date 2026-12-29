'use strict';
/* THE WEEKLY LEADERBOARD: matches won against other people since Monday, midnight UTC.
   The free host wipes the server's memory at every restart, so the board is also kept by the visitors:
   each phone saves a signed copy of it and gives it back on its next visit, and the bigger number of
   wins counts for each player. Without the key (WEEK_KEY) nobody can write a copy of their own.
   Phones are known by a scrambled id, so a copy never contains the real one. */
const crypto = require('crypto');
const { BY_HAND, HIDDEN } = require('./weekly-names.js');
const DAY_MS = 86400000, WEEK_MS = 7 * DAY_MS;
const FIRST_MONDAY = Date.UTC(2026, 11, 21);
const KEEP = 200, SHOW = 50, COLORS = 10, MAX_COPY = 40000;

const weekOf = ms => new Date(ms - ((((ms - FIRST_MONDAY) % WEEK_MS) + WEEK_MS) % WEEK_MS)).toISOString().slice(0, 10);   // its Monday
const endOf = week => Date.parse(week) + WEEK_MS;
const plain = name => String(name).trim().toLowerCase();
/* Most wins first, then tournaments won. Only players level on both share a place. */
const better = (a, b) => b.wins - a.wins || b.cups - a.cups;

function create(opts){
  const o = opts || {}, now = o.now || Date.now, byHand = o.byHand || BY_HAND, hidden = new Set((o.hidden || HIDDEN).map(plain));
  const key = o.key || crypto.randomBytes(32).toString('hex');      // no key: copies last only until the next restart
  const hmac = (what, enc) => crypto.createHmac('sha256', key).update(what).digest(enc);
  let week = weekOf(now()), rows = new Map(), copy = null;          // scrambled id -> { name, color, wins, cups }

  function turnPage(){
    const w = weekOf(now());
    if (w !== week){ week = w; rows = new Map(); copy = null; }
  }
  const idOf = device => hmac('phone:' + device, 'hex').slice(0, 16);
  const sorted = () => [...rows].sort((a, b) => better(a[1], b[1]));
  function put(id, row){
    rows.set(id, row);
    if (rows.size > KEEP) rows.delete(sorted().pop()[0]);
    copy = null;
  }
  /* what: { wins, cups } to add for the phone. */
  function add(device, name, color, what){
    turnPage();
    const id = idOf(device), old = rows.get(id) || { wins: 0, cups: 0 };
    put(id, { name, color, wins: old.wins + (what.wins || 0), cups: old.cups + (what.cups || 0) });
  }
  function pack(){
    if (copy) return copy;
    const body = Buffer.from(JSON.stringify({ week, rows: sorted().map(([id, r]) => [id, r.name, r.color, r.wins, r.cups]) })).toString('base64url');
    return (copy = body + '.' + hmac('copy:' + body, 'base64url'));
  }
  /* Takes back a copy this server signed, now or before a restart. Returns whether it was ours and from this week. */
  function restore(text){
    turnPage();
    if (typeof text !== 'string' || text.length > MAX_COPY) return false;
    if (text === copy) return true;
    const [body, sign] = text.split('.'), right = hmac('copy:' + body, 'base64url');
    if (!sign || sign.length !== right.length || !crypto.timingSafeEqual(Buffer.from(sign), Buffer.from(right))) return false;
    const saved = JSON.parse(Buffer.from(body, 'base64url'));
    if (saved.week !== week) return false;
    saved.rows.forEach(([id, name, color, wins, cups]) => {
      const r = rows.get(id);
      if (!r) put(id, { name, color, wins, cups });
      else if (wins > r.wins || cups > r.cups) put(id, { name: r.name, color: r.color, wins: Math.max(wins, r.wins), cups: Math.max(cups, r.cups) });
    });
    return true;
  }
  /* What everyone sees. device: the phone that asks, to mark its own line. */
  function view(device){
    turnPage();
    const me = device && idOf(device);
    const list = sorted().map(([id, r]) => Object.assign({ me: id === me }, r));
    (byHand[week] || []).forEach((h, i) => {                        // added to the player of that name, if they have won again since
      const r = list.find(x => plain(x.name) === plain(h.name));
      if (r){ r.wins += h.wins; r.cups += h.cups || 0; }
      else list.push({ me: false, name: h.name, color: i % COLORS, wins: h.wins, cups: h.cups || 0 });
    });
    const shown = list.filter(r => !hidden.has(plain(r.name))).sort(better);
    shown.forEach((r, i) => { r.place = i && better(shown[i - 1], r) === 0 ? shown[i - 1].place : i + 1; });
    return { week, endsIn: endOf(week) - now(), rows: shown.filter((r, i) => i < SHOW || r.me), copy: pack() };
  }
  return { add, view, restore };
}
module.exports = { create, weekOf, endOf, MAX_COPY };
