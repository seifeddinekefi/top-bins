/* MYSTERY STAR, FACE TO FACE: the hidden footballers under the lights. Every answer uncovers a clue, a known country or
   club colours the shirt, and at the end the shirts show who was inside.
   window.TB_FACE: board(sides, options), clues(order), stars(sides). */
(function(){
'use strict';
const { t, getLang } = window.TB_I18N;
const TB = window.TB, M = window.TB_MYSTERY, A = window.TB_ART, K = window.TB_CLUBS;
const { esc, crestHTML, initials } = TB;
const NATIONS = window.TB_CARDS.NATION_KITS, HIDDEN = ['trim', '#2b3f37', '#1a2a23', '#b8cfc4'];

/* A few words for each question, instead of the whole sentence. */
const SHORT = {
  gk: ['Goalkeeper', 'حارس مرمى'], df: ['Defender', 'مدافع'], mf: ['Midfielder', 'لاعب وسط'], fw: ['Forward', 'مهاجم'],
  nat_br: ['Brazil', 'البرازيل'], nat_ar: ['Argentina', 'الأرجنتين'], nat_fr: ['France', 'فرنسا'], nat_en: ['England', 'إنجلترا'],
  nat_es: ['Spain', 'إسبانيا'], nat_pt: ['Portugal', 'البرتغال'], nat_de: ['Germany', 'ألمانيا'], nat_it: ['Italy', 'إيطاليا'],
  nat_africa: ['Africa', 'أفريقيا'], nat_sa: ['South America', 'أمريكا الجنوبية'],
  wc: ['World Cup', 'كأس العالم'], ucl: ['Champions League', 'دوري الأبطال'], bdor: ['Ballon d’Or', 'الكرة الذهبية'],
  euro: ['Euro', 'كأس أوروبا'], copa: ['Copa América', 'كوبا أمريكا'], afcon: ['Africa Cup', 'كأس أفريقيا'], wcfinal: ['World Cup final goal', 'هدف في نهائي المونديال'],
  league_pl: ['Premier League', 'الدوري الإنجليزي'], league_laliga: ['La Liga', 'الدوري الإسباني'], league_seriea: ['Serie A', 'الدوري الإيطالي'],
  league_bundesliga: ['Bundesliga', 'الدوري الألماني'], league_ligue1: ['Ligue 1', 'الدوري الفرنسي'], league_mls: ['MLS', 'الدوري الأمريكي'], league_saudi: ['Saudi league', 'الدوري السعودي'],
  club_real: ['Real Madrid', 'ريال مدريد'], club_barca: ['Barcelona', 'برشلونة'], club_utd: ['Man United', 'مانشستر يونايتد'], club_liverpool: ['Liverpool', 'ليفربول'],
  club_chelsea: ['Chelsea', 'تشيلسي'], club_arsenal: ['Arsenal', 'أرسنال'], club_city: ['Man City', 'مانشستر سيتي'], club_bayern: ['Bayern', 'بايرن'],
  club_juventus: ['Juventus', 'يوفنتوس'], club_psg: ['Paris SG', 'باريس'], club_inter: ['Inter', 'إنتر'], club_milan: ['AC Milan', 'ميلان'],
  era_2000: ['2000s', 'سنوات 2000'], era_2010: ['2010s', 'سنوات 2010']
};
const NATION_OF = { nat_br: 'br', nat_ar: 'ar', nat_fr: 'fr', nat_en: 'en', nat_es: 'es', nat_pt: 'pt', nat_de: 'de', nat_it: 'it' };
const CLUB_OF = { club_real: 'Real Madrid', club_barca: 'Barcelona', club_utd: 'Manchester United', club_liverpool: 'Liverpool', club_chelsea: 'Chelsea', club_arsenal: 'Arsenal',
  club_city: 'Manchester City', club_bayern: 'Bayern Munich', club_juventus: 'Juventus', club_psg: 'Paris Saint-Germain', club_inter: 'Inter Milan', club_milan: 'AC Milan' };
const shortOf = id => { const s = SHORT[id]; return s ? s[getLang() === 'ar' ? 1 : 0] : M.questionText(M.findQuestion(id), getLang()); };

/* The colours his answers have given away: his country first, then a club. */
function kitFrom(order){
  const yes = order.filter(q => q.yes).map(q => q.qid), nat = yes.find(q => NATION_OF[q]), club = yes.find(q => CLUB_OF[q]);
  return (nat && NATIONS[NATION_OF[nat]]) || (club && K.shirtKit(CLUB_OF[club])) || HIDDEN;
}
/* What is known: the yes answers first. fresh: the question that was just answered. */
function clues(order, fresh){
  if (!order.length) return `<p class="fo-none">${esc(t('fo.none'))}</p>`;
  return `<ul class="fo-clues">${order.filter(q => q.yes).concat(order.filter(q => !q.yes)).map(q =>
    `<li class="${q.yes ? 'yes' : 'no'}${q.qid === fresh ? ' new' : ''}"><i>${q.yes ? '✓' : '✕'}</i><span>${esc(shortOf(q.qid))}</span><span class="sr">${esc(q.yes ? t('ms.answerYes') : t('ms.answerNo'))}</span></li>`).join('')}</ul>`;
}
/* side: owner (a player, for the badge) or none, title, order (what was asked about this star), star (a footballer's id, for his owner only),
   lit (being asked about now), won. */
function sideHTML(s, fresh){
  const p = s.star && M.findPlayer(s.star), hot = fresh && s.order.some(q => q.qid === fresh);
  return `<div class="fo-side${s.lit ? ' lit' : ''}${hot ? ' hot' : ''}">
    <div class="fo-shirt">${p ? A.shirt(NATIONS[p.nat] || HIDDEN, initials(M.playerName(p, getLang()))) : A.shirt(kitFrom(s.order), '?')}${s.owner ? crestHTML(s.owner, 'crest-sm') : ''}</div>
    <b class="fo-name" dir="auto">${esc(s.title)}</b>${s.note ? `<small class="fo-note" dir="auto">${esc(s.note)}</small>` : ''}${clues(s.order, fresh)}</div>`;
}
function board(sides, o){
  return `<section class="fo${sides.length === 1 ? ' one' : ''}" aria-label="${esc(t('fo.label'))}">${sides.map(s => sideHTML(s, o && o.fresh)).join(sides.length === 2 ? '<span class="fo-vs" aria-hidden="true">VS</span>' : '')}${(o && o.extra) || ''}</section>`;
}
/* The end of a duel: both shirts turn around. side: title, star, won. */
function stars(sides, fresh){
  return `<section class="fo end${fresh ? ' fresh' : ''}">${sides.map(s => {
    const p = M.findPlayer(s.star), nat = p && M.NATIONS[p.nat], lang = getLang();
    return `<div class="fo-side${s.won ? ' won' : ''}"><div class="fo-shirt"><span class="q">${A.shirt(HIDDEN, '?')}</span><span class="it">${p ? A.shirt(NATIONS[p.nat] || HIDDEN, initials(M.playerName(p, getLang()))) : A.shirt(HIDDEN, '?')}</span></div>
      <small class="fo-note" dir="auto">${esc(s.title)}</small><b class="fo-star" dir="auto">${esc(p ? M.playerName(p, lang) : '—')}</b><small class="fo-note">${p ? esc(M.POSITIONS[p.pos][lang] + ' · ' + nat[lang]) : ''}</small></div>`;
  }).join('<span class="fo-vs" aria-hidden="true">VS</span>')}</section>`;
}
window.TB_FACE = { board, clues, stars, SHORT };
})();
