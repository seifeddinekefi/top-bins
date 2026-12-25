/* MYSTERY STAR — roster + questions shared by the browser and the Node server.
   Every question id is also an attribute key computed from the player's record,
   so the answer to a question is always derived from the secret player's data. */
(function(root, factory){
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TB_MYSTERY = api;
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';

const POSITIONS = {
  GK: { en: 'Goalkeeper', ar: 'حارس مرمى', shortEn: 'GK', shortAr: 'حارس' },
  DF: { en: 'Defender',   ar: 'مدافع',     shortEn: 'DF', shortAr: 'دفاع' },
  MF: { en: 'Midfielder', ar: 'لاعب وسط',  shortEn: 'MF', shortAr: 'وسط' },
  FW: { en: 'Forward',    ar: 'مهاجم',     shortEn: 'FW', shortAr: 'هجوم' }
};

const NATIONS = {
  AR: { en: 'Argentina', ar: 'الأرجنتين' },
  BR: { en: 'Brazil',    ar: 'البرازيل' },
  FR: { en: 'France',    ar: 'فرنسا' },
  EN: { en: 'England',   ar: 'إنجلترا' },
  ES: { en: 'Spain',     ar: 'إسبانيا' },
  PT: { en: 'Portugal',  ar: 'البرتغال' },
  DE: { en: 'Germany',   ar: 'ألمانيا' },
  IT: { en: 'Italy',     ar: 'إيطاليا' },
  BE: { en: 'Belgium',   ar: 'بلجيكا' },
  NL: { en: 'Netherlands', ar: 'هولندا' },
  CA: { en: 'Canada',    ar: 'كندا' },
  SN: { en: 'Senegal',   ar: 'السنغال' },
  CI: { en: 'Ivory Coast', ar: 'ساحل العاج' },
  CM: { en: 'Cameroon',  ar: 'الكاميرون' },
  HR: { en: 'Croatia',   ar: 'كرواتيا' },
  NO: { en: 'Norway',    ar: 'النرويج' },
  EG: { en: 'Egypt',     ar: 'مصر' },
  PL: { en: 'Poland',    ar: 'بولندا' },
  SE: { en: 'Sweden',    ar: 'السويد' },
  DZ: { en: 'Algeria',   ar: 'الجزائر' },
  // only on Link-Up cards
  CZ: { en: 'Czech Republic', ar: 'التشيك' },
  CR: { en: 'Costa Rica', ar: 'كوستاريكا' },
  MA: { en: 'Morocco',   ar: 'المغرب' },
  UY: { en: 'Uruguay',   ar: 'الأوروغواي' },
  WA: { en: 'Wales',     ar: 'ويلز' },
  UA: { en: 'Ukraine',   ar: 'أوكرانيا' },
  LR: { en: 'Liberia',   ar: 'ليبيريا' },
  NG: { en: 'Nigeria',   ar: 'نيجيريا' },
  SC: { en: 'Scotland',  ar: 'اسكتلندا' }
};

const AFRICA = new Set(['SN', 'CI', 'CM', 'EG', 'GH', 'NG', 'DZ', 'MA', 'TN', 'LR', 'ZA', 'ML', 'BF', 'TZ', 'ZM']);
const SOUTH_AMERICA = new Set(['AR', 'BR', 'UY', 'CO', 'EC', 'PY', 'CL', 'PE', 'BO', 'VE']);

const MYSTERY_CATS = {
  pos:    { en: 'Position',    ar: 'المركز' },
  nat:    { en: 'Nationality', ar: 'الجنسية' },
  honors: { en: 'Honours',     ar: 'الألقاب' },
  league: { en: 'Leagues',     ar: 'الدوريات' },
  club:   { en: 'Clubs',       ar: 'الأندية' },
  era:    { en: 'Era',         ar: 'الحقبة' }
};

const MYSTERY_QUESTIONS = [
  { id: 'gk', cat: 'pos', en: 'Is he a goalkeeper?', ar: 'هل هو حارس مرمى؟' },
  { id: 'df', cat: 'pos', en: 'Is he a defender?', ar: 'هل هو مدافع؟' },
  { id: 'mf', cat: 'pos', en: 'Is he a midfielder?', ar: 'هل هو لاعب وسط؟' },
  { id: 'fw', cat: 'pos', en: 'Is he a forward?', ar: 'هل هو مهاجم؟' },

  { id: 'nat_br', cat: 'nat', en: 'Is he from Brazil?', ar: 'هل هو من البرازيل؟' },
  { id: 'nat_ar', cat: 'nat', en: 'Is he from Argentina?', ar: 'هل هو من الأرجنتين؟' },
  { id: 'nat_fr', cat: 'nat', en: 'Is he from France?', ar: 'هل هو من فرنسا؟' },
  { id: 'nat_en', cat: 'nat', en: 'Is he from England?', ar: 'هل هو من إنجلترا؟' },
  { id: 'nat_es', cat: 'nat', en: 'Is he from Spain?', ar: 'هل هو من إسبانيا؟' },
  { id: 'nat_pt', cat: 'nat', en: 'Is he from Portugal?', ar: 'هل هو من البرتغال؟' },
  { id: 'nat_de', cat: 'nat', en: 'Is he from Germany?', ar: 'هل هو من ألمانيا؟' },
  { id: 'nat_it', cat: 'nat', en: 'Is he from Italy?', ar: 'هل هو من إيطاليا؟' },
  { id: 'nat_africa', cat: 'nat', en: 'Is he from Africa?', ar: 'هل هو من إفريقيا؟' },
  { id: 'nat_sa', cat: 'nat', en: 'Is he from South America?', ar: 'هل هو من أمريكا الجنوبية؟' },

  { id: 'wc', cat: 'honors', en: 'Has he won the World Cup?', ar: 'هل فاز بكأس العالم؟' },
  { id: 'ucl', cat: 'honors', en: 'Has he won the Champions League?', ar: 'هل فاز بدوري أبطال أوروبا؟' },
  { id: 'bdor', cat: 'honors', en: 'Has he won the Ballon d’Or?', ar: 'هل فاز بالكرة الذهبية؟' },
  { id: 'euro', cat: 'honors', en: 'Has he won the European Championship?', ar: 'هل فاز بكأس أمم أوروبا؟' },
  { id: 'copa', cat: 'honors', en: 'Has he won the Copa América?', ar: 'هل فاز بكوبا أمريكا؟' },
  { id: 'afcon', cat: 'honors', en: 'Has he won the Africa Cup of Nations?', ar: 'هل فاز بكأس أمم إفريقيا؟' },
  { id: 'wcfinal', cat: 'honors', en: 'Has he scored in a World Cup final?', ar: 'هل سجّل في نهائي كأس العالم؟' },

  { id: 'league_pl', cat: 'league', en: 'Has he played in the Premier League?', ar: 'هل لعب في الدوري الإنجليزي الممتاز؟' },
  { id: 'league_laliga', cat: 'league', en: 'Has he played in La Liga?', ar: 'هل لعب في الدوري الإسباني؟' },
  { id: 'league_seriea', cat: 'league', en: 'Has he played in Serie A?', ar: 'هل لعب في الدوري الإيطالي؟' },
  { id: 'league_bundesliga', cat: 'league', en: 'Has he played in the Bundesliga?', ar: 'هل لعب في الدوري الألماني؟' },
  { id: 'league_ligue1', cat: 'league', en: 'Has he played in Ligue 1?', ar: 'هل لعب في الدوري الفرنسي؟' },
  { id: 'league_mls', cat: 'league', en: 'Has he played in MLS?', ar: 'هل لعب في الدوري الأمريكي (MLS)؟' },
  { id: 'league_saudi', cat: 'league', en: 'Has he played in the Saudi Pro League?', ar: 'هل لعب في الدوري السعودي؟' },

  { id: 'club_real', cat: 'club', en: 'Has he played for Real Madrid?', ar: 'هل لعب لريال مدريد؟' },
  { id: 'club_barca', cat: 'club', en: 'Has he played for Barcelona?', ar: 'هل لعب لبرشلونة؟' },
  { id: 'club_utd', cat: 'club', en: 'Has he played for Manchester United?', ar: 'هل لعب لمانشستر يونايتد؟' },
  { id: 'club_liverpool', cat: 'club', en: 'Has he played for Liverpool?', ar: 'هل لعب لليفربول؟' },
  { id: 'club_chelsea', cat: 'club', en: 'Has he played for Chelsea?', ar: 'هل لعب لتشيلسي؟' },
  { id: 'club_arsenal', cat: 'club', en: 'Has he played for Arsenal?', ar: 'هل لعب لأرسنال؟' },
  { id: 'club_city', cat: 'club', en: 'Has he played for Manchester City?', ar: 'هل لعب لمانشستر سيتي؟' },
  { id: 'club_bayern', cat: 'club', en: 'Has he played for Bayern Munich?', ar: 'هل لعب لبايرن ميونخ؟' },
  { id: 'club_juventus', cat: 'club', en: 'Has he played for Juventus?', ar: 'هل لعب ليوفنتوس؟' },
  { id: 'club_psg', cat: 'club', en: 'Has he played for Paris Saint-Germain?', ar: 'هل لعب لباريس سان جيرمان؟' },
  { id: 'club_inter', cat: 'club', en: 'Has he played for Inter Milan?', ar: 'هل لعب لإنتر ميلان؟' },
  { id: 'club_milan', cat: 'club', en: 'Has he played for AC Milan?', ar: 'هل لعب لميلان؟' },

  { id: 'era_2000', cat: 'era', en: 'Did he play in the 2000s?', ar: 'هل لعب في الفترة 2000–2009؟' },
  { id: 'era_2010', cat: 'era', en: 'Did he play in the 2010s?', ar: 'هل لعب في الفترة 2010–2019؟' }
];

/* Compact player records. clubs / leagues / honors / eras use the same ids as the question keys.
   Honours and transfers reflect football history up to December 2026. */
const RAW = [
  // ---------- Goalkeepers ----------
  ['buffon', 'Gianluigi Buffon', 'جانلويجي بوفون', 'IT', 'GK', ['juventus', 'psg'], ['seriea', 'ligue1'], ['wc'], ['2000', '2010']],
  ['casillas', 'Iker Casillas', 'إيكر كاسياس', 'ES', 'GK', ['real'], ['laliga'], ['wc', 'ucl', 'euro'], ['2000', '2010']],
  ['neuer', 'Manuel Neuer', 'مانويل نوير', 'DE', 'GK', ['bayern'], ['bundesliga'], ['wc', 'ucl'], ['2000', '2010']],
  ['courtois', 'Thibaut Courtois', 'تيبو كورتوا', 'BE', 'GK', ['real', 'chelsea'], ['laliga', 'pl'], ['ucl'], ['2000', '2010']],
  ['alisson', 'Alisson Becker', 'أليسون بيكر', 'BR', 'GK', ['liverpool'], ['seriea', 'pl'], ['ucl', 'copa'], ['2010']],
  ['donnarumma', 'Gianluigi Donnarumma', 'جانلويجي دوناروما', 'IT', 'GK', ['milan', 'psg', 'city'], ['ligue1', 'seriea', 'pl'], ['euro', 'ucl'], ['2010']],

  // ---------- Defenders ----------
  ['beckenbauer', 'Franz Beckenbauer', 'فرانتس بيكنباور', 'DE', 'DF', ['bayern'], ['bundesliga'], ['wc', 'ucl', 'bdor', 'euro'], []],
  ['maldini', 'Paolo Maldini', 'باولو مالديني', 'IT', 'DF', ['milan'], ['seriea'], ['ucl'], ['2000']],
  ['ramos', 'Sergio Ramos', 'سيرخيو راموس', 'ES', 'DF', ['real', 'psg'], ['laliga', 'ligue1'], ['wc', 'ucl', 'euro'], ['2000', '2010']],
  ['puyol', 'Carles Puyol', 'كارليس بويول', 'ES', 'DF', ['barca'], ['laliga'], ['wc', 'ucl', 'euro'], ['2000', '2010']],
  ['vandijk', 'Virgil van Dijk', 'فيرجيل فان دايك', 'NL', 'DF', ['liverpool'], ['pl'], ['ucl'], ['2010']],
  ['marcelo', 'Marcelo', 'مارسيلو', 'BR', 'DF', ['real'], ['laliga'], ['ucl'], ['2000', '2010']],
  ['taa', 'Trent Alexander-Arnold', 'ترينت ألكسندر-أرنولد', 'EN', 'DF', ['liverpool', 'real'], ['pl', 'laliga'], ['ucl'], ['2010']],
  ['davies', 'Alphonso Davies', 'ألفونسو ديفيز', 'CA', 'DF', ['bayern'], ['bundesliga', 'mls'], ['ucl'], ['2010']],
  ['dias', 'Rúben Dias', 'روبن دياز', 'PT', 'DF', ['city'], ['pl'], ['ucl'], ['2010']],
  ['rudiger', 'Antonio Rüdiger', 'أنطونيو روديغر', 'DE', 'DF', ['chelsea', 'real'], ['pl', 'laliga', 'seriea', 'bundesliga'], ['ucl'], ['2010']],
  ['pique', 'Gerard Piqué', 'جيرارد بيكيه', 'ES', 'DF', ['utd', 'barca'], ['pl', 'laliga'], ['wc', 'ucl', 'euro'], ['2000', '2010']],
  ['cole', 'Ashley Cole', 'آشلي كول', 'EN', 'DF', ['arsenal', 'chelsea'], ['pl', 'seriea', 'mls'], ['ucl'], ['2000', '2010']],
  ['alves', 'Dani Alves', 'داني ألفيس', 'BR', 'DF', ['barca', 'juventus', 'psg'], ['laliga', 'seriea', 'ligue1'], ['ucl', 'copa'], ['2000', '2010']],
  ['koulibaly', 'Kalidou Koulibaly', 'كاليدو كوليبالي', 'SN', 'DF', ['chelsea'], ['pl', 'seriea', 'saudi'], ['afcon'], ['2010']],
  ['chiellini', 'Giorgio Chiellini', 'جورجيو كيليني', 'IT', 'DF', ['juventus'], ['seriea', 'mls'], ['euro'], ['2000', '2010']],
  ['zanetti', 'Javier Zanetti', 'خافيير زانيتي', 'AR', 'DF', ['inter'], ['seriea'], ['ucl'], ['2000', '2010']],
  ['carvalho', 'Ricardo Carvalho', 'ريكاردو كارفاليو', 'PT', 'DF', ['real', 'chelsea'], ['pl', 'laliga', 'ligue1'], ['ucl', 'euro'], ['2000', '2010']],

  // ---------- Midfielders ----------
  ['maradona', 'Diego Maradona', 'دييغو مارادونا', 'AR', 'MF', ['barca'], ['laliga', 'seriea'], ['wc'], []],
  ['zidane', 'Zinedine Zidane', 'زين الدين زيدان', 'FR', 'MF', ['juventus', 'real'], ['seriea', 'laliga', 'ligue1'], ['wc', 'ucl', 'bdor', 'euro'], ['2000'], ['wcfinal']],
  ['iniesta', 'Andrés Iniesta', 'أندريس إنييستا', 'ES', 'MF', ['barca'], ['laliga'], ['wc', 'ucl', 'euro'], ['2000', '2010'], ['wcfinal']],
  ['xavi', 'Xavi Hernández', 'تشافي هيرنانديز', 'ES', 'MF', ['barca'], ['laliga'], ['wc', 'ucl', 'euro'], ['2000', '2010']],
  ['pirlo', 'Andrea Pirlo', 'أندريا بيرلو', 'IT', 'MF', ['inter', 'milan', 'juventus'], ['seriea', 'mls'], ['wc', 'ucl'], ['2000', '2010']],
  ['gerrard', 'Steven Gerrard', 'ستيفن جيرارد', 'EN', 'MF', ['liverpool'], ['pl', 'mls'], ['ucl'], ['2000', '2010']],
  ['lampard', 'Frank Lampard', 'فرانك لامبارد', 'EN', 'MF', ['chelsea', 'city'], ['pl', 'mls'], ['ucl'], ['2000', '2010']],
  ['kaka', 'Kaká', 'كاكا', 'BR', 'MF', ['milan', 'real'], ['seriea', 'laliga', 'mls'], ['wc', 'ucl', 'bdor'], ['2000', '2010']],
  ['modric', 'Luka Modrić', 'لوكا مودريتش', 'HR', 'MF', ['real', 'milan'], ['laliga', 'seriea', 'pl'], ['ucl', 'bdor'], ['2000', '2010']],
  ['debruyne', 'Kevin De Bruyne', 'كيفن دي بروين', 'BE', 'MF', ['chelsea', 'city'], ['pl', 'seriea', 'bundesliga'], ['ucl'], ['2000', '2010']],
  ['rodri', 'Rodri', 'رودري', 'ES', 'MF', ['barca', 'city'], ['pl', 'laliga'], ['wc', 'ucl', 'bdor', 'euro'], ['2010']],
  ['bellingham', 'Jude Bellingham', 'جود بيلينغهام', 'EN', 'MF', ['real'], ['laliga', 'bundesliga'], ['ucl'], ['2010']],
  ['yaya', 'Yaya Touré', 'يايا توريه', 'CI', 'MF', ['barca', 'city'], ['laliga', 'pl', 'ligue1'], ['ucl', 'afcon'], ['2000', '2010']],
  ['ronaldinho', 'Ronaldinho', 'رونالدينيو', 'BR', 'MF', ['psg', 'barca', 'milan'], ['ligue1', 'laliga', 'seriea'], ['wc', 'ucl', 'bdor', 'copa'], ['2000', '2010']],
  ['figo', 'Luís Figo', 'لويس فيغو', 'PT', 'MF', ['barca', 'real', 'inter'], ['laliga', 'seriea'], ['ucl', 'bdor'], ['2000']],
  ['matthaus', 'Lothar Matthäus', 'لوثار ماتيوس', 'DE', 'MF', ['inter', 'bayern'], ['seriea', 'bundesliga', 'mls'], ['wc', 'bdor', 'euro'], ['2000']],
  ['vieira', 'Patrick Vieira', 'باتريك فييرا', 'FR', 'MF', ['milan', 'arsenal', 'juventus', 'inter', 'city'], ['pl', 'seriea', 'ligue1'], ['wc', 'euro'], ['2000', '2010']],
  ['fabregas', 'Cesc Fàbregas', 'سيسك فابريغاس', 'ES', 'MF', ['arsenal', 'barca', 'chelsea'], ['pl', 'laliga', 'ligue1'], ['wc', 'euro'], ['2000', '2010']],

  // ---------- Forwards ----------
  ['messi', 'Lionel Messi', 'ليونيل ميسي', 'AR', 'FW', ['barca', 'psg'], ['laliga', 'ligue1', 'mls'], ['wc', 'ucl', 'bdor', 'copa'], ['2000', '2010'], ['wcfinal']],
  ['ronaldo', 'Cristiano Ronaldo', 'كريستيانو رونالدو', 'PT', 'FW', ['utd', 'real', 'juventus'], ['pl', 'laliga', 'seriea', 'saudi'], ['ucl', 'bdor', 'euro'], ['2000', '2010']],
  ['pele', 'Pelé', 'بيليه', 'BR', 'FW', [], [], ['wc'], [], ['wcfinal']],
  ['r9', 'Ronaldo Nazário', 'رونالدو الظاهرة', 'BR', 'FW', ['barca', 'real', 'inter', 'milan'], ['laliga', 'seriea'], ['wc', 'bdor', 'copa'], ['2000', '2010'], ['wcfinal']],
  ['mbappe', 'Kylian Mbappé', 'كيليان مبابي', 'FR', 'FW', ['psg', 'real'], ['ligue1', 'laliga'], ['wc'], ['2010'], ['wcfinal']],
  ['haaland', 'Erling Haaland', 'إيرلينغ هالاند', 'NO', 'FW', ['city'], ['pl', 'bundesliga'], ['ucl'], ['2010']],
  ['salah', 'Mohamed Salah', 'محمد صلاح', 'EG', 'FW', ['chelsea', 'liverpool'], ['pl', 'seriea'], ['ucl'], ['2010']],
  ['lewandowski', 'Robert Lewandowski', 'روبرت ليفاندوفسكي', 'PL', 'FW', ['bayern', 'barca'], ['bundesliga', 'laliga', 'mls'], ['ucl'], ['2000', '2010']],
  ['benzema', 'Karim Benzema', 'كريم بنزيمة', 'FR', 'FW', ['real'], ['laliga', 'ligue1', 'saudi'], ['ucl', 'bdor'], ['2000', '2010']],
  ['neymar', 'Neymar', 'نيمار', 'BR', 'FW', ['barca', 'psg'], ['laliga', 'ligue1', 'saudi'], ['ucl'], ['2000', '2010']],
  ['kane', 'Harry Kane', 'هاري كين', 'EN', 'FW', ['bayern'], ['pl', 'bundesliga'], ['bdor'], ['2010']],
  ['vinicius', 'Vinícius Júnior', 'فينيسيوس جونيور', 'BR', 'FW', ['real'], ['laliga'], ['ucl'], ['2010']],
  ['yamal', 'Lamine Yamal', 'لامين يامال', 'ES', 'FW', ['barca'], ['laliga'], ['wc', 'euro'], []],
  ['drogba', 'Didier Drogba', 'ديدييه دروغبا', 'CI', 'FW', ['chelsea'], ['pl', 'ligue1', 'mls'], ['ucl'], ['2000', '2010']],
  ['etoo', "Samuel Eto'o", 'صامويل إيتو', 'CM', 'FW', ['real', 'barca', 'inter', 'chelsea'], ['laliga', 'seriea', 'pl'], ['ucl', 'afcon'], ['2000', '2010']],
  ['zlatan', 'Zlatan Ibrahimović', 'زلاتان إبراهيموفيتش', 'SE', 'FW', ['juventus', 'inter', 'milan', 'barca', 'psg', 'utd'], ['seriea', 'laliga', 'ligue1', 'pl', 'mls'], [], ['2000', '2010']],
  ['henry', 'Thierry Henry', 'تيري هنري', 'FR', 'FW', ['arsenal', 'barca', 'juventus'], ['pl', 'laliga', 'seriea', 'ligue1', 'mls'], ['wc', 'ucl', 'euro'], ['2000', '2010']],
  ['rooney', 'Wayne Rooney', 'واين روني', 'EN', 'FW', ['utd'], ['pl', 'mls'], ['ucl'], ['2000', '2010']],
  ['batistuta', 'Gabriel Batistuta', 'غابرييل باتيستوتا', 'AR', 'FW', ['inter'], ['seriea'], ['copa'], ['2000']],
  ['klose', 'Miroslav Klose', 'ميروسلاف كلوزه', 'DE', 'FW', ['bayern'], ['bundesliga', 'seriea'], ['wc'], ['2000', '2010']],
  ['mane', 'Sadio Mané', 'ساديو ماني', 'SN', 'FW', ['liverpool', 'bayern'], ['pl', 'bundesliga', 'saudi'], ['ucl', 'afcon'], ['2010']],
  ['mahrez', 'Riyad Mahrez', 'رياض محرز', 'DZ', 'FW', ['city'], ['pl', 'saudi'], ['ucl', 'afcon'], ['2000', '2010']],
  ['vannistelrooy', 'Ruud van Nistelrooy', 'رود فان نيستلروي', 'NL', 'FW', ['utd', 'real'], ['pl', 'laliga', 'bundesliga'], [], ['2000', '2010']]
];

const MYSTERY_PLAYERS = RAW.map((r, index) => {
  const clubs = r[5], leagues = r[6], honors = r[7], eras = r[8];
  const extra = r[9] || [];
  const attrs = {};
  attrs[r[4].toLowerCase()] = true;
  attrs['nat_' + r[3].toLowerCase()] = true;
  if (AFRICA.has(r[3])) attrs.nat_africa = true;
  if (SOUTH_AMERICA.has(r[3])) attrs.nat_sa = true;
  honors.forEach(h => { attrs[h] = true; });
  extra.forEach(x => { attrs[x] = true; });
  leagues.forEach(l => { attrs['league_' + l] = true; });
  clubs.forEach(c => { attrs['club_' + c] = true; });
  eras.forEach(e => { attrs['era_' + e] = true; });
  return {
    id: r[0], num: index + 1,
    name: { en: r[1], ar: r[2] },
    nat: r[3], pos: r[4],
    clubs: clubs.slice(), leagues: leagues.slice(), honors: honors.slice(), eras: eras.slice(),
    attrs
  };
});

const BY_ID = Object.create(null);
MYSTERY_PLAYERS.forEach(p => { BY_ID[p.id] = p; });
const Q_BY_ID = Object.create(null);
MYSTERY_QUESTIONS.forEach(q => { Q_BY_ID[q.id] = q; });

/* Clubs a footballer joined after this file was checked: [{ key, leagues }]. Replaces the last call's. */
const CHECKED = {};
function setNewClubs(id, list){
  const p = BY_ID[id];
  if (!p) return;
  const base = CHECKED[id] = CHECKED[id] || { clubs: p.clubs.slice(), leagues: p.leagues.slice() };
  const put = (now, was, prefix, extra) => {              // same arrays: the cards share them
    now.forEach(k => { delete p.attrs[prefix + k]; });
    now.splice(0, now.length, ...new Set(was.concat(extra.filter(k => Q_BY_ID[prefix + k]))));
    now.forEach(k => { p.attrs[prefix + k] = true; });
  };
  put(p.clubs, base.clubs, 'club_', list.map(c => c.key));
  put(p.leagues, base.leagues, 'league_', [].concat(...list.map(c => c.leagues)));
}

/* Everyone else (footballers.js): thousands of footballers who can be picked and guessed, but are never
   chosen as the secret one by the game. Records are only unpacked when somebody asks for them. */
const FLAGS = [].concat(
  ['real', 'barca', 'utd', 'liverpool', 'chelsea', 'arsenal', 'city', 'bayern', 'juventus', 'psg', 'inter', 'milan'].map(k => 'club_' + k),
  ['pl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'mls', 'saudi'].map(k => 'league_' + k),
  ['wc', 'ucl', 'bdor', 'euro', 'copa', 'afcon', 'wcfinal'], ['era_2000', 'era_2010']);
const OTHERS = new Map();                                    // id -> packed row
let LIST = MYSTERY_PLAYERS.map(p => ({ id: p.id, en: p.name.en, ar: p.name.ar }));
/* nations: { code: [English, Arabic] }. rows, most famous first: a known id alone, or id|English|Arabic|country|position|born|flags. */
function addPlayers(data){
  Object.keys(data.nations).forEach(k => { if (!NATIONS[k]) NATIONS[k] = { en: data.nations[k][0], ar: data.nations[k][1] }; });
  data.africa.forEach(k => AFRICA.add(k));
  data.southAmerica.forEach(k => SOUTH_AMERICA.add(k));
  LIST = data.rows.split('\n').map(row => {
    const f = row.split('|');
    if (BY_ID[f[0]]) return { id: f[0], en: BY_ID[f[0]].name.en, ar: BY_ID[f[0]].name.ar };
    OTHERS.set(f[0], f);
    return { id: f[0], en: f[1], ar: f[2] || f[1] };
  });
}
function unpack(f){
  const bits = parseInt(f[6] || '0', 36), attrs = { [f[4].toLowerCase()]: true }, has = FLAGS.filter((k, i) => Math.floor(bits / 2 ** i) % 2);
  has.forEach(k => { attrs[k] = true; });
  if (Q_BY_ID['nat_' + f[3].toLowerCase()] && f[3] !== 'SA') attrs['nat_' + f[3].toLowerCase()] = true;
  if (AFRICA.has(f[3])) attrs.nat_africa = true;
  if (SOUTH_AMERICA.has(f[3])) attrs.nat_sa = true;
  const list = prefix => has.filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length));
  return {
    id: f[0], name: { en: f[1], ar: f[2] || f[1] }, nat: f[3], pos: f[4], born: Number(f[5]) || null,
    clubs: list('club_'), leagues: list('league_'), eras: list('era_'),
    honors: has.filter(k => !/_|^wcfinal$/.test(k)), attrs
  };
}
function findPlayer(id){
  if (!BY_ID[id] && OTHERS.has(id)){ const p = unpack(OTHERS.get(id)); OTHERS.delete(id); BY_ID[id] = p; }
  return BY_ID[id] || null;
}
function findQuestion(id){ return Q_BY_ID[id] || null; }
/* The engine's source of truth: true/false for a given secret player. */
function answerQuestion(qid, playerOrId){
  const p = typeof playerOrId === 'string' ? findPlayer(playerOrId) : playerOrId;
  if (!p || !Q_BY_ID[qid]) return false;
  return p.attrs[qid] === true;
}
function playerName(p, lang){ return lang === 'ar' ? p.name.ar : p.name.en; }
function questionText(q, lang){ return lang === 'ar' ? q.ar : q.en; }

return {
  POSITIONS, NATIONS, MYSTERY_CATS, MYSTERY_QUESTIONS, MYSTERY_PLAYERS,
  FLAGS, addPlayers, everyone: () => LIST, wide: () => LIST.length > MYSTERY_PLAYERS.length,
  findPlayer, findQuestion, answerQuestion, setNewClubs, playerName, questionText
};
});
