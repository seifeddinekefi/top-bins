/* EL ÚLTIMO — the football card game: cards, connections and rules, shared by the browser and the server.
   Footballers come from the Mystery Star roster and cards-people.js (with the coaches); the rest is defined here. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./mystery-data.js'), require('./cards-people.js'), require('./cards-careers.js'));
  else root.TB_CARDS = factory(root.TB_MYSTERY, root.TB_CARD_PEOPLE, root.TB_CARD_CAREERS);
})(typeof self !== 'undefined' ? self : this, function(M, PEOPLE, CAREERS){
'use strict';

/* Change the game here. copies = how many of each card are in the deck. */
const RULES = {
  handSizes: [5, 7, 10],
  handSize: 7,
  turnSeconds: 45,
  missedTurns: 3,               // turns in a row that may run out before the player is removed
  wrongCardPenalty: 1,          // cards drawn for a wrong card when hints are off
  catchAfterMs: 2000,           // head start to press "Last card!" before others can catch you
  caughtPenalty: 2,             // cards drawn when caught
  penaltyCards: 2,              // each penalty card adds this many
  copies: { player: 1, coach: 1, club: 2, nation: 1, league: 4, honour: 3, red: 12, sub: 12, wild: 24, pen: 9, swap: 5 }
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
  milan:     { en: 'AC Milan', ar: 'ميلان', league: 'seriea', won: ['ucl', 'ucl3'], c: '#fb090b' },
  atletico:  { en: 'Atlético Madrid', ar: 'أتلتيكو مدريد', league: 'laliga', won: [], c: '#cb3524' },
  dortmund:  { en: 'Borussia Dortmund', ar: 'بوروسيا دورتموند', league: 'bundesliga', won: ['ucl'], c: '#fde100' },
  napoli:    { en: 'Napoli', ar: 'نابولي', league: 'seriea', won: [], c: '#12a0d7' },
  roma:      { en: 'Roma', ar: 'روما', league: 'seriea', won: [], c: '#8e1f2f' },
  marseille: { en: 'Marseille', ar: 'مارسيليا', league: 'ligue1', won: ['ucl'], c: '#2faee0' },
  ajax:      { en: 'Ajax', ar: 'أياكس', league: null, nation: 'NL', won: ['ucl', 'ucl3'], c: '#d2122e' },
  porto:     { en: 'Porto', ar: 'بورتو', league: null, nation: 'PT', won: ['ucl'], c: '#1f6fd0' },
  tottenham:  { en: 'Tottenham Hotspur', ar: 'توتنهام هوتسبير', league: 'pl', won: [], c: '#dfe3ee' },
  leverkusen: { en: 'Bayer Leverkusen', ar: 'باير ليفركوزن', league: 'bundesliga', won: [], c: '#e32221' },
  sevilla:    { en: 'Sevilla', ar: 'إشبيلية', league: 'laliga', won: [], c: '#f0e9e9' },
  valencia:   { en: 'Valencia', ar: 'فالنسيا', league: 'laliga', won: [], c: '#f2a33a' },
  fiorentina: { en: 'Fiorentina', ar: 'فيورنتينا', league: 'seriea', won: [], c: '#7a4fc0' },
  monaco:     { en: 'Monaco', ar: 'موناكو', league: 'ligue1', won: [], c: '#e51b22' },
  benfica:    { en: 'Benfica', ar: 'بنفيكا', league: null, nation: 'PT', won: ['ucl'], c: '#e0202a' },
  sporting:   { en: 'Sporting CP', ar: 'سبورتينغ لشبونة', league: null, nation: 'PT', won: [], c: '#0b8a5a' }
};
/* Clubs missing from a Mystery Star footballer's own list: not used in that game, or a squad place without a league match. */
const ALSO_PLAYED_FOR = {
  casillas: ['porto'], courtois: ['atletico'], alisson: ['roma'], rudiger: ['roma'], cole: ['roma'], koulibaly: ['napoli'],
  carvalho: ['porto', 'monaco'], maradona: ['napoli', 'sevilla'], debruyne: ['napoli'], rodri: ['atletico'], bellingham: ['dortmund'],
  haaland: ['dortmund'], salah: ['roma', 'fiorentina'], lewandowski: ['dortmund'], drogba: ['marseille'], zlatan: ['ajax'],
  batistuta: ['roma', 'fiorentina'], chiellini: ['roma', 'fiorentina'], ramos: ['sevilla'], alves: ['sevilla'], modric: ['tottenham'],
  kane: ['tottenham'], yaya: ['monaco'], fabregas: ['monaco'], mbappe: ['monaco'], henry: ['monaco'], dias: ['benfica'],
  figo: ['sporting'], ronaldo: ['sporting'],
  // from cards-people.js: signed by the club, but never played a match for it
  aubameyang: ['milan'], benatia: ['marseille'], deco: ['benfica']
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
  ES: ['wc', 'euro'], PT: ['euro'], DE: ['wc', 'euro'], IT: ['wc', 'euro'], NL: ['euro'],
  UY: ['wc', 'copa'], MA: ['afcon']
};
/* European Cup and Champions League both count for ucl / ucl3. */
const HONOURS = {
  wc:    { en: 'World Cup winner', ar: 'بطل كأس العالم', icon: '🌍' },
  ucl:   { en: 'Champions League winner', ar: 'بطل دوري أبطال أوروبا', icon: '🏆' },
  ucl3:  { en: 'Won 3+ Champions Leagues', ar: 'فاز بـ3 ألقاب أو أكثر في دوري الأبطال', icon: '👑' },
  bdor:  { en: 'Ballon d’Or winner', ar: 'فائز بالكرة الذهبية', icon: '🥇' },
  euro:  { en: 'Euro winner', ar: 'بطل أمم أوروبا', icon: '⭐' },
  copa:  { en: 'Copa América winner', ar: 'بطل كوبا أمريكا', icon: '🌎', copies: 2 },
  afcon: { en: 'Africa Cup winner', ar: 'بطل أمم إفريقيا', icon: '🦁', copies: 2 }
};
const UCL3_PLAYERS = new Set(['casillas', 'beckenbauer', 'maldini', 'ramos', 'puyol', 'marcelo', 'pique', 'alves', 'iniesta', 'xavi', 'modric', 'messi', 'ronaldo', 'benzema', 'etoo']);
const SPECIALS = {
  red:  { en: 'Red card', ar: 'بطاقة حمراء', icon: '🟥' },
  sub:  { en: 'Substitution', ar: 'تبديل', icon: '🔄' },
  pen:  { en: 'Penalty', ar: 'ركلة جزاء', icon: '+2' },
  swap: { en: 'Transfer', ar: 'انتقال', icon: '🔀' },
  wild: { en: 'Wild card', ar: 'بطاقة حرة', icon: '🃏' }
};

