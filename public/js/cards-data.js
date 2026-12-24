/* LINK-UP — the football card game: cards, connections and rules, shared by the browser and the server.
   Footballers come from the Mystery Star roster; everything else is defined here. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./mystery-data.js'));
  else root.TB_CARDS = factory(root.TB_MYSTERY);
})(typeof self !== 'undefined' ? self : this, function(M){
'use strict';

/* Change the game here. copies = how many of each card are in the deck. */
const RULES = {
  handSizes: [5, 7, 10],
  handSize: 7,
  turnSeconds: 45,
  turnsPerPlayer: 30,           // after this many turns each, the fewest cards wins
  wrongCardPenalty: 1,          // cards drawn for a wrong card when hints are off
  copies: { player: 1, club: 2, nation: 2, league: 2, honour: 2, red: 6, sub: 6, wild: 8 }
};

const CLUBS = {
  real:      { en: 'Real Madrid', ar: 'ريال مدريد', league: 'laliga', won: ['ucl', 'ucl3'], c: '#f4f1e6' },
  barca:     { en: 'Barcelona', ar: 'برشلونة', league: 'laliga', won: ['ucl', 'ucl3'], c: '#a50044' },
  utd:       { en: 'Manchester United', ar: 'مانشستر يونايتد', league: 'pl', won: ['ucl', 'ucl3'], c: '#da291c' },
  liverpool: { en: 'Liverpool', ar: 'ليفربول', league: 'pl', won: ['ucl', 'ucl3'], c: '#c8102e' },
  chelsea:   { en: 'Chelsea', ar: 'تشيلسي', league: 'pl', won: ['ucl'], c: '#1f5fd0' },
  arsenal:   { en: 'Arsenal', ar: 'أرسنال', league: 'pl', won: [], c: '#ef0107' },
  city:      { en: 'Manchester City', ar: 'مانشستر سيتي', league: 'pl', won: ['ucl'], c: '#6cabdd' },
  bayern:    { en: 'Bayern Munich', ar: 'بايرن ميونخ', league: 'bundesliga', won: ['ucl', 'ucl3'], c: '#dc052d' },
  juventus:  { en: 'Juventus', ar: 'يوفنتوس', league: 'seriea', won: ['ucl'], c: '#d7d7d7' },
  psg:       { en: 'Paris Saint-Germain', ar: 'باريس سان جيرمان', league: 'ligue1', won: ['ucl'], c: '#2a5aa8' },
  inter:     { en: 'Inter Milan', ar: 'إنتر ميلان', league: 'seriea', won: ['ucl', 'ucl3'], c: '#1b6fd1' },
  milan:     { en: 'AC Milan', ar: 'ميلان', league: 'seriea', won: ['ucl', 'ucl3'], c: '#fb090b' }
};
const LEAGUES = {
  pl:         { en: 'Premier League', ar: 'الدوري الإنجليزي', nation: 'EN' },
  laliga:     { en: 'La Liga', ar: 'الدوري الإسباني', nation: 'ES' },
  seriea:     { en: 'Serie A', ar: 'الدوري الإيطالي', nation: 'IT' },
  bundesliga: { en: 'Bundesliga', ar: 'الدوري الألماني', nation: 'DE' },
  ligue1:     { en: 'Ligue 1', ar: 'الدوري الفرنسي', nation: 'FR' }
};
/* Nations that have their own card, with the trophies the national team has won. */
const NATION_WON = {
  BR: ['wc', 'copa'], AR: ['wc', 'copa'], FR: ['wc', 'euro'], EN: ['wc'],
  ES: ['wc', 'euro'], PT: ['euro'], DE: ['wc', 'euro'], IT: ['wc', 'euro']
};
/* European Cup and Champions League both count for ucl / ucl3. */
const HONOURS = {
  wc:    { en: 'World Cup winner', ar: 'بطل كأس العالم', icon: '🌍' },
  ucl:   { en: 'Champions League winner', ar: 'بطل دوري أبطال أوروبا', icon: '🏆' },
  ucl3:  { en: 'Won 3+ Champions Leagues', ar: 'فاز بـ3 ألقاب أو أكثر في دوري الأبطال', icon: '👑' },
  bdor:  { en: 'Ballon d’Or winner', ar: 'فائز بالكرة الذهبية', icon: '🥇' },
  euro:  { en: 'Euro winner', ar: 'بطل أمم أوروبا', icon: '⭐' },
  copa:  { en: 'Copa América winner', ar: 'بطل كوبا أمريكا', icon: '🌎', copies: 1 },
  afcon: { en: 'Africa Cup winner', ar: 'بطل أمم إفريقيا', icon: '🦁', copies: 1 }
};
const UCL3_PLAYERS = new Set(['casillas', 'beckenbauer', 'maldini', 'ramos', 'puyol', 'marcelo', 'pique', 'alves', 'iniesta', 'xavi', 'modric', 'messi', 'ronaldo', 'benzema', 'etoo']);
const SPECIALS = {
  red:  { en: 'Red card', ar: 'بطاقة حمراء', icon: '🟥' },
  sub:  { en: 'Substitution', ar: 'تبديل', icon: '🔄' },
  wild: { en: 'Wild card', ar: 'بطاقة حرة', icon: '🃏' }
};

