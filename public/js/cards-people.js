/* Footballers and coaches who are only in Link-Up (the other footballers come from mystery-data.js).
   Checked against Wikipedia in December 2026. Clubs, leagues and achievements list only the ones that have a card.
   Footballers: [id, English, Arabic, country, clubs, leagues, achievements].
   Coaches: the same, for what they did as a coach, plus the national teams they coached. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TB_CARD_PEOPLE = factory();
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';

const FOOTBALLERS = [
  ['cech', 'Petr Čech', 'بيتر تشيك', 'CZ', ['chelsea', 'arsenal'], ['pl', 'ligue1'], ['ucl']],
  ['vandersar', 'Edwin van der Sar', 'إدوين فان دير سار', 'NL', ['ajax', 'juventus', 'utd'], ['seriea', 'pl'], ['ucl']],
  ['keylor', 'Keylor Navas', 'كيلور نافاس', 'CR', ['real', 'psg'], ['laliga', 'ligue1', 'pl'], ['ucl', 'ucl3']],
  ['kahn', 'Oliver Kahn', 'أوليفر كان', 'DE', ['bayern'], ['bundesliga'], ['ucl', 'euro']],
  ['terstegen', 'Marc-André ter Stegen', 'مارك أندريه تير شتيغن', 'DE', ['barca', 'ajax'], ['bundesliga', 'laliga'], ['ucl']],
  ['bounou', 'Yassine Bounou', 'ياسين بونو', 'MA', ['atletico'], ['laliga'], []],
  ['cafu', 'Cafu', 'كافو', 'BR', ['roma', 'milan'], ['laliga', 'seriea'], ['wc', 'ucl', 'copa']],
  ['rcarlos', 'Roberto Carlos', 'روبرتو كارلوس', 'BR', ['inter', 'real'], ['seriea', 'laliga'], ['wc', 'ucl', 'ucl3', 'copa']],
  ['cannavaro', 'Fabio Cannavaro', 'فابيو كانافارو', 'IT', ['napoli', 'inter', 'juventus', 'real'], ['seriea', 'laliga'], ['wc', 'bdor']],
  ['nesta', 'Alessandro Nesta', 'أليساندرو نيستا', 'IT', ['milan'], ['seriea'], ['wc', 'ucl']],
  ['terry', 'John Terry', 'جون تيري', 'EN', ['chelsea'], ['pl'], ['ucl']],
  ['ferdinand', 'Rio Ferdinand', 'ريو فرديناند', 'EN', ['utd'], ['pl'], ['ucl']],
  ['thiagosilva', 'Thiago Silva', 'تياغو سيلفا', 'BR', ['milan', 'psg', 'chelsea', 'porto'], ['seriea', 'ligue1', 'pl'], ['ucl', 'copa']],
  ['hakimi', 'Achraf Hakimi', 'أشرف حكيمي', 'MA', ['real', 'dortmund', 'inter', 'psg'], ['laliga', 'bundesliga', 'seriea', 'ligue1'], ['ucl', 'ucl3']],
  ['varane', 'Raphaël Varane', 'رافاييل فاران', 'FR', ['real', 'utd'], ['ligue1', 'laliga', 'pl'], ['wc', 'ucl', 'ucl3']],
  ['lahm', 'Philipp Lahm', 'فيليب لام', 'DE', ['bayern'], ['bundesliga'], ['wc', 'ucl']],
  ['kroos', 'Toni Kroos', 'توني كروس', 'DE', ['bayern', 'real'], ['bundesliga', 'laliga'], ['wc', 'ucl', 'ucl3']],
  ['seedorf', 'Clarence Seedorf', 'كلارنس سيدورف', 'NL', ['ajax', 'real', 'inter', 'milan'], ['seriea', 'laliga'], ['ucl', 'ucl3']],
  ['scholes', 'Paul Scholes', 'بول سكولز', 'EN', ['utd'], ['pl'], ['ucl']],
  ['beckham', 'David Beckham', 'ديفيد بيكهام', 'EN', ['utd', 'real', 'milan', 'psg'], ['pl', 'laliga', 'seriea', 'ligue1'], ['ucl']],
  ['kante', 'N’Golo Kanté', 'نغولو كانتي', 'FR', ['chelsea'], ['ligue1', 'pl'], ['wc', 'ucl']],
  ['casemiro', 'Casemiro', 'كاسيميرو', 'BR', ['real', 'porto', 'utd'], ['laliga', 'pl'], ['ucl', 'ucl3', 'copa']],
  ['busquets', 'Sergio Busquets', 'سيرجيو بوسكيتس', 'ES', ['barca'], ['laliga'], ['wc', 'euro', 'ucl', 'ucl3']],
  ['pogba', 'Paul Pogba', 'بول بوغبا', 'FR', ['utd', 'juventus'], ['pl', 'seriea', 'ligue1'], ['wc']],
  ['sneijder', 'Wesley Sneijder', 'ويسلي شنايدر', 'NL', ['ajax', 'real', 'inter'], ['laliga', 'seriea', 'ligue1'], ['ucl']],
  ['ozil', 'Mesut Özil', 'مسعود أوزيل', 'DE', ['real', 'arsenal'], ['bundesliga', 'laliga', 'pl'], ['wc']],
  ['pedri', 'Pedri', 'بيدري', 'ES', ['barca'], ['laliga'], ['wc', 'euro']],
  ['suarez', 'Luis Suárez', 'لويس سواريز', 'UY', ['ajax', 'liverpool', 'barca', 'atletico'], ['pl', 'laliga'], ['ucl', 'copa']],
  ['griezmann', 'Antoine Griezmann', 'أنطوان غريزمان', 'FR', ['atletico', 'barca'], ['laliga'], ['wc']],
  ['robben', 'Arjen Robben', 'أريين روبن', 'NL', ['chelsea', 'real', 'bayern'], ['pl', 'laliga', 'bundesliga'], ['ucl']],
  ['ribery', 'Franck Ribéry', 'فرانك ريبيري', 'FR', ['marseille', 'bayern'], ['ligue1', 'bundesliga', 'seriea'], ['ucl']],
  ['bale', 'Gareth Bale', 'غاريث بيل', 'WA', ['real'], ['pl', 'laliga'], ['ucl', 'ucl3']],
  ['dimaria', 'Ángel Di María', 'أنخيل دي ماريا', 'AR', ['real', 'utd', 'psg', 'juventus'], ['laliga', 'pl', 'ligue1', 'seriea'], ['wc', 'ucl', 'copa']],
  ['aguero', 'Sergio Agüero', 'سيرخيو أغويرو', 'AR', ['atletico', 'city', 'barca'], ['laliga', 'pl'], ['copa']],
  ['dembele', 'Ousmane Dembélé', 'عثمان ديمبيلي', 'FR', ['dortmund', 'barca', 'psg'], ['ligue1', 'bundesliga', 'laliga'], ['wc', 'ucl', 'bdor']],
  ['shevchenko', 'Andriy Shevchenko', 'أندريه شيفتشينكو', 'UA', ['milan', 'chelsea'], ['seriea', 'pl'], ['ucl', 'bdor']],
  ['cruyff', 'Johan Cruyff', 'يوهان كرويف', 'NL', ['ajax', 'barca'], ['laliga'], ['ucl', 'ucl3', 'bdor']],
  ['lautaro', 'Lautaro Martínez', 'لاوتارو مارتينيز', 'AR', ['inter'], ['seriea'], ['wc', 'copa']],
  ['muller', 'Thomas Müller', 'توماس مولر', 'DE', ['bayern'], ['bundesliga'], ['wc', 'ucl']],
  ['torres', 'Fernando Torres', 'فرناندو توريس', 'ES', ['atletico', 'liverpool', 'chelsea', 'milan'], ['laliga', 'pl', 'seriea'], ['wc', 'ucl', 'euro']],
  ['villa', 'David Villa', 'دافيد فيا', 'ES', ['barca', 'atletico'], ['laliga'], ['wc', 'euro', 'ucl']],
  ['raul', 'Raúl', 'راؤول', 'ES', ['real'], ['laliga', 'bundesliga'], ['ucl', 'ucl3']],
  ['totti', 'Francesco Totti', 'فرانشيسكو توتي', 'IT', ['roma'], ['seriea'], ['wc']],
  ['giggs', 'Ryan Giggs', 'رايان غيغز', 'WA', ['utd'], ['pl'], ['ucl']],
  ['weah', 'George Weah', 'جورج وياه', 'LR', ['psg', 'milan', 'chelsea', 'city', 'marseille'], ['ligue1', 'seriea', 'pl'], ['bdor']],
  ['osimhen', 'Victor Osimhen', 'فيكتور أوسيمين', 'NG', ['napoli'], ['bundesliga', 'ligue1', 'seriea'], []]
];

const COACHES = [
  ['guardiola', 'Pep Guardiola', 'بيب غوارديولا', 'ES', ['barca', 'bayern', 'city'], ['laliga', 'bundesliga', 'pl'], ['ucl', 'ucl3'], []],
  ['ancelotti', 'Carlo Ancelotti', 'كارلو أنشيلوتي', 'IT', ['juventus', 'milan', 'chelsea', 'psg', 'real', 'bayern', 'napoli'], ['seriea', 'pl', 'ligue1', 'laliga', 'bundesliga'], ['ucl', 'ucl3'], ['BR']],
  ['mourinho', 'José Mourinho', 'جوزيه مورينيو', 'PT', ['porto', 'chelsea', 'inter', 'real', 'utd', 'roma'], ['pl', 'seriea', 'laliga'], ['ucl'], []],
  ['klopp', 'Jürgen Klopp', 'يورغن كلوب', 'DE', ['dortmund', 'liverpool'], ['bundesliga', 'pl'], ['ucl'], ['DE']],
  ['ferguson', 'Alex Ferguson', 'أليكس فيرغسون', 'SC', ['utd'], ['pl'], ['ucl'], []],
  ['wenger', 'Arsène Wenger', 'أرسين فينغر', 'FR', ['arsenal'], ['ligue1', 'pl'], [], []],
  ['simeone', 'Diego Simeone', 'دييغو سيميوني', 'AR', ['atletico'], ['laliga', 'seriea'], [], []],
  ['deschamps', 'Didier Deschamps', 'ديدييه ديشامب', 'FR', ['juventus', 'marseille'], ['ligue1'], ['wc'], ['FR']],
  ['scaloni', 'Lionel Scaloni', 'ليونيل سكالوني', 'AR', [], [], ['wc', 'copa'], ['AR']],
  ['conte', 'Antonio Conte', 'أنطونيو كونتي', 'IT', ['juventus', 'chelsea', 'inter', 'napoli'], ['seriea', 'pl'], [], ['IT']],
  ['enrique', 'Luis Enrique', 'لويس إنريكي', 'ES', ['roma', 'barca', 'psg'], ['seriea', 'laliga', 'ligue1'], ['ucl', 'ucl3'], ['ES']],
  ['tuchel', 'Thomas Tuchel', 'توماس توخيل', 'DE', ['dortmund', 'psg', 'chelsea', 'bayern'], ['bundesliga', 'ligue1', 'pl'], ['ucl'], ['EN']],
  ['flick', 'Hansi Flick', 'هانزي فليك', 'DE', ['bayern', 'barca'], ['bundesliga', 'laliga'], ['ucl'], ['DE']],
  ['delbosque', 'Vicente del Bosque', 'فيسنتي ديل بوسكي', 'ES', ['real'], ['laliga'], ['wc', 'ucl', 'euro'], ['ES']]
];
return { FOOTBALLERS, COACHES };
});