/* Every distinct card, by id such as "player:messi", "club:real", "wild". */
const CARDS = {};
function add(kind, key, card){
  const id = key ? kind + ':' + key : kind;
  CARDS[id] = Object.assign({ id, kind, key }, card);
}
M.MYSTERY_PLAYERS.forEach(p => add('player', p.id, {
  en: p.name.en, ar: p.name.ar, nation: p.nat, clubs: p.clubs, leagues: p.leagues,
  more: ALSO_PLAYED_FOR[p.id], won: p.honors.concat(UCL3_PLAYERS.has(p.id) ? ['ucl3'] : [])
}));
PEOPLE.FOOTBALLERS.forEach(([id, en, ar, nation, clubs, leagues, won]) => add('player', id, { en, ar, nation, clubs, leagues, won, more: ALSO_PLAYED_FOR[id] }));
PEOPLE.COACHES.forEach(([id, en, ar, nation, clubs, leagues, won, teams]) => add('coach', id, { en, ar, nation, clubs, leagues, won, teams }));
/* Clubs without a card, on the people who share them. */
Object.keys(CAREERS).forEach(key => CAREERS[key][2].split(' ').forEach(id => {
  const c = CARDS['player:' + id] || CARDS['coach:' + id];
  (c.other = c.other || []).push(key);
}));
/* The look of a card: [pattern, colour, second colour, lettering]. Colours only, never a real badge or shirt design.
   Patterns are drawn in app.css (.k-…). Clubs get a shield, countries and their footballers a shirt. */