/* Every distinct card, by id such as "player:messi", "club:real", "wild". */
const CARDS = {};
function add(kind, key, card){
  const id = key ? kind + ':' + key : kind;
  CARDS[id] = Object.assign({ id, kind, key }, card);
}
M.MYSTERY_PLAYERS.forEach(p => add('player', p.id, {
  en: p.name.en, ar: p.name.ar, icon: M.NATIONS[p.nat].flag, nation: p.nat, clubs: p.clubs, leagues: p.leagues,
  won: p.honors.concat(UCL3_PLAYERS.has(p.id) ? ['ucl3'] : [])
}));
Object.keys(CLUBS).forEach(k => add('club', k, Object.assign({ icon: '🛡️', nation: LEAGUES[CLUBS[k].league].nation }, CLUBS[k])));
Object.keys(NATION_WON).forEach(k => add('nation', k, { en: M.NATIONS[k].en, ar: M.NATIONS[k].ar, icon: M.NATIONS[k].flag, won: NATION_WON[k] }));
Object.keys(LEAGUES).forEach(k => add('league', k, Object.assign({ icon: '🏟️' }, LEAGUES[k])));
Object.keys(HONOURS).forEach(k => add('honour', k, HONOURS[k]));
Object.keys(SPECIALS).forEach(k => add(k, '', SPECIALS[k]));

function isSpecial(id){ return !!SPECIALS[id]; }
const ORDER = ['player', 'club', 'nation', 'league', 'honour'];

/* Why two cards connect, or null. `how` names the reason (text: 'cd.how_' + how),
   a and b are card ids in a fixed kind order, x is what they share (a card id), if anything. */
function link(id1, id2){
  let a = CARDS[id1], b = CARDS[id2];
  if (!a || !b) return null;
  if (isSpecial(a.id) || isSpecial(b.id)) return { how: 'any', a: a.id, b: b.id, x: null };
  if (ORDER.indexOf(a.kind) > ORDER.indexOf(b.kind)) [a, b] = [b, a];
  const yes = (how, x) => ({ how, a: a.id, b: b.id, x: x || null });
  if (a.id === b.id) return yes('same');
  const pair = a.kind + '_' + b.kind;
  if (pair === 'player_player'){
    const club = a.clubs.find(c => b.clubs.includes(c));
    if (club) return yes('both_club', 'club:' + club);
    if (a.nation === b.nation) return yes('both_nation', a.nation);
    const lg = a.leagues.find(l => LEAGUES[l] && b.leagues.includes(l));
    return lg ? yes('both_played', 'league:' + lg) : null;
  }
  if (pair === 'club_club') return a.league === b.league ? yes('both_league', 'league:' + a.league) : null;
  const ok = {
    player_club:   () => a.clubs.includes(b.key),
    player_nation: () => a.nation === b.key,
    player_league: () => a.leagues.includes(b.key),
    player_honour: () => a.won.includes(b.key),
    club_nation:   () => a.nation === b.key,
    club_league:   () => a.league === b.key,
    club_honour:   () => a.won.includes(b.key),
    nation_league: () => b.nation === a.key,
    nation_honour: () => a.won.includes(b.key)
  }[pair];
  return ok && ok() ? yes(pair) : null;
}
function cardName(id, lang){
  const c = CARDS[id];
  if (c) return lang === 'ar' ? c.ar : c.en;
  const n = M.NATIONS[id];
  return n ? (lang === 'ar' ? n.ar : n.en) : '';
}
/* The full deck as a list of card ids. */
function deckList(){
  const out = [];
  Object.keys(CARDS).forEach(id => {
    const n = CARDS[id].copies || RULES.copies[CARDS[id].kind];
    for (let i = 0; i < n; i++) out.push(id);
  });
  return out;
}
return { RULES, CARDS, link, isSpecial, cardName, deckList };
});
