'use strict';
/* TRANSFERS — once a day the clubs of every footballer who may still move are compared with Wikipedia.
   A new club is added to every game when the article says so now and already said so three days
   ago, so a rumour or a joke edit does not get in. If anything is unclear, or Wikipedia cannot be
   reached, the checked data in the project stays as it is. Nothing is saved: the check runs again
   after each start. Honours are not read here; they are part of the checked data. */
const { CLUBS, CAREERS } = require('./career-data.js');
const { SOURCES, CLUB_OF } = require('./career-sources.js');
const M = require('../public/js/mystery-data.js');

const DAY_MS = 86400000, RETRY_MS = 3600000, SETTLE_MS = 3 * DAY_MS;
const LEAGUE_OF = { Q9448: 'pl', Q324867: 'laliga', Q15804: 'seriea', Q82595: 'bundesliga', Q13394: 'ligue1', Q18543: 'mls', Q255633: 'saudi' };

/* The senior clubs in an infobox, in order: [{ title, name, loan }]. */
function clubsIn(text){
  const clean = String(text || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '')
    .replace(/\|\s*(?=(?:years|clubs|caps|goals)\d+\s*=)/g, '\n|');              // some articles keep a whole spell on one line
  const rows = {};
  for (const m of clean.matchAll(/^\s*\|\s*clubs(\d+)\s*=([^\n]*)/gm)){
    const link = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]/.exec(m[2]);
    if (link) rows[m[1]] = { title: tidy(link[1]), name: (link[2] || link[1]).trim(), loan: /→|\bloan\b/i.test(m[2]) };
  }
  return Object.keys(rows).map(Number).sort((a, b) => a - b).map(n => rows[n]);
}
function tidy(title){ const s = title.replace(/_/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); }

/* What comes after the clubs we checked, or null when the article no longer lines up with them. */
function newClubs(id, text){
  const list = clubsIn(text), [, count, last] = SOURCES[id];
  if (list.length < count || list[count - 1].title !== last) return null;
  return list.slice(count);
}

const added = {};                                   // footballer -> clubs added since the checked data
const state = { checkedAt: null, error: null, unclear: [] };

async function describe(wiki, club){
  const key = CLUB_OF[club.title], own = key && CLUBS[key];
  const facts = await wiki.clubFacts(club.title);
  const ar = own ? own[1] : facts && facts.ar;
  if (!ar || !/[\u0600-\u06ff]/.test(ar)) return null;                 // never show half a translation
  return {
    key: key || 'wiki:' + club.title, en: own ? own[0] : club.name, ar, loan: club.loan,
    leagues: facts ? facts.leagues.map(q => LEAGUE_OF[q]).filter(Boolean) : []
  };
}
/* The games share these lists, so everyone gets the new club at once. */
function apply(id, clubs){
  const path = CAREERS[id], had = (added[id] || []).length;
  added[id] = clubs;
  if (path) path.splice(path.length - had, had, ...clubs.map(c => ({ key: c.key, en: c.en, ar: c.ar, loan: c.loan })));
  M.setNewClubs(id, clubs);
}
/* A loan that became a transfer is one stop on the road, not two. */
function stayed(id, clubs){
  const path = CAREERS[id] || [], before = path[path.length - (added[id] || []).length - 1];
  for (let i = clubs.length - 1; i >= 0; i--) if (clubs[i].key === (i ? clubs[i - 1] : before || {}).key) clubs.splice(i, 1);
}
async function check(wiki, now = Date.now()){
  const ids = Object.keys(SOURCES), pages = await wiki.openings(ids.map(id => SOURCES[id][0]));
  const unclear = [];
  for (const id of ids){
    const page = pages.get(SOURCES[id][0]), fresh = page && newClubs(id, page.text);
    if (!fresh){ unclear.push(id); continue; }
    const had = (added[id] || []).map(c => c.key).join();
    if (!fresh.length){ if (had) apply(id, []); continue; }
    const before = newClubs(id, await wiki.openingAt(page.title, new Date(now - SETTLE_MS))) || [];
    const settled = fresh.filter((c, i) => fresh.slice(0, i + 1).every((x, k) => before[k] && before[k].title === x.title));
    const clubs = [];
    for (const c of settled){ const d = await describe(wiki, c); if (!d) break; clubs.push(d); }
    if (clubs.length < fresh.length) unclear.push(id);
    stayed(id, clubs);
    if (clubs.map(c => c.key).join() !== had) apply(id, clubs);
  }
  state.checkedAt = now; state.error = null; state.unclear = unclear;
  return updates();
}
/* What a phone needs to bring its own copy of the footballers up to date. */
function updates(){
  const out = {};
  Object.keys(added).forEach(id => { if (added[id].length) out[id] = added[id].map(c => ({ key: c.key, leagues: c.leagues })); });
  return out;
}
function start(wiki, log){
  const again = ms => { const t = setTimeout(run, ms); t.unref(); };
  async function run(){
    try {
      const got = Object.keys(await check(wiki));
      log(`transfers checked with Wikipedia: ${got.length ? 'new clubs for ' + got.join(', ') : 'nothing new'}${state.unclear.length ? ' · unclear: ' + state.unclear.join(', ') : ''}`);
      again(DAY_MS);
    } catch (e){ state.error = e.message; log('transfer check failed, trying again in an hour: ' + e.message); again(RETRY_MS); }
  }
  again(5000);
}
module.exports = { clubsIn, newClubs, check, updates, start, state };