const CLUB_KITS = {
  real: ['trim', '#f7f5ec', '#c9a227'], barca: ['stripes', '#004d98', '#a50044'], utd: ['chief', '#da291c', '#141414'],
  liverpool: ['trim', '#c8102e', '#f6eb61'], chelsea: ['trim', '#034694', '#ffffff'], arsenal: ['sides', '#ef0107', '#ffffff'],
  city: ['chief', '#6cabdd', '#1c2c5b'], bayern: ['base', '#dc052d', '#0066b2'], juventus: ['stripes', '#f5f5f5', '#111111'],
  psg: ['band', '#0b2a5b', '#da291c'], inter: ['stripes', '#0068a8', '#111111'], milan: ['stripes', '#d8101f', '#111111'],
  atletico: ['stripes', '#cb3524', '#ffffff'], dortmund: ['chief', '#fde100', '#111111'], napoli: ['trim', '#12a0d7', '#ffffff'],
  roma: ['halves', '#8e1f2f', '#f0bc42'], marseille: ['base', '#ffffff', '#2faee0'], ajax: ['band', '#ffffff', '#d2122e'],
  porto: ['stripes', '#ffffff', '#0a4fa3'], tottenham: ['base', '#ffffff', '#132257'], leverkusen: ['halves', '#e32221', '#111111'],
  sevilla: ['trim', '#ffffff', '#d00027'], valencia: ['trim', '#ffffff', '#111111'], fiorentina: ['trim', '#50308f', '#ffffff'],
  monaco: ['halves', '#e51b22', '#ffffff'], benfica: ['trim', '#d8101f', '#ffffff'], sporting: ['stripes', '#008057', '#ffffff']
};
const NATION_KITS = {
  IT: ['trim', '#1f66c1', '#ffffff', '#ffffff'], ES: ['trim', '#c60b1e', '#ffc400', '#ffd84d'], DE: ['chief', '#ffffff', '#1b1b1b', '#111111'],
  BE: ['trim', '#b5121b', '#fdda25', '#fdda25'], BR: ['trim', '#ffdf00', '#009739', '#00602b'], NL: ['trim', '#ff6a13', '#1b1b1b', '#1b1b1b'],
  EN: ['trim', '#ffffff', '#14284b', '#14284b'], CA: ['trim', '#d52b1e', '#ffffff', '#ffffff'], PT: ['base', '#a5122a', '#046a38', '#ffffff'],
  SN: ['trim', '#ffffff', '#00853f', '#00853f'], AR: ['stripes', '#ffffff', '#8cc4ec', '#10233f'], FR: ['trim', '#21304f', '#ffffff', '#ffffff'],
  HR: ['checks', '#ffffff', '#e4002b', '#0b1f5c'], CI: ['trim', '#f77f00', '#009e60', '#0b3b24'], NO: ['trim', '#ba0c2f', '#00205b', '#ffffff'],
  EG: ['trim', '#ce1126', '#111111', '#ffffff'], PL: ['trim', '#ffffff', '#dc143c', '#c30f33'], CM: ['trim', '#007a5e', '#ce1126', '#fcd116'],
  SE: ['trim', '#fecc02', '#006aa7', '#004f7d'], DZ: ['trim', '#ffffff', '#006233', '#006233'], CZ: ['trim', '#d7141a', '#11457e', '#ffffff'],
  CR: ['trim', '#ce1126', '#002b7f', '#ffffff'], MA: ['trim', '#c1272d', '#006233', '#ffffff'], UY: ['trim', '#7cb9e8', '#111111', '#111111'],
  WA: ['trim', '#c8102e', '#00843d', '#ffffff'], UA: ['trim', '#ffd500', '#005bbb', '#004a99'], LR: ['stripes', '#ffffff', '#bf0a30', '#002868'],
  NG: ['trim', '#008751', '#ffffff', '#ffffff'], SC: ['trim', '#0b2545', '#ffffff', '#ffffff'],
  RU: ['trim', '#b3121f', '#ffffff', '#ffffff'], DK: ['trim', '#c8102e', '#ffffff', '#ffffff'], SI: ['trim', '#ffffff', '#2a8c5a', '#1d5c3b'],
  PY: ['stripes', '#ffffff', '#d52b1e', '#0038a8'], CL: ['trim', '#d52b1e', '#0039a6', '#ffffff'], CH: ['trim', '#d8232a', '#ffffff', '#ffffff'],
  CO: ['trim', '#fcd116', '#003893', '#003893'], US: ['trim', '#ffffff', '#1f2f5c', '#1f2f5c'], IE: ['trim', '#169b62', '#ffffff', '#ffffff'],
  MX: ['trim', '#006847', '#ce1126', '#ffffff'], BA: ['trim', '#002f6c', '#fecb00', '#ffffff'], JP: ['trim', '#1b2a7a', '#ffffff', '#ffffff'],
  AU: ['trim', '#ffcd00', '#00843d', '#00593a'], RS: ['trim', '#c6363c', '#ffffff', '#ffffff'], AT: ['trim', '#ed2939', '#ffffff', '#ffffff'],
  FI: ['trim', '#ffffff', '#003580', '#003580'], RO: ['trim', '#fcd116', '#ce1126', '#002b7f'], SK: ['trim', '#0b4ea2', '#ffffff', '#ffffff'],
  GH: ['trim', '#ffffff', '#111111', '#111111'], AL: ['trim', '#d8121b', '#111111', '#ffffff'], TN: ['trim', '#ffffff', '#e70013', '#c30010'],
  HU: ['trim', '#ce2939', '#477050', '#ffffff'], EC: ['trim', '#ffdd00', '#034ea2', '#034ea2'], AM: ['trim', '#d90012', '#f2a800', '#ffffff'],
  KR: ['trim', '#c60c30', '#111111', '#ffffff'], NIR: ['trim', '#00843d', '#ffffff', '#ffffff'], BG: ['trim', '#ffffff', '#00966e', '#00664a'],
  GE: ['trim', '#ffffff', '#e8112d', '#c30f28'], GA: ['trim', '#fcd116', '#009e60', '#00593a'], TG: ['trim', '#ffce00', '#006a4e', '#00503b']
};
Object.keys(CLUBS).forEach(k => add('club', k, Object.assign({ kit: CLUB_KITS[k], nation: (LEAGUES[CLUBS[k].league] || {}).nation }, CLUBS[k])));
Object.keys(NATION_WON).forEach(k => add('nation', k, { en: M.NATIONS[k].en, ar: M.NATIONS[k].ar, kit: NATION_KITS[k], won: NATION_WON[k] }));
Object.keys(LEAGUES).forEach(k => add('league', k, Object.assign({ icon: '🏟️' }, LEAGUES[k])));
Object.keys(HONOURS).forEach(k => add('honour', k, HONOURS[k]));
Object.keys(SPECIALS).forEach(k => add(k, '', SPECIALS[k]));
Object.values(CARDS).forEach(c => { if (c.kind === 'player') c.kit = NATION_KITS[c.nation]; });

