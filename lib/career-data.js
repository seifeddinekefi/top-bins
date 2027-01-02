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
  zaragoza: ['Real Zaragoza', 'ريال سرقسطة'], znicz: ['Znicz Pruszków', 'زنيتش بروشكوف'], zrinjski: ['Zrinjski Mostar', 'زرينيسكي موستار'],
  // clubs of the footballers added on 25 December 2026
  schalke: ['Schalke 04', 'شالكه'], fenerbahce: ['Fenerbahçe', 'فنربخشة'], basaksehir: ['İstanbul Başakşehir', 'إسطنبول باشاك شهير'], feyenoord: ['Feyenoord', 'فينورد'],
  nancy: ['Nancy', 'نانسي'], saintetienne: ['Saint-Étienne', 'سانت إتيان'], lille: ['Lille', 'ليل'], boulogne: ['Boulogne', 'بولون'],
  ales: ['Alès', 'أليس'], brest: ['Brest', 'بريست'], salernitana: ['Salernitana', 'ساليرنيتانا'], tosu: ['Sagan Tosu', 'ساغان توسو'],
  vicenza: ['Vicenza', 'فيتشنزا'], bologna: ['Bologna', 'بولونيا'], independiente: ['Independiente', 'إنديبندينتي'], sociedad: ['Real Sociedad', 'ريال سوسيداد'],
  eibar: ['Eibar', 'إيبار'], leverkusen: ['Bayer Leverkusen', 'باير ليفركوزن'], dynamokyiv: ['Dynamo Kyiv', 'دينامو كييف'], gijon: ['Sporting Gijón', 'سبورتينغ خيخون'],
  valencia: ['Valencia', 'فالنسيا'], melbournecity: ['Melbourne City', 'ملبورن سيتي'], padova: ['Padova', 'بادوفا'], sydney: ['Sydney FC', 'سيدني'],
  delhi: ['Delhi Dynamos', 'دلهي ديناموز'], ahlidubai: ['Al Ahli Dubai', 'الأهلي دبي'], chemnitz: ['Chemnitz', 'كيمنتس'], sadd: ['Al Sadd', 'السد'],
  newcastle: ['Newcastle United', 'نيوكاسل يونايتد'], stoke: ['Stoke City', 'ستوك سيتي'], forest: ['Nottingham Forest', 'نوتنغهام فورست'], villa: ['Aston Villa', 'أستون فيلا'],
  nice: ['Nice', 'نيس'], gharafa: ['Al-Gharafa', 'الغرافة'], fulham: ['Fulham', 'فولهام'], noordwijk: ['Noordwijk', 'نوردفيك'],
  lens: ['Lens', 'لانس'], blsany: ['Chmel Blšany', 'خميل بلشاني'], sparta: ['Sparta Prague', 'سبارتا براغ'], rennes: ['Rennes', 'رين'],
  blackburn: ['Blackburn Rovers', 'بلاكبيرن روفرز'], marsonia: ['Marsonia', 'مارسونيا'], nkzagreb: ['NK Zagreb', 'إن كيه زغرب'], duhail: ['Al-Duhail', 'الدحيل'],
  besiktas: ['Beşiktaş', 'بشكتاش'], haarlem: ['Haarlem', 'هارلم'], bournemouth: ['Bournemouth', 'بورنموث'], leeds: ['Leeds United', 'ليدز يونايتد'],
  qpr: ['Queens Park Rangers', 'كوينز بارك رينجرز'], auxerre: ['Auxerre', 'أوكسير'], martigues: ['Martigues', 'مارتيغ'], montpellier: ['Montpellier', 'مونبلييه'],
  nimes: ['Nîmes', 'نيم'], botafogo: ['Botafogo', 'بوتافوغو'], chennaiyin: ['Chennaiyin', 'تشيناي'], swindon: ['Swindon Town', 'سويندون تاون'],
  anderlecht: ['Anderlecht', 'أندرلخت'], hannover: ['Hannover 96', 'هانوفر'], utrecht: ['Utrecht', 'أوتريخت'], kb: ['KB', 'كي بي كوبنهاغن'],
  brondby: ['Brøndby', 'بروندبي'], marsala: ['Marsala', 'مارسالا'], monza: ['Monza', 'مونزا'], bastia: ['Bastia', 'باستيا'],
  panathinaikos: ['Panathinaikos', 'باناثينايكوس'], bandung: ['Persib Bandung', 'بيرسيب باندونغ'], sabail: ['Sabail', 'ساباييل'], cskasofia: ['CSKA Sofia', 'سسكا صوفيا'],
  paok: ['PAOK', 'باوك'], kerala: ['Kerala Blasters', 'كيرالا بلاسترز'], toulouse: ['Toulouse', 'تولوز'], nantes: ['Nantes', 'نانت'],
  perugia: ['Perugia', 'بيروجيا'], rangers: ['Rangers', 'رينجرز'], sion: ['Sion', 'سيون'], liege: ['Standard Liège', 'ستاندار لييج'],
  shandong: ['Shandong Taishan', 'شاندونغ تايشان'], preston: ['Preston North End', 'بريستون نورث إند'],
  /* Added on 1 January 2027. */
  adana: ['Adana Demirspor', 'أضنة دمير سبور'], aek: ['AEK Athens', 'أيك أثينا'], ahlen: ['Rot Weiss Ahlen', 'روت فايس آلن'], ahlidoha: ['Al Ahli (Qatar)', 'الأهلي القطري'],
  aik: ['AIK', 'أيك سولنا'], aktobe: ['Aktobe', 'أكتوبي'], albacete: ['Albacete', 'ألباسيتي'], albinoleffe: ['AlbinoLeffe', 'ألبينوليفي'],
  almeria: ['Almería', 'ألميريا'], amadora: ['Estrela da Amadora', 'إستريلا أمادورا'], amanat: ['Amanat Baghdad', 'أمانة بغداد'], america: ['Club América', 'أمريكا المكسيكي'],
  americamg: ['América Mineiro', 'أمريكا مينيرو'], amiens: ['Amiens', 'أميان'], antwerp: ['Royal Antwerp', 'رويال أنتويرب'], arles: ['Arles', 'آرل'],
  ascoli: ['Ascoli', 'أسكولي'], atalanta: ['Atalanta', 'أتالانتا'], atk: ['ATK', 'أتلتيكو كولكاتا'], atlas: ['Atlas', 'أطلس المكسيكي'],
  audax: ['Audax', 'أوداكس البرازيلي'], avispa: ['Avispa Fukuoka', 'أفيسبا فوكوكا'], aztecs: ['Los Angeles Aztecs', 'لوس أنجلوس أزتكس'], baniyas: ['Baniyas', 'بني ياس'],
  bari: ['Bari', 'باري'], barnsley: ['Barnsley', 'بارنسلي'], barranquilla: ['Barranquilla', 'بارانكويلا'], batumi: ['Dinamo Batumi', 'دينامو باتومي'],
  beerschot: ['Beerschot', 'بيرسخوت'], bellmare: ['Bellmare Hiratsuka', 'بيلماري هيراتسوكا'], benevento: ['Benevento', 'بينيفينتو'], benfica: ['Benfica', 'بنفيكا'],
  betis: ['Real Betis', 'ريال بيتيس'], bilbao: ['Athletic Bilbao', 'أتلتيك بلباو'], blackpool: ['Blackpool', 'بلاكبول'], bluestar: ['Orange County Blue Star', 'أورانج كاونتي بلو ستار'],
  bolton: ['Bolton Wanderers', 'بولتون واندررز'], boyaca: ['Lanceros Boyacá', 'لانسيروس بوياكا'], brentford: ['Brentford', 'برينتفورد'], brighton: ['Brighton', 'برايتون'],
  bristolcity: ['Bristol City', 'بريستول سيتي'], bromma: ['Brommapojkarna', 'بروما بويكارنا'], brugge: ['Club Brugge', 'كلوب بروج'], buducnost: ['Budućnost', 'بودوتشنوست'],
  burnley: ['Burnley', 'بيرنلي'], caen: ['Caen', 'كاين'], cagliari: ['Cagliari', 'كالياري'], cardiff: ['Cardiff City', 'كارديف سيتي'],
  castellon: ['Castellón', 'كاستيون'], celta: ['Celta Vigo', 'سيلتا فيغو'], cerezo: ['Cerezo Osaka', 'سيريزو أوساكا'], cesena: ['Cesena', 'تشيزينا'],
  charleroi: ['Charleroi', 'شارلروا'], charlotte: ['Charlotte FC', 'تشارلوت'], charlton: ['Charlton Athletic', 'تشارلتون أثلتيك'], cherbourg: ['Cherbourg', 'شيربورغ'],
  chiasso: ['Chiasso', 'كياسو'], chievo: ['Chievo', 'كييفو فيرونا'], clausenengen: ['Clausenengen', 'كلاوسنينغن'], clermont: ['Clermont', 'كليرمون'],
  cobh: ['Cobh Ramblers', 'كوف رامبلرز'], cobreloa: ['Cobreloa', 'كوبريلوا'], colocolo: ['Colo-Colo', 'كولو كولو'], constanta: ['FC Constanța', 'كونستانتسا'],
  copenhagen: ['Copenhagen', 'كوبنهاغن'], cornella: ['Cornellà', 'كورنيا'], coventry: ['Coventry City', 'كوفنتري سيتي'], craiova: ['Universitatea Craiova', 'أونيفرسيتاتيا كرايوفا'],
  cremonese: ['Cremonese', 'كريمونيزي'], cskamoscow: ['CSKA Moscow', 'سيسكا موسكو'], dallas: ['Atlético Dallas', 'أتلتيكو دالاس'], danubio: ['Danubio', 'دانوبيو'],
  defensa: ['Defensa y Justicia', 'ديفينسا إي خوستيسيا'], degla: ['Wadi Degla', 'وادي دجلة'], delvalle: ['Independiente del Valle', 'إنديبندينتي ديل فالي'], deportivo: ['Deportivo La Coruña', 'ديبورتيفو لاكورونيا'],
  dijon: ['Dijon', 'ديجون'], diplomats: ['Washington Diplomats', 'واشنطن ديبلوماتس'], diriyah: ['Al-Diriyah', 'الدرعية'], doncaster: ['Doncaster Rovers', 'دونكاستر روفرز'],
  dorados: ['Dorados', 'دورادوس'], dukla: ['Dukla Prague', 'دوكلا براغ'], dulwich: ['Dulwich Hamlet', 'دولويتش هاملت'], dynamomoscow: ['Dynamo Moscow', 'دينامو موسكو'],
  eagles: ['Go Ahead Eagles', 'غو أهيد إيغلز'], earthquakes: ['San Jose Earthquakes', 'سان خوسيه إيرثكويكس'], elche: ['Elche', 'إلتشي'], elnacional: ['El Nacional', 'إل ناسيونال'],
  empoli: ['Empoli', 'إمبولي'], esbjerg: ['Esbjerg', 'إيسبيرغ'], esperance: ['Espérance de Tunis', 'الترجي التونسي'], estudiantes: ['Estudiantes', 'إستوديانتيس'],
  estudiantesba: ['Estudiantes (Buenos Aires)', 'إستوديانتيس بوينس آيرس'], ettifaq: ['Al-Ettifaq', 'الاتفاق'], eupen: ['Eupen', 'أوبين'], excelsiorre: ['AS Excelsior (Réunion)', 'إكسلسيور (ريونيون)'],
  fafe: ['Fafe', 'فافي'], ferreira: ['Paços de Ferreira', 'باسوس دي فيريرا'], figueirense: ['Figueirense', 'فيغيرينسي'], fleetwood: ['Fleetwood Town', 'فليتوود تاون'],
  fortaleza: ['Fortaleza', 'فورتاليزا'], frankfurt: ['Eintracht Frankfurt', 'آينتراخت فرانكفورت'], furth: ['Greuther Fürth', 'غرويتر فورت'], genoa: ['Genoa', 'جنوى'],
  getafe: ['Getafe', 'خيتافي'], gimnastic: ['Gimnàstic', 'خيمناستيك'], girona: ['Girona', 'جيرونا'], gladsaxe: ['Gladsaxe-Hero', 'غلادساكسه هيرو'],
  goa: ['FC Goa', 'غوا'], granada: ['Granada', 'غرناطة'], grenoble: ['Grenoble', 'غرونوبل'], guadalajara: ['Guadalajara', 'غوادالاخارا'],
  guimaraes: ['Vitória Guimarães', 'فيتوريا غيماريش'], hajduk: ['Hajduk Split', 'هايدوك سبليت'], halifax: ['Halifax Town', 'هاليفاكس تاون'], halmstad: ['Halmstad', 'هالمستاد'],
  hassleholm: ['IFK Hässleholm', 'هاسلهولم'], hebei: ['Hebei China Fortune', 'هيبي تشاينا فورتشن'], hebros: ['Hebros', 'هيبروس'], hercules: ['Hércules', 'هيركوليس'],
  hertha: ['Hertha Berlin', 'هرتا برلين'], hiroshima: ['Sanfrecce Hiroshima', 'سانفريتشي هيروشيما'], hoffenheim: ['Hoffenheim', 'هوفنهايم'], hull: ['Hull City', 'هال سيتي'],
  huracan: ['Huracán', 'هوراكان'], husseindey: ['NA Hussein Dey', 'نصر حسين داي'], hvidovre: ['Hvidovre', 'فيدوفره'], instituto: ['Instituto', 'إنستيتوتو'],
  istres: ['Istres', 'إيستر'], iwata: ['Júbilo Iwata', 'جوبيلو إيواتا'], iwuanyanwu: ['Iwuanyanwu Nationale', 'إيوانيانو ناشونال'], jazira: ['Al Jazira', 'الجزيرة الإماراتي'],
  jets: ['Newcastle Jets', 'نيوكاسل جتس'], junior: ['Atlético Junior', 'أتلتيكو جونيور'], juventude: ['Juventude', 'جوفينتودي'], kairat: ['Kairat', 'كايرات'],
  karagumruk: ['Fatih Karagümrük', 'فاتح كاراغومروك'], kashima: ['Kashima Antlers', 'كاشيما أنتلرز'], kashiwa: ['Kashiwa Reysol', 'كاشيوا ريسول'], kawasaki: ['Kawasaki Frontale', 'كاواساكي فرونتال'],
  kayseri: ['Kayserispor', 'قيصري سبور'], kickers: ['Stuttgarter Kickers', 'شتوتغارتر كيكرز'], kitchee: ['Kitchee', 'كيتشي'], koln: ['Köln', 'كولن'],
  kuban: ['Kuban Krasnodar', 'كوبان كراسنودار'], kuwait: ['Kuwait SC', 'الكويت الكويتي'], kyoto: ['Kyoto Purple Sanga', 'كيوتو سانغا'], lask: ['LASK', 'لاسك لينز'],
  laval: ['Laval', 'لافال'], lecce: ['Lecce', 'ليتشي'], leipzig: ['RB Leipzig', 'لايبزيغ'], leon: ['León', 'ليون المكسيكي'],
  levadiakos: ['Levadiakos', 'ليفادياكوس'], levante: ['Levante', 'ليفانتي'], liefering: ['Liefering', 'ليفيرينغ'], lokomotiv: ['Lokomotiv Moscow', 'لوكوموتيف موسكو'],
  lyn: ['Lyn', 'لين أوسلو'], mainz: ['Mainz 05', 'ماينز'], mannheim: ['Waldhof Mannheim', 'فالدهوف مانهايم'], mantova: ['Mantova', 'مانتوفا'],
  marinos: ['Yokohama F. Marinos', 'يوكوهاما مارينوس'], maritimo: ['Marítimo', 'ماريتيمو'], medellin: ['Independiente Medellín', 'إنديبندينتي ميديلين'], melbourneheart: ['Melbourne Heart', 'ملبورن هارت'],
  melbournevictory: ['Melbourne Victory', 'ملبورن فيكتوري'], middlesbrough: ['Middlesbrough', 'ميدلزبره'], midtjylland: ['Midtjylland', 'ميتييلاند'], millonarios: ['Millonarios', 'ميوناريوس'],
  mumbai: ['Mumbai City', 'مومباي سيتي'], munich1860: ['1860 Munich', 'ميونخ 1860'], nacional: ['Nacional (Uruguay)', 'ناسيونال الأوروغواياني'], nagoya: ['Nagoya Grampus', 'ناغويا غرامبوس'],
  neom: ['Neom', 'نيوم'], neunkirchen: ['Borussia Neunkirchen', 'بوروسيا نوينكيرشن'], nordlingen: ['1861 Nördlingen', 'نوردلينغن'], nordstern: ['Nordstern Basel', 'نوردشتيرن بازل'],
  northampton: ['Northampton Town', 'نورثامبتون تاون'], notts: ['Notts County', 'نوتس كاونتي'], novara: ['Novara', 'نوفارا'], nuorese: ['Nuorese', 'نوريزي'],
  nurnberg: ['Nürnberg', 'نورنبرغ'], offenbach: ['Kickers Offenbach', 'كيكرز أوفنباخ'], ofk: ['OFK Beograd', 'أو إف كيه بلغراد'], olimpia: ['Olimpia (Paraguay)', 'أوليمبيا الباراغواياني'],
  osasuna: ['Osasuna', 'أوساسونا'], osijek: ['Osijek', 'أوسييك'], oviedo: ['Real Oviedo', 'ريال أوفييدو'], oxford: ['Oxford United', 'أكسفورد يونايتد'],
  pachuca: ['Pachuca', 'باتشوكا'], pafos: ['Pafos', 'بافوس'], palermo: ['Palermo', 'باليرمو'], palmeiras: ['Palmeiras', 'بالميراس'],
  paranaense: ['Athletico Paranaense', 'أتلتيكو باراناينسي'], partizan: ['Partizan', 'بارتيزان'], penarol: ['Peñarol', 'بينارول'], perth: ['Perth Glory', 'بيرث غلوري'],
  piacenza: ['Piacenza', 'بياتشنزا'], pisa: ['Pisa', 'بيزا'], platense: ['Platense', 'بلاتينسي'], ponferradina: ['Ponferradina', 'بونفيرادينا'],
  portsmouth: ['Portsmouth', 'بورتسموث'], pune: ['Pune City', 'بوني سيتي'], pyunik: ['Pyunik', 'بيونيك'], quito: ['LDU Quito', 'ليغا دي كيتو'],
  racing: ['Racing Club', 'راسينغ الأرجنتيني'], racingparis: ['Racing Paris', 'راسينغ باريس'], rayo: ['Rayo Vallecano', 'رايو فاييكانو'], rayyan: ['Al-Rayyan', 'الريان'],
  reading: ['Reading', 'ريدينغ'], recreativo: ['Recreativo', 'ريكرياتيفو هويلفا'], redstar: ['Red Star Belgrade', 'النجم الأحمر بلغراد'], reims: ['Reims', 'ريمس'],
  resita: ['CSM Reșița', 'ريشيتسا'], revolution: ['New England Revolution', 'نيو إنغلاند ريفولوشن'], ribeirao: ['Ribeirão', 'ريبيراو'], rioave: ['Rio Ave', 'ريو آفي'],
  roeselare: ['Roeselare', 'روسيلاره'], rosario: ['Rosario Central', 'روساريو سنترال'], rosenborg: ['Rosenborg', 'روزنبورغ'], rotherham: ['Rotherham United', 'روثرهام يونايتد'],
  rsfutebol: ['RS Futebol', 'آر إس فوتيبول'], rubin: ['Rubin Kazan', 'روبين كازان'], rustavi: ['Rustavi', 'روستافي'], sabah: ['Sabah', 'صباح الماليزي'],
  salamanca: ['Salamanca', 'سالامانكا'], sambonifacese: ['Sambonifacese', 'سامبونيفاتشيزي'], sandiego: ['San Diego FC', 'سان دييغو'], sanlorenzo: ['San Lorenzo', 'سان لورينزو'],
  santaana: ['Santa Ana', 'سانتا آنا'], saojoao: ['União São João', 'أونياو ساو جواو'], sapporo: ['Consadole Sapporo', 'كونسادول سابورو'], saprissa: ['Saprissa', 'سابريسا'],
  seattle: ['Seattle Sounders', 'سياتل ساوندرز'], semassi: ['Semassi', 'سيماسي'], servette: ['Servette', 'سيرفيت'], shabab: ['Al-Shabab', 'الشباب السعودي'],
  shakhtar: ['Shakhtar Donetsk', 'شاختار دونيتسك'], sharjah: ['Sharjah', 'الشارقة'], sheffieldutd: ['Sheffield United', 'شيفيلد يونايتد'], shimizu: ['Shimizu S-Pulse', 'شيميزو إس بولس'],
  shrewsbury: ['Shrewsbury Town', 'شروزبري تاون'], sochaux: ['Sochaux', 'سوشو'], southport: ['Southport', 'ساوثبورت'], spartak: ['Spartak Moscow', 'سبارتاك موسكو'],
  spartarotterdam: ['Sparta Rotterdam', 'سبارتا روتردام'], sportul: ['Sportul Studențesc', 'سبورتول ستودينتسك'], srem: ['Srem', 'سريم'], stadetunisien: ['Stade Tunisien', 'الملعب التونسي'],
  steaua: ['Steaua București', 'ستيوا بوخارست'], stocksbridge: ['Stocksbridge Park Steels', 'ستوكسبريدج بارك ستيلز'], stpauli: ['St. Pauli', 'سانت باولي'], strasbourg: ['Strasbourg', 'ستراسبورغ'],
  strikers: ['Fort Lauderdale Strikers', 'فورت لودرديل سترايكرز'], stromsgodset: ['Strømsgodset', 'سترومسغودست'], subotica: ['Spartak Subotica', 'سبارتاك سوبوتيتسا'], sunderland: ['Sunderland', 'سندرلاند'],
  tbilisi: ['Dinamo Tbilisi', 'دينامو تبليسي'], teleoptik: ['Teleoptik', 'تيليوبتيك'], teplice: ['Teplice', 'تبليتسه'], tianjin: ['Tianjin TEDA', 'تيانجين تيدا'],
  torino: ['Torino', 'تورينو'], toronto: ['Toronto FC', 'تورونتو'], torres: ['Torres', 'توريس الإيطالي'], tours: ['Tours', 'تور'],
  tranmere: ['Tranmere Rovers', 'ترانمير روفرز'], troyes: ['Troyes', 'تروا'], truiden: ['Sint-Truiden', 'سينت ترويدن'], twente: ['Twente', 'تفينتي'],
  udinese: ['Udinese', 'أودينيزي'], uerdingen: ['Bayer Uerdingen', 'باير أوردينغن'], usti: ['Ústí nad Labem', 'أوستي ناد لابم'], valladolid: ['Valladolid', 'بلد الوليد'],
  vasco: ['Vasco da Gama', 'فاسكو دا غاما'], vejle: ['Vejle', 'فايله'], velez: ['Vélez Sarsfield', 'فيليز سارسفيلد'], venezia: ['Venezia', 'فينيزيا'],
  verdy: ['Tokyo Verdy', 'طوكيو فيردي'], verona: ['Hellas Verona', 'هيلاس فيرونا'], vitesse: ['Vitesse', 'فيتيس آرنهم'], vitoriabahia: ['Vitória (Brazil)', 'فيتوريا البرازيلي'],
  waalwijk: ['RKC Waalwijk', 'فالفيك'], wanderers: ['Western Sydney Wanderers', 'وسترن سيدني واندررز'], watford: ['Watford', 'واتفورد'], wednesday: ['Sheffield Wednesday', 'شيفيلد وينزداي'],
  westbrom: ['West Bromwich Albion', 'وست بروميتش ألبيون'], willem: ['Willem II', 'فيليم الثاني'], wigan: ['Wigan Athletic', 'ويغان أتلتيك'], wolves: ['Wolverhampton Wanderers', 'وولفرهامبتون'], wydad: ['Wydad Casablanca', 'الوداد البيضاوي'],
  yokohamafc: ['Yokohama FC', 'يوكوهاما إف سي'], zabrze: ['Górnik Zabrze', 'غورنيك زابجه'], zeljeznicar: ['Željezničar', 'جيليزنيتشار'], zenit: ['Zenit Saint Petersburg', 'زينيت سانت بطرسبرغ']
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
  vannistelrooy: 'denbosch heerenveen psv utd real hamburg malaga',
  /* Retired, so live-data.js does not need to watch them. Ids are from MORE_STARS in mystery-data.js. */
  w6ne: 'utd preston* real galaxy milan* psg',
  w3rixm: 'schalke bremen real arsenal fenerbahce basaksehir',
  wd4klk: 'feyenoord arsenal utd fenerbahce feyenoord',
  w4lhq: 'nancy saintetienne juventus',
  wg7o1: 'groningen psv chelsea real bayern groningen',
  w34fs0: 'southampton tottenham real tottenham* lafc',
  w9m7q2: 'lille chelsea real',
  w1sd28: 'boulogne ales brest metz galatasaray marseille bayern fiorentina salernitana',
  wnylv: 'atletico liverpool chelsea milan atletico tosu',
  wjrs: 'vicenza fiorentina juventus milan bologna inter brescia',
  w210ab: 'independiente atletico city barca',
  wlmph: 'sociedad eibar* liverpool real bayern',
  w6twl5: 'bayern leverkusen* real',
  wd7se: 'dynamokyiv milan chelsea milan* dynamokyiv',
  w1wv7n: 'gijon zaragoza valencia barca atletico nycfc melbournecity* kobe',
  wbz788: 'padova juventus sydney delhi',
  wn6a9: 'napoli parma inter juventus real juventus ahlidubai',
  waqx8: 'chemnitz kaiserslautern leverkusen bayern chelsea leverkusen',
  w7g48: 'real schalke sadd cosmos',
  w4edb: 'liverpool real newcastle utd stoke',
  w9k7n: 'chelsea forest* villa',
  whhsj: 'ajax real inter galatasaray nice gharafa',
  w19awl: 'bayern utd chicago',
  wep8y: 'ajax juventus fulham utd noordwijk',
  whkcr7: 'lens real utd como',
  wm45m: 'blsany sparta rennes chelsea arsenal',
  wly9h: 'boca corinthians westham utd city juventus boca shenhua boca',
  w19a2: 'southampton blackburn newcastle',
  w4d7vh: 'river real napoli juventus milan* chelsea* miami',
  w73djf: 'marsonia nkzagreb dinamo wolfsburg bayern atletico juventus duhail milan',
  w4fl2q: 'stuttgart bayern fiorentina besiktas* wolfsburg stuttgart',
  w19a4: 'haarlem feyenoord psv milan sampdoria chelsea',
  w3u3b: 'westham bournemouth* leeds utd qpr',
  wz3t: 'ajax inter arsenal',
  w4a9p: 'auxerre martigues* marseille bordeaux* montpellier* nimes leeds utd',
  wd7rc: 'ajax sampdoria real inter milan botafogo',
  wd77q: 'lazio milan montreal chennaiyin',
  w1grdp: 'westham swindon* birmingham* tottenham utd',
  ww5nw: 'anderlecht hamburg city anderlecht',
  w19ch2: 'hannover bremen arsenal',
  wd7r3: 'ajax sporting zaragoza* milan ajax',
  wh322: 'groningen ajax psv barca feyenoord',
  wxb80: 'utrecht feyenoord liverpool fenerbahce feyenoord',
  w8s1n: 'kb brondby lazio juventus barca real kobe ajax',
  w265ou: 'marsala monza nice monaco utd juventus marseille westham',
  w3f533: 'marseille arsenal city sevilla* antalya westham anderlecht',
  w1elfb: 'bastia lyon chelsea real* milan panathinaikos bandung sabail',
  wuvj5: 'cskasofia leverkusen tottenham utd fulham monaco paok kerala',
  w13w0: 'toulouse marseille monaco utd marseille nantes',
  wdlgz8: 'barca bayern liverpool',
  wfnwv: 'perugia rangers salernitana milan sion',
  w4bavt: 'liege everton utd shandong',
  /* Added on 1 January 2027: clubs from Wikipedia, compared with Wikidata. Whoever can still move is in career-sources.js. */
  wetr8g: 'sociedad atletico barca atletico orlando', // Antoine Griezmann
  wuymua: 'real dortmund* inter psg', // Achraf Hakimi
  wgt1tq: 'utd juventus utd juventus monaco', // Paul Pogba
  wpkvnw: 'boulogne caen leicester chelsea ittihad fenerbahce', // N'Golo Kanté
  whcujc: 'hamburg leverkusen tottenham lafc', // Son Heung-min
  wfn70g: 'ajax barca aztecs diplomats levante* ajax feyenoord', // Johan Cruyff
  w4nlnj: 'nacional groningen ajax liverpool barca atletico nacional gremio miami', // Luis Suárez
  wi1zf: 'independiente utd villarreal atletico inter internacional cerezo penarol mumbai kitchee', // Diego Forlán
  weqfwc: 'grenoble istres* tours montpellier tours* arsenal chelsea milan lafc lille', // Olivier Giroud
  w5b5w9: 'rosario benfica real utd psg juventus benfica rosario', // Ángel Di María
  w5d9q4: 'danubio palermo napoli psg utd valencia boca', // Edinson Cavani
  wsy49o: 'rennes dortmund barca psg', // Ousmane Dembélé
  wthyyb: 'utd villa* barca*', // Marcus Rashford
  w5ee6o: 'nice lyon tottenham lafc', // Hugo Lloris
  w9qej: 'saojoao mineiro* palmeiras inter real fenerbahce corinthians anzhi delhi', // Roberto Carlos
  wd758: 'river huracan* millonarios real espanyol', // Alfredo Di Stéfano
  we0h46: 'atletico utd fiorentina', // David de Gea
  w2uhng: 'valencia eibar* celta* city sociedad', // David Silva
  wbx97a: 'sunderland coventry* liverpool ettifaq ajax brentford chelsea', // Jordan Henderson
  wjuib9: 'instituto palermo juventus roma', // Paulo Dybala
  wggfh6: 'dortmund bayern dortmund psv frankfurt', // Mario Götze
  w7fmg: 'river parma lazio inter chelsea milan* inter genoa parma', // Hernán Crespo
  w3f7rg: 'nordstern basel schalke sevilla barca sevilla shabab hajduk', // Ivan Rakitić
  wgpja1: 'saopaulo real porto* utd miami', // Casemiro
  wethkm: 'cornella gimnastic* valencia barca miami', // Jordi Alba
  w78xlo: 'hertha hamburg city bayern lyon salernitana lask', // Jérôme Boateng
  wiesqu: 'liverpool city chelsea arsenal* feyenoord', // Raheem Sterling
  w23pjx: 'redstar subotica* spartak utd inter', // Nemanja Vidić
  wr4dfx: 'ferreira atletico porto* wolves liverpool', // Diogo Jota
  w3ucnn: 'maritimo porto real besiktas porto', // Pepe
  wba09d: 'inter vasco* espanyol* liverpool barca bayern* villa duhail* vasco santos', // Philippe Coutinho
  wb979: 'kickers stuttgart inter monaco tottenham bayern sampdoria tottenham* bluestar', // Jürgen Klinsmann
  w4aiyx: 'saprissa albacete levante real psg forest* newells pumas', // Keylor Navas
  w52k93: 'bayern dortmund bayern dortmund roma', // Mats Hummels
  w6pzoh: 'pyunik donetsk shakhtar dortmund utd arsenal roma inter', // Henrikh Mkhitaryan
  w7cqy4: 'roeselare* brugge dortmund wolfsburg inter bayern* tottenham hajduk psv', // Ivan Perišić
  w4msfi: 'colocolo leverkusen juventus bayern barca inter flamengo paranaense colocolo', // Arturo Vidal
  w5iiwy: 'vitoriabahia benfica chelsea psg chelsea arsenal flamengo fortaleza pafos', // David Luiz
  wiqr9q: 'sheffieldutd hull wigan* leicester utd', // Harry Maguire
  w4q2cy: 'rsfutebol juventude dynamomoscow fluminense milan psg chelsea fluminense porto fluminense', // Thiago Silva
  wivsz8: 'gladbach barca girona* ajax*', // Marc-André ter Stegen
  ww5h9j: 'wolfsburg charleroi lille napoli galatasaray', // Victor Osimhen
  wnvm5r: 'wydad atletico zaragoza* girona sevilla hilal', // Yassine Bounou
  w6jf7w: 'cardiff arsenal forest* cardiff* juventus rangers* nice cardiff pumas', // Aaron Ramsey
  wjbf1z: 'figueirense hoffenheim liverpool ahli sadd', // Roberto Firmino
  wambpf: 'cerezo dortmund utd dortmund besiktas* zaragoza paok truiden cerezo', // Shinji Kagawa
  w7yuia: 'guadalajara utd real* leverkusen westham sevilla galaxy guadalajara dallas', // Javier Hernández
  wfdu2h: 'ajax tottenham inter brentford utd wolfsburg', // Christian Eriksen
  wgv4wi: 'real juventus real chelsea atletico juventus* milan galatasaray* como leganes*', // Álvaro Morata
  wl7j0o: 'psv utd lyon barca atletico corinthians', // Memphis Depay
  wxb0cs: 'valencia city barca psg', // Ferran Torres
  wef79z: 'arsenal brentford* roma* juventus barca', // Wojciech Szczęsny
  wlz3aa: 'leverkusen real getafe', // Dani Carvajal
  w2hk23: 'zenit arsenal zenit kuban kairat', // Andrey Arshavin
  wdgqw: 'kyoto psv utd qpr psv*', // Park Ji-sung
  wmk1y2: 'cerezo salzburg liverpool southampton* monaco', // Takumi Minamino
  we1t1n: 'basel bayern inter stoke liverpool lyon chicago basel', // Xherdan Shaqiri
  wmkapl: 'novara udinese sampdoria sporting utd', // Bruno Fernandes
  w6a2: 'udinese mantova napoli juventus', // Dino Zoff
  wi5p7u: 'valencia malaga real sevilla betis', // Isco
  wfv0v4: 'nurnberg dortmund city barca city galatasaray', // İlkay Gündoğan
  wuymj6: 'leverkusen chelsea arsenal', // Kai Havertz
  whm5w: 'ajax hamburg real tottenham hamburg betis midtjylland esbjerg', // Rafael van der Vaart
  w9hgz7: 'osasuna marseille chelsea atletico sevilla', // César Azpilicueta
  w352o0: 'elnacional villarreal recreativo* wigan utd quito queretaro', // Antonio Valencia
  w4kzue: 'boyaca river porto atletico monaco utd* chelsea* galatasaray rayo millonarios', // Radamel Falcao
  wph2fk: 'stromsgodset real heerenveen* vitesse* sociedad* arsenal', // Martin Ødegaard
  w1ppaw: 'southampton arsenal everton southampton', // Theo Walcott
  wadl8: 'halmstad arsenal westham seattle chicago celtic shimizu mumbai', // Freddie Ljungberg
  wz32q3: 'river city river* atletico', // Julián Alvarez
  wkr5s: 'piacenza albinoleffe* verona* parma atalanta juventus milan', // Filippo Inzaghi
  w3c9fp: 'sevilla city sevilla', // Jesús Navas
  whyjb: 'schalke milan dortmund arsenal stuttgart arsenal', // Jens Lehmann
  w1i1q5: 'shrewsbury city tranmere* blackpool* birmingham* torino* westham* burnley tottenham celtic', // Joe Hart
  w4hoc8: 'villarreal recreativo villarreal malaga arsenal villarreal sadd oviedo', // Santi Cazorla
  w8uw4: 'gladsaxe hvidovre brondby utd sporting villa city', // Peter Schmeichel
  wzunan: 'reading palace bayern', // Michael Olise
  whb8y7: 'dinamo inter real chelsea city', // Mateo Kovačić
  wc1dyy: 'sheffieldutd northampton* tottenham sheffieldutd* qpr* villa* city milan* burnley', // Kyle Walker
  wnvs33: 'benfica monaco city real', // Bernardo Silva
  w1tevv: 'arsenal birmingham* sunderland* juventus* wolfsburg forest rosenborg copenhagen', // Nicklas Bendtner
  w3y4oc: 'srem ofk lokomotiv chelsea zenit westbrom', // Branislav Ivanović
  wnw4cj: 'stuttgart leipzig chelsea leipzig tottenham* earthquakes', // Timo Werner
  wpbs8l: 'schalke city bayern galatasaray', // Leroy Sané
  wddtsv: 'velez porto valencia mineiro* city benfica river', // Nicolás Otamendi
  wr2xq4: 'dinamo leipzig barca', // Dani Olmo
  wclj8c: 'ajax atletico southampton* tottenham duhail antwerp', // Toby Alderweireld
  w3ic9g: 'colocolo sociedad barca city betis', // Claudio Bravo
  wh1k1g: 'basel gladbach arsenal leverkusen sunderland', // Granit Xhaka
  wbolsb: 'saopaulo internacional chelsea sipg saopaulo', // Oscar
  wlffgs: 'sparta dortmund arsenal sparta', // Tomáš Rosický
  w3mnu3: 'ajax waalwijk* tottenham benfica anderlecht', // Jan Vertonghen
  w134z0a: 'river defensa* benfica chelsea city', // Enzo Fernández
  wkx542: 'barnsley everton city inter', // John Stones
  wjdrnd: 'bayern leverkusen liverpool juventus dortmund', // Emre Can
  wwdhv4: 'barranquilla junior porto liverpool bayern', // Luis Díaz
  wvreww: 'guimaraes sporting rennes leeds barca', // Raphinha
  wjwrse: 'barca chelsea roma lazio', // Pedro
  w5m51v: 'corinthians shakhtar anzhi chelsea arsenal corinthians fulham olympiacos fulham gremio', // Willian
  w6exym: 'excelsiorre nantes saintetienne lille marseille westham marseille vasco', // Dimitri Payet
  wwn2ov: 'dortmund utd dortmund* chelsea* villa*', // Jadon Sancho
  w37fdo: 'paranaense shakhtar city paranaense', // Fernandinho
  w3lo48: 'bilbao juventus sevilla swansea tottenham napoli udinese eibar', // Fernando Llorente
  wttb6p: 'aik dortmund willem* sociedad newcastle liverpool', // Alexander Isak
  w1vq24: 'psv barca schalke* olympiacos* stoke psv', // Ibrahim Afellay
  wlxfxa: 'heerenveen twente ajax chelsea galatasaray duhail wydad botafogo', // Hakim Ziyech
  wlt462: 'benfica valencia inter* juventus city bayern* barca* hilal barca', // João Cancelo
  wmnk1r: 'lyon monaco utd sevilla* aek monterrey', // Anthony Martial
  w1ohnv: 'guadalajara arsenal celta* salamanca* osasuna* westbrom* sociedad lafc', // Carlos Vela
  ws9fbk: 'americamg fluminense watford everton tottenham trabzon', // Richarlison
  w2wjnl: 'city chelsea bolton* liverpool westbrom* trabzon perth', // Daniel Sturridge
  wua68: 'liverpool real city', // Steve McManaman
  wtaqmm: 'dortmund chelsea milan', // Christian Pulisic
  w87vhx: 'midtjylland palermo wolfsburg roma* lille fenerbahce sevilla atalanta* milan', // Simon Kjær
  w3gkz: 'leeds swindon* newcastle villa city liverpool brighton', // James Milner
  wi4lvr: 'sampdoria inter psg galatasaray', // Mauro Icardi
  wlvsec: 'fluminense rioave real* monaco liverpool ittihad trabzon', // Fabinho
  wd76g: 'nantes marseille bordeaux* juventus chelsea valencia', // Didier Deschamps
  whi8m: 'metz newcastle* fulham utd everton tottenham sunderland lazio', // Louis Saha
  wurdc7: 'benfica atletico chelsea* barca* chelsea milan* nassr', // João Félix
  wktam4: 'corinthians roma psg', // Marquinhos
  wujjq: 'bologna sampdoria lazio leicester*', // Roberto Mancini
  wk03lg: 'america atletico benfica wolves fulham wolves', // Raúl Jiménez
  wuo9p: 'psg* rangers sociedad everton arsenal', // Mikel Arteta
  w1d74i: 'redstar lazio inter', // Dejan Stanković
  wmiy74: 'bilbao city nassr bilbao', // Aymeric Laporte
  wd7rl: 'gijon real barca', // Luis Enrique
  wrsfj: 'americamg mineiro arsenal panathinaikos gremio mineiro', // Gilberto Silva
  wu2phq: 'chelsea bristolcity* swansea* villa* roma milan* besiktas villa', // Tammy Abraham
  wqdb8: 'boca barca villarreal boca argentinos', // Juan Román Riquelme
  wo7pb: 'montpellier napoli nimes saintetienne auxerre barca marseille inter utd', // Laurent Blanc
  w2kdin: 'lyon marseille newcastle hull* nice psg rennes valladolid bordeaux lille', // Hatem Ben Arfa
  w111xcd: 'dinamo leipzig dinamo* city', // Joško Gvardiol
  ww8hds: 'sporting lille milan galatasaray', // Rafael Leão
  wq7p2g: 'benfica bayern swansea* lille psg roma* benfica* panathinaikos*', // Renato Sanches
  wm3ugo: 'arsenal westbrom* bremen bayern hoffenheim*', // Serge Gnabry
  webjvi: 'bayern hoffenheim* real udinese', // David Alaba
  wwrnt3: 'chelsea vitesse* derby* utd', // Mason Mount
  w2ves9: 'river monaco river psg dc river nacional', // Marcelo Gallardo
  wjz5q: 'cremonese sampdoria juventus chelsea', // Gianluca Vialli
  w6s8ki: 'twente inter* bremen stoke westham sipg bologna inter redstar', // Marko Arnautović
  wfrhz: 'bari roma real sampdoria milan inter parma sampdoria verona', // Antonio Cassano
  wqk7f8: 'atletico bayern psg', // Lucas Hernandez
  wcss: 'river barca monaco* sevilla* real benfica malaga olympiacos verona river', // Javier Saviola
  w5m4a2: 'stuttgart real juventus hertha', // Sami Khedira
  wd74p: 'ajax milan barca newcastle valencia psv lille', // Patrick Kluivert
  wcvmgx: 'bastia bordeaux sunderland rennes* saintetienne montpellier', // Wahbi Khazri
  wqeljm: 'utrecht feyenoord brugge verona* fiorentina utd* fenerbahce betis* ajax', // Sofyan Amrabat
  wuls6r: 'ajax bayern utd', // Noussair Mazraoui
  wumcml: 'malaga leganes sevilla fenerbahce ittihad', // Youssef En-Nesyri
  wyj6yg: 'bordeaux monaco real', // Aurélien Tchouaméni
  wmyfo6: 'psg juventus bayern nassr', // Kingsley Coman
  wt19uq: 'psg leipzig chelsea milan leipzig*', // Christopher Nkunku
  wrn4hd: 'sochaux guingamp gladbach inter', // Marcus Thuram
  wz9hu2: 'nantes boulogne* frankfurt psg juventus* tottenham* juventus', // Randal Kolo Muani
  wwbzjt: 'sochaux leipzig liverpool real', // Ibrahima Konaté
  wxi2pg: 'bordeaux sevilla barca', // Jules Koundé
  w495hw: 'troyes saintetienne psg juventus miami', // Blaise Matuidi
  wusta: 'caen marseille chelsea arsenal tottenham perth', // William Gallas
  wd76p: 'monaco parma juventus barca', // Lilian Thuram
  w8uv0: 'nantes marseille milan chelsea gharafa qatarsc', // Marcel Desailly
  wv49y: 'bordeaux milan barca marseille bordeaux birmingham qatarsc', // Christophe Dugarry
  wgj99: 'monaco arsenal barca chelsea', // Emmanuel Petit
  wvanw: 'rennes deportivo rennes* bordeaux arsenal lyon rennes marseille metz nantes', // Sylvain Wiltord
  wrfts: 'marseille arsenal milan arsenal palace getafe', // Mathieu Flamini
  wujm9f: 'ajax juventus bayern utd', // Matthijs de Ligt
  wyv3y1: 'ajax bayern liverpool', // Ryan Gravenberch
  wth0tc: 'partizan fiorentina juventus besiktas', // Dušan Vlahović
  wulgzk: 'fiorentina juventus liverpool', // Federico Chiesa
  wrxsqa: 'cagliari como* inter', // Nicolò Barella
  wsdq9j: 'penarol real deportivo*', // Federico Valverde
  wx7odi: 'argentinos brighton argentinos* boca* liverpool', // Alexis Mac Allister
  wouu4t: 'racing valencia racing* udinese atletico miami', // Rodrigo De Paul
  wmv594: 'boca chievo* roma empoli* zenit psg juventus* roma boca', // Leandro Paredes
  wxpuyq: 'troyes brentford utd', // Bryan Mbeumo
  wsvjrx: 'charlton everton leipzig fulham* leicester* atalanta atletico', // Ademola Lookman
  w10us1q: 'salzburg liefering* leipzig utd', // Benjamin Šeško
  wwir5t: 'liefering salzburg leipzig liverpool', // Dominik Szoboszlai
  w1hlfe: 'real deportivo liverpool real westham', // Álvaro Arbeloa
  wohb06: 'mallorca real mallorca* espanyol* psg villa* fenerbahce', // Marco Asensio
  wus8cc: 'city real milan*', // Brahim Díaz
  wpzbmt: 'osasuna dortmund newcastle sociedad arsenal', // Mikel Merino
  w17cv7: 'betis valencia malaga fiorentina betis', // Joaquín
  w419jp: 'real espanyol* osasuna atletico saopaulo', // Juanfran
  wgwc9: 'valladolid real rayyan bolton', // Fernando Hierro
  wd76d: 'brondby uerdingen bayern fiorentina milan* rangers chelsea copenhagen ajax', // Brian Laudrup
  wv0og: 'hajduk shakhtar cagliari', // Darijo Srna
  wvh7f: 'empoli genoa sampdoria roma fulham* sampdoria*', // Vincenzo Montella
  wvcn1: 'frankfurt dortmund frankfurt juventus dortmund schalke frankfurt', // Andreas Möller
  w164f4: 'stuttgart schalke dynamomoscow hoffenheim', // Kevin Kurányi
  wozu04: 'leverkusen dortmund ajax', // Julian Brandt
  w461j: 'clausenengen molde utd', // Ole Gunnar Solskjær
  w8uvh: 'cobh forest utd celtic', // Roy Keane
  w4rgl7: 'valencia chelsea utd galatasaray kobe wanderers melbournevictory', // Juan Mata
  w6z4g: 'leeds liverpool galatasaray melbournevictory gharafa melbourneheart', // Harry Kewell
  wte3r0: 'spartarotterdam heerenveen psv inter real', // Denzel Dumfries
  w6nurl: 'juventus empoli* parma* toronto hilal sampdoria', // Sebastian Giovinco
  wo4jmi: 'villa notts* city everton*', // Jack Grealish
  w15x7g: 'koln bayern koln arsenal inter* galatasaray kobe antalya zabrze', // Lukas Podolski
  wd75u: 'flamengo udinese flamengo kashima', // Zico
  wlaqvs: 'verona sambonifacese* napoli chelsea arsenal flamengo', // Jorginho
  w9pj: 'leicester everton barca tottenham nagoya', // Gary Lineker
  woa96: 'velez pisa sevilla atletico inter lazio atletico racing', // Diego Simeone
  wlle3: 'revolution fulham tottenham seattle fulham*', // Clint Dempsey
  wpfej: 'river corinthians westham liverpool barca hebei estudiantes', // Javier Mascherano
  w7dnu: 'leicester liverpool birmingham wigan villa jets bolton', // Emile Heskey
  wly2po: 'teleoptik partizan anderlecht newcastle fulham hilal rayyan', // Aleksandar Mitrović
  wdu64: 'eagles willem ajax arsenal barca eagles', // Marc Overmars
  wq8ug7: 'pachuca psv napoli psv sandiego galaxy*', // Hirving Lozano
  wcm9in: 'ahlen gladbach dortmund galaxy', // Marco Reus
  wqmdgi: 'betis elche* napoli psg', // Fabián Ruiz
  w4himl: 'juventus empoli* zenit', // Claudio Marchisio
  wqswjy: 'bilbao ponferradina* valladolid* chelsea real* bournemouth* arsenal', // Kepa Arrizabalaga
  w3oyh: 'nordlingen bayern strikers', // Gerd Müller
  w6cvg1: 'feyenoord psv newcastle liverpool psg roma* ettifaq ittihad', // Georginio Wijnaldum
  w3i1y5: 'rennes milan bordeaux lyon rennes dijon', // Yoann Gourcuff
  wrknoe: 'blackburn southport* brentford arsenal', // David Raya
  wd4mh: 'benfica fafe* fiorentina milan benfica', // Rui Costa
  wpk3xt: 'ribeirao rioave benfica city fenerbahce', // Ederson
  w4tktt: 'estudiantesba sanlorenzo napoli psg hebei', // Ezequiel Lavezzi
  wh6tdz: 'palace utd palace* cardiff* palace galatasaray lyon* charlotte*', // Wilfried Zaha
  wo0li0: 'atletico mallorca* almeria* arsenal villarreal shabab', // Thomas Partey
  wlrmp8: 'auxerre utrecht frankfurt westham ajax dortmund leganes* utrecht hiroshima', // Sébastien Haller
  we8c9i: 'rennes clermont* granada porto rayyan gharafa', // Yacine Brahimi
  w7qqii: 'grenoble valencia almeria* westham galatasaray karagumruk amanat', // Sofiane Feghouli
  ws7fca: 'arles arsenal tours* empoli milan marseille* dinamo* gharafa', // Ismaël Bennacer
  wls8uj: 'mokawloon basel arsenal besiktas* jazira levadiakos', // Mohamed Elneny
  wild6k: 'stadetunisien esperance duhail eupen* arabi esperance', // Youssef Msakni
  w286im: 'husseindey racingparis tours* porto valencia* qatarsc', // Rabah Madjer
  waywx: 'neunkirchen frankfurt fenerbahce psg bolton qatarsc hull', // Jay-Jay Okocha
  wayai: 'iwuanyanwu ajax inter arsenal westbrom portsmouth', // Nwankwo Kanu
  wv2obs: 'cherbourg reims rennes chelsea ahli', // Édouard Mendy
  wg7xec: 'lyon arsenal lyon neom', // Alexandre Lacazette
  wm1p1: 'grenoble strasbourg monaco psg inter kaiserslautern bolton blackburn redbulls', // Youri Djorkaeff
  wbvak: 'reims metz marseille arsenal villarreal villa goa', // Robert Pires
  wlyr5: 'cannes arsenal city basaksehir servette', // Gaël Clichy
  w4lwhn: 'auxerre arsenal city benevento montreal', // Bacary Sagna
  wzjgij: 'penarol almeria benfica liverpool hilal diriyah*', // Darwin Núñez
  wr0cbv: 'palmeiras city arsenal barca', // Gabriel Jesus
  wz49q7: 'audax paranaense lyon newcastle arsenal', // Bruno Guimarães
  w12snv1: 'delvalle brighton beerschot* chelsea', // Moisés Caicedo
  wkpio9: 'bremen furth* nurnberg hannover bremen dortmund westham milan* bremen*', // Niclas Füllkrug
  w1239cb: 'degla wolfsburg stpauli* stuttgart* frankfurt city tottenham*', // Omar Marmoush
  w132jsn: 'reims vejle* psg frankfurt liverpool', // Hugo Ekitike
  wqiyqr: 'laval lille auxerre* koln amiens rennes stuttgart dortmund', // Serhou Guirassy
  wdotpj: 'medellin udinese lecce* fiorentina chelsea juventus inter atalanta pisa millonarios', // Juan Cuadrado
  wwis6: 'castellon valencia lazio barca* middlesbrough', // Gaizka Mendieta
  wfo42: 'albacete zaragoza real monaco* liverpool valencia marseille santaana', // Fernando Morientes
  wd3fo: 'osijek dinamo sevilla real arsenal westham munich1860', // Davor Šuker
  wvcok: 'buducnost partizan valencia real fiorentina levante', // Predrag Mijatović
  w1dsbh: 'barca atletico genoa inter psg', // Thiago Motta
  wvxsq: 'como bari juventus barca milan chiasso', // Gianluca Zambrotta
  w147gp: 'cesena milan vicenza* fiorentina', // Massimo Ambrosini
  w4rzd: 'bellmare perugia roma parma bologna* fiorentina bolton*', // Hidetoshi Nakata
  wngwb: 'marinos reggina celtic espanyol marinos iwata yokohamafc', // Shunsuke Nakamura
  w21hb0: 'mannheim koln bayern juventus dortmund', // Jürgen Kohler
  w7l7o: 'offenbach munich1860 bremen roma marseille leverkusen', // Rudi Völler
  wo7o1: 'uerdingen hamburg gladbach salzburg ascoli udinese milan monaco chievo', // Oliver Bierhoff
  wi7v3e: 'schalke wolfsburg psg benfica* ahlidoha', // Julian Draxler
  wgmjb5: 'mainz leverkusen chelsea wolfsburg dortmund fulham* spartak*', // André Schürrle
  w9h0: 'constanta sportul steaua real brescia barca galatasaray', // Gheorghe Hagi
  w1fd6x: 'barca brescia roma brescia ahlidoha dorados', // Pep Guardiola
  wutsof: 'avispa truiden bologna arsenal ajax palace', // Takehiro Tomiyasu
  wdo83e: 'anderlecht chelsea westbrom* everton utd inter chelsea inter* roma* napoli fenerbahce', // Romelu Lukaku
  w1akav: 'barca villarreal liverpool napoli* bayern napoli milan villa* lazio villarreal como', // Pepe Reina
  wd7rx: 'dukla* sparta lazio juventus', // Pavel Nedvěd
  wo67g: 'atlas monaco barca redbulls leon verona atlas', // Rafael Márquez
  wzqn8c: 'tbilisi rustavi lokomotiv* rubin batumi napoli psg', // Khvicha Kvaratskhelia
  wj92kr: 'stocksbridge halifax fleetwood leicester cremonese burnley', // Jamie Vardy
  wl9rgo: 'arsenal oxford* wednesday* rotherham* wolves* getafe* reading* villa chelsea', // Emiliano Martínez
  w148gu: 'lyn chelsea tianjin middlesbrough trabzon stoke kuwait', // Mikel John Obi
  w1jtvd: 'metz monaco arsenal city real* tottenham palace basaksehir kayseri olimpia semassi', // Emmanuel Adebayor
  wh3gcn: 'hebros cskasofia barca parma barca cskasofia* nassr kashiwa chicago dc', // Hristo Stoichkov
  w44gfd: 'zeljeznicar teplice usti* wolfsburg city roma inter fenerbahce fiorentina schalke', // Edin Džeko
  wmkob: 'psg arsenal real psg liverpool* city fenerbahce bolton chelsea shenhua juventus* westbrom mumbai', // Nicolas Anelka
  w30cvd: 'sporting utd sporting* fenerbahce valencia lazio* sporting orlando venezia melbournevictory adana amadora aktobe', // Nani
  w3ihho: 'cobreloa udinese colocolo* river* barca arsenal utd inter marseille inter udinese sevilla montreal', // Alexis Sánchez
  wdejf: 'wolves coventry inter leeds tottenham liverpool tottenham celtic* westham* galaxy villa* atk', // Robbie Keane
  wlgjz: 'tottenham dulwich* hassleholm* qpr portsmouth villa norwich* southampton liverpool portsmouth tottenham stoke burnley', // Peter Crouch
  wcc4w: 'norwich coventry newcastle celtic* blackburn liverpool westham city cardiff* liverpool cardiff', // Craig Bellamy
  w7c2bn: 'vitoriabahia kawasaki sapporo* verdy porto zenit sipg mineiro fluminense', // Hulk
  wchec: 'sochaux rennes lens liverpool bolton sunderland blackburn rangers* doncaster leeds sabah', // El Hadji Diouf
  wwwkf0: 'bromma brighton stpauli* swansea* coventry sporting arsenal', // Viktor Gyökeres
  w56jl9: 'metz lyon roma juventus barca besiktas* sharjah cskamoscow', // Miralem Pjanić
  w7fo9: 'nuorese torres napoli parma chelsea cagliari', // Gianfranco Zola
  wd76s: 'platense monaco juventus hercules baniyas river newells pune', // David Trezeguet
  wp6e6: 'resita craiova ajax roma inter' // Cristian Chivu
};

