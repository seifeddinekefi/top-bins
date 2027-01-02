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
  // only on El Último cards
  CZ: { en: 'Czech Republic', ar: 'التشيك' },
  CR: { en: 'Costa Rica', ar: 'كوستاريكا' },
  MA: { en: 'Morocco',   ar: 'المغرب' },
  UY: { en: 'Uruguay',   ar: 'الأوروغواي' },
  WA: { en: 'Wales',     ar: 'ويلز' },
  UA: { en: 'Ukraine',   ar: 'أوكرانيا' },
  LR: { en: 'Liberia',   ar: 'ليبيريا' },
  NG: { en: 'Nigeria',   ar: 'نيجيريا' },
  SC: { en: 'Scotland',  ar: 'اسكتلندا' },
  GA: { en: 'Gabon',     ar: 'الغابون' },
  // only secret footballers from MORE_STARS
  HU: { en: 'Hungary', ar: 'المجر' }, KR: { en: 'South Korea', ar: 'كوريا الجنوبية' }, RS: { en: 'Serbia', ar: 'صربيا' },
  CL: { en: 'Chile', ar: 'تشيلي' }, AM: { en: 'Armenia', ar: 'أرمينيا' }, JP: { en: 'Japan', ar: 'اليابان' },
  MX: { en: 'Mexico', ar: 'المكسيك' }, DK: { en: 'Denmark', ar: 'الدنمارك' }, RU: { en: 'Russia', ar: 'روسيا' },
  BA: { en: 'Bosnia and Herzegovina', ar: 'البوسنة والهرسك' }, NIR: { en: 'Northern Ireland', ar: 'أيرلندا الشمالية' },
  CH: { en: 'Switzerland', ar: 'سويسرا' }, BG: { en: 'Bulgaria', ar: 'بلغاريا' }, TG: { en: 'Togo', ar: 'توغو' },
  GE: { en: 'Georgia', ar: 'جورجيا' }, EC: { en: 'Ecuador', ar: 'الإكوادور' }, CO: { en: 'Colombia', ar: 'كولومبيا' },
  AU: { en: 'Australia', ar: 'أستراليا' }, GH: { en: 'Ghana', ar: 'غانا' }, IE: { en: 'Ireland', ar: 'أيرلندا' }
};

const AFRICA = new Set(['SN', 'CI', 'CM', 'EG', 'GH', 'NG', 'DZ', 'MA', 'TN', 'LR', 'ZA', 'ML', 'BF', 'TZ', 'ZM', 'TG']);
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
/* More footballers the game can choose as the secret one: the best known of the long list, kept here so every
   phone knows them at once. Same row format as footballers.js. Birth year, position and big clubs are the same
   in Wikipedia and Wikidata (December 2026). HARDER are a little less famous. */
