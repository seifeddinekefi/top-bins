'use strict';
/* The long list of footballers and the search that finds them. Run: node tools/test-players.js */
const M = require('../public/js/mystery-data.js');
const data = require('../public/js/footballers.js');
const S = require('../public/js/player-search.js');
let pass = 0, fail = 0;
function ok(cond, msg){ if (cond) pass++; else { fail++; console.log('  ✗ ' + msg); } }
const names = (q, skip) => S.find(q, skip).map(id => M.findPlayer(id).name.en);

/* before the long list has arrived */
ok(!M.wide() && names('salah')[0] === 'Mohamed Salah' && names('buffon').length === 1, 'the built-in footballers can be found without the list');
const curated = M.MYSTERY_PLAYERS.map(p => JSON.stringify(p));
M.addPlayers(data);
ok(M.wide() && M.everyone().length > 5000, 'thousands of footballers: ' + M.everyone().length);
ok(M.MYSTERY_PLAYERS.length === 64 && M.MYSTERY_PLAYERS.every((p, i) => JSON.stringify(p) === curated[i]), 'the checked footballers stay as they were');

const ids = new Set(), same = new Map();
M.everyone().forEach(e => {
  const p = M.findPlayer(e.id);
  if (!p || ids.has(e.id)){ ok(false, 'missing or twice: ' + e.id); return; }
  ids.add(e.id);
  if (!(p.name.en && p.name.ar && M.NATIONS[p.nat] && M.POSITIONS[p.pos] && (p.attrs.gk || p.attrs.df || p.attrs.mf || p.attrs.fw))) ok(false, 'incomplete: ' + e.id + ' ' + e.en);
  if (p.clubs.some(k => !M.findQuestion('club_' + k)) || p.leagues.some(k => !M.findQuestion('league_' + k)) || p.honors.some(k => !M.findQuestion(k))) ok(false, 'unknown flag: ' + e.en);
  const key = [p.name.en, p.nat, p.pos, p.born].join();
  if (same.has(key)) ok(false, 'cannot be told apart: ' + key);
  same.set(key, 1);
});
ok(M.MYSTERY_PLAYERS.every(p => ids.has(p.id)), 'every checked footballer is on the list');
ok(['constructor', '__proto__'].every(k => M.findPlayer(k) === null && M.findQuestion(k) === null), 'built-in object names are not footballers');
ok(M.findPlayer('nobody') === null && M.answerQuestion('wc', 'nobody') === false, 'unknown ids are refused');

/* what people type */
ok(S.find('').length === 0 && S.find('m').length === 0, 'nothing is suggested before two letters');
[['zidane', 'Zinedine Zidane'], ['MBAPPE', 'Kylian Mbappé'], ['mbape', 'Kylian Mbappé'], ['ozil', 'Mesut Özil'], ['rabah madjer', 'Rabah Madjer'], ['madjer', 'Rabah Madjer'],
 ['iniseta', 'Andrés Iniesta'], ['peter crouch', 'Peter Crouch'], ['crouch pet', 'Peter Crouch'], ['زيدان', 'Zinedine Zidane'], ['محمد صلاح', 'Mohamed Salah'], ['ibrahimovic', 'Zlatan Ibrahimović'],
 ['etoo', "Samuel Eto'o"], ['aboutrika', 'Mohamed Aboutrika'], ['ziyech', 'Hakim Ziyech'], ['belloumi', 'Lakhdar Belloumi']
].forEach(([typed, want]) => ok(names(typed).includes(want), `"${typed}" finds ${want}: ${names(typed)}`));
ok(names('ronaldo')[0] === 'Cristiano Ronaldo' && names('ronaldo').includes('Ronaldo Nazário'), 'famous footballers come first: ' + names('ronaldo'));
ok(!S.find('salah', ['salah']).includes('salah') && S.find('mo').length === 8, 'used ones are left out, and the list stays short');
ok(S.find('zzzzqqq').length === 0, 'nonsense finds nobody');

/* answers about footballers from the long list */
const id = name => M.everyone().find(e => e.en === name).id;
[['Peter Crouch', 'nat_en', true], ['Peter Crouch', 'fw', true], ['Peter Crouch', 'club_liverpool', true], ['Peter Crouch', 'ucl', false], ['Peter Crouch', 'league_pl', true], ['Peter Crouch', 'club_chelsea', false],
 ['Rabah Madjer', 'nat_africa', true], ['Rabah Madjer', 'ucl', true], ['Rabah Madjer', 'afcon', true], ['Rabah Madjer', 'league_pl', false],
 ['Mesut Özil', 'wc', true], ['Mesut Özil', 'club_arsenal', true], ['Petr Čech', 'gk', true], ['Andriy Shevchenko', 'bdor', true], ['Edinson Cavani', 'nat_sa', true], ['Mario Götze', 'wcfinal', true],
 ['Oliver Kahn', 'era_2010', false], ['Oliver Kahn', 'era_2000', true], ['Hakim Ziyech', 'club_chelsea', true]
].forEach(([who, q, want]) => ok(M.answerQuestion(q, id(who)) === want, `${who}: ${q} should be ${want}`));

/* the 46 other footballers on Link-Up cards were checked one by one: both lists must agree */
const P = require('../public/js/cards-people.js');
P.FOOTBALLERS.forEach(([, en, , nat, clubs, leagues, won]) => {
  const e = M.everyone().find(x => S.fold(x.en) === S.fold(en === 'Raúl' ? 'Raúl González' : en));
  if (!e){ ok(false, 'not on the long list: ' + en); return; }
  const p = M.findPlayer(e.id), big = clubs.filter(k => M.findQuestion('club_' + k)), lg = leagues, tro = won.filter(k => k !== 'ucl3');
  const eq = (a, b) => a.slice().sort().join() === b.slice().sort().join();
  ok(p.nat === nat && eq(p.clubs, big) && eq(p.leagues.filter(k => k !== 'mls' && k !== 'saudi'), lg) && eq(p.honors, tro),
    `${en} agrees with the card: ${p.nat} ${p.clubs} | ${p.leagues} | ${p.honors}  /  ${nat} ${big} | ${lg} | ${tro}`);
});
console.log(`Long list: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
