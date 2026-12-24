'use strict';
/* Reads the opening section of Wikipedia articles, many per request, and waits when Wikipedia asks. */
const API = 'https://en.wikipedia.org/w/api.php';
const DATA = 'https://www.wikidata.org/w/api.php';
const AGENT = 'football-party-game/1.0 (daily data check)';
const BATCH = 25;
const pause = ms => new Promise(done => { const t = setTimeout(done, ms); if (t.unref) t.unref(); });

async function api(base, params, tries = 5){
  const url = base + '?' + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let n = 1; ; n++){
    const res = await fetch(url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(25000) });
    if (res.ok) return res.json();
    if (n >= tries || (res.status !== 429 && res.status < 500)) throw new Error('HTTP ' + res.status);
    const asked = Number(res.headers.get('retry-after'));
    await res.arrayBuffer();
    await pause(Math.min(300, Math.max(5 * n, asked || 0)) * 1000);
  }
}
/* titles -> Map(title asked for -> { title, text, time }). Renamed articles are followed. */
async function openings(titles){
  const out = new Map();
  for (let i = 0; i < titles.length; i += BATCH){
    const part = titles.slice(i, i + BATCH), params = {
      action: 'query', prop: 'revisions', rvprop: 'content|timestamp', rvslots: 'main', rvsection: '0', redirects: '1', titles: part.join('|')
    };
    const moved = {}, pages = {};
    for (let more = {}; more; ){
      const data = await api(API, { ...params, ...more }), q = data.query || {};
      [...(q.normalized || []), ...(q.redirects || [])].forEach(r => { moved[r.from] = r.to; });
      (q.pages || []).forEach(p => { if (p.revisions) pages[p.title] = p.revisions[0]; });
      more = data.continue;
    }
    part.forEach(asked => {
      let title = asked;
      for (let hop = 0; moved[title] && hop < 4; hop++) title = moved[title];
      const rev = pages[title];
      if (rev) out.set(asked, { title, text: rev.slots.main.content, time: rev.timestamp });
    });
  }
  return out;
}
/* The same opening as it stood at an earlier moment, or null. */
async function openingAt(title, date){
  const data = await api(API, {
    action: 'query', prop: 'revisions', rvprop: 'content|timestamp', rvslots: 'main', rvsection: '0', rvlimit: '1', redirects: '1',
    rvstart: date.toISOString(), titles: title
  });
  const page = data.query && data.query.pages && data.query.pages[0];
  return page && page.revisions ? page.revisions[0].slots.main.content : null;
}
/* Club article -> its Arabic name and the Wikidata ids of its leagues. */
async function clubFacts(title){
  const data = await api(DATA, { action: 'wbgetentities', sites: 'enwiki', titles: title, props: 'labels|claims', languages: 'ar|en' });
  const item = Object.values(data.entities || {})[0];
  if (!item || item.missing !== undefined) return null;
  const leagues = ((item.claims || {}).P118 || []).filter(c => !(c.qualifiers && c.qualifiers.P582))
    .map(c => c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).filter(Boolean);
  return { ar: item.labels && item.labels.ar ? item.labels.ar.value : null, leagues };
}
module.exports = { openings, openingAt, clubFacts };
