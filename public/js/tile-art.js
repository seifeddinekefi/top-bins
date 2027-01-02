/* A small scene for each game on the home page, at the top of its sheet and in the rooms, made of the same shirts, shields
   and badges as the games themselves. The page asks for one with data-scene="name". */
(function(){
'use strict';
const A = window.TB_ART;
const DARK = ['trim', '#2b3f37', '#1a2a23', '#dbe9e1'];
const badge = (letters, color, ink, cls) => `<i class="crest${cls || ''}" style="--c:${color};--ci:${ink}">${letters}</i>`;
const ball = '<b class="sc-ball">⚽</b>';
const SCENES = {
  coach: () => window.TB_MAESTRO_SCREEN.COACH,
  cards: () => '<span class="mini-cards"><i></i><i></i><i></i></span>',
  lots: () => `${A.shirt(['trim', '#e8413a', '#fff', '#fff'], '9')}${A.shirt(['trim', '#ffd34d', '#1d5c3b', '#1d5c3b'], '10')}${A.shirt(['trim', '#3d8bff', '#fff', '#fff'], '7')}<em>31M</em>`,
  /* six guesses, each one with coloured clues */
  daily: () => `${A.shirt(DARK, '?')}<span class="sc-marks"><i class="yes">✓</i><i class="no">✕</i><i class="part">≈</i><i class="yes">✓</i><i class="yes">✓</i><i class="part">≈</i></span>`,
  road: () => `<span class="sc-road">${A.club(['stripes', '#004d98', '#a50044'], 'Barcelona')}${A.club(['plain', '#c8102e', '#c8102e'], 'Liverpool')}${A.hidden()}</span>`,
  journey: () => `${A.shirt(['stripes', '#ffffff', '#1d1d1d', '#1d1d1d'], '?')}<span class="sc-road">${A.club(['stripes', '#111111', '#ffffff'], 'Juventus')}${ball}${A.hidden()}</span>`,
  mind: () => window.TB_MIND_SCREEN.PROFESSOR,
  hidden: () => `<span class="sc-light"></span>${A.shirt(DARK, '?')}<em>?</em><em>?</em>`,
  impostor: () => `${badge('SM', '#3d8bff', '#fff')}${badge('?', '#ff5252', '#fff', ' sc-spy')}${badge('AL', '#ffd34d', '#2a1f00')}`,
  quiz: () => `<span class="sc-line">${badge('SM', '#ff5252', '#fff')}${ball}${badge('AL', '#3d8bff', '#fff')}<em>42</em></span>`
};
window.TB.scene = name => SCENES[name]();
document.querySelectorAll('[data-scene]').forEach(el => { el.innerHTML = SCENES[el.dataset.scene](); el.classList.add('sc-' + el.dataset.scene); });
})();