const MORE_STARS = `w6ne|David Beckham|ديفيد بيكهام|EN|MF|1975|3cmhhh
wd77v|Francesco Totti|فرانشيسكو توتي|IT|MF|1976|3c6ps0
wfn70g|Johan Cruyff|يوهان كرويف|NL|FW|1947|1vlky
w4nlnj|Luis Suárez|لويس سواريز|UY|FW|1987|3hkgzu
w3rixm|Mesut Özil|مسعود أوزيل|DE|MF|1988|3c7bxd
wetr8g|Antoine Griezmann|أنطوان غريزمان|FR|FW|1991|3w8jcy
wd4klk|Robin van Persie|روبين فان بيرسي|NL|FW|1983|3bv7s4
wb3trx|Thomas Müller|توماس مولر|DE|FW|1989|3cwcqo
w4lhq|Michel Platini|ميشيل بلاتيني|FR|MF|1955|4f30g
wg7o1|Arjen Robben|آريين روبن|NL|FW|1984|3cikk1
w34fs0|Gareth Bale|غاريث بيل|WA|FW|1989|3ckoap
we0t8s|Eusébio|أوزيبيو|PT|FW|1942|1vf9c
w9m7q2|Eden Hazard|إدين هازارد|BE|FW|1991|3cj9qp
wd7sl|George Weah|جورج ويا|LR|FW|1966|159840
wgt1tq|Paul Pogba|بول بوغبا|FR|MF|1993|2s90xw
w4eam|Ferenc Puskás|فيرينتس بوشكاش|HU|FW|1927|klu69
w1sd28|Franck Ribéry|فرانك ريبيري|FR|FW|1983|3ck29s
wnylv|Fernando Torres|فرناندو توريس|ES|FW|1984|3fbeag
wa9vn|Ryan Giggs|رايان غيغز|WA|MF|1973|3chouc
wdo83e|Romelu Lukaku|روميلو لوكاكو|BE|FW|1993|3bvl78
wjrs|Roberto Baggio|روبرتو باجو|IT|FW|1967|157qww
w210ab|Sergio Agüero|سيرخيو أغويرو|AR|FW|1988|3gv6te
wlmph|Xabi Alonso|تشابي ألونسو|ES|MF|1981|3fbpft
wi1zf|Diego Forlán|دييغو فورلان|UY|FW|1979|3gvk78
weqfwc|Olivier Giroud|أوليفييه جيرو|FR|FW|1986|3cxjcg
w5b5w9|Ángel Di María|أنخيل دي ماريا|AR|FW|1988|41tuyt
w5d9q4|Edinson Cavani|إدينسون كافاني|UY|FW|1987|3gwydg
wsy49o|Ousmane Dembélé|عثمان ديمبيلي|FR|FW|1997|2a5pfm
wthyyb|Marcus Rashford|ماركوس راشفورد|EN|FW|1997|27x0jq
w6twl5|Toni Kroos|توني كروس|DE|MF|1990|3ctpxd
w5ee6o|Hugo Lloris|هيغو لوريس|FR|GK|1986|3cao00
wd7se|Andriy Shevchenko|أندري شيفتشينكو|UA|FW|1976|3dr18w
w4zx1j|Mario Balotelli|ماريو بالوتيلي|IT|FW|1990|3cjih4
w1wv7n|David Villa|دافيد فيا|ES|FW|1981|3fdq0y
w13xh|Marco van Basten|ماركو فان باستن|NL|FW|1964|4dpts
w1ai2r|Philipp Lahm|فيليب لام|DE|DF|1983|3ctjls
w9qej|Roberto Carlos|روبرتو كارلوس|BR|DF|1973|3ht6o1
wd758|Alfredo Di Stéfano|ألفريدو دي ستيفانو|AR|FW|1926|6ve9t
wbz788|Alessandro Del Piero|أليساندرو دل بييرو|IT|FW|1974|3ct728
wn6a9|Fabio Cannavaro|فابيو كانافارو|IT|DF|1973|3dfv9d
waqx8|Michael Ballack|مايكل بالاك|DE|MF|1976|3bvx5c
whcujc|Son Heung-min|سون هيونغ مين|KR|FW|1992|3byq68
w7g48|Raúl|راؤول|ES|FW|1977|3ciha9
w7g63|Oliver Kahn|أوليفر كان|DE|GK|1969|173gcg
w39c|Bobby Charlton|بوبي تشارلتون|EN|MF|1937|26nt0
we0h46|David de Gea|دافيد دي خيا|ES|GK|1990|3bvqpw
w4edb|Michael Owen|مايكل أوين|EN|FW|1979|3d4c99
w9k7n|John Terry|جون تيري|EN|DF|1980|3chouo
wb5256|Sergio Busquets|سيرجيو بوسكيتس|ES|MF|1988|3fdq0y
w2uhng|David Silva|دافيد سيلفا|ES|MF|1986|3eoj0g
wbx97a|Jordan Henderson|جوردان هندرسون|EN|MF|1990|3cnb4o
whhsj|Wesley Sneijder|ويسلي سنايدر|NL|MF|1984|3cjk01
wjuib9|Paulo Dybala|باولو ديبالا|AR|FW|1993|288cg0
wggfh6|Mario Götze|ماريو غوتزه|DE|MF|1992|3w69a8
w7fmg|Hernán Crespo|هرنان كرسبو|AR|FW|1975|3bvms0
wpkvnw|N'Golo Kanté|نغولو كانتي|FR|MF|1991|291kpc
w3f7rg|Ivan Rakitić|إيفان راكيتيتش|HR|MF|1988|3co3k2
w19awl|Bastian Schweinsteiger|باستيان شفاينشتايغر|DE|MF|1984|3cwfwk
wgpja1|Casemiro|كاسيميرو|BR|MF|1992|2dm3gl
wp4yd|Robinho|روبينيو|BR|FW|1984|3gvl1d
w5jsz|Rivaldo|ريفالدو|BR|MF|1972|3j25mq
wethkm|Jordi Alba|جوردي ألبا|ES|DF|1989|3f2hhe
wep8y|Edwin van der Sar|إدوين فان در سار|NL|GK|1970|3ci1ok
w78xlo|Jérôme Boateng|جيروم بواتينغ|DE|DF|1988|3cve0w
wiesqu|Raheem Sterling|رحيم ستيرلينغ|EN|FW|1994|27wubc
whkcr7|Raphaël Varane|رافاييل فاران|FR|DF|1993|28w4qt
w5xdl8|Diego Godín|دييغو غودين|UY|DF|1986|3gvh1c
wf0ke|Garrincha|غارينشيا|BR|FW|1933|b8jk
w23pjx|Nemanja Vidić|نيمانيا فيديتش|RS|DF|1981|3ci29w
wm45m|Petr Čech|بيتر تشيك|CZ|GK|1982|3cj3g0
wly9h|Carlos Tevez|كارلوس تيفيز|AR|FW|1984|3ci1qc
w3ihho|Alexis Sánchez|أليكسيس سانشيز|CL|FW|1988|3gzrxi
w30cvd|Nani|ناني|PT|FW|1986|3f2xac
wr4dfx|Diogo Jota|ديوغو جوتا|PT|FW|1996|27wu88
wd75r|Romário|روماريو|BR|FW|1966|199l36
w3ucnn|Pepe|بيبي|PT|DF|1983|3ezoch
w19a2|Alan Shearer|آلان شيرر|EN|FW|1970|13ygow
wuymua|Achraf Hakimi|أشرف حكيمي|MA|DF|1998|28lw5d
wba09d|Philippe Coutinho|فيليبي كوتينيو|BR|MF|1992|3hiqoa
w4d7vh|Gonzalo Higuaín|غونزالو هيغواين|AR|FW|1987|3byln5
w73djf|Mario Mandžukić|ماريو ماندجوكيتش|HR|FW|1986|3wi2kg
wb979|Jürgen Klinsmann|يورغن كلينسمان|DE|FW|1964|16u2yo
w4aiyx|Keylor Navas|كيلور نافاس|CR|GK|1986|3cja4h
w52k93|Mats Hummels|ماتس هوملز|DE|DF|1988|3c7f5s
w4a9p|Eric Cantona|إيريك كانتونا|FR|FW|1966|1hqc
w4fl2q|Mario Gómez|ماريو غوميز|DE|FW|1985|3cinpc
wz8sfl|Bukayo Saka|بوكايو ساكا|EN|FW|2001|27wu8w
wo7ogw|Joshua Kimmich|يوزوا كيميش|DE|MF|1995|28jxj4
w19a4|Ruud Gullit|رود خوليت|NL|MF|1962|4dt00
w61paj|Diego Costa|دييغو كوستا|ES|FW|1988|3bve34
w3u3b|Rio Ferdinand|ريو فرديناند|EN|DF|1978|3chouc
wz3t|Dennis Bergkamp|دينيس بيركامب|NL|FW|1969|13yu5c
w6pzoh|Henrikh Mkhitaryan|هنريخ مخيتاريان|AM|MF|1989|3bwahw
w7cqy4|Ivan Perišić|إيفان بيريشيتش|HR|FW|1989|3whyf4
w4msfi|Arturo Vidal|أرتورو فيدال|CL|MF|1987|3gw6ma
w5iiwy|David Luiz|دافيد لويز|BR|DF|1987|3cj3u8
wiqr9q|Harry Maguire|هاري ماغواير|EN|DF|1993|27wu84
w1akav|Pepe Reina|بيبي رينا|ES|GK|1982|3epmkq
wcuy7|Paul Scholes|بول سكولز|EN|MF|1974|3chouc
w10ned8|Pedri|بيدري|ES|MF|2002|2aq29u
w4q2cy|Thiago Silva|تياغو سيلفا|BR|DF|1984|3hjaq8
wivsz8|Marc-André ter Stegen|مارك أندريه تير شتيغن|DE|GK|1992|3cihaa
wd7rc|Clarence Seedorf|كلارنس سيدورف|NL|MF|1976|3ci70h
wt031i|Lautaro Martínez|لاوتارو مارتينيز|AR|FW|1997|2d85q8
wd77q|Alessandro Nesta|أليساندرو نيستا|IT|DF|1976|3cw1kw
ww5h9j|Victor Osimhen|فيكتور أوسيمين|NG|FW|1998|27z7k0
wnvm5r|Yassine Bounou|ياسين بونو|MA|GK|1991|282jnk
wtwxm|Luis Suárez|لويس سواريز ميرامونتيس|ES|MF|1935|4dvcy`;
const HARDER = `w6jf7w|Aaron Ramsey|آرون رامزي|WA|MF|1990|3bwz6o
wjbf1z|Roberto Firmino|روبرتو فيرمينو|BR|FW|1991|3hnt3c
wambpf|Shinji Kagawa|شينجي كاغاوا|JP|MF|1989|3bvx1g
w7yuia|Javier Hernández|تشيشاريتو|MX|FW|1988|3bywhx
w1grdp|Michael Carrick|مايكل كاريك|EN|MF|1981|3chouc
wfdu2h|Christian Eriksen|كريستيان إريكسن|DK|MF|1992|27xwxw
wgv4wi|Álvaro Morata|ألفارو موراتا|ES|FW|1992|2b1sep
wl7j0o|Memphis Depay|ممفيس ديباي|NL|FW|1994|27yf46
ww5nw|Vincent Kompany|فنسنت كومباني|BE|DF|1986|3bvx34
wxb0cs|Ferran Torres|فيران توريس|ES|FW|2000|2uqr7m
wmkob|Nicolas Anelka|نيكولا أنيلكا|FR|FW|1979|3f1jeh
wef79z|Wojciech Szczęsny|فويتشيك شتشيسني|PL|GK|1990|3bvqxu
wlz3aa|Dani Carvajal|داني كارفاخال|ES|DF|1992|2b203l
w2hk23|Andrey Arshavin|أندري أرشافين|RU|FW|1981|3bv7s0
wdgqw|Park Ji-sung|بارك جي سونغ|KR|MF|1981|3chouc
w265ou|Patrice Evra|باتريس إيفرا|FR|DF|1981|3cjg90
wmk1y2|Takumi Minamino|تاكومي مينامينو|JP|MF|1995|27y8so
w32db8|Leonardo Bonucci|ليوناردو بونوتشي|IT|DF|1987|3ee5fk
w44gfd|Edin Džeko|إدين دجيكو|BA|FW|1986|3bwaio
w94zx|George Best|جورج بست|NIR|FW|1946|1vf9g
we1t1n|Xherdan Shaqiri|جردان شكيري|CH|FW|1991|3clkso
w8s1n|Michael Laudrup|مايكل لاودروب|DK|MF|1964|n08z
w19ch2|Per Mertesacker|بير ميرتيساكر|DE|DF|1984|3c75ls
wd7r3|Frank Rijkaard|فرانك رايكارد|NL|MF|1962|34xz4
wmkapl|Bruno Fernandes|برونو فيرنانديز|PT|MF|1994|27x6v8
wh322|Ronald Koeman|رونالد كومان|NL|DF|1963|34jr6
w6a2|Dino Zoff|دينو زوف|IT|GK|1942|2thq8
wvum6|Dunga|دونغا|BR|MF|1963|19agow
wi5p7u|Isco|إيسكو|ES|MF|1992|3chs01
wh3gcn|Hristo Stoichkov|خريستو ستويتشكوف|BG|FW|1966|162r5u
w3f533|Samir Nasri|سمير نصري|FR|MF|1987|3bwsps
wl9rgo|Emiliano Martínez|إيميليانو مارتينيز|AR|GK|1992|2d81tc
ww7k9w|Declan Rice|ديكلان رايس|EN|MF|1999|27wu8w
wfv0v4|İlkay Gündoğan|إيلكاي غوندوغان|DE|MF|1990|3cikhu
wuymj6|Kai Havertz|كاي هافيرتس|DE|FW|1999|28k0mo
wnwhx3|Jordan Pickford|جوردان بيكفورد|EN|GK|1994|27wu80
whm5w|Rafael van der Vaart|رافاييل فان در فارت|NL|MF|1983|3bw3cx
wxb80|Dirk Kuyt|ديرك كويت|NL|FW|1980|3bv7rc
w1jtvd|Emmanuel Adebayor|إيمانويل أديبايور|TG|FW|1984|3bwspt
wzqn8c|Khvicha Kvaratskhelia|خفيتشا كفاراتسخيليا|GE|FW|2001|28kzr4
w9hgz7|César Azpilicueta|سيزار أزبيليكويتا|ES|DF|1989|3cj9qo
w352o0|Antonio Valencia|أنتونيو فالنسيا|EC|FW|1985|3bve2s
w4kzue|Radamel Falcao|راداميل فالكاو|CO|FW|1986|3bwsno
wj92kr|Jamie Vardy|جيمي فاردي|EN|FW|1987|3bvke8
wph2fk|Martin Ødegaard|مارتين أوديغارد|NO|MF|1998|27x0kh
w1ppaw|Theo Walcott|ثيو والكوت|EN|FW|1989|3bv7s0
wzzpc|Tim Cahill|تيم كاهيل|AU|MF|1979|3by0w0
wadl8|Freddie Ljungberg|فريدريك ليونغبرغ|SE|MF|1977|3by0ww
w1423n|Alberto Gilardino|ألبيرتو جيلاردينو|IT|FW|1982|3ct8g0
w12z2uc|Cole Palmer|كول بالمر|EN|MF|2002|mkb4
wz32q3|Julián Alvarez|خوليان ألفاريز|AR|FW|2000|2duiww
w1elfb|Michael Essien|مايكل إيسيان|GH|MF|1982|3cjnyp
wh5qq|Ricardo Quaresma|ريكاردو كواريسما|PT|FW|1983|3f04ya
wkr5s|Filippo Inzaghi|فيليبو إنزاغي|IT|FW|1973|3ct8n4
wdlgz8|Thiago Alcântara|تياغو ألكانتارا|ES|MF|1991|3cikju
w3c9fp|Jesús Navas|خيسوس نافاس|ES|DF|1985|3eoj0g
whyjb|Jens Lehmann|ينس ليمان|DE|GK|1969|3bwba8
wdejf|Robbie Keane|روبي كين|IE|FW|1980|3byebs
w1i1q5|Joe Hart|جو هارت|EN|GK|1987|3bvkg0
w1h7k3|Kasper Schmeichel|كاسبر شمايكل|DK|GK|1986|3bwmdc
wu010|Júlio César|جوليو سيزار|BR|GK|1979|3hko3k
wx51au|Phil Foden|فيل فودين|EN|MF|2000|28jbcw
w127lqh|Jamal Musiala|جمال موسيالا|DE|MF|2003|n6gw
w4hoc8|Santi Cazorla|سانتي كازورلا|ES|MF|1984|3edag0
wtqie|Asamoah Gyan|أسامواه جيان|GH|FW|1985|3bwyyo
w8uw4|Peter Schmeichel|بيتر شمايكل|DK|GK|1963|172u6c
wzunan|Michael Olise|مايكل أوليسه|FR|FW|2001|27xjls
w1052z|Daniele De Rossi|دانييلي دي روسي|IT|MF|1983|3c6ps0
whb8y7|Mateo Kovačić|ماتيو كوفاتشيتش|HR|MF|1994|28jv4h
wfnwv|Gennaro Gattuso|جنارو غاتوزو|IT|MF|1978|3ct8g0
wg70e|Gary Neville|غاري نيفيل|EN|DF|1975|3chouc
wc1dyy|Kyle Walker|كايل ووكر|EN|DF|1990|3ci340
wnvs33|Bernardo Silva|برناردو سيلفا|PT|MF|1994|28kw8x
w1tevv|Nicklas Bendtner|نيكلاس بينتنر|DK|FW|1988|3bw9wg
wd7rx|Pavel Nedvěd|بافل نيدفيد|CZ|MF|1972|157ojk
w3y4oc|Branislav Ivanović|برانيسلاف إيفانوفيتش|RS|DF|1984|3chouo
w148gu|Mikel John Obi|جون أوبي ميكل|NG|MF|1987|3mha8g
wnw4cj|Timo Werner|تيمو فيرنر|DE|FW|1996|28mtqo
w4bavt|Marouane Fellaini|مروان فيلايني|BE|MF|1987|3bv7r8
wpbs8l|Leroy Sané|ليروي ساني|DE|FW|1996|27xjnk
wlovo|Jamie Carragher|جيمي كاراغر|EN|DF|1978|3choug
wddtsv|Nicolás Otamendi|نيكولاس أوتامندي|AR|DF|1988|3h6fcw
wr2xq4|Dani Olmo|داني أولمو|ES|MF|1998|2aqrk2
wclj8c|Toby Alderweireld|توبي ألدرفيريلد|BE|DF|1989|3bve2o
w3ic9g|Claudio Bravo|كلاوديو برافو|CL|GK|1983|3hhnwi
wuvj5|Dimitar Berbatov|ديميتار برباتوف|BG|FW|1981|3bxblw
wh1k1g|Granit Xhaka|غرانيت تشاكا|CH|MF|1992|27xjj4
wd38on|Ciro Immobile|تشيرو إيموبيلي|IT|FW|1990|3efny8
wbolsb|Oscar|أوسكار|BR|MF|1991|3bv7rk
wlffgs|Tomáš Rosický|توماش روسيتسكي|CZ|MF|1980|3bvx28
w13w0|Fabien Barthez|فابيان بارتيز|FR|GK|1971|17fh8k
w3mnu3|Jan Vertonghen|يان فيرتونغن|BE|DF|1987|3bv7r4
w134z0a|Enzo Fernández|إينزو فرنانديز|AR|MF|2001|2d7vio
wkx542|John Stones|جون ستونز|EN|DF|1994|28josg
wjdrnd|Emre Can|إمري تشان|DE|MF|1994|27xwg8
wwdhv4|Luis Díaz|لويس دياز|CO|FW|1997|27xjm0
wvreww|Raphinha|رافينيا|BR|FW|1996|27yf42
wjwrse|Pedro|بيدرو رودريغز|ES|FW|1987|3fbcpe
w5m51v|Willian|ويليان|BR|FW|1988|3gv0hc
w6exym|Dimitri Payet|ديميتري باييت|FR|MF|1987|3bwmbk
wwn2ov|Jadon Sancho|جيدون سانشو|EN|FW|2000|27xjis
w3lok5|Kevin-Prince Boateng|كيفن برينس بواتينغ|GH|MF|1987|3bwhky
wo67g|Rafael Márquez|رافاييل ماركيز|MX|DF|1979|3cmcci
w9h1|Gordon Banks|غوردون بانكس|EN|GK|1937|b8jk
w37fdo|Fernandinho|فرناندينيو|BR|MF|1985|3gv0hs
w8dj|Franco Baresi|فرانكو باريزي|IT|DF|1960|y3uo
w3lo48|Fernando Llorente|فرناندو يورينتي|ES|FW|1985|3eovsw
wttb6p|Alexander Isak|ألكسندر إيساك|SE|FW|1999|27xpu0
w1vq24|Ibrahim Afellay|إبراهيم أفيلاي|NL|MF|1986|3cikg2
wlxfxa|Hakim Ziyech|حكيم زياش|MA|FW|1993|28jbbk
wlt462|João Cancelo|جواو كانسيلو|PT|DF|1994|283pvm
wmnk1r|Anthony Martial|أنتوني مارسيال|FR|FW|1995|27yf44
w1ohnv|Carlos Vela|كارلوس فيلا|MX|FW|1989|3by78g
ws9fbk|Richarlison|ريتشارليسون|BR|FW|1997|2cwmww
w2wjnl|Daniel Sturridge|دانييل ستوريدج|EN|FW|1989|3chowo`;
/* Only in Career Path (lib/career-data.js), never the secret footballer of the other games. Kept here so that every phone
   knows them before the long list arrives. Same rows as in footballers.js. */
