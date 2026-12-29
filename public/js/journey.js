/* A FOOTBALLER'S JOURNEY from club to club, for Career Path and Daily Career. A mystery shirt changes colours at
   every stop of a winding road, and at the end the footballer steps into the light.
   window.TB_JOURNEY: html(options), and secondsToName: when the name appears in the reveal. */
(function(){
'use strict';
const { t, L } = window.TB_I18N;
const TB = window.TB, A = window.TB_ART, K = window.TB_CLUBS;
const { esc, initials } = TB;
const NATIONS = window.TB_CARDS.NATION_KITS, PLAIN = ['trim', '#ffffff', '#1d5c3b', '#1d5c3b'], HIDDEN = ['trim', '#2b3f37', '#1a2a23', '#b8cfc4'];
const SECONDS_TO_NAME = 1.3;

const clubShirt = (name, letters) => A.shirt(K.shirtKit(name) || ['trim', '#3c5a4d', '#ffffff', '#ffffff'], letters);
const footballerShirt = p => A.shirt(NATIONS[p.nat] || PLAIN, initials(typeof p.name === 'string' ? p.name : L(p.name)));

/* The road snakes: left to right, then right to left. i: the stop's number from 0. */
function place(i, cols){
  const row = Math.floor(i / cols), at = i % cols;
  return { row: row + 1, col: (row % 2 ? cols - 1 - at : at) + 1 };
}
function roadHTML(o){
  const wide = window.innerWidth > 600, cols = wide ? Math.min(7, o.count) : o.count <= 5 ? o.count : 4, last = o.clubs.length - 1;
  let out = '';
  for (let i = 0; i < o.count; i++){
    const c = o.clubs[i], at = place(i, cols), was = i ? place(i - 1, cols) : at, now = i === last && !o.reveal;
    const turn = i + 1 < o.count && place(i + 1, cols).row !== at.row, from = was.row !== at.row ? 'up' : was.col < at.col ? 'start' : 'end';
    out += `<li class="jr-stop${c ? '' : ' hid'}${now ? ' now' : ''}${i ? ' from-' + from : ''}${now && o.fresh ? ' new' : ''}${turn ? ' turn' : ''}" style="grid-area:${at.row}/${at.col};--i:${i}"${c ? '' : ' aria-hidden="true"'}>
      ${K.shield(c ? c.en : '')}<span class="${c ? TB.longWord(L(c), 11) : ''}">${c ? esc(L(c)) + (c.loan ? ` <small>${esc(t('cp.loan'))}</small>` : '') : ''}</span>${now && o.fresh && i ? '<i class="jr-ball" aria-hidden="true">⚽</i>' : ''}</li>`;
  }
  return `<ol class="jr-road" style="--cols:${cols}">${out}</ol>`;
}
/* o: clubs (shown so far), count (all of them), head (small text), fresh (play the animation),
   note (html under the club's name), time { left, full } in seconds,
   reveal { name, nat, title, note (html), good } once the answer is known. */
function html(o){
  const c = o.clubs[o.clubs.length - 1], r = o.reveal;
  const time = o.time ? `<i class="jr-time" aria-hidden="true"><i style="animation-duration:${o.time.full}s;animation-delay:${(o.time.left - o.time.full).toFixed(2)}s"></i></i>` : '';
  const top = r
    ? `<div class="jr-star" role="status"><div class="jr-cast">${o.fresh ? (o.clubs.length ? o.clubs.slice(-4).map(x => clubShirt(x.en, '?')) : [A.shirt(HIDDEN, '?')]).map((x, i) => `<span style="--n:${i}">${x}</span>`).join('') : ''}<span class="it">${footballerShirt(r)}</span></div>
        <p class="kicker">${esc(r.title)}</p><h2 class="jr-name" dir="auto">${esc(r.name)}</h2><div class="jr-who">${r.note || ''}</div></div>`
    : `<div class="jr-now"><div class="jr-shirt">${clubShirt(c.en, '?')}</div><div class="jr-text"><p class="kicker">${esc(o.head)}</p>
        <h2 class="jr-club" dir="auto">${esc(L(c))}</h2>${c.loan ? `<span class="jr-loan">${esc(t('cp.loan'))}</span>` : ''}${o.note || ''}</div></div>`;
  return `<section class="jr${r ? ' reveal' + (r.good ? ' good' : '') : ''}${o.fresh ? ' fresh' : ''}">${top}${o.count ? roadHTML(o) : ''}${time}</section>`;
}
/* Daily Star: what is known about the footballer so far. facts: [{ label, text, sure }], text empty while unknown.
   nat: his country once it is known, and the shirt takes its colours. */
function dossier(o){
  const shirt = o.nat ? A.shirt(NATIONS[o.nat] || PLAIN, '?') : A.shirt(HIDDEN, '?');
  return `<section class="jr${o.fresh ? ' fresh' : ''}"><div class="jr-now"><div class="jr-shirt">${shirt}</div><div class="jr-text"><p class="kicker">${esc(o.head)}</p>
    <h2 class="jr-club">${esc(o.title)}</h2></div></div>
    <dl class="jr-facts">${o.facts.map((f, i) => `<div class="${!f.text ? 'none' : f.sure ? 'sure' : 'part'}" style="--i:${i}"><dt>${esc(f.label)}</dt><dd>${esc(f.text || '?')}</dd></div>`).join('')}</dl></section>`;
}
window.TB_JOURNEY = { html, dossier, footballerShirt, secondsToName: SECONDS_TO_NAME };
})();
