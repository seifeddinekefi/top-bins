'use strict';
/* CAREER PATH — the clubs each footballer played for, in order. Checked against Wikipedia in
   December 2026. Later moves are found every day by live-data.js (see career-sources.js).
   Only first teams are listed. "*" marks a loan. A player needs at least three entries. */

const CLUBS = {
  ahli: ['Al-Ahli', 'الأهلي السعودي'], ajax: ['Ajax', 'أياكس'], alverca: ['Alverca', 'ألفيركا'],
  antalya: ['Antalyaspor', 'أنطاليا سبور'], anzhi: ['Anzhi', 'أنجي'], arabi: ['Al-Arabi (Qatar)', 'العربي القطري'], argentinos: ['Argentinos Juniors', 'أرجنتينوس جونيورز'],
  arsenal: ['Arsenal', 'أرسنال'], atletico: ['Atlético Madrid', 'أتلتيكو مدريد'], bahia: ['Bahia', 'باهيا'], banfield: ['Banfield', 'بانفيلد'],
  barca: ['Barcelona', 'برشلونة'], basel: ['Basel', 'بازل'], bayern: ['Bayern Munich', 'بايرن ميونخ'], beveren: ['Beveren', 'بيفرين'],
  birmingham: ['Birmingham City', 'برمنغهام سيتي'], boca: ['Boca Juniors', 'بوكا جونيورز'], bordeaux: ['Bordeaux', 'بوردو'], bremen: ['Werder Bremen', 'فيردر بريمن'],
  brescia: ['Brescia', 'بريشيا'], bryne: ['Bryne', 'برين'], cannes: ['Cannes', 'كان الفرنسي'], celtic: ['Celtic', 'سلتيك'],
  chelsea: ['Chelsea', 'تشيلسي'], chicago: ['Chicago Fire', 'شيكاغو فاير'], city: ['Manchester City', 'مانشستر سيتي'], como: ['Como', 'كومو'],
  corinthians: ['Corinthians', 'كورينثيانز'], cosmos: ['New York Cosmos', 'نيويورك كوزموس'], cruzeiro: ['Cruzeiro', 'كروزيرو'], dc: ['D.C. United', 'دي سي يونايتد'],
  denbosch: ['Den Bosch', 'دين بوش'], derby: ['Derby County', 'ديربي كاونتي'], dinamo: ['Dinamo Zagreb', 'دينامو زغرب'], donetsk: ['Metalurh Donetsk', 'ميتالورغ دونيتسك'],
  dortmund: ['Borussia Dortmund', 'بوروسيا دورتموند'], emirates: ['Emirates Club', 'نادي الإمارات'], espanyol: ['Espanyol', 'إسبانيول'], everton: ['Everton', 'إيفرتون'],
  fiorentina: ['Fiorentina', 'فيورنتينا'], flamengo: ['Flamengo', 'فلامنغو'], fluminense: ['Fluminense', 'فلومينينسي'], galatasaray: ['Galatasaray', 'غلطة سراي'],
  galaxy: ['LA Galaxy', 'لوس أنجلوس غالاكسي'], genk: ['Genk', 'جينك'], gladbach: ['Borussia Mönchengladbach', 'بوروسيا مونشنغلادباخ'], gremio: ['Grêmio', 'غريميو'],
  groningen: ['Groningen', 'خرونينغن'], guingamp: ['Guingamp', 'غانغون'], hamburg: ['Hamburg', 'هامبورغ'], havre: ['Le Havre', 'لوهافر'],
  heerenveen: ['Heerenveen', 'هيرنفين'], hilal: ['Al-Hilal', 'الهلال'], homburg: ['Homburg', 'هومبورغ'], inter: ['Inter Milan', 'إنتر ميلان'],
  internacional: ['Internacional', 'إنترناسيونال'], ittihad: ['Al-Ittihad', 'الاتحاد'], juventus: ['Juventus', 'يوفنتوس'], kaiserslautern: ['Kaiserslautern', 'كايزرسلاوترن'],
  kobe: ['Vissel Kobe', 'فيسيل كوبي'], konya: ['Konyaspor', 'قونيا سبور'], lafc: ['Los Angeles FC', 'لوس أنجلوس إف سي'], lazio: ['Lazio', 'لاتسيو'],
  leca: ['Leça', 'ليسا'], lech: ['Lech Poznań', 'ليخ بوزنان'], leganes: ['Leganés', 'ليغانيس'], leicester: ['Leicester City', 'ليستر سيتي'],
  lemans: ['Le Mans', 'لومان'], leyton: ['Leyton Orient', 'ليتون أورينت'], liverpool: ['Liverpool', 'ليفربول'], livorno: ['Livorno', 'ليفورنو'],
  lyon: ['Lyon', 'ليون'], malaga: ['Málaga', 'مالقة'], mallorca: ['Mallorca', 'مايوركا'], malmo: ['Malmö', 'مالمو'],
  marseille: ['Marseille', 'مارسيليا'], metrostars: ['MetroStars', 'مترو ستارز'], metz: ['Metz', 'ميتز'], miami: ['Inter Miami', 'إنتر ميامي'],
  milan: ['AC Milan', 'ميلان'], millwall: ['Millwall', 'ميلوول'], mineiro: ['Atlético Mineiro', 'أتلتيكو مينيرو'], mokawloon: ['Al Mokawloon', 'المقاولون العرب'],
  molde: ['Molde', 'مولده'], monaco: ['Monaco', 'موناكو'], monterrey: ['Monterrey', 'مونتيري'], montreal: ['Montreal Impact', 'مونتريال إمباكت'],
  napoli: ['Napoli', 'نابولي'], nassr: ['Al-Nassr', 'النصر'], newells: ['Newell’s Old Boys', 'نيولز أولد بويز'], norwich: ['Norwich City', 'نورويتش سيتي'],
  nycfc: ['New York City FC', 'نيويورك سيتي'], olympiacos: ['Olympiacos', 'أولمبياكوس'], orlando: ['Orlando City', 'أورلاندو سيتي'], palace: ['Crystal Palace', 'كريستال بالاس'],
  parma: ['Parma', 'بارما'], phoenix: ['Phoenix Rising', 'فينيكس رايزينغ'], porto: ['Porto', 'بورتو'], psg: ['Paris Saint-Germain', 'باريس سان جيرمان'],
  psv: ['PSV Eindhoven', 'آيندهوفن'], pumas: ['Pumas UNAM', 'بوماس أونام'], qatarsc: ['Qatar SC', 'نادي قطر'], qingdao: ['Qingdao Huanghai', 'تشينغداو هوانغهاي'],
  queretaro: ['Querétaro', 'كيريتارو'], quimper: ['Quimper', 'كيمبير'], real: ['Real Madrid', 'ريال مدريد'], redbulls: ['New York Red Bulls', 'نيويورك ريد بولز'],
  ravenna: ['Ravenna', 'رافينا'], reggina: ['Reggina', 'ريجينا'], river: ['River Plate', 'ريفر بليت'], roma: ['Roma', 'روما'], salzburg: ['Red Bull Salzburg', 'ريد بول سالزبورغ'],
  sampdoria: ['Sampdoria', 'سامبدوريا'], santos: ['Santos', 'سانتوس'], saopaulo: ['São Paulo', 'ساو باولو'], setubal: ['Vitória Setúbal', 'فيتوريا سيتوبال'],
  sevilla: ['Sevilla', 'إشبيلية'], shamal: ['Al-Shamal', 'الشمال'], shenhua: ['Shanghai Shenhua', 'شنغهاي شينهوا'], sipg: ['Shanghai SIPG', 'شنغهاي سيبغ'],
  southampton: ['Southampton', 'ساوثهامبتون'], sporting: ['Sporting CP', 'سبورتينغ لشبونة'], stuttgart: ['Stuttgart', 'شتوتغارت'], swansea: ['Swansea City', 'سوانزي سيتي'],
  talleres: ['Talleres', 'تاليريس'], tottenham: ['Tottenham Hotspur', 'توتنهام'], trabzon: ['Trabzonspor', 'طرابزون سبور'], utd: ['Manchester United', 'مانشستر يونايتد'],
  villarreal: ['Villarreal', 'فياريال'], westham: ['West Ham United', 'وست هام يونايتد'], wolfsburg: ['Wolfsburg', 'فولفسبورغ'], zapresic: ['Inter Zaprešić', 'إنتر زابريسيتش'],
  zaragoza: ['Real Zaragoza', 'ريال سرقسطة'], znicz: ['Znicz Pruszków', 'زنيتش بروشكوف'], zrinjski: ['Zrinjski Mostar', 'زرينيسكي موستار']
};