function isSpecial(id){ return !!SPECIALS[id]; }
const ORDER = ['player', 'coach', 'club', 'nation', 'league', 'honour'];

/* A footballer's clubs. Read fresh each time: the daily transfer check adds to c.clubs. */
function clubsOf(c){ return c.more ? c.clubs.concat(c.more) : c.clubs; }
/* The club two people share: one with a card if possible. A club without a card is named 'other:' + key. */
function sharedClub(a, b){
  const club = clubsOf(a).find(c => clubsOf(b).includes(c));
  if (club) return 'club:' + club;
  const other = (a.other || []).find(c => (b.other || []).includes(c));
  return other ? 'other:' + other : null;
}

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
    const club = sharedClub(a, b);
    if (club) return yes('both_club', club);
    if (a.nation === b.nation) return yes('both_nation', a.nation);
    const lg = a.leagues.find(l => LEAGUES[l] && b.leagues.includes(l));
    return lg ? yes('both_played', 'league:' + lg) : null;
  }
  if (pair === 'player_coach' || pair === 'coach_coach'){
    const club = sharedClub(a, b);
    if (club) return yes(pair === 'coach_coach' ? 'both_coached' : 'player_coach_club', club);
    if (a.nation === b.nation) return yes(pair === 'coach_coach' ? 'both_nation' : 'player_coach_nation', a.nation);
    return pair === 'player_coach' && b.teams.includes(a.nation) ? yes('player_coach_team', a.nation) : null;
  }
  if (pair === 'coach_nation') return a.nation === b.key ? yes(pair) : a.teams.includes(b.key) ? yes('coach_team') : null;
  if (pair === 'club_club') return a.league && a.league === b.league ? yes('both_league', 'league:' + a.league) : null;
  const ok = {
    player_club:   () => clubsOf(a).includes(b.key),
    player_nation: () => a.nation === b.key,
    player_league: () => a.leagues.includes(b.key),
    player_honour: () => a.won.includes(b.key),
    coach_club:    () => a.clubs.includes(b.key),
    coach_league:  () => a.leagues.includes(b.key),
    coach_honour:  () => a.won.includes(b.key),
    club_nation:   () => a.nation === b.key,
    club_league:   () => a.league === b.key,
    club_honour:   () => a.won.includes(b.key),
    nation_league: () => b.nation === a.key,
    nation_honour: () => a.won.includes(b.key)
  }[pair];
  return ok && ok() ? yes(pair) : null;
}
/* May this card be played now? A match can't be won with a special card, so one can't be the last card in a hand. */
function playable(id, handSize, match, owed){
  if (isSpecial(id) && handSize === 1) return false;
  return owed ? CARDS[id].kind === 'pen' : !!link(match, id);
}
function cardName(id, lang){
  const c = CARDS[id];
  if (c) return lang === 'ar' ? c.ar : c.en;
  const club = String(id).startsWith('other:') && CAREERS[id.slice(6)];
  if (club) return club[lang === 'ar' ? 1 : 0];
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
/* Where everyone finished: the winner, then fewest cards left; people who left come last. Equal hands share a place. */
function places(list, winnerId){
  const score = p => (p.id === winnerId ? 1 : p.out ? -1000 : -p.cards), out = {};
  list.forEach(p => { out[p.id] = 1 + list.filter(q => score(q) > score(p)).length; });
  return out;
}
return { places, RULES, CARDS, NATION_KITS, link, playable, isSpecial, cardName, deckList };
});
