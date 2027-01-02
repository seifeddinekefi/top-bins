/* RAKCHA KOURAA — more quiz questions, built from tables. Checked in December 2026: competitions against
   Wikipedia, players' national team numbers against both Wikipedia and Wikidata. Only finished seasons and
   retired internationals are used, so the answers stay right. Also gives every question its difficulty. */
(function(root, factory){
  if (typeof module === 'object' && module.exports){ const d = require('./questions.js'); factory(d.QUESTIONS, d.arWord); module.exports = d; }
  else factory(root.QUESTIONS, root.TB_AR_WORD);
})(typeof self !== 'undefined' ? self : this, function(QUESTIONS, arWord){
'use strict';
/* key: [category, English place, Arabic place] with {y} for the year or season */
const PLACES = {
  wc: ['wc', 'at the {y} World Cup', 'في كأس العالم {y}'],
  euro: ['cup', 'at Euro {y}', 'في يورو {y}'],
  afcon: ['cup', 'at the {y} Africa Cup of Nations', 'في كأس الأمم الأفريقية {y}'],
  copa: ['cup', 'at the {y} Copa América', 'في كوبا أمريكا {y}'],
  ucl: ['ucl', 'in the {y} Champions League season', 'في دوري أبطال أوروبا موسم {y}'],
  pl: ['pl', 'in the {y} Premier League season', 'في الدوري الإنجليزي موسم {y}'],
  laliga: ['lig', 'in the {y} La Liga season', 'في الدوري الإسباني موسم {y}'],
  seriea: ['lig', 'in the {y} Serie A season', 'في الدوري الإيطالي موسم {y}'],
  bundesliga: ['lig', 'in the {y} Bundesliga season', 'في الدوري الألماني موسم {y}'],
  ligue1: ['lig', 'in the {y} Ligue 1 season', 'في الدوري الفرنسي موسم {y}']
};
/* year | top scorer | in Arabic | their goals | all goals | matches | difficulty | t = also ask for all goals */
const EDITIONS = {
wc: `1930|Guillermo Stábile|غييرمو ستابيلي|8|70|18|h|
1938|Leônidas|ليونيداس|7|84|18|h|
1966|Eusébio|أوزيبيو|9|89|32|n|t
1970|Gerd Müller|غيرد مولر|10|95|32|n|t
1974|Grzegorz Lato|غجيغوج لاتو|7|97|38|h|
1978|Mario Kempes|ماريو كيمبس|6|102|38|n|t
1982|Paolo Rossi|باولو روسي|6|146|52|n|t
1986|Gary Lineker|غاري لينيكر|6|132|52|n|t
1990|Salvatore Schillaci|سالفاتوري سكيلاتشي|6|115|52|n|t
1998|Davor Šuker|دافور شوكر|6|171|64|n|t
2006|Miroslav Klose|ميروسلاف كلوزه|5|147|64|e|t
1954|Sándor Kocsis|ساندور كوتشيش|11|140|26||t
2002|Ronaldo Nazário|رونالدو الظاهرة|8|161|64||t`,
euro: `1984|Michel Platini|ميشيل بلاتيني|9|41|15|n|t
1988|Marco van Basten|ماركو فان باستن|5|34|15|n|
1996|Alan Shearer|آلان شيرر|5|64|31|n|t
2004|Milan Baroš|ميلان باروش|5|77|31|h|t
2008|David Villa|دافيد فيا|4|77|31|n|t
2016|Antoine Griezmann|أنطوان غريزمان|6|108|51|e|t`,
afcon: `2006|Samuel Eto’o|صامويل إيتو|5|73|32|n|
2010|Gedo|محمد ناجي جدو|5|71|29|n|t
2017|Junior Kabananga|جونيور كابانانغا|3|66|32|h|
2019|Odion Ighalo|أوديون إيغالو|5|102|52|n|t
2021|Vincent Aboubakar|فينسنت أبو بكر|8|100|52|n|t
2023|Emilio Nsue|إيميليو إنسوي|5|119|52|h|t
2025|Brahim Díaz|إبراهيم دياز|5|121|52|e|t
2008|Samuel Eto’o|صامويل إيتو|5|99|32||t`,
copa: `2004|Adriano|أدريانو|7|78|26|h|
2007|Robinho|روبينيو|6|86|26|h|t
2011|Paolo Guerrero|باولو غيريرو|5|54|26|h|t
2024|Lautaro Martínez|لاوتارو مارتينيز|5|70|32|n|t`,
ucl: `1992-93|Romário|روماريو|7|194|74|h|
1995-96|Jari Litmanen|ياري ليتمانن|9|159|61|h|
1997-98|Alessandro Del Piero|أليساندرو دل بييرو|10|239|85|h|
2001-02|Ruud van Nistelrooy|رود فان نيستلروي|10|393|157|h|
2002-03|Ruud van Nistelrooy|رود فان نيستلروي|12|428|157|n|
2003-04|Fernando Morientes|فرناندو مورينتس|9|309|125|h|
2005-06|Andriy Shevchenko|أندري شيفتشينكو|9|285|125|h|
2006-07|Kaká|كاكا|10|309|125|n|
2007-08|Cristiano Ronaldo|كريستيانو رونالدو|8|330|125|n|
2008-09|Lionel Messi|ليونيل ميسي|9|329|125|n|
2010-11|Lionel Messi|ليونيل ميسي|12|355|125|n|
2012-13|Cristiano Ronaldo|كريستيانو رونالدو|12|368|125|n|
2015-16|Cristiano Ronaldo|كريستيانو رونالدو|16|347|125|e|
2017-18|Cristiano Ronaldo|كريستيانو رونالدو|15|401|125|e|t
2019-20|Robert Lewandowski|روبرت ليفاندوفسكي|15|386|119|n|t
2020-21|Erling Haaland|إيرلينغ هالاند|10|366|125|n|
2022-23|Erling Haaland|إيرلينغ هالاند|12|372|125|e|
2025-26|Kylian Mbappé|كيليان مبابي|15|655|189|n|
2024-25||||618|189||t`,
pl: `1992-93|Teddy Sheringham|تيدي شيرينغهام|22|1222|462|h|
1995-96|Alan Shearer|آلان شيرر|31|988|380|h|
2000-01|Jimmy Floyd Hasselbaink|جيمي فلويد هاسلبانك|23|992|380|h|
2001-02|Thierry Henry|تيري هنري|24|1001|380|h|
2002-03|Ruud van Nistelrooy|رود فان نيستلروي|25|1000|380|h|
2003-04|Thierry Henry|تيري هنري|30|1012|380|e|t
2005-06|Thierry Henry|تيري هنري|27|944|380|n|
2006-07|Didier Drogba|ديدييه دروغبا|20|931|380|n|t
2007-08|Cristiano Ronaldo|كريستيانو رونالدو|31|1002|380|e|
2008-09|Nicolas Anelka|نيكولا أنيلكا|19|942|380|h|
2009-10|Didier Drogba|ديدييه دروغبا|29|1053|380|n|
2011-12|Robin van Persie|روبين فان بيرسي|30|1066|380|n|
2012-13|Robin van Persie|روبين فان بيرسي|26|1063|380|n|
2014-15|Sergio Agüero|سيرخيو أغويرو|26|975|380|n|
2015-16|Harry Kane|هاري كين|25|1026|380|n|
2016-17|Harry Kane|هاري كين|29|1064|380|n|
2019-20|Jamie Vardy|جيمي فاردي|23|1034|380|n|
2020-21|Harry Kane|هاري كين|23|1024|380|n|
2023-24|Erling Haaland|إيرلينغ هالاند|27|1246|380|e|t
2024-25|Mohamed Salah|محمد صلاح|29|1115|380|e|
2025-26|Erling Haaland|إيرلينغ هالاند|27|1045|380|e|
2022-23|Erling Haaland|إيرلينغ هالاند|36|1084|380||t`,
laliga: `2000-01|Raúl|راؤول|24|1095|380|h|
2002-03|Roy Makaay|روي ماكاي|29|1016|380|h|
2003-04|Ronaldo Nazário|رونالدو الظاهرة|24|1015|380|n|
2005-06|Samuel Eto’o|صامويل إيتو|26|936|380|n|
2006-07|Ruud van Nistelrooy|رود فان نيستلروي|25|941|380|h|
2007-08|Dani Güiza|داني غويزا|27|1021|380|h|
2008-09|Diego Forlán|دييغو فورلان|32|1101|380|n|
2009-10|Lionel Messi|ليونيل ميسي|34|1031|380|n|
2010-11|Cristiano Ronaldo|كريستيانو رونالدو|40|1042|380|e|
2011-12|Lionel Messi|ليونيل ميسي|50|1050|380|e|t
2012-13|Lionel Messi|ليونيل ميسي|46|1091|380|e|
2014-15|Cristiano Ronaldo|كريستيانو رونالدو|48|1009|380|e|
2015-16|Luis Suárez|لويس سواريز|40|1043|380|n|
2018-19|Lionel Messi|ليونيل ميسي|36|983|380|n|
2021-22|Karim Benzema|كريم بنزيمة|27|951|380|e|
2022-23|Robert Lewandowski|روبرت ليفاندوفسكي|23|955|380|n|
2023-24|Artem Dovbyk|أرتيم دوفبيك|24|1005|380|h|
2024-25|Kylian Mbappé|كيليان مبابي|31|995|380|e|t
2025-26|Kylian Mbappé|كيليان مبابي|25|1024|380|e|
2016-17|Lionel Messi|ليونيل ميسي|37|1118|380||t`,
seriea: `2000-01|Hernán Crespo|هرنان كرسبو|26|845|306|h|
2002-03|Christian Vieri|كريستيان فييري|24|789|306|h|
2003-04|Andriy Shevchenko|أندري شيفتشينكو|24|816|306|n|
2005-06|Luca Toni|لوكا توني|31|991|380|h|t
2006-07|Francesco Totti|فرانشيسكو توتي|26|969|380|n|
2007-08|Alessandro Del Piero|أليساندرو دل بييرو|21|970|380|n|
2008-09|Zlatan Ibrahimović|زلاتان إبراهيموفيتش|25|988|380|n|
2009-10|Antonio Di Natale|أنتونيو دي ناتالي|29|992|380|h|
2011-12|Zlatan Ibrahimović|زلاتان إبراهيموفيتش|28|972|380|n|
2012-13|Edinson Cavani|إدينسون كافاني|29|1000|380|n|
2015-16|Gonzalo Higuaín|غونزالو هيغواين|36|979|380|n|
2016-17|Edin Džeko|إدين دجيكو|29|1123|380|h|
2018-19|Fabio Quagliarella|فابيو كوالياريلا|26|1019|380|h|
2019-20|Ciro Immobile|تشيرو إيموبيلي|36|1154|380|n|t
2020-21|Cristiano Ronaldo|كريستيانو رونالدو|29|1163|380|e|
2022-23|Victor Osimhen|فيكتور أوسيمين|26|974|380|e|
2023-24|Lautaro Martínez|لاوتارو مارتينيز|24|992|380|n|
2024-25|Mateo Retegui|ماتيو ريتيغي|25|973|380|h|`,
bundesliga: `2003-04|Aílton|أيلتون|28|909|306|h|
2004-05|Marek Mintál|ماريك مينتال|24|890|306|h|
2005-06|Miroslav Klose|ميروسلاف كلوزه|25|861|306|n|
2007-08|Luca Toni|لوكا توني|24|860|306|h|
2008-09|Grafite|غرافيتي|28|894|306|h|
2010-11|Mario Gómez|ماريو غوميز|28|894|306|h|
2011-12|Klaas-Jan Huntelaar|كلاس يان هونتيلار|29|875|306|h|
2015-16|Robert Lewandowski|روبرت ليفاندوفسكي|30|866|306|n|
2016-17|Pierre-Emerick Aubameyang|بيير إيميريك أوباميانغ|31|877|306|n|
2019-20|Robert Lewandowski|روبرت ليفاندوفسكي|34|982|306|n|t
2021-22|Robert Lewandowski|روبرت ليفاندوفسكي|35|954|306|n|
2023-24|Harry Kane|هاري كين|36|985|306|e|t
2024-25|Harry Kane|هاري كين|26|959|306|n|
2025-26|Harry Kane|هاري كين|36|990|306|e|`,
ligue1: `2003-04|Djibril Cissé|جبريل سيسيه|26|884|380|h|
2005-06|Pauleta|باوليتا|21|811|380|h|
2007-08|Karim Benzema|كريم بنزيمة|20|868|380|n|
2008-09|André-Pierre Gignac|أندريه بيير جينياك|24|858|380|h|
2010-11|Moussa Sow|موسى سو|25|888|380|h|
2012-13|Zlatan Ibrahimović|زلاتان إبراهيموفيتش|30|967|380|n|
2014-15|Alexandre Lacazette|ألكسندر لاكازيت|27|947|380|h|
2015-16|Zlatan Ibrahimović|زلاتان إبراهيموفيتش|38|960|380|e|t
2016-17|Edinson Cavani|إدينسون كافاني|35|991|380|n|
2018-19|Kylian Mbappé|كيليان مبابي|33|972|380|e|
2021-22|Kylian Mbappé|كيليان مبابي|28|1067|380|n|t
2022-23|Kylian Mbappé|كيليان مبابي|29|1067|380|n|`
};
/* player | in Arabic | country | in Arabic | matches | goals | asks for g(oals) or c(aps) | difficulty */
const COUNTRY = `Roberto Baggio|روبرتو باجو|Italy|إيطاليا|56|27|g|n
David Beckham|ديفيد بيكهام|England|إنجلترا|115|17|c|n
Francesco Totti|فرانشيسكو توتي|Italy|إيطاليا|58|9|g|h
Alessandro Del Piero|أليساندرو دل بييرو|Italy|إيطاليا|91|27|g|n
Eden Hazard|إدين هازارد|Belgium|بلجيكا|126|33|g|n
Gareth Bale|غاريث بيل|Wales|ويلز|111|41|g|n
Franck Ribéry|فرانك ريبيري|France|فرنسا|81|16|g|h
Sergio Agüero|سيرخيو أغويرو|Argentina|الأرجنتين|101|41|g|n
Mesut Özil|مسعود أوزيل|Germany|ألمانيا|92|23|g|h
Petr Čech|بيتر تشيك|Czech Republic|التشيك|124||c|n
Henrik Larsson|هنريك لارسون|Sweden|السويد|106|37|g|h
Robbie Keane|روبي كين|Republic of Ireland|جمهورية أيرلندا|146|68|g|h
David Villa|دافيد فيا|Spain|إسبانيا|98|59|g|n
Xabi Alonso|تشابي ألونسو|Spain|إسبانيا|114|16|c|h
Michael Owen|مايكل أوين|England|إنجلترا|89|40|g|n
Fernando Torres|فرناندو توريس|Spain|إسبانيا|110|38|g|n
Arjen Robben|آريين روبن|Netherlands|هولندا|96|37|g|n
Robin van Persie|روبين فان بيرسي|Netherlands|هولندا|102|50|g|n
Zico|زيكو|Brazil|البرازيل|71|48|g|n
Alan Shearer|آلان شيرر|England|إنجلترا|63|30|g|n
Edinson Cavani|إدينسون كافاني|Uruguay|الأوروغواي|136|58|g|n
Dennis Bergkamp|دينيس بيركامب|Netherlands|هولندا|79|37|g|n
Gary Lineker|غاري لينيكر|England|إنجلترا|80|48|g|n
Fabio Cannavaro|فابيو كانافارو|Italy|إيطاليا|136|2|c|n
Lukas Podolski|لوكاس بودولسكي|Germany|ألمانيا|130|49|g|n
Romário|روماريو|Brazil|البرازيل|70|55|g|n
Hugo Lloris|هيغو لوريس|France|فرنسا|145||c|n
Marek Hamšík|ماريك هامشيك|Slovakia|سلوفاكيا|138|26|c|h
Dimitar Berbatov|ديميتار برباتوف|Bulgaria|بلغاريا|78|48|g|h
Andriy Shevchenko|أندري شيفتشينكو|Ukraine|أوكرانيا|111|48|g|n
Marco van Basten|ماركو فان باستن|Netherlands|هولندا|58|24|g|n
Wesley Sneijder|ويسلي سنايدر|Netherlands|هولندا|134|31|c|n
Diego Forlán|دييغو فورلان|Uruguay|الأوروغواي|112|36|g|n
Michael Laudrup|مايكل لاودروب|Denmark|الدنمارك|104|37|g|h
Jürgen Klinsmann|يورغن كلينسمان|Germany|ألمانيا|108|47|g|n
Javier Mascherano|خافيير ماسكيرانو|Argentina|الأرجنتين|147|3|c|n
Roberto Carlos|روبرتو كارلوس|Brazil|البرازيل|125|10|c|n
Raúl|راؤول|Spain|إسبانيا|102|44|g|n
Philipp Lahm|فيليب لام|Germany|ألمانيا|113|5|c|n
Ian Rush|إيان راش|Wales|ويلز|73|28|g|h
Eusébio|أوزيبيو|Portugal|البرتغال|64|41|g|n
Rivaldo|ريفالدو|Brazil|البرازيل|74|35|g|n
Hernán Crespo|هرنان كرسبو|Argentina|الأرجنتين|64|35|g|h
Mohamed Aboutrika|محمد أبو تريكة|Egypt|مصر|100|38|g|n
Rabah Madjer|رابح ماجر|Algeria|الجزائر|87|28|g|n
Asamoah Gyan|أسامواه جيان|Ghana|غانا|109|51|g|n
Bobby Charlton|بوبي تشارلتون|England|إنجلترا|106|49|g|n
Michael Ballack|مايكل بالاك|Germany|ألمانيا|98|42|g|n
Tim Cahill|تيم كاهيل|Australia|أستراليا|108|50|g|h
Patrick Kluivert|باتريك كلويفرت|Netherlands|هولندا|79|40|g|n
Pauleta|باوليتا|Portugal|البرتغال|88|47|g|h
Cafu|كافو|Brazil|البرازيل|142|5|c|n
Bebeto|بيبيتو|Brazil|البرازيل|75|39|g|h
Peter Schmeichel|بيتر شمايكل|Denmark|الدنمارك|129|1|c|h
David Trezeguet|دافيد تريزيغيه|France|فرنسا|71|34|g|n
Lilian Thuram|ليليان تورام|France|فرنسا|142|2|c|n
Wahbi Khazri|وهبي خزري|Tunisia|تونس|74|25|g|n`;

const LEVELS = { e: 'easy', n: 'normal', h: 'hard' };
const EASY = 'wc1 wc2 wc3 wc4 wc5 wc6 wc8 wc9 wc10 wc11 wc19 wc24 wc25 wc28 pl1 pl2 pl3 pl5 pl8 pl10 pl11 pl18 pl19 pl20 ucl1 ucl2 ucl3 ucl4 ucl5 ucl6 ucl7 ucl8 ucl9 ucl11 ucl13 ucl14 ucl15 leg1 leg2 leg3 leg5 leg6 leg7 leg12 leg17 leg21 law1 law2 law3 law4 law5 law6 law8'.split(' ');
const HARD = 'wc14 wc15 wc16 wc17 wc20 wc21 wc22 wc23 wc27 pl7 pl9 pl17 pl22 pl23 pl24 leg8 leg9 leg11 leg14 leg16 leg18 leg19 leg20 leg23 leg24 leg27 leg28 leg29 leg30 law7'.split(' ');
QUESTIONS.forEach(q => { q.level = EASY.includes(q.id) ? 'easy' : HARD.includes(q.id) ? 'hard' : 'normal'; });

const goals = ['goals', 'أهداف'], caps = ['matches', 'مباريات'];
function add(id, cat, level, a, unit, en, ar){
  QUESTIONS.push({ id, cat, level, a, q: en[0], unit: unit[0], fact: en[1], ar: { q: ar[0], unit: unit[1], fact: ar[1] } });
}
Object.keys(EDITIONS).forEach(k => EDITIONS[k].split('\n').forEach(row => {
  const [year, en, ar, n, all, games, level, total] = row.split('|'), [cat, inEn, inAr] = PLACES[k];
  const y = year.replace('-', '–'), at = inEn.replace('{y}', y), atAr = inAr.replace('{y}', y);
  if (level) add(`${k}-${year}-s`, cat, LEVELS[level], Number(n), goals,
    [`How many goals did ${en} score ${at}?`, `He was the top scorer. There were ${all} goals in ${games} matches in all.`],
    [`كم هدفًا سجل ${ar} ${atAr}؟`, `كان الهداف. وسُجل ${all} ${arWord(Number(all), 'هدف')} في ${games} ${arWord(Number(games), 'مباراة')} إجمالًا.`]);
  if (total) add(`${k}-${year}-t`, cat, 'hard', Number(all), goals,
    [`How many goals were scored in total ${at}?`, `They came in ${games} matches.` + (en ? ` Top scorer: ${en} with ${n}.` : '')],
    [`كم هدفًا سُجل إجمالًا ${atAr}؟`, `جاءت في ${games} ${arWord(Number(games), 'مباراة')}.` + (ar ? ` الهداف: ${ar} (${n}).` : '')]);
}));
COUNTRY.split('\n').forEach(row => {
  const [en, ar, team, teamAr, m, g, ask, level] = row.split('|');
  const land = /^(Netherlands|Czech Republic|Republic)/.test(team) ? 'the ' + team : team;
  const id = 'nt-' + en.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase();
  if (ask === 'g') add(id, 'leg', LEVELS[level], Number(g), goals,
    [`How many goals did ${en} score for ${land}?`, `${en} played ${m} matches for ${land}.`],
    [`كم هدفًا سجل ${ar} مع منتخب ${teamAr}؟`, `لعب ${ar} ${m} ${arWord(Number(m), 'مباراة')} مع منتخب ${teamAr}.`]);
  else add(id, 'leg', LEVELS[level], Number(m), caps,
    [`How many matches did ${en} play for ${land}?`, g ? `Goals for ${land}: ${g}.` : 'No goals, of course: he was a goalkeeper.'],
    [`كم مباراة لعب ${ar} مع منتخب ${teamAr}؟`, g ? `عدد أهدافه مع المنتخب: ${g}.` : 'بلا أهداف طبعًا، فقد كان حارس مرمى.']);
});
});