const PATHS = {
  buffon: 'parma juventus psg juventus parma',
  courtois: 'genk atletico* chelsea real',
  alisson: 'internacional roma liverpool',
  donnarumma: 'milan psg city',
  beckenbauer: 'bayern cosmos hamburg cosmos',
  ramos: 'sevilla real psg sevilla monterrey',
  vandijk: 'groningen celtic southampton liverpool',
  marcelo: 'fluminense real olympiacos fluminense',
  rudiger: 'stuttgart roma chelsea real',
  pique: 'utd zaragoza* barca',
  cole: 'arsenal palace* chelsea roma galaxy derby',
  alves: 'bahia sevilla barca juventus psg saopaulo barca pumas',
  koulibaly: 'metz genk napoli chelsea hilal',
  chiellini: 'livorno fiorentina* juventus lafc',
  zanetti: 'talleres banfield inter',
  carvalho: 'leca* setubal* alverca* porto chelsea real monaco sipg',
  maradona: 'argentinos boca barca napoli sevilla newells boca',
  zidane: 'cannes bordeaux juventus real',
  iniesta: 'barca kobe emirates',
  pirlo: 'brescia inter reggina* brescia* milan juventus nycfc',
  lampard: 'swansea* westham chelsea city nycfc',
  kaka: 'saopaulo milan real milan saopaulo* orlando',
  modric: 'zrinjski* zapresic* dinamo tottenham real milan',
  debruyne: 'genk bremen* chelsea wolfsburg city napoli',
  rodri: 'villarreal atletico city barca',
  bellingham: 'birmingham dortmund real',
  yaya: 'beveren donetsk olympiacos monaco barca city olympiacos qingdao',
  ronaldinho: 'gremio psg barca milan flamengo mineiro queretaro fluminense ravenna',
  figo: 'sporting barca real inter',
  matthaus: 'gladbach bayern inter bayern metrostars',
  vieira: 'cannes milan arsenal juventus inter city',
  fabregas: 'arsenal barca chelsea monaco como',
  messi: 'barca psg miami',
  ronaldo: 'sporting utd real juventus utd nassr',
  r9: 'cruzeiro psv barca inter real milan corinthians',
  mbappe: 'monaco psg real',
  haaland: 'bryne molde salzburg dortmund city',
  salah: 'mokawloon basel chelsea fiorentina* roma liverpool trabzon',
  lewandowski: 'znicz lech dortmund bayern barca chicago',
  benzema: 'lyon real ittihad hilal',
  neymar: 'santos barca psg hilal santos',
  kane: 'leyton* millwall* norwich* leicester* tottenham bayern',
  drogba: 'lemans guingamp marseille chelsea shenhua galatasaray chelsea montreal phoenix',
  etoo: 'leganes* real espanyol* mallorca barca inter anzhi chelsea everton sampdoria antalya konya qatarsc',
  zlatan: 'malmo ajax juventus inter barca milan psg utd galaxy milan',
  henry: 'monaco juventus arsenal barca redbulls arsenal*',
  rooney: 'everton utd everton dc derby',
  batistuta: 'newells river boca fiorentina roma inter* arabi',
  klose: 'homburg kaiserslautern bremen bayern lazio',
  mane: 'metz salzburg southampton liverpool bayern nassr',
  mahrez: 'quimper havre leicester city ahli shamal',
  vannistelrooy: 'denbosch heerenveen psv utd real hamburg malaga'
};

const CAREERS = {};
Object.keys(PATHS).forEach(id => {
  CAREERS[id] = PATHS[id].split(' ').map(raw => {
    const key = raw.replace('*', ''), c = CLUBS[key];
    return { key, en: c && c[0], ar: c && c[1], loan: raw.endsWith('*') };
  });
});
module.exports = { CLUBS, CAREERS };