/* Household names, asked at "easy" together with the superstars of mystery-data.js. */
const WELL_KNOWN = `donnarumma beckenbauer rudiger pique rodri yaya figo fabregas w3rixm wd4klk wg7o1 w1sd28 wnylv wlmph
w1wv7n wbz788 w7g48 w9k7n whhsj w19awl whkcr7 wm45m wly9h w4d7vh w265ou w3f533 w1elfb wdlgz8
wfn70g w4nlnj weqfwc w5b5w9 w5d9q4 wsy49o wthyyb w9qej we0h46 wjuib9 wgpja1 wethkm wiesqu wba09d
w3ucnn w30cvd w4aiyx w4msfi w5iiwy w4q2cy ww5h9j wnvm5r wjbf1z w7yuia wfdu2h wgv4wi wxb0cs wmkapl
wi5p7u wfv0v4 wuymj6 wph2fk wz32q3 wnvs33 wpbs8l w134z0a wvreww w5m51v wwn2ov wttb6p wlxfxa wlt462
wi4lvr wurdc7 wktam4 wujm9f wzjgij wr0cbv wdo83e wzqn8c wmkob wl9rgo wwwkf0 wcm9in wpfej w5m4a2
wd74p wd76p wyj6yg wxi2pg wrn4hd w132jsn w1239cb wsdq9j wwdhv4`.split(/\s+/);

const CAREERS = {};
Object.keys(PATHS).forEach(id => {
  CAREERS[id] = PATHS[id].split(' ').map(raw => {
    const key = raw.replace('*', ''), c = CLUBS[key];
    return { key, en: c && c[0], ar: c && c[1], loan: raw.endsWith('*') };
  });
});
module.exports = { CLUBS, CAREERS, WELL_KNOWN };