const CAREER_ONLY = `wua68|Steve McManaman|ستيف ماكمانامان|EN|FW|1972|14l45l
wtaqmm|Christian Pulisic|كريستيان بوليسيك|US|FW|1998|28kets
w87vhx|Simon Kjær|سيمون كيير|DK|DF|1989|3bxszk
w3gkz|James Milner|جيمس ميلنر|EN|DF|1986|3chow8
wi4lvr|Mauro Icardi|ماورو إيكاردي|AR|FW|1993|27yjgg
wlvsec|Fabinho|فابينيو تافاريس|BR|MF|1993|28qih5
wd76g|Didier Deschamps|ديدييه ديشان|FR|MF|1968|17g0eo
whi8m|Louis Saha|لويس ساها|FR|FW|1978|3cjg1w
wurdc7|João Félix|جواو فيليكس|PT|MF|1999|28311u
wktam4|Marquinhos|ماركينيوس|BR|DF|1994|2dksg0
wujjq|Roberto Mancini|روبرتو مانشيني|IT|FW|1964|13ytc0
wk03lg|Raúl Jiménez|راؤول خيمينيز|MX|FW|1991|27x0jk
wuo9p|Mikel Arteta|ميكيل أرتيتا|ES|MF|1982|3bwt28
w1d74i|Dejan Stanković|ديان ستانكوفيتش|RS|MF|1978|3chz40
wmiy74|Aymeric Laporte|إيميرك لابورت|ES|DF|1994|2bi8u8
wd7rl|Luis Enrique|لويس إنريكي|ES|MF|1970|13yjur
wrsfj|Gilberto Silva|جيلبرتو سيلفا|BR|MF|1976|3h690g
wu2phq|Tammy Abraham|تامي أبراهام|EN|FW|1997|28jpjk
wqdb8|Juan Román Riquelme|خوان رومان ريكيلمي|AR|MF|1978|3bvawy
wo7pb|Laurent Blanc|لوران بلان|FR|DF|1965|16tjwm
w2kdin|Hatem Ben Arfa|حاتم بن عرفة|FR|MF|1987|3bwt1c
w111xcd|Joško Gvardiol|يوشكو غفارديول|HR|DF|2002|27xjk0
ww8hds|Rafael Leão|رفائيل لياو|PT|FW|1999|27yjuo
wq7p2g|Renato Sanches|ريناتو سانشيز|PT|MF|1997|2ah7k0
wm3ugo|Serge Gnabry|سيرج غنابري|DE|FW|1995|28k0ps
webjvi|David Alaba|دافيد ألابا|AT|DF|1992|3ciu0x
wwrnt3|Mason Mount|ماسون ماونت|EN|MF|1999|28jbbo
w2ves9|Marcelo Gallardo|مارسيلو غاياردو|AR|MF|1976|3bzcow
wjz5q|Gianluca Vialli|جانلوكا فيالي|IT|FW|1964|mx3k
w6s8ki|Marko Arnautović|ماركو أرناوتوفيتش|AT|FW|1989|3cirk0
wfrhz|Antonio Cassano|أنطونيو كاسانو|IT|FW|1982|3bvpxd
wqk7f8|Lucas Hernandez|لوكاس هيرنانديز|FR|DF|1996|28wrcw
wcss|Javier Saviola|خافيير سافيولا|AR|FW|1981|3bx24j
w5m4a2|Sami Khedira|سامي خضيرة|DE|MF|1987|3cu2o1
wd74p|Patrick Kluivert|باتريك كلويفرت|NL|FW|1976|14mww2
wcvmgx|Wahbi Khazri|وهبي خزري|TN|MF|1991|3bwmbk
wqeljm|Sofyan Amrabat|سفيان أمرابط|MA|MF|1996|27xd6s
wuls6r|Noussair Mazraoui|نصير مزراوي|MA|DF|1997|27xjlw
wumcml|Youssef En-Nesyri|يوسف النصيري|MA|FW|1997|282jnk
wyj6yg|Aurélien Tchouaméni|أوريلين تشواميني|FR|MF|2000|28kt1d
wmyfo6|Kingsley Coman|كينغسلي كومان|FR|FW|1996|28rbls
wt19uq|Christopher Nkunku|كريستوفر نكونكو|FR|FW|1997|27zcpc
wrn4hd|Marcus Thuram|ماركوس تورام|FR|FW|1997|27z8cg
wz9hu2|Randal Kolo Muani|راندال كولو مواني|FR|FW|1998|27zbb4
wwbzjt|Ibrahima Konaté|إبراهيما كوناتي|FR|DF|1999|27xpu1
wxi2pg|Jules Koundé|جول كوندي|FR|DF|1998|27ybya
w495hw|Blaise Matuidi|بليز ماتويدي|FR|MF|1987|3cay2o
wusta|William Gallas|وليم غالاس|FR|DF|1977|3bwmcw
wd76p|Lilian Thuram|ليليان تورام|FR|DF|1972|16tg5e
w8uv0|Marcel Desailly|مارسيل ديسايي|FR|DF|1968|17fvgw
wv49y|Christophe Dugarry|كريستوف دوغاري|FR|FW|1972|16tkoy
wgj99|Emmanuel Petit|إيمانويل بوتي|FR|MF|1970|1qsd9u
wvanw|Sylvain Wiltord|سيلفان ويلتورد|FR|FW|1974|3eeiow
wrfts|Mathieu Flamini|ماتيو فلاميني|FR|MF|1984|3bx6w0
wujm9f|Matthijs de Ligt|ماتيس دي ليخت|NL|DF|1999|27xwg4
wyv3y1|Ryan Gravenberch|ريان خرافنبيرخ|NL|MF|2002|27xjm0
wth0tc|Dušan Vlahović|دوشان فلاهوفيتش|RS|FW|2000|27x3wg
wulgzk|Federico Chiesa|فيديريكو كييزا|IT|FW|1997|2af3ew
wrxsqa|Nicolò Barella|نيكولو باريلا|IT|MF|1997|2af0u8
wsdq9j|Federico Valverde|فيديريكو فالفيردي|UY|MF|1998|28jegx
wx7odi|Alexis Mac Allister|ألكسيس ماك أليستير|AR|MF|1998|2d7vgo
wouu4t|Rodrigo De Paul|رودريغو دي بول|AR|MF|1994|2db4e8
wmv594|Leandro Paredes|لياندرو باريديس|AR|MF|1994|2d9k3k
wxpuyq|Bryan Mbeumo|بريان مبويمو|CM|FW|1999|27y8sk
wsvjrx|Ademola Lookman|أديمولا لوكمان|NG|FW|1997|27y2gw
w10us1q|Benjamin Šeško|بينجامين سيسكو|SI|FW|2003|27xjic
wwir5t|Dominik Szoboszlai|دومينيك سوبوسلاي|HU|MF|2000|27xjig
w1hlfe|Álvaro Arbeloa|ألفارو أربيلوا|ES|DF|1983|3fb021
wohb06|Marco Asensio|ماركو أسينسيو|ES|FW|1996|28kwld
wus8cc|Brahim Díaz|إبراهيم دياز|MA|MF|1999|28jvwh
wpzbmt|Mikel Merino|ميكل ميرينو|ES|MF|1996|2aquqo
w17cv7|Joaquín|خواكين سانشيز|ES|FW|1981|3bvnk0
w419jp|Juanfran|خوانفران|ES|DF|1985|3ed79d
wgwc9|Fernando Hierro|فرناندو هييرو|ES|DF|1968|14l43l
wd76d|Brian Laudrup|بريان لاودروب|DK|FW|1969|173xqo
wv0og|Darijo Srna|داريو سرنا|HR|DF|1982|3bvh8g
wvh7f|Vincenzo Montella|فينتشينزو مونتيلا|IT|FW|1974|13ytc0
wvcn1|Andreas Möller|أندرياس مولر|DE|MF|1967|17f1mo
w164f4|Kevin Kurányi|كيفن كوراني|DE|FW|1982|3bvtvk
wozu04|Julian Brandt|يوليان براندت|DE|MF|1996|27xgcg
w461j|Ole Gunnar Solskjær|أوله غونار سولشار|NO|FW|1973|14kxs4
w8uvh|Roy Keane|روي كين|IE|MF|1971|14kxs4
w4rgl7|Juan Mata|خوان ماتا|ES|MF|1988|3fb02c
w6z4g|Harry Kewell|هاري كيول|AU|FW|1978|3choug
wte3r0|Denzel Dumfries|دنزل دومفريس|NL|DF|1996|27xatd
w6nurl|Sebastian Giovinco|سيباستيان جيوفينكو|IT|FW|1987|3c3wu8
wo4jmi|Jack Grealish|جاك غريليش|EN|FW|1995|28jbcw
w15x7g|Lukas Podolski|لوكاس بودولسكي|DE|FW|1985|3c7j4w
wd75u|Zico|زيكو|BR|MF|1953|cn4
wlaqvs|Jorginho|جورجينيو|IT|MF|1991|2b1kc0
w9pj|Gary Lineker|غاري لينيكر|EN|FW|1960|6bm
woa96|Diego Simeone|دييغو سيميوني|AR|MF|1970|18ypz4
wlle3|Clint Dempsey|كلينت ديمبسي|US|FW|1983|3by0w0
wpfej|Javier Mascherano|خافيير ماسكيرانو|AR|DF|1984|3chv62
w7dnu|Emile Heskey|إيميل هيسكي|EN|FW|1978|3bv7rc
wly2po|Aleksandar Mitrović|ألكسندر ميتروفيتش|RS|FW|1994|282ghs
wdu64|Marc Overmars|مارك أوفرمارس|NL|FW|1973|14l44i
wq8ug7|Hirving Lozano|هيرفينغ لوزانو|MX|FW|1995|27zwu8
wcm9in|Marco Reus|ماركو رويس|DE|MF|1989|3byn0g
wqmdgi|Fabián Ruiz|فابيان رويز|ES|MF|1996|2beayo
w4himl|Claudio Marchisio|كلاوديو ماركيزيو|IT|MF|1986|3bvhfk
wqswjy|Kepa Arrizabalaga|كيبا أريزابالاغا|ES|GK|1994|28jho1
w3oyh|Gerd Müller|غيرد مولر|DE|FW|1945|oogao
w6cvg1|Georginio Wijnaldum|جورجينيو فينالدوم|NL|MF|1990|3cp2q0
w3i1y5|Yoann Gourcuff|يوان غوركوف|FR|MF|1986|3cjegw
wrknoe|David Raya|دافيد رايا|ES|GK|1995|2apz4w
wd4mh|Rui Costa|روي كوستا|PT|MF|1972|14l8u8
wpk3xt|Ederson|إيدرسون مورايس|BR|GK|1993|2dj41s
w4tktt|Ezequiel Lavezzi|إزيكييل لافيتزي|AR|FW|1985|3bww74
wh6tdz|Wilfried Zaha|ويلفريد زاها|CI|FW|1992|2811xg
wo0li0|Thomas Partey|توماس بارتي|GH|MF|1993|282mu8
wlrmp8|Sébastien Haller|سيباستيان هالير|CI|FW|1994|2hxb7k
we8c9i|Yacine Brahimi|ياسين براهيمي|DZ|FW|1990|3lwav4
w7qqii|Sofiane Feghouli|سفيان فيغولي|DZ|MF|1989|3lwe0w
ws7fca|Ismaël Bennacer|إسماعيل بن ناصر|DZ|MF|1997|2hy58g
wls8uj|Mohamed Elneny|محمد النني|EG|MF|1992|27wu8w
wild6k|Youssef Msakni|يوسف المساكني|TN|FW|1990|3bv4lc
w286im|Rabah Madjer|رابح ماجر|DZ|FW|1958|anncw
waywx|Jay-Jay Okocha|جي-جي أوكوتشا|NG|MF|1973|1e06bk
wayai|Nwankwo Kanu|نوانكو كانو|NG|FW|1976|3ci2ao
wv2obs|Édouard Mendy|إدوارد ميندي|SN|GK|1992|2ipxjk
wg7xec|Alexandre Lacazette|ألكسندر لاكازيت|FR|FW|1991|3c28m8
wm1p1|Youri Djorkaeff|يوري دجوركاييف|FR|MF|1968|16wwe8
wbvak|Robert Pires|روبير بيريز|FR|FW|1973|3epxk0
wlyr5|Gaël Clichy|غايل كليشي|FR|DF|1985|3bv7ts
w4lwhn|Bacary Sagna|باكاري سانيا|FR|DF|1983|3bzs68
wzjgij|Darwin Núñez|داروين نونيز|UY|FW|1999|282gi0
wr0cbv|Gabriel Jesus|غابرييل جيسوس|BR|FW|1997|2cwtb6
wz49q7|Bruno Guimarães|برونو غيمارايش|BR|MF|1997|27y8tc
w12snv1|Moisés Caicedo|مويسيس كايسيدو|EC|MF|2001|27wu8g
wkpio9|Niclas Füllkrug|نيكلاس فولكروغ|DE|FW|1993|27xxq8
w1239cb|Omar Marmoush|عمر مرموش|EG|FW|1999|27xjk0
w132jsn|Hugo Ekitike|هيغو إيكيتيكي|FR|FW|2002|27yyh4
wqiyqr|Serhou Guirassy|سيرهو جيراسي|GN|FW|1996|27yuww
wdotpj|Juan Cuadrado|خوان كوادرادو|CO|FW|1988|3bvle8
wwis6|Gaizka Mendieta|غازيكا مندييتا|ES|MF|1974|13yznm
wfo42|Fernando Morientes|فرناندو مورينتس|ES|FW|1976|3cj9qh
wd3fo|Davor Šuker|دافور شوكر|HR|FW|1968|14ltep
wvcok|Predrag Mijatović|بريدراغ مياتوفيتش|RS|FW|1969|14ldkx
w1dsbh|Thiago Motta|تياغو موتا|BR|MF|1982|3cjkea
wvxsq|Gianluca Zambrotta|جانلوكا زامبروتا|IT|DF|1977|3c6xvm
w147gp|Massimo Ambrosini|ماسيمو أمبروزيني|IT|MF|1977|3chzwg
w4rzd|Hidetoshi Nakata|هيديتوشي ناكاتا|JP|MF|1977|13ytc0
wngwb|Shunsuke Nakamura|شونسوكي ناكامورا|JP|MF|1978|3bvnk0
w21hb0|Jürgen Kohler|يورغن كوهلر|DE|DF|1965|17f1q8
w7l7o|Rudi Völler|رودي فولر|DE|FW|1960|kzcw0
wo7o1|Oliver Bierhoff|أوليفر بيرهوف|DE|FW|1968|16iry8
wi7v3e|Julian Draxler|يوليان دراكسلر|DE|MF|1993|28a3uo
wgmjb5|André Schürrle|آندريه شورله|DE|FW|1990|3c75lc
w9h0|Gheorghe Hagi|غورغي هاجي|RO|MF|1965|13ywhv
w1fd6x|Pep Guardiola|بيب غوارديولا|ES|MF|1971|14ldky
wutsof|Takehiro Tomiyasu|تاكيهيرو تومياسو|JP|DF|1998|27x6w0
wlgjz|Peter Crouch|بيتر كراوتش|EN|FW|1981|3bv7rc
wcc4w|Craig Bellamy|كريغ بيلامي|WA|FW|1979|3bv7t4
w7c2bn|Hulk|هالك|BR|FW|1986|3bv4lc
wchec|El Hadji Diouf|الحجي ضيوف|SN|FW|1981|3bwmbs
wwwkf0|Viktor Gyökeres|فكتور غيوكيريس|SE|FW|1998|27wu8w
w56jl9|Miralem Pjanić|ميراليم بيانيتش|BA|MF|1990|3bx2bm
w7fo9|Gianfranco Zola|جانفرانكو زولا|IT|FW|1966|13ytcg
wd76s|David Trezeguet|دافيد تريزيغيه|FR|FW|1977|3eq77k
wp6e6|Cristian Chivu|كريستيان كيفو|RO|DF|1980|3chz40`;
const idsOf = rows => rows.split('\n').map(row => { const f = row.split('|'); BY_ID[f[0]] = unpack(f); return f[0]; });
const famous = MYSTERY_PLAYERS.map(p => p.id).concat(idsOf(MORE_STARS)), harder = idsOf(HARDER), careerOnly = idsOf(CAREER_ONLY);
const SUPERSTARS = 'buffon casillas neuer courtois alisson maldini ramos marcelo vandijk alves maradona zidane iniesta xavi pirlo gerrard lampard kaka modric debruyne bellingham ronaldinho messi ronaldo pele r9 mbappe haaland salah lewandowski benzema neymar kane vinicius yamal drogba etoo zlatan henry rooney mane mahrez w6ne wtwxm wetr8g w34fs0 wuymua w210ab w9m7q2 wgt1tq w6twl5 wpkvnw whcujc wd77v'.split(' ');
/* Who can be the secret footballer at each difficulty. */
const STARS = { easy: SUPERSTARS, normal: famous, hard: famous.filter(id => !SUPERSTARS.includes(id)).concat(harder) };
let LIST = famous.concat(harder, careerOnly).map(id => ({ id, en: BY_ID[id].name.en, ar: BY_ID[id].name.ar })), full = false;
/* nations: { code: [English, Arabic] }. rows, most famous first: a known id alone, or id|English|Arabic|country|position|born|flags. */
function addPlayers(data){
  Object.keys(data.nations).forEach(k => { if (!NATIONS[k]) NATIONS[k] = { en: data.nations[k][0], ar: data.nations[k][1] }; });
  data.africa.forEach(k => AFRICA.add(k));
  data.southAmerica.forEach(k => SOUTH_AMERICA.add(k));
  full = true;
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
  FLAGS, addPlayers, everyone: () => LIST, wide: () => full, STARS,
  findPlayer, findQuestion, answerQuestion, setNewClubs, playerName, questionText
};
});
