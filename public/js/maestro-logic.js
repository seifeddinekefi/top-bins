/* EL MAESTRO, half-time: real IQ puzzles in football clothes, and ball knowledge. Pure logic and its words, no screen.
   Every puzzle is made new and has one answer, worked out by trying all the others (tools/test-maestro.js checks it).
   Line-ups: checked against the match pages on Wikipedia. Rules of the game: checked against the Laws on thefa.com. */
(function(root, factory){
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TB_MAESTRO_LOGIC = factory();
})(typeof self !== 'undefined' ? self : this, function(){
'use strict';
const pick = (r, list) => list[Math.floor(r() * list.length)];
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
function shuffle(r, list){
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function until(make){ for (let i = 0; i < 5000; i++){ const x = make(); if (x) return x; } throw new Error('El Maestro: no puzzle found'); }

/* ---------------- THE MISSING SHIRT: nine shirts, three rows, one is missing ---------------- */
const PATTERNS = ['stripes', 'halves', 'band', 'sides', 'plain', 'checks'];
const COLOURS = [['#e0352f', '#ffffff'], ['#1f6fe0', '#ffffff'], ['#f2c21a', '#16233a'], ['#17995a', '#ffffff'], ['#7a3cc8', '#ffffff'], ['#f07a1a', '#16233a']];
/* A shirt is [pattern, colour, number]. Each of the three has its own rule:
   row: the same along a row. latin: every row and every column has each of them once. step: grows by the same amount along a row.
   sum: the third is the first two together. */
function makeShirts(r, d){
  const pats = shuffle(r, PATTERNS).slice(0, 3), cols = shuffle(r, [0, 1, 2, 3, 4, 5]).slice(0, 3);
  const latin = (set, turn) => (row, col) => set[(row * turn + col) % 3], same = set => row => set[row];
  const t1 = pick(r, [1, 2]), rules = d === 0 ? ['latin', 'row', 'step'] : d === 1 ? ['latin', 'latin', 'step'] : ['latin', 'latin', 'sum'];
  const pat = latin(pats, t1), col = rules[1] === 'row' ? same(cols) : latin(cols, 3 - t1);
  const steps = shuffle(r, [1, 2, 3]), first = [int(r, 1, 5), int(r, 2, 9), int(r, 3, 12)], a = [int(r, 1, 9), int(r, 2, 9), int(r, 3, 12)], b = [int(r, 2, 9), int(r, 1, 9), int(r, 4, 11)];
  const step = d === 0 ? [steps[0], steps[0], steps[0]] : steps;
  const num = rules[2] === 'step' ? (row, c) => first[row] + step[row] * c : (row, c) => (c === 0 ? a[row] : c === 1 ? b[row] : a[row] + b[row]);
  const cells = [];
  for (let row = 0; row < 3; row++) for (let c = 0; c < 3; c++) cells.push([pat(row, c), col(row, c), num(row, c)]);
  const right = cells.pop(), other = (list, x) => pick(r, list.filter(y => y !== x));
  /* Every look, colour and number is on exactly half of the answers. Otherwise the right shirt is simply the one that looks
     most like all the others, and nobody needs the rows. The wrong number is the one you get with the wrong rule. */
  const wrong = [other(pats, right[0]), other(cols, right[1]), rules[2] === 'sum' ? pick(r, [Math.abs(2 * b[2] - a[2]) || right[2] + 2, right[2] - 1, right[2] + 1]) : pick(r, [right[2] + 1, right[2] - 1, right[2] + step[2]])];
  if (wrong[2] === right[2]) wrong[2]++;
  const list = [0, 1, 2, 3, 4, 5, 6, 7].map(i => right.map((v, k) => (i >> k & 1 ? wrong[k] : v)));
  const all = shuffle(r, list);
  return { kind: 'shirts', d, cells, rules, shirts: all, options: all.map((x, i) => i), right: all.indexOf(list[0]) };
}

/* ---------------- THE GROUP: who finished where? ---------------- */
const TEAMS = ['TN', 'MA', 'BR', 'AR', 'FR', 'ES', 'PT', 'DE', 'NL', 'EN', 'SN', 'JP'];
const NAMES = { TN: ['Tunisia', 'تونس'], MA: ['Morocco', 'المغرب'], BR: ['Brazil', 'البرازيل'], AR: ['Argentina', 'الأرجنتين'], FR: ['France', 'فرنسا'], ES: ['Spain', 'إسبانيا'], PT: ['Portugal', 'البرتغال'],
  DE: ['Germany', 'ألمانيا'], NL: ['Netherlands', 'هولندا'], EN: ['England', 'إنجلترا'], SN: ['Senegal', 'السنغال'], JP: ['Japan', 'اليابان'] };
const orders = (() => { const go = l => (l.length < 2 ? [l] : [].concat(...l.map((x, i) => go(l.slice(0, i).concat(l.slice(i + 1))).map(y => [x].concat(y))))); return n => go(Array.from({ length: n }, (x, i) => i)); })();
/* place: place[team] = 0 for first */
const SAYS = {
  above: (p, a, b) => p[a] < p[b],
  just: (p, a, b) => p[b] - p[a] === 1,
  between: (p, a, b) => Math.abs(p[a] - p[b]) === 2,
  apart: (p, a, b) => Math.abs(p[a] - p[b]) !== 1,
  notFirst: (p, a) => p[a] !== 0,
  notLast: (p, a, b, n) => p[a] !== n - 1
};
function makeOrder(r, d){
  const n = [4, 5, 5][d], count = [3, 4, 4][d], all = orders(n), teams = shuffle(r, TEAMS).slice(0, n);
  return until(() => {
    const truth = shuffle(r, all[0]), clues = [], kinds = d === 2 ? ['above', 'between', 'apart', 'notFirst', 'notLast'] : ['above', 'just', 'between', 'notFirst', 'notLast'];
    while (clues.length < count){
      const [a, b] = shuffle(r, all[0]), say = pick(r, kinds), one = say === 'notFirst' || say === 'notLast';
      if (one && clues.some(c => c.b === null)) continue;
      if (SAYS[say](truth, a, b, n) && !clues.some(c => c.a === a && (one || c.b === b) && c.say === say)) clues.push({ say, a, b: one ? null : b });
    }
    const fits = list => all.filter(p => list.every(c => SAYS[c.say](p, c.a, c.b, n)));
    const ask = int(r, 0, n - 1), who = list => new Set(fits(list).map(p => p.indexOf(ask)));
    /* one answer, and every clue is needed for it */
    if (who(clues).size !== 1 || clues.some((c, i) => who(clues.filter((x, j) => j !== i)).size === 1)) return null;
    /* not a gift: at least two teams are still possible after any two clues */
    if (d > 0 && clues.some((c, i) => clues.some((e, j) => j > i && who([c, e]).size < (d === 2 ? 3 : 2)))) return null;
    return { kind: 'order', d, teams, clues, ask, options: teams.map((x, i) => i), right: truth.indexOf(ask), truth };
  });
}

/* ---------------- THE TABLE: find the score of one match ---------------- */
const points = (x, y) => (x > y ? 'w' : x === y ? 'd' : 'l');
function tableOf(ab, ac, bc){
  const row = (...g) => ({ w: g.filter(x => points(...x) === 'w').length, d: g.filter(x => points(...x) === 'd').length, l: g.filter(x => points(...x) === 'l').length, f: g[0][0] + g[1][0], a: g[0][1] + g[1][1] });
  const flip = g => [g[1], g[0]];
  return [row(ab, ac), row(flip(ab), bc), row(flip(ac), flip(bc))];
}
/* Every score of A against B that fits this table. */
function scoresFor(t){
  const out = [];
  for (let x = 0; x <= Math.min(t[0].f, t[1].a); x++) for (let y = 0; y <= Math.min(t[0].a, t[1].f); y++){
    const ac = [t[0].f - x, t[0].a - y], bc = [t[1].f - y, t[1].a - x];
    if (JSON.stringify(tableOf([x, y], ac, bc)) === JSON.stringify(t)) out.push([x, y]);
  }
  return out;
}
function makeTable(r, d){
  const top = [2, 3, 3][d], g = () => [int(r, 0, top), int(r, 0, top)];
  return until(() => {
    const ab = g(), t = tableOf(ab, g(), g()), fit = scoresFor(t);
    if (fit.length !== 1 || ab[0] + ab[1] === 0 || t.some(x => x.f === 0)) return null;
    /* the easy one has a team with only wins or only defeats to hold on to, the hard one has not */
    const handle = t.some(x => x.w === 2 || x.l === 2);
    if (d === 0 ? !handle : d === 2 && handle) return null;
    /* two by two, so that the right score is not simply the one in the middle */
    const step = v => (v === 0 ? 1 : v + pick(r, [-1, 1])), x = step(ab[0]), y = step(ab[1]);
    const scores = shuffle(r, [ab, [x, ab[1]], [ab[0], y], [x, y]]);
    return { kind: 'table', d, teams: shuffle(r, TEAMS).slice(0, 3), table: t, scores, options: [0, 1, 2, 3], right: scores.indexOf(ab) };
  });
}

/* ---------------- THE DRESSING ROOM: who scored? Only some of them tell the truth ---------------- */
const SQUAD = [['Sami', 'سامي'], ['Bako', 'باكو'], ['Tito', 'تيتو'], ['Karim', 'كريم'], ['Yanis', 'يانيس'], ['Leo', 'ليو']];
const TELLS = { me: (who, me) => who === me, notMe: (who, me) => who !== me, he: (who, me, x) => who === x, notHe: (who, me, x) => who !== x };
function makeLiars(r, d){
  const n = [3, 4, 4][d], truths = [1, 1, 2][d], men = shuffle(r, SQUAD).slice(0, n);
  return until(() => {
    const says = men.map((x, i) => { const say = pick(r, ['me', 'notMe', 'he', 'notHe', 'he', 'notHe']), other = pick(r, men.map((y, j) => j).filter(j => j !== i)); return { say, x: say === 'he' || say === 'notHe' ? other : null }; });
    if (new Set(says.map(s => s.say)).size < 3 || says.filter(s => s.say === 'me').length > 1) return null;
    const fit = men.map((x, who) => who).filter(who => says.filter((s, me) => TELLS[s.say](who, me, s.x)).length === truths);
    return fit.length === 1 ? { kind: 'liars', d, men, says, truths, options: men.map((x, i) => i), right: fit[0] } : null;
  });
}

/* ---------------- THE MISSING MAN: a famous eleven without one of them ---------------- */
/* Lines from the attack to the goalkeeper, left to right. Names with * can be the missing one; after the # men who were there that day and did not start. */
const ELEVENS = `
rm02|Real Madrid, Champions League final 2002|ريال مدريد، نهائي دوري الأبطال 2002|Raúl* Morientes*/Solari* Zidane Figo* Makélélé*/Roberto_Carlos Helguera Hierro* Salgado/César#McManaman Guti Munitis
mi05|AC Milan, Champions League final 2005|ميلان، نهائي دوري الأبطال 2005|Shevchenko* Crespo*/Kaká*/Seedorf* Pirlo Gattuso/Maldini Nesta Stam* Cafu*/Dida#Serginho Rui_Costa Tomasson Costacurta
li05|Liverpool, Champions League final 2005|ليفربول، نهائي دوري الأبطال 2005|Baroš*/Kewell*/Riise Gerrard Alonso Luis_García*/Traoré* Hyypiä* Carragher Finnan*/Dudek#Hamann Cissé Šmicer Bišćan
ba06|Barcelona, Champions League final 2006|برشلونة، نهائي دوري الأبطال 2006|Ronaldinho Eto’o Giuly*/Van_Bommel* Edmílson* Deco*/Van_Bronckhorst* Puyol Márquez Oleguer*/Valdés#Xavi Iniesta Larsson Belletti
ar06|Arsenal, Champions League final 2006|أرسنال، نهائي دوري الأبطال 2006|Henry/Ljungberg*/Hleb* Fàbregas* Gilberto* Pires*/Cole Campbell* Touré Eboué/Lehmann#Bergkamp Van_Persie Reyes Flamini
it06|Italy, World Cup final 2006|إيطاليا، نهائي كأس العالم 2006|Toni*/Totti/Perrotta* Pirlo Gattuso Camoranesi*/Grosso* Cannavaro Materazzi* Zambrotta*/Buffon#Del_Piero De_Rossi Iaquinta
fr06|France, World Cup final 2006|فرنسا، نهائي كأس العالم 2006|Henry/Malouda* Zidane Ribéry*/Vieira* Makélélé*/Abidal* Gallas* Thuram Sagnol*/Barthez#Trezeguet Wiltord Diarra
mu08|Manchester United, Champions League final 2008|مانشستر يونايتد، نهائي دوري الأبطال 2008|Tevez* Rooney/Ronaldo Carrick* Scholes* Hargreaves*/Evra Vidić Ferdinand Brown*/Van_der_Sar#Giggs Nani Anderson O’Shea
ch08|Chelsea, Champions League final 2008|تشيلسي، نهائي دوري الأبطال 2008|Malouda* Drogba J._Cole*/Lampard Ballack* Makélélé*/A._Cole Terry Carvalho* Essien*/Čech#Anelka Kalou Shevchenko Mikel
ne10|Netherlands, World Cup final 2010|هولندا، نهائي كأس العالم 2010|Van_Persie/Kuyt* Sneijder Robben/De_Jong* Van_Bommel*/Van_Bronckhorst* Mathijsen* Heitinga* Van_der_Wiel/Stekelenburg#Van_der_Vaart Elia Braafheid
es10|Spain, World Cup final 2010|إسبانيا، نهائي كأس العالم 2010|Pedro* Villa* Iniesta/Xavi/Alonso* Busquets/Capdevila* Puyol Piqué Ramos/Casillas#Torres Fàbregas Navas
ch12|Chelsea, Champions League final 2012|تشيلسي، نهائي دوري الأبطال 2012|Drogba/Bertrand* Mata* Kalou*/Lampard Mikel*/A._Cole Cahill* David_Luiz Bosingwa*/Čech#Torres Malouda Essien Sturridge
rm14|Real Madrid, Champions League final 2014|ريال مدريد، نهائي دوري الأبطال 2014|Ronaldo Benzema Bale/Di_María* Khedira* Modrić/Coentrão* Ramos Varane* Carvajal/Casillas#Isco Marcelo Morata Pepe
ju15|Juventus, Champions League final 2015|يوفنتوس، نهائي دوري الأبطال 2015|Morata* Tevez/Vidal*/Pogba Pirlo Marchisio*/Evra* Bonucci Barzagli* Lichtsteiner*/Buffon#Coman Llorente Pereyra Sturaro
ba15|Barcelona, Champions League final 2015|برشلونة، نهائي دوري الأبطال 2015|Neymar Suárez Messi/Iniesta Busquets Rakitić*/Alba Mascherano* Piqué Alves*/Ter_Stegen#Xavi Pedro Mathieu Bartra
rm18|Real Madrid, Champions League final 2018|ريال مدريد، نهائي دوري الأبطال 2018|Ronaldo Benzema/Isco*/Kroos Casemiro* Modrić/Marcelo Ramos Varane Carvajal*/Navas#Bale Asensio Kovačić Nacho Vázquez
li19|Liverpool, Champions League final 2019|ليفربول، نهائي دوري الأبطال 2019|Mané Firmino Salah/Wijnaldum* Fabinho* Henderson*/Robertson Van_Dijk Matip* Alexander-Arnold/Alisson#Origi Milner Lovren Shaqiri
by20|Bayern Munich, Champions League final 2020|بايرن ميونخ، نهائي دوري الأبطال 2020|Lewandowski/Coman* Müller Gnabry*/Goretzka* Thiago*/Davies Alaba Boateng* Kimmich/Neuer#Coutinho Perišić Pavard Tolisso
ch21|Chelsea, Champions League final 2021|تشيلسي، نهائي دوري الأبطال 2021|Werner*/Mount Havertz*/Chilwell* Kanté Jorginho James*/Rüdiger Thiago_Silva Azpilicueta*/Mendy#Pulisic Giroud Ziyech Kovačić
ar22|Argentina, World Cup final 2022|الأرجنتين، نهائي كأس العالم 2022|Di_María* Álvarez* Messi/Mac_Allister* Fernández* De_Paul*/Tagliafico* Otamendi Romero Molina*/E._Martínez#L._Martínez Paredes Montiel Acuña Dybala
fr22|France, World Cup final 2022|فرنسا، نهائي كأس العالم 2022|Giroud/Mbappé Griezmann Dembélé*/Rabiot* Tchouaméni*/T._Hernandez Upamecano* Varane Koundé*/Lloris#Coman Kolo_Muani Camavinga Konaté Thuram
ci23|Manchester City, Champions League final 2023|مانشستر سيتي، نهائي دوري الأبطال 2023|Haaland/Grealish* Gündoğan De_Bruyne B._Silva/Rodri Stones*/Aké* Dias Akanji*/Ederson#Foden Walker Álvarez Mahrez Laporte
fr00|France, Euro 2000 final|فرنسا، نهائي يورو 2000|Dugarry* Henry/Zidane Djorkaeff*/Vieira Deschamps/Lizarazu* Blanc* Desailly Thuram/Barthez#Trezeguet Wiltord Pires
pt16|Portugal, Euro 2016 final|البرتغال، نهائي يورو 2016|Ronaldo Nani*/João_Mário* A._Silva* Sanches*/W._Carvalho/Guerreiro Fonte* Pepe Cédric*/Patrício#Quaresma Moutinho Eder
it21|Italy, Euro 2020 final|إيطاليا، نهائي يورو 2020|Insigne Immobile* Chiesa*/Verratti* Jorginho Barella/Emerson* Chiellini Bonucci Di_Lorenzo*/Donnarumma#Locatelli Belotti Berardi Bernardeschi
es24|Spain, Euro 2024 final|إسبانيا، نهائي يورو 2024|Morata/Williams* Olmo* Yamal/Ruiz* Rodri/Cucurella* Laporte* Le_Normand* Carvajal/Simón#Oyarzabal Zubimendi Merino Nacho`.trim().split('\n').map(row => {
  const [id, en, ar, team] = row.split('|'), [eleven, bench] = team.split('#'), name = x => x.replace(/_/g, ' ');
  const lines = eleven.split('/').map(l => l.split(' ').map(x => name(x.replace('*', ''))));
  return { id, title: [en, ar], lines, can: eleven.split(/[/ ]/).filter(x => x.endsWith('*')).map(x => name(x.slice(0, -1))), bench: bench.split(' ').map(name) };
});
/* Where those on the bench play, so that nobody is ruled out by his position: d, m, f (and both when he plays both) */
const PLAYS = {};
`d Costacurta Bišćan Belletti O’Shea Braafheid Marcelo Pepe Mathieu Bartra Nacho Lovren Pavard Montiel Acuña Konaté Walker Laporte
m McManaman Guti Rui_Costa Hamann Šmicer Xavi Iniesta Flamini De_Rossi Diarra Giggs Anderson Mikel Van_der_Vaart Fàbregas Essien Isco Sturaro Pereyra Kovačić Milner Tolisso Coutinho Paredes Camavinga Foden Pires Moutinho Locatelli Zubimendi Merino
f Munitis Tomasson Cissé Larsson Bergkamp Van_Persie Iaquinta Trezeguet Anelka Kalou Shevchenko Torres Sturridge Morata Llorente Pedro Bale Origi Giroud Dybala L._Martínez Kolo_Muani Thuram Eder Belotti Oyarzabal
dm Serginho
mf Del_Piero Wiltord Reyes Nani Elia Navas Malouda Coman Asensio Vázquez Shaqiri Perišić Pulisic Ziyech Mahrez Álvarez Quaresma Berardi Bernardeschi`.split('\n').forEach(row => { const [p, ...men] = row.split(' '); men.forEach(x => { PLAYS[x.replace(/_/g, ' ')] = p; }); });
const ARABIC = {};
`Raúl راؤول;Morientes مورينتس;Solari سولاري;Zidane زيدان;Figo فيغو;Makélélé ماكيليلي;Roberto_Carlos روبرتو_كارلوس;Helguera هيلغيرا;Hierro هييرو;Salgado سالغادو;César سيزار;McManaman ماكمانمان;Guti غوتي;Casillas كاسياس;Munitis مونيتيس;Bartra بارترا
Shevchenko شيفتشينكو;Crespo كريسبو;Kaká كاكا;Seedorf سيدورف;Pirlo بيرلو;Gattuso غاتوزو;Maldini مالديني;Nesta نيستا;Stam ستام;Cafu كافو;Dida ديدا;Serginho سيرجينيو;Rui_Costa روي_كوستا;Tomasson توماسون;Costacurta كوستاكورتا
Baroš باروش;Kewell كيويل;Riise ريسه;Gerrard جيرارد;Alonso ألونسو;Luis_García لويس_غارسيا;Traoré تراوري;Hyypiä هيبيا;Carragher كاراغر;Finnan فينان;Dudek دوديك;Hamann هامان;Cissé سيسيه;Šmicer شميتسر;Bišćan بيشتشان
Ronaldinho رونالدينيو;Eto’o إيتو;Giuly جولي;Van_Bommel فان_بوميل;Edmílson إدميلسون;Deco ديكو;Van_Bronckhorst فان_برونكهورست;Puyol بويول;Márquez ماركيز;Oleguer أوليغير;Valdés فالديس;Xavi تشافي;Iniesta إنييستا;Larsson لارسون;Belletti بيليتي
Henry هنري;Ljungberg ليونبرغ;Hleb هليب;Fàbregas فابريغاس;Gilberto جيلبرتو;Pires بيريس;Cole كول;Campbell كامبل;Touré توريه;Eboué إيبويه;Lehmann ليمان;Bergkamp بيركامب;Van_Persie فان_بيرسي;Reyes رييس;Flamini فلاميني
Toni توني;Totti توتي;Perrotta بيروتا;Camoranesi كامورانيزي;Grosso غروسو;Cannavaro كانافارو;Materazzi ماتيراتزي;Zambrotta زامبروتا;Buffon بوفون;Del_Piero دل_بييرو;De_Rossi دي_روسي;Iaquinta ياكوينتا
Malouda مالودا;Ribéry ريبيري;Vieira فييرا;Abidal أبيدال;Gallas غالاس;Thuram تورام;Sagnol سانيول;Barthez بارتيز;Trezeguet تريزيغيه;Wiltord ويلتورد;Diarra ديارا
Tevez تيفيز;Rooney روني;Ronaldo رونالدو;Carrick كاريك;Scholes سكولز;Hargreaves هارغريفز;Evra إيفرا;Vidić فيديتش;Ferdinand فرديناند;Brown براون;Van_der_Sar فان_در_سار;Giggs غيغز;Nani ناني;Anderson أندرسون;O’Shea أوشي
Drogba دروغبا;J._Cole جو_كول;Lampard لامبارد;Ballack بالاك;A._Cole آشلي_كول;Terry تيري;Carvalho كارفاليو;Essien إيسيان;Čech تشيك;Anelka أنيلكا;Kalou كالو;Mikel ميكيل
Kuyt كاوت;Sneijder سنايدر;Robben روبن;De_Jong دي_يونغ;Mathijsen ماتيسن;Heitinga هيتينغا;Van_der_Wiel فان_در_فيل;Stekelenburg ستيكلنبورغ;Van_der_Vaart فان_در_فارت;Elia إيليا;Braafheid برافهايد
Pedro بيدرو;Villa فيا;Busquets بوسكيتس;Capdevila كابديفيلا;Piqué بيكيه;Ramos راموس;Torres توريس;Navas نافاس
Bertrand برتراند;Mata ماتا;Cahill كاهيل;David_Luiz دافيد_لويز;Bosingwa بوسينغوا;Sturridge ستوريدج;Benzema بنزيما;Bale بيل;Di_María دي_ماريا;Khedira خضيرة;Modrić مودريتش;Coentrão كوينتراو;Varane فاران;Carvajal كارفاخال;Isco إيسكو;Marcelo مارسيلو;Morata موراتا;Pepe بيبي
Vidal فيدال;Pogba بوغبا;Marchisio ماركيزيو;Bonucci بونوتشي;Barzagli بارزالي;Lichtsteiner ليشتشتاينر;Coman كومان;Llorente يورينتي;Pereyra بيريرا;Sturaro ستورارو
Neymar نيمار;Suárez سواريز;Messi ميسي;Rakitić راكيتيتش;Alba ألبا;Mascherano ماسكيرانو;Alves ألفيس;Ter_Stegen تير_شتيغن;Mathieu ماتيو;Bravo برافو;Kroos كروس;Casemiro كاسيميرو;Asensio أسينسيو;Kovačić كوفاتشيتش;Nacho ناتشو;Vázquez فاسكيز
Mané ماني;Firmino فيرمينو;Salah صلاح;Wijnaldum فينالدوم;Fabinho فابينيو;Henderson هندرسون;Robertson روبرتسون;Van_Dijk فان_دايك;Matip ماتيب;Alexander-Arnold ألكسندر-أرنولد;Alisson أليسون;Origi أوريغي;Milner ميلنر;Lovren لوفرين;Shaqiri شاكيري
Lewandowski ليفاندوفسكي;Müller مولر;Gnabry غنابري;Goretzka غوريتسكا;Thiago تياغو;Davies ديفيز;Alaba ألابا;Boateng بواتينغ;Kimmich كيميش;Neuer نوير;Coutinho كوتينيو;Perišić بيريشيتش;Pavard بافارد;Tolisso توليسو
Werner فيرنر;Mount ماونت;Havertz هافيرتز;Chilwell تشيلويل;Kanté كانتي;Jorginho جورجينيو;James جيمس;Rüdiger روديغر;Thiago_Silva تياغو_سيلفا;Azpilicueta أزبيليكويتا;Mendy ميندي;Pulisic بوليسيتش;Giroud جيرو;Ziyech زياش
Álvarez ألفاريز;Mac_Allister ماك_أليستر;Fernández فيرنانديز;De_Paul دي_بول;Tagliafico تاليافيكو;Otamendi أوتاميندي;Romero روميرو;Molina مولينا;E._Martínez إ._مارتينيز;L._Martínez ل._مارتينيز;Paredes باريديس;Montiel مونتييل;Acuña أكونيا;Dybala ديبالا
Mbappé مبابي;Griezmann غريزمان;Dembélé ديمبيلي;Rabiot رابيو;Tchouaméni تشواميني;T._Hernandez ثيو_هيرنانديز;Upamecano أوباميكانو;Koundé كوندي;Lloris لوريس;Kolo_Muani كولو_مواني;Camavinga كامافينغا;Konaté كوناتي
Haaland هالاند;Grealish غريليش;Gündoğan غوندوغان;De_Bruyne دي_بروين;B._Silva بيرناردو_سيلفا;Rodri رودري;Stones ستونز;Aké أكي;Dias دياز;Akanji أكانجي;Ederson إيدرسون;Foden فودين;Walker ووكر;Mahrez محرز;Laporte لابورت
Dugarry دوغاري;Djorkaeff دجوركاييف;Deschamps ديشان;Lizarazu ليزارازو;Blanc بلان;Desailly دوسايي;João_Mário جواو_ماريو;A._Silva أدريان_سيلفا;Sanches سانشيز;W._Carvalho ويليام_كارفاليو;Guerreiro غيريرو;Fonte فونتي;Cédric سيدريك;Patrício باتريسيو;Quaresma كواريزما;Moutinho موتينيو;Eder إيدير
Insigne إنسيني;Immobile إيموبيلي;Chiesa كييزا;Verratti فيراتي;Barella باريلا;Emerson إيمرسون;Chiellini كيليني;Di_Lorenzo دي_لورينزو;Donnarumma دوناروما;Locatelli لوكاتيلي;Belotti بيلوتي;Berardi بيراردي;Bernardeschi بيرنارديسكي
Williams ويليامز;Olmo أولمو;Yamal يامال;Ruiz رويز;Cucurella كوكوريا;Le_Normand لو_نورمان;Simón سيمون;Oyarzabal أويارزابال;Zubimendi زوبيميندي;Merino ميرينو`.split(/[;\n]/).forEach(x => { const i = x.indexOf(' '); ARABIC[x.slice(0, i).replace(/_/g, ' ')] = x.slice(i + 1).replace(/_/g, ' '); });
/* Lines from the back: the goalkeeper, the defence, everybody in between, and the attack. */
const roleOf = (team, name) => { const i = team.lines.findIndex(l => l.includes(name)), n = team.lines.length; return i === n - 1 ? 'g' : i === n - 2 ? 'd' : i === 0 ? 'f' : 'm'; };
/* Who can be asked about: at least two on the bench could have played there. */
ELEVENS.forEach(t => {
  const near = { d: ['d', 'dm'], m: ['m', 'mf', 'dm'], f: ['f', 'mf'] };
  t.fits = name => t.bench.filter(x => (near[roleOf(t, name)] || []).includes(PLAYS[x]));
  t.can = t.can.filter(x => t.fits(x).length >= 2);
  const year = +t.title[0].match(/\d{4}/)[0]; t.d = year >= 2018 ? 0 : year >= 2010 ? 1 : 2;      // the longer ago, the harder
});
function makeEleven(r, team){
  const right = pick(r, team.can), fits = shuffle(r, team.fits(right)), rest = shuffle(r, team.bench.filter(x => !fits.includes(x)));
  return { kind: 'eleven', d: team.d, id: team.id, team, options: shuffle(r, fits.concat(rest).slice(0, 3).concat(right)), right };
}

/* ---------------- THE NEXT MOVE: where did he play after that club? ---------------- */
function makeNext(r, d, people, pool, seen){
  const size = {};
  Object.keys(people).forEach(id => new Set(people[id]).forEach(c => { size[c] = (size[c] || 0) + 1; }));
  const ids = pool.filter(id => people[id].length >= 3 && new Set(people[id]).size === people[id].length), fresh = ids.filter(id => !seen.has(id));
  return until(() => {
    const id = pick(r, fresh.length ? fresh : ids), path = people[id], i = int(r, 0, path.length - 2), right = path[i + 1];
    if (d === 0 && size[right] < 15) return null;
    /* his other clubs first: knowing that he once played there is not enough */
    const own = shuffle(r, path.filter((c, j) => j !== i && j !== i + 1)), big = shuffle(r, Object.keys(size).filter(c => size[c] >= (d === 2 ? 8 : 20) && !path.includes(c)));
    return { kind: 'next', d, who: id, from: path[i], options: shuffle(r, own.slice(0, 2).concat(big).slice(0, 3).concat(right)), right };
  });
}

/* ---------------- BOTH SHIRTS: who played for these two clubs? ---------------- */
function makeBoth(r, d, people, pool, seen){
  const has = {};
  pool.forEach(id => new Set(people[id]).forEach(c => { (has[c] = has[c] || []).push(id); }));
  const clubs = Object.keys(has).filter(c => has[c].length >= [14, 9, 6][d]);
  return until(() => {
    const [a, b] = shuffle(r, clubs), two = has[a].filter(id => people[id].includes(b)), fresh = two.filter(id => !seen.has(id));
    if (!two.length) return null;
    const right = pick(r, fresh.length ? fresh : two);
    /* the others played for one of the two, so knowing one club is not enough */
    const only = (x, y) => shuffle(r, has[x].filter(id => !people[id].includes(y))), A = only(a, b), B = only(b, a), n = pick(r, [1, 2]);
    if (A.length < 2 || B.length < 2) return null;
    return { kind: 'both', d, clubs: [a, b], options: shuffle(r, A.slice(0, n).concat(B.slice(0, 3 - n), right)), right };
  });
}

/* ---------------- YOU ARE THE REFEREE: the first option is right ---------------- */
const LAWS = [
  ['throwin', 0, 'A player takes a throw-in and the ball flies straight into the other team’s goal. Nobody touched it.', ['Goal kick', 'Goal', 'The throw is taken again'], 'You can’t score straight from a throw-in.', 'لاعب ينفّذ رمية تماس فتدخل الكرة مباشرة في مرمى الخصم دون أن يلمسها أحد.', ['ركلة مرمى', 'هدف', 'تعاد الرمية'], 'لا يُحتسب هدف مباشر من رمية تماس.'],
  ['offthrow', 0, 'A striker stands alone behind the whole defence and gets the ball straight from a throw-in. He scores.', ['Goal', 'Offside', 'The throw is taken again'], 'There is no offside straight from a throw-in, a goal kick or a corner.', 'مهاجم يقف وحده خلف كل المدافعين وتصله الكرة مباشرة من رمية تماس فيسجل.', ['هدف', 'تسلل', 'تعاد الرمية'], 'لا تسلل مباشرة من رمية تماس أو ركلة مرمى أو ركنية.'],
  ['level', 0, 'When the pass is played, the striker is exactly level with the second-last defender.', ['Play on', 'Offside', 'Drop ball'], 'Level is onside.', 'لحظة التمرير كان المهاجم على خط واحد تماماً مع المدافع قبل الأخير.', ['يستمر اللعب', 'تسلل', 'إسقاط الكرة'], 'من كان على الخط نفسه ليس متسللاً.'],
  ['arm', 1, 'Only the striker’s arm is past the last defender when the pass is played. Everything else is level.', ['Onside', 'Offside', 'Offside only if he scores'], 'Hands and arms don’t count for offside.', 'ذراع المهاجم وحدها تجاوزت آخر مدافع لحظة التمرير، وبقية جسمه على الخط نفسه.', ['ليس تسللاً', 'تسلل', 'تسلل فقط إن سجّل'], 'اليدان والذراعان لا تُحتسب في التسلل.'],
  ['half', 0, 'The pass is played while the striker is still in his own half. He runs alone past everybody and scores.', ['Goal', 'Offside', 'Offside if the goalkeeper came out'], 'Nobody is offside in his own half.', 'تُلعب التمريرة والمهاجم ما زال في نصف ملعبه، فينطلق وحده ويسجل.', ['هدف', 'تسلل', 'تسلل إن خرج الحارس'], 'لا تسلل على لاعب في نصف ملعبه.'],
  ['owncorner', 2, 'A defender plays a free kick back to his goalkeeper, who misses it. The ball rolls straight into their own goal.', ['Corner', 'Own goal', 'The free kick is taken again'], 'Nobody can score against himself straight from his own free kick. The other team gets a corner.', 'مدافع يلعب ركلة حرة إلى حارسه، فيخطئها الحارس وتدخل الكرة مباشرة مرماهم.', ['ركلة ركنية', 'هدف عكسي', 'تعاد الركلة الحرة'], 'لا يُحتسب هدف عكسي مباشر من ركلة حرة، بل ركنية للخصم.'],
  ['indirect', 0, 'An indirect free kick goes straight into the other team’s goal. Nobody touched it.', ['Goal kick', 'Goal', 'The kick is taken again'], 'From an indirect free kick, somebody else must touch the ball first.', 'ركلة حرة غير مباشرة تدخل مباشرة مرمى الخصم دون أن يلمسها أحد.', ['ركلة مرمى', 'هدف', 'تعاد الركلة'], 'في الركلة غير المباشرة يجب أن يلمس الكرة لاعب آخر أولاً.'],
  ['rebound', 1, 'A penalty hits the post. The same player gets the ball back, with nobody else touching it, and scores.', ['No goal, indirect free kick', 'Goal', 'The penalty is taken again'], 'The penalty taker can’t play the ball twice. Somebody else must touch it first.', 'ركلة جزاء ترتد من القائم إلى المسدد نفسه دون أن يلمسها أحد، فيسجل.', ['لا هدف، ركلة حرة غير مباشرة', 'هدف', 'تعاد ركلة الجزاء'], 'لا يحق للمسدد لعب الكرة مرتين قبل أن يلمسها لاعب آخر.'],
  ['backheel', 2, 'The penalty taker backheels the ball forward to a teammate, who runs in from outside the area after the kick and scores.', ['Goal', 'The penalty is taken again', 'Indirect free kick'], 'A penalty can be passed, and a backheel is fine, as long as the ball goes forward.', 'مسدد ركلة الجزاء يمرر الكرة بالكعب إلى الأمام لزميل يدخل المنطقة بعد الركلة ويسجل.', ['هدف', 'تعاد ركلة الجزاء', 'ركلة حرة غير مباشرة'], 'يجوز تمرير ركلة الجزاء، وحتى بالكعب، ما دامت الكرة تتحرك إلى الأمام.'],
  ['backpass', 0, 'A defender passes the ball to his goalkeeper with his foot on purpose. The goalkeeper picks it up.', ['Indirect free kick', 'Penalty', 'Play on'], 'The goalkeeper can’t handle a deliberate kick from a teammate.', 'مدافع يمرر الكرة بقدمه عمداً إلى حارسه، فيمسكها الحارس بيديه.', ['ركلة حرة غير مباشرة', 'ركلة جزاء', 'يستمر اللعب'], 'لا يجوز للحارس أن يمسك كرة ركلها إليه زميله عمداً.'],
  ['throwback', 1, 'A defender takes a throw-in to his own goalkeeper, who catches it.', ['Indirect free kick', 'Play on', 'The throw is taken again'], 'The goalkeeper can’t handle a throw-in from a teammate either.', 'مدافع يرمي رمية تماس إلى حارس فريقه، فيمسكها بيديه.', ['ركلة حرة غير مباشرة', 'يستمر اللعب', 'تعاد الرمية'], 'لا يجوز للحارس أن يمسك رمية تماس من زميله أيضاً.'],
  ['eight', 1, 'The goalkeeper holds the ball in his hands for more than eight seconds. Nobody is in his way.', ['Corner', 'Indirect free kick', 'Yellow card and play on'], 'A newer rule: more than eight seconds gives the other team a corner.', 'الحارس يمسك الكرة بيديه أكثر من ثماني ثوانٍ ولا أحد يعيقه.', ['ركلة ركنية', 'ركلة حرة غير مباشرة', 'بطاقة صفراء ويستمر اللعب'], 'قاعدة جديدة: أكثر من ثماني ثوانٍ تمنح الخصم ركلة ركنية.'],
  ['dogso', 1, 'The last defender tries to play the ball in his own area, misses it and brings the striker down in front of goal.', ['Penalty and yellow card', 'Penalty and red card', 'Penalty and no card'], 'If he really tried to play the ball in the area, the red card becomes a yellow.', 'آخر مدافع يحاول لعب الكرة داخل منطقته فيخطئها ويُسقط المهاجم المنفرد بالمرمى.', ['ركلة جزاء وبطاقة صفراء', 'ركلة جزاء وبطاقة حمراء', 'ركلة جزاء دون بطاقة'], 'إن حاول فعلاً لعب الكرة داخل المنطقة تصبح الحمراء صفراء.'],
  ['shirt', 1, 'A player scores and takes his shirt off. Then VAR says the goal doesn’t count.', ['The yellow card stays', 'The yellow card is taken back', 'He gets a red card'], 'The card for the celebration stays, even when the goal goes.', 'لاعب يسجل ويخلع قميصه، ثم تلغي تقنية الفيديو الهدف.', ['تبقى البطاقة الصفراء', 'تُلغى البطاقة الصفراء', 'يحصل على بطاقة حمراء'], 'بطاقة الاحتفال تبقى حتى لو أُلغي الهدف.'],
  ['holding', 2, 'A defender starts to hold the striker outside the area and is still holding him inside it.', ['Penalty', 'Free kick outside the area', 'Drop ball'], 'If the holding goes on inside the area, it’s a penalty.', 'مدافع يبدأ بشد المهاجم خارج المنطقة ويستمر في شده داخلها.', ['ركلة جزاء', 'ركلة حرة خارج المنطقة', 'إسقاط الكرة'], 'إذا استمر الشد داخل المنطقة فهي ركلة جزاء.'],
  ['off', 2, 'A defender steps off the pitch behind his own goal line to leave the striker offside. The pass comes.', ['He counts as standing on the goal line', 'He doesn’t count, so offside', 'Play stops at once'], 'A defender who leaves without permission still counts, as if he stood on the line.', 'مدافع يخرج خلف خط مرماه عمداً ليوقع المهاجم في التسلل، ثم تأتي التمريرة.', ['يُحسب كأنه على خط المرمى', 'لا يُحسب، فهو تسلل', 'يتوقف اللعب فوراً'], 'المدافع الذي يخرج دون إذن يُحسب كأنه واقف على الخط.'],
  ['goalkick', 2, 'The goalkeeper takes a goal kick, and the ball flies straight into the other team’s goal.', ['Goal', 'Goal kick for the other team', 'The kick is taken again'], 'A goal kick can score, but only against the other team.', 'الحارس ينفّذ ركلة مرمى فتدخل الكرة مباشرة مرمى الخصم.', ['هدف', 'ركلة مرمى للخصم', 'تعاد الركلة'], 'يجوز التسجيل من ركلة المرمى، لكن في مرمى الخصم فقط.'],
  ['wall', 2, 'Four defenders make a wall. An attacker stands right next to it, touching it, when the free kick is taken.', ['Indirect free kick to the defenders', 'Play on', 'The free kick is taken again'], 'With a wall of three or more, attackers must stay one metre away.', 'أربعة مدافعين يشكلون جداراً، ومهاجم يقف ملاصقاً له لحظة تنفيذ الركلة الحرة.', ['ركلة حرة غير مباشرة للمدافعين', 'يستمر اللعب', 'تعاد الركلة الحرة'], 'مع جدار من ثلاثة أو أكثر يجب أن يبتعد المهاجمون متراً واحداً.'],
  ['throwown', 2, 'A defender takes a throw-in towards his goalkeeper. Nobody touches the ball, and it rolls into their own goal.', ['Corner', 'Own goal', 'Goal kick'], 'A throw-in can’t score at either end. Into your own goal it is a corner for the other team.', 'مدافع يرمي رمية تماس نحو حارسه، فلا يلمسها أحد وتدخل مرماهم.', ['ركلة ركنية', 'هدف عكسي', 'ركلة مرمى'], 'لا هدف مباشراً من رمية تماس في أي مرمى. في مرماك تكون ركنية للخصم.'],
  ['wind', 2, 'The goalkeeper takes a goal kick in a storm. The wind blows the ball back into his own goal before anybody touches it.', ['Corner', 'Own goal', 'The kick is taken again'], 'A goal kick can only score against the other team. Here it is a corner.', 'الحارس ينفّذ ركلة مرمى في عاصفة، فتعيد الريح الكرة إلى مرماه قبل أن يلمسها أحد.', ['ركلة ركنية', 'هدف عكسي', 'تعاد الركلة'], 'ركلة المرمى تُسجَّل في مرمى الخصم فقط، وهنا تكون ركنية.'],
  ['twice', 1, 'The goalkeeper takes a goal kick, runs after the ball and kicks it again before anybody else has touched it.', ['Indirect free kick', 'Play on', 'The goal kick is taken again'], 'Whoever takes the kick can’t play the ball again before somebody else touches it.', 'الحارس ينفّذ ركلة مرمى ثم يلحق بالكرة ويركلها ثانيةً قبل أن يلمسها غيره.', ['ركلة حرة غير مباشرة', 'يستمر اللعب', 'تعاد ركلة المرمى'], 'من ينفّذ الركلة لا يلعب الكرة ثانيةً قبل أن يلمسها لاعب آخر.'],
  ['onefoot', 1, 'The goalkeeper saves a penalty. When it was taken, he had one foot on the line and the other in front of it.', ['The save counts', 'The penalty is taken again', 'The penalty is taken again and he is booked'], 'One foot on the line, or part of it, is enough.', 'الحارس يصد ركلة جزاء. لحظة التسديد كانت إحدى قدميه على الخط والأخرى أمامه.', ['الصدة صحيحة', 'تعاد ركلة الجزاء', 'تعاد ركلة الجزاء وينال بطاقة'], 'يكفي أن تكون قدم واحدة، أو جزء منها، على الخط.'],
  ['pulled', 0, 'The striker is alone in front of goal, inside the area. The last defender pulls him back by the shirt.', ['Penalty and red card', 'Penalty and yellow card', 'Penalty and no card'], 'Pulling a shirt is not an attempt to play the ball, so the card stays red.', 'المهاجم وحده أمام المرمى داخل المنطقة، وآخر مدافع يشده من قميصه.', ['ركلة جزاء وبطاقة حمراء', 'ركلة جزاء وبطاقة صفراء', 'ركلة جزاء دون بطاقة'], 'شد القميص ليس محاولة للعب الكرة، فتبقى البطاقة حمراء.'],
  ['offcorner', 0, 'A corner goes straight to an attacker who stands alone on the goal line, behind every defender. He scores.', ['Goal', 'Offside', 'The corner is taken again'], 'There is no offside straight from a corner.', 'ركلة ركنية تصل مباشرة إلى مهاجم يقف وحده على خط المرمى خلف كل المدافعين، فيسجل.', ['هدف', 'تسلل', 'تعاد الركنية'], 'لا تسلل مباشرة من ركلة ركنية.']
].map(x => ({ id: x[0], d: x[1], en: { s: x[2], o: x[3], f: x[4] }, ar: { s: x[5], o: x[6], f: x[7] } }));
function makeLaw(r, law){ return { kind: 'law', d: law.d, id: law.id, law, options: shuffle(r, [0, 1, 2]), right: 0 }; }

return { COLOURS, NAMES, SAYS, TELLS, ELEVENS, ARABIC, LAWS, tableOf, scoresFor, orders, makeShirts, makeOrder, makeTable, makeLiars, makeEleven, makeNext, makeBoth, makeLaw };
});
