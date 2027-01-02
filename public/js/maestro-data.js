/* EL MAESTRO — careers and clubs. Made by tools/build-maestro-data.js from lib/career-data.js: don't edit by hand.
   people: clubs in order. famous: the household names. clubs: [English, Arabic]. */
(function(root, data){
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.TB_MAESTRO_DATA = data;
})(typeof self !== 'undefined' ? self : this, (() => {
const people = {};
"buffon parma juventus psg juventus parma\n\
courtois genk atletico chelsea real\n\
alisson internacional roma liverpool\n\
donnarumma milan psg city\n\
beckenbauer bayern cosmos hamburg cosmos\n\
ramos sevilla real psg sevilla monterrey\n\
vandijk groningen celtic southampton liverpool\n\
marcelo fluminense real olympiacos fluminense\n\
rudiger stuttgart roma chelsea real\n\
pique utd zaragoza barca\n\
cole arsenal palace chelsea roma galaxy derby\n\
alves bahia sevilla barca juventus psg saopaulo barca pumas\n\
koulibaly metz genk napoli chelsea hilal\n\
chiellini livorno fiorentina juventus lafc\n\
zanetti talleres banfield inter\n\
carvalho leca setubal alverca porto chelsea real monaco sipg\n\
maradona argentinos boca barca napoli sevilla newells boca\n\
zidane cannes bordeaux juventus real\n\
iniesta barca kobe emirates\n\
pirlo brescia inter reggina brescia milan juventus nycfc\n\
lampard swansea westham chelsea city nycfc\n\
kaka saopaulo milan real milan saopaulo orlando\n\
modric zrinjski zapresic dinamo tottenham real milan\n\
debruyne genk bremen chelsea wolfsburg city napoli\n\
rodri villarreal atletico city barca\n\
bellingham birmingham dortmund real\n\
yaya beveren donetsk olympiacos monaco barca city olympiacos qingdao\n\
ronaldinho gremio psg barca milan flamengo mineiro queretaro fluminense ravenna\n\
figo sporting barca real inter\n\
matthaus gladbach bayern inter bayern metrostars\n\
vieira cannes milan arsenal juventus inter city\n\
fabregas arsenal barca chelsea monaco como\n\
messi barca psg miami\n\
ronaldo sporting utd real juventus utd nassr\n\
r9 cruzeiro psv barca inter real milan corinthians\n\
mbappe monaco psg real\n\
haaland bryne molde salzburg dortmund city\n\
salah mokawloon basel chelsea fiorentina roma liverpool trabzon\n\
lewandowski znicz lech dortmund bayern barca chicago\n\
benzema lyon real ittihad hilal\n\
neymar santos barca psg hilal santos\n\
kane leyton millwall norwich leicester tottenham bayern\n\
drogba lemans guingamp marseille chelsea shenhua galatasaray chelsea montreal phoenix\n\
etoo leganes real espanyol mallorca barca inter anzhi chelsea everton sampdoria antalya konya qatarsc\n\
zlatan malmo ajax juventus inter barca milan psg utd galaxy milan\n\
henry monaco juventus arsenal barca redbulls arsenal\n\
rooney everton utd everton dc derby\n\
batistuta newells river boca fiorentina roma inter arabi\n\
klose homburg kaiserslautern bremen bayern lazio\n\
mane metz salzburg southampton liverpool bayern nassr\n\
mahrez quimper havre leicester city ahli shamal\n\
vannistelrooy denbosch heerenveen psv utd real hamburg malaga\n\
w6ne utd preston real galaxy milan psg\n\
w3rixm schalke bremen real arsenal fenerbahce basaksehir\n\
wd4klk feyenoord arsenal utd fenerbahce feyenoord\n\
w4lhq nancy saintetienne juventus\n\
wg7o1 groningen psv chelsea real bayern groningen\n\
w34fs0 southampton tottenham real tottenham lafc\n\
w9m7q2 lille chelsea real\n\
w1sd28 boulogne ales brest metz galatasaray marseille bayern fiorentina salernitana\n\
wnylv atletico liverpool chelsea milan atletico tosu\n\
wjrs vicenza fiorentina juventus milan bologna inter brescia\n\
w210ab independiente atletico city barca\n\
wlmph sociedad eibar liverpool real bayern\n\
w6twl5 bayern leverkusen real\n\
wd7se dynamokyiv milan chelsea milan dynamokyiv\n\
w1wv7n gijon zaragoza valencia barca atletico nycfc melbournecity kobe\n\
wbz788 padova juventus sydney delhi\n\
wn6a9 napoli parma inter juventus real juventus ahlidubai\n\
waqx8 chemnitz kaiserslautern leverkusen bayern chelsea leverkusen\n\
w7g48 real schalke sadd cosmos\n\
w4edb liverpool real newcastle utd stoke\n\
w9k7n chelsea forest villa\n\
whhsj ajax real inter galatasaray nice gharafa\n\
w19awl bayern utd chicago\n\
wep8y ajax juventus fulham utd noordwijk\n\
whkcr7 lens real utd como\n\
wm45m blsany sparta rennes chelsea arsenal\n\
wly9h boca corinthians westham utd city juventus boca shenhua boca\n\
w19a2 southampton blackburn newcastle\n\
w4d7vh river real napoli juventus milan chelsea miami\n\
w73djf marsonia nkzagreb dinamo wolfsburg bayern atletico juventus duhail milan\n\
w4fl2q stuttgart bayern fiorentina besiktas wolfsburg stuttgart\n\
w19a4 haarlem feyenoord psv milan sampdoria chelsea\n\
w3u3b westham bournemouth leeds utd qpr\n\
wz3t ajax inter arsenal\n\
w4a9p auxerre martigues marseille bordeaux montpellier nimes leeds utd\n\
wd7rc ajax sampdoria real inter milan botafogo\n\
wd77q lazio milan montreal chennaiyin\n\
w1grdp westham swindon birmingham tottenham utd\n\
ww5nw anderlecht hamburg city anderlecht\n\
w19ch2 hannover bremen arsenal\n\
wd7r3 ajax sporting zaragoza milan ajax\n\
wh322 groningen ajax psv barca feyenoord\n\
wxb80 utrecht feyenoord liverpool fenerbahce feyenoord\n\
w8s1n kb brondby lazio juventus barca real kobe ajax\n\
w265ou marsala monza nice monaco utd juventus marseille westham\n\
w3f533 marseille arsenal city sevilla antalya westham anderlecht\n\
w1elfb bastia lyon chelsea real milan panathinaikos bandung sabail\n\
wuvj5 cskasofia leverkusen tottenham utd fulham monaco paok kerala\n\
w13w0 toulouse marseille monaco utd marseille nantes\n\
wdlgz8 barca bayern liverpool\n\
wfnwv perugia rangers salernitana milan sion\n\
w4bavt liege everton utd shandong\n\
wetr8g sociedad atletico barca atletico orlando\n\
wuymua real dortmund inter psg\n\
wgt1tq utd juventus utd juventus monaco\n\
wpkvnw boulogne caen leicester chelsea ittihad fenerbahce\n\
whcujc hamburg leverkusen tottenham lafc\n\
wfn70g ajax barca aztecs diplomats levante ajax feyenoord\n\
w4nlnj nacional groningen ajax liverpool barca atletico nacional gremio miami\n\
wi1zf independiente utd villarreal atletico inter internacional cerezo penarol mumbai kitchee\n\
weqfwc grenoble istres tours montpellier tours arsenal chelsea milan lafc lille\n\
w5b5w9 rosario benfica real utd psg juventus benfica rosario\n\
w5d9q4 danubio palermo napoli psg utd valencia boca\n\
wsy49o rennes dortmund barca psg\n\
wthyyb utd villa barca\n\
w5ee6o nice lyon tottenham lafc\n\
w9qej saojoao mineiro palmeiras inter real fenerbahce corinthians anzhi delhi\n\
wd758 river huracan millonarios real espanyol\n\
we0h46 atletico utd fiorentina\n\
w2uhng valencia eibar celta city sociedad\n\
wbx97a sunderland coventry liverpool ettifaq ajax brentford chelsea\n\
wjuib9 instituto palermo juventus roma\n\
wggfh6 dortmund bayern dortmund psv frankfurt\n\
w7fmg river parma lazio inter chelsea milan inter genoa parma\n\
w3f7rg nordstern basel schalke sevilla barca sevilla shabab hajduk\n\
wgpja1 saopaulo real porto utd miami\n\
wethkm cornella gimnastic valencia barca miami\n\
w78xlo hertha hamburg city bayern lyon salernitana lask\n\
wiesqu liverpool city chelsea arsenal feyenoord\n\
w23pjx redstar subotica spartak utd inter\n\
wr4dfx ferreira atletico porto wolves liverpool\n\
w3ucnn maritimo porto real besiktas porto\n\
wba09d inter vasco espanyol liverpool barca bayern villa duhail vasco santos\n\
wb979 kickers stuttgart inter monaco tottenham bayern sampdoria tottenham bluestar\n\
w4aiyx saprissa albacete levante real psg forest newells pumas\n\
w52k93 bayern dortmund bayern dortmund roma\n\
w6pzoh pyunik donetsk shakhtar dortmund utd arsenal roma inter\n\
w7cqy4 roeselare brugge dortmund wolfsburg inter bayern tottenham hajduk psv\n\
w4msfi colocolo leverkusen juventus bayern barca inter flamengo paranaense colocolo\n\
w5iiwy vitoriabahia benfica chelsea psg chelsea arsenal flamengo fortaleza pafos\n\
wiqr9q sheffieldutd hull wigan leicester utd\n\
w4q2cy rsfutebol juventude dynamomoscow fluminense milan psg chelsea fluminense porto fluminense\n\
wivsz8 gladbach barca girona ajax\n\
ww5h9j wolfsburg charleroi lille napoli galatasaray\n\
wnvm5r wydad atletico zaragoza girona sevilla hilal\n\
w6jf7w cardiff arsenal forest cardiff juventus rangers nice cardiff pumas\n\
wjbf1z figueirense hoffenheim liverpool ahli sadd\n\
wambpf cerezo dortmund utd dortmund besiktas zaragoza paok truiden cerezo\n\
w7yuia guadalajara utd real leverkusen westham sevilla galaxy guadalajara dallas\n\
wfdu2h ajax tottenham inter brentford utd wolfsburg\n\
wgv4wi real juventus real chelsea atletico juventus milan galatasaray como leganes\n\
wl7j0o psv utd lyon barca atletico corinthians\n\
wxb0cs valencia city barca psg\n\
wef79z arsenal brentford roma juventus barca\n\
wlz3aa leverkusen real getafe\n\
w2hk23 zenit arsenal zenit kuban kairat\n\
wdgqw kyoto psv utd qpr psv\n\
wmk1y2 cerezo salzburg liverpool southampton monaco\n\
we1t1n basel bayern inter stoke liverpool lyon chicago basel\n\
wmkapl novara udinese sampdoria sporting utd\n\
w6a2 udinese mantova napoli juventus\n\
wi5p7u valencia malaga real sevilla betis\n\
wfv0v4 nurnberg dortmund city barca city galatasaray\n\
wuymj6 leverkusen chelsea arsenal\n\
whm5w ajax hamburg real tottenham hamburg betis midtjylland esbjerg\n\
w9hgz7 osasuna marseille chelsea atletico sevilla\n\
w352o0 elnacional villarreal recreativo wigan utd quito queretaro\n\
w4kzue boyaca river porto atletico monaco utd chelsea galatasaray rayo millonarios\n\
wph2fk stromsgodset real heerenveen vitesse sociedad arsenal\n\
w1ppaw southampton arsenal everton southampton\n\
wadl8 halmstad arsenal westham seattle chicago celtic shimizu mumbai\n\
wz32q3 river city river atletico\n\
wkr5s piacenza albinoleffe verona parma atalanta juventus milan\n\
w3c9fp sevilla city sevilla\n\
whyjb schalke milan dortmund arsenal stuttgart arsenal\n\
w1i1q5 shrewsbury city tranmere blackpool birmingham torino westham burnley tottenham celtic\n\
w4hoc8 villarreal recreativo villarreal malaga arsenal villarreal sadd oviedo\n\
w8uw4 gladsaxe hvidovre brondby utd sporting villa city\n\
wzunan reading palace bayern\n\
whb8y7 dinamo inter real chelsea city\n\
wc1dyy sheffieldutd northampton tottenham sheffieldutd qpr villa city milan burnley\n\
wnvs33 benfica monaco city real\n\
w1tevv arsenal birmingham sunderland juventus wolfsburg forest rosenborg copenhagen\n\
w3y4oc srem ofk lokomotiv chelsea zenit westbrom\n\
wnw4cj stuttgart leipzig chelsea leipzig tottenham earthquakes\n\
wpbs8l schalke city bayern galatasaray\n\
wddtsv velez porto valencia mineiro city benfica river\n\
wr2xq4 dinamo leipzig barca\n\
wclj8c ajax atletico southampton tottenham duhail antwerp\n\
w3ic9g colocolo sociedad barca city betis\n\
wh1k1g basel gladbach arsenal leverkusen sunderland\n\
wbolsb saopaulo internacional chelsea sipg saopaulo\n\
wlffgs sparta dortmund arsenal sparta\n\
w3mnu3 ajax waalwijk tottenham benfica anderlecht\n\
w134z0a river defensa benfica chelsea city\n\
wkx542 barnsley everton city inter\n\
wjdrnd bayern leverkusen liverpool juventus dortmund\n\
wwdhv4 barranquilla junior porto liverpool bayern\n\
wvreww guimaraes sporting rennes leeds barca\n\
wjwrse barca chelsea roma lazio\n\
w5m51v corinthians shakhtar anzhi chelsea arsenal corinthians fulham olympiacos fulham gremio\n\
w6exym excelsiorre nantes saintetienne lille marseille westham marseille vasco\n\
wwn2ov dortmund utd dortmund chelsea villa\n\
w37fdo paranaense shakhtar city paranaense\n\
w3lo48 bilbao juventus sevilla swansea tottenham napoli udinese eibar\n\
wttb6p aik dortmund willem sociedad newcastle liverpool\n\
w1vq24 psv barca schalke olympiacos stoke psv\n\
wlxfxa heerenveen twente ajax chelsea galatasaray duhail wydad botafogo\n\
wlt462 benfica valencia inter juventus city bayern barca hilal barca\n\
wmnk1r lyon monaco utd sevilla aek monterrey\n\
w1ohnv guadalajara arsenal celta salamanca osasuna westbrom sociedad lafc\n\
ws9fbk americamg fluminense watford everton tottenham trabzon\n\
w2wjnl city chelsea bolton liverpool westbrom trabzon perth\n\
wua68 liverpool real city\n\
wtaqmm dortmund chelsea milan\n\
w87vhx midtjylland palermo wolfsburg roma lille fenerbahce sevilla atalanta milan\n\
w3gkz leeds swindon newcastle villa city liverpool brighton\n\
wi4lvr sampdoria inter psg galatasaray\n\
wlvsec fluminense rioave real monaco liverpool ittihad trabzon\n\
wd76g nantes marseille bordeaux juventus chelsea valencia\n\
whi8m metz newcastle fulham utd everton tottenham sunderland lazio\n\
wurdc7 benfica atletico chelsea barca chelsea milan nassr\n\
wktam4 corinthians roma psg\n\
wujjq bologna sampdoria lazio leicester\n\
wk03lg america atletico benfica wolves fulham wolves\n\
wuo9p psg rangers sociedad everton arsenal\n\
w1d74i redstar lazio inter\n\
wmiy74 bilbao city nassr bilbao\n\
wd7rl gijon real barca\n\
wrsfj americamg mineiro arsenal panathinaikos gremio mineiro\n\
wu2phq chelsea bristolcity swansea villa roma milan besiktas villa\n\
wqdb8 boca barca villarreal boca argentinos\n\
wo7pb montpellier napoli nimes saintetienne auxerre barca marseille inter utd\n\
w2kdin lyon marseille newcastle hull nice psg rennes valladolid bordeaux lille\n\
w111xcd dinamo leipzig dinamo city\n\
ww8hds sporting lille milan galatasaray\n\
wq7p2g benfica bayern swansea lille psg roma benfica panathinaikos\n\
wm3ugo arsenal westbrom bremen bayern hoffenheim\n\
webjvi bayern hoffenheim real udinese\n\
wwrnt3 chelsea vitesse derby utd\n\
w2ves9 river monaco river psg dc river nacional\n\
wjz5q cremonese sampdoria juventus chelsea\n\
w6s8ki twente inter bremen stoke westham sipg bologna inter redstar\n\
wfrhz bari roma real sampdoria milan inter parma sampdoria verona\n\
wqk7f8 atletico bayern psg\n\
wcss river barca monaco sevilla real benfica malaga olympiacos verona river\n\
w5m4a2 stuttgart real juventus hertha\n\
wd74p ajax milan barca newcastle valencia psv lille\n\
wcvmgx bastia bordeaux sunderland rennes saintetienne montpellier\n\
wqeljm utrecht feyenoord brugge verona fiorentina utd fenerbahce betis ajax\n\
wuls6r ajax bayern utd\n\
wumcml malaga leganes sevilla fenerbahce ittihad\n\
wyj6yg bordeaux monaco real\n\
wmyfo6 psg juventus bayern nassr\n\
wt19uq psg leipzig chelsea milan leipzig\n\
wrn4hd sochaux guingamp gladbach inter\n\
wz9hu2 nantes boulogne frankfurt psg juventus tottenham juventus\n\
wwbzjt sochaux leipzig liverpool real\n\
wxi2pg bordeaux sevilla barca\n\
w495hw troyes saintetienne psg juventus miami\n\
wusta caen marseille chelsea arsenal tottenham perth\n\
wd76p monaco parma juventus barca\n\
w8uv0 nantes marseille milan chelsea gharafa qatarsc\n\
wv49y bordeaux milan barca marseille bordeaux birmingham qatarsc\n\
wgj99 monaco arsenal barca chelsea\n\
wvanw rennes deportivo rennes bordeaux arsenal lyon rennes marseille metz nantes\n\
wrfts marseille arsenal milan arsenal palace getafe\n\
wujm9f ajax juventus bayern utd\n\
wyv3y1 ajax bayern liverpool\n\
wth0tc partizan fiorentina juventus besiktas\n\
wulgzk fiorentina juventus liverpool\n\
wrxsqa cagliari como inter\n\
wsdq9j penarol real deportivo\n\
wx7odi argentinos brighton argentinos boca liverpool\n\
wouu4t racing valencia racing udinese atletico miami\n\
wmv594 boca chievo roma empoli zenit psg juventus roma boca\n\
wxpuyq troyes brentford utd\n\
wsvjrx charlton everton leipzig fulham leicester atalanta atletico\n\
w10us1q salzburg liefering leipzig utd\n\
wwir5t liefering salzburg leipzig liverpool\n\
w1hlfe real deportivo liverpool real westham\n\
wohb06 mallorca real mallorca espanyol psg villa fenerbahce\n\
wus8cc city real milan\n\
wpzbmt osasuna dortmund newcastle sociedad arsenal\n\
w17cv7 betis valencia malaga fiorentina betis\n\
w419jp real espanyol osasuna atletico saopaulo\n\
wgwc9 valladolid real rayyan bolton\n\
wd76d brondby uerdingen bayern fiorentina milan rangers chelsea copenhagen ajax\n\
wv0og hajduk shakhtar cagliari\n\
wvh7f empoli genoa sampdoria roma fulham sampdoria\n\
wvcn1 frankfurt dortmund frankfurt juventus dortmund schalke frankfurt\n\
w164f4 stuttgart schalke dynamomoscow hoffenheim\n\
wozu04 leverkusen dortmund ajax\n\
w461j clausenengen molde utd\n\
w8uvh cobh forest utd celtic\n\
w4rgl7 valencia chelsea utd galatasaray kobe wanderers melbournevictory\n\
w6z4g leeds liverpool galatasaray melbournevictory gharafa melbourneheart\n\
wte3r0 spartarotterdam heerenveen psv inter real\n\
w6nurl juventus empoli parma toronto hilal sampdoria\n\
wo4jmi villa notts city everton\n\
w15x7g koln bayern koln arsenal inter galatasaray kobe antalya zabrze\n\
wd75u flamengo udinese flamengo kashima\n\
wlaqvs verona sambonifacese napoli chelsea arsenal flamengo\n\
w9pj leicester everton barca tottenham nagoya\n\
woa96 velez pisa sevilla atletico inter lazio atletico racing\n\
wlle3 revolution fulham tottenham seattle fulham\n\
wpfej river corinthians westham liverpool barca hebei estudiantes\n\
w7dnu leicester liverpool birmingham wigan villa jets bolton\n\
wly2po teleoptik partizan anderlecht newcastle fulham hilal rayyan\n\
wdu64 eagles willem ajax arsenal barca eagles\n\
wq8ug7 pachuca psv napoli psv sandiego galaxy\n\
wcm9in ahlen gladbach dortmund galaxy\n\
wqmdgi betis elche napoli psg\n\
w4himl juventus empoli zenit\n\
wqswjy bilbao ponferradina valladolid chelsea real bournemouth arsenal\n\
w3oyh nordlingen bayern strikers\n\
w6cvg1 feyenoord psv newcastle liverpool psg roma ettifaq ittihad\n\
w3i1y5 rennes milan bordeaux lyon rennes dijon\n\
wrknoe blackburn southport brentford arsenal\n\
wd4mh benfica fafe fiorentina milan benfica\n\
wpk3xt ribeirao rioave benfica city fenerbahce\n\
w4tktt estudiantesba sanlorenzo napoli psg hebei\n\
wh6tdz palace utd palace cardiff palace galatasaray lyon charlotte\n\
wo0li0 atletico mallorca almeria arsenal villarreal shabab\n\
wlrmp8 auxerre utrecht frankfurt westham ajax dortmund leganes utrecht hiroshima\n\
we8c9i rennes clermont granada porto rayyan gharafa\n\
w7qqii grenoble valencia almeria westham galatasaray karagumruk amanat\n\
ws7fca arles arsenal tours empoli milan marseille dinamo gharafa\n\
wls8uj mokawloon basel arsenal besiktas jazira levadiakos\n\
wild6k stadetunisien esperance duhail eupen arabi esperance\n\
w286im husseindey racingparis tours porto valencia qatarsc\n\
waywx neunkirchen frankfurt fenerbahce psg bolton qatarsc hull\n\
wayai iwuanyanwu ajax inter arsenal westbrom portsmouth\n\
wv2obs cherbourg reims rennes chelsea ahli\n\
wg7xec lyon arsenal lyon neom\n\
wm1p1 grenoble strasbourg monaco psg inter kaiserslautern bolton blackburn redbulls\n\
wbvak reims metz marseille arsenal villarreal villa goa\n\
wlyr5 cannes arsenal city basaksehir servette\n\
w4lwhn auxerre arsenal city benevento montreal\n\
wzjgij penarol almeria benfica liverpool hilal diriyah\n\
wr0cbv palmeiras city arsenal barca\n\
wz49q7 audax paranaense lyon newcastle arsenal\n\
w12snv1 delvalle brighton beerschot chelsea\n\
wkpio9 bremen furth nurnberg hannover bremen dortmund westham milan bremen\n\
w1239cb degla wolfsburg stpauli stuttgart frankfurt city tottenham\n\
w132jsn reims vejle psg frankfurt liverpool\n\
wqiyqr laval lille auxerre koln amiens rennes stuttgart dortmund\n\
wdotpj medellin udinese lecce fiorentina chelsea juventus inter atalanta pisa millonarios\n\
wwis6 castellon valencia lazio barca middlesbrough\n\
wfo42 albacete zaragoza real monaco liverpool valencia marseille santaana\n\
wd3fo osijek dinamo sevilla real arsenal westham munich1860\n\
wvcok buducnost partizan valencia real fiorentina levante\n\
w1dsbh barca atletico genoa inter psg\n\
wvxsq como bari juventus barca milan chiasso\n\
w147gp cesena milan vicenza fiorentina\n\
w4rzd bellmare perugia roma parma bologna fiorentina bolton\n\
wngwb marinos reggina celtic espanyol marinos iwata yokohamafc\n\
w21hb0 mannheim koln bayern juventus dortmund\n\
w7l7o offenbach munich1860 bremen roma marseille leverkusen\n\
wo7o1 uerdingen hamburg gladbach salzburg ascoli udinese milan monaco chievo\n\
wi7v3e schalke wolfsburg psg benfica ahlidoha\n\
wgmjb5 mainz leverkusen chelsea wolfsburg dortmund fulham spartak\n\
w9h0 constanta sportul steaua real brescia barca galatasaray\n\
w1fd6x barca brescia roma brescia ahlidoha dorados\n\
wutsof avispa truiden bologna arsenal ajax palace\n\
wdo83e anderlecht chelsea westbrom everton utd inter chelsea inter roma napoli fenerbahce\n\
w1akav barca villarreal liverpool napoli bayern napoli milan villa lazio villarreal como\n\
wd7rx dukla sparta lazio juventus\n\
wo67g atlas monaco barca redbulls leon verona atlas\n\
wzqn8c tbilisi rustavi lokomotiv rubin batumi napoli psg\n\
wj92kr stocksbridge halifax fleetwood leicester cremonese burnley\n\
wl9rgo arsenal oxford wednesday rotherham wolves getafe reading villa chelsea\n\
w148gu lyn chelsea tianjin middlesbrough trabzon stoke kuwait\n\
w1jtvd metz monaco arsenal city real tottenham palace basaksehir kayseri olimpia semassi\n\
wh3gcn hebros cskasofia barca parma barca cskasofia nassr kashiwa chicago dc\n\
w44gfd zeljeznicar teplice usti wolfsburg city roma inter fenerbahce fiorentina schalke\n\
wmkob psg arsenal real psg liverpool city fenerbahce bolton chelsea shenhua juventus westbrom mumbai\n\
w30cvd sporting utd sporting fenerbahce valencia lazio sporting orlando venezia melbournevictory adana amadora aktobe\n\
w3ihho cobreloa udinese colocolo river barca arsenal utd inter marseille inter udinese sevilla montreal\n\
wdejf wolves coventry inter leeds tottenham liverpool tottenham celtic westham galaxy villa atk\n\
wlgjz tottenham dulwich hassleholm qpr portsmouth villa norwich southampton liverpool portsmouth tottenham stoke burnley\n\
wcc4w norwich coventry newcastle celtic blackburn liverpool westham city cardiff liverpool cardiff\n\
w7c2bn vitoriabahia kawasaki sapporo verdy porto zenit sipg mineiro fluminense\n\
wchec sochaux rennes lens liverpool bolton sunderland blackburn rangers doncaster leeds sabah\n\
wwwkf0 bromma brighton stpauli swansea coventry sporting arsenal\n\
w56jl9 metz lyon roma juventus barca besiktas sharjah cskamoscow\n\
w7fo9 nuorese torres napoli parma chelsea cagliari\n\
wd76s platense monaco juventus hercules baniyas river newells pune\n\
wp6e6 resita craiova ajax roma inter".split('\n').forEach(row => { const [id, ...clubs] = row.split(' '); people[id] = clubs; });
return { people,
famous: 'buffon courtois alisson donnarumma beckenbauer ramos vandijk marcelo rudiger pique alves maradona zidane iniesta pirlo lampard kaka modric debruyne rodri bellingham yaya ronaldinho figo fabregas messi ronaldo r9 mbappe haaland salah lewandowski benzema neymar kane drogba etoo zlatan henry rooney mane mahrez w6ne w3rixm wd4klk wg7o1 w34fs0 w9m7q2 w1sd28 wnylv w210ab wlmph w6twl5 w1wv7n wbz788 w7g48 w9k7n whhsj w19awl whkcr7 wm45m wly9h w4d7vh w265ou w3f533 w1elfb wdlgz8 wetr8g wuymua wgt1tq wpkvnw whcujc wfn70g w4nlnj weqfwc w5b5w9 w5d9q4 wsy49o wthyyb w9qej we0h46 wjuib9 wgpja1 wethkm wiesqu w3ucnn wba09d w4aiyx w4msfi w5iiwy w4q2cy ww5h9j wnvm5r wjbf1z w7yuia wfdu2h wgv4wi wxb0cs wmkapl wi5p7u wfv0v4 wuymj6 wph2fk wz32q3 wnvs33 wpbs8l w134z0a wwdhv4 wvreww w5m51v wwn2ov wttb6p wlxfxa wlt462 wi4lvr wurdc7 wktam4 w5m4a2 wd74p wyj6yg wrn4hd wxi2pg wd76p wujm9f wsdq9j wpfej wcm9in wzjgij wr0cbv w1239cb w132jsn wdo83e wzqn8c wl9rgo wmkob w30cvd wwwkf0'.split(' '),
clubs: {"parma":["Parma","بارما"],
"juventus":["Juventus","يوفنتوس"],
"psg":["Paris Saint-Germain","باريس سان جيرمان"],
"genk":["Genk","جينك"],
"atletico":["Atlético Madrid","أتلتيكو مدريد"],
"chelsea":["Chelsea","تشيلسي"],
"real":["Real Madrid","ريال مدريد"],
"internacional":["Internacional","إنترناسيونال"],
"roma":["Roma","روما"],
"liverpool":["Liverpool","ليفربول"],
"milan":["AC Milan","ميلان"],
"city":["Manchester City","مانشستر سيتي"],
"bayern":["Bayern Munich","بايرن ميونخ"],
"cosmos":["New York Cosmos","نيويورك كوزموس"],
"hamburg":["Hamburg","هامبورغ"],
"sevilla":["Sevilla","إشبيلية"],
"monterrey":["Monterrey","مونتيري"],
"groningen":["Groningen","خرونينغن"],
"celtic":["Celtic","سلتيك"],
"southampton":["Southampton","ساوثهامبتون"],
"fluminense":["Fluminense","فلومينينسي"],
"olympiacos":["Olympiacos","أولمبياكوس"],
"stuttgart":["Stuttgart","شتوتغارت"],
"utd":["Manchester United","مانشستر يونايتد"],
"zaragoza":["Real Zaragoza","ريال سرقسطة"],
"barca":["Barcelona","برشلونة"],
"arsenal":["Arsenal","أرسنال"],
"palace":["Crystal Palace","كريستال بالاس"],
"galaxy":["LA Galaxy","لوس أنجلوس غالاكسي"],
"derby":["Derby County","ديربي كاونتي"],
"bahia":["Bahia","باهيا"],
"saopaulo":["São Paulo","ساو باولو"],
"pumas":["Pumas UNAM","بوماس أونام"],
"metz":["Metz","ميتز"],
"napoli":["Napoli","نابولي"],
"hilal":["Al-Hilal","الهلال"],
"livorno":["Livorno","ليفورنو"],
"fiorentina":["Fiorentina","فيورنتينا"],
"lafc":["Los Angeles FC","لوس أنجلوس إف سي"],
"talleres":["Talleres","تاليريس"],
"banfield":["Banfield","بانفيلد"],
"inter":["Inter Milan","إنتر ميلان"],
"leca":["Leça","ليسا"],
"setubal":["Vitória Setúbal","فيتوريا سيتوبال"],
"alverca":["Alverca","ألفيركا"],
"porto":["Porto","بورتو"],
"monaco":["Monaco","موناكو"],
"sipg":["Shanghai SIPG","شنغهاي سيبغ"],
"argentinos":["Argentinos Juniors","أرجنتينوس جونيورز"],
"boca":["Boca Juniors","بوكا جونيورز"],
"newells":["Newell’s Old Boys","نيولز أولد بويز"],
"cannes":["Cannes","كان الفرنسي"],
"bordeaux":["Bordeaux","بوردو"],
"kobe":["Vissel Kobe","فيسيل كوبي"],
"emirates":["Emirates Club","نادي الإمارات"],
"brescia":["Brescia","بريشيا"],
"reggina":["Reggina","ريجينا"],
"nycfc":["New York City FC","نيويورك سيتي"],
"swansea":["Swansea City","سوانزي سيتي"],
"westham":["West Ham United","وست هام يونايتد"],
"orlando":["Orlando City","أورلاندو سيتي"],
"zrinjski":["Zrinjski Mostar","زرينيسكي موستار"],
"zapresic":["Inter Zaprešić","إنتر زابريسيتش"],
"dinamo":["Dinamo Zagreb","دينامو زغرب"],
"tottenham":["Tottenham Hotspur","توتنهام"],
"bremen":["Werder Bremen","فيردر بريمن"],
"wolfsburg":["Wolfsburg","فولفسبورغ"],
"villarreal":["Villarreal","فياريال"],
"birmingham":["Birmingham City","برمنغهام سيتي"],
"dortmund":["Borussia Dortmund","بوروسيا دورتموند"],
"beveren":["Beveren","بيفرين"],
"donetsk":["Metalurh Donetsk","ميتالورغ دونيتسك"],
"qingdao":["Qingdao Huanghai","تشينغداو هوانغهاي"],
"gremio":["Grêmio","غريميو"],
"flamengo":["Flamengo","فلامنغو"],
"mineiro":["Atlético Mineiro","أتلتيكو مينيرو"],
"queretaro":["Querétaro","كيريتارو"],
"ravenna":["Ravenna","رافينا"],
"sporting":["Sporting CP","سبورتينغ لشبونة"],
"gladbach":["Borussia Mönchengladbach","بوروسيا مونشنغلادباخ"],
"metrostars":["MetroStars","مترو ستارز"],
"como":["Como","كومو"],
"miami":["Inter Miami","إنتر ميامي"],
"nassr":["Al-Nassr","النصر"],
"cruzeiro":["Cruzeiro","كروزيرو"],
"psv":["PSV Eindhoven","آيندهوفن"],
"corinthians":["Corinthians","كورينثيانز"],
"bryne":["Bryne","برين"],
"molde":["Molde","مولده"],
"salzburg":["Red Bull Salzburg","ريد بول سالزبورغ"],
"mokawloon":["Al Mokawloon","المقاولون العرب"],
"basel":["Basel","بازل"],
"trabzon":["Trabzonspor","طرابزون سبور"],
"znicz":["Znicz Pruszków","زنيتش بروشكوف"],
"lech":["Lech Poznań","ليخ بوزنان"],
"chicago":["Chicago Fire","شيكاغو فاير"],
"lyon":["Lyon","ليون"],
"ittihad":["Al-Ittihad","الاتحاد"],
"santos":["Santos","سانتوس"],
"leyton":["Leyton Orient","ليتون أورينت"],
"millwall":["Millwall","ميلوول"],
"norwich":["Norwich City","نورويتش سيتي"],
"leicester":["Leicester City","ليستر سيتي"],
"lemans":["Le Mans","لومان"],
"guingamp":["Guingamp","غانغون"],
"marseille":["Marseille","مارسيليا"],
"shenhua":["Shanghai Shenhua","شنغهاي شينهوا"],
"galatasaray":["Galatasaray","غلطة سراي"],
"montreal":["Montreal Impact","مونتريال إمباكت"],
"phoenix":["Phoenix Rising","فينيكس رايزينغ"],
"leganes":["Leganés","ليغانيس"],
"espanyol":["Espanyol","إسبانيول"],
"mallorca":["Mallorca","مايوركا"],
"anzhi":["Anzhi","أنجي"],
"everton":["Everton","إيفرتون"],
"sampdoria":["Sampdoria","سامبدوريا"],
"antalya":["Antalyaspor","أنطاليا سبور"],
"konya":["Konyaspor","قونيا سبور"],
"qatarsc":["Qatar SC","نادي قطر"],
"malmo":["Malmö","مالمو"],
"ajax":["Ajax","أياكس"],
"redbulls":["New York Red Bulls","نيويورك ريد بولز"],
"dc":["D.C. United","دي سي يونايتد"],
"river":["River Plate","ريفر بليت"],
"arabi":["Al-Arabi (Qatar)","العربي القطري"],
"homburg":["Homburg","هومبورغ"],
"kaiserslautern":["Kaiserslautern","كايزرسلاوترن"],
"lazio":["Lazio","لاتسيو"],
"quimper":["Quimper","كيمبير"],
"havre":["Le Havre","لوهافر"],
"ahli":["Al-Ahli","الأهلي السعودي"],
"shamal":["Al-Shamal","الشمال"],
"denbosch":["Den Bosch","دين بوش"],
"heerenveen":["Heerenveen","هيرنفين"],
"malaga":["Málaga","مالقة"],
"preston":["Preston North End","بريستون نورث إند"],
"schalke":["Schalke 04","شالكه"],
"fenerbahce":["Fenerbahçe","فنربخشة"],
"basaksehir":["İstanbul Başakşehir","إسطنبول باشاك شهير"],
"feyenoord":["Feyenoord","فينورد"],
"nancy":["Nancy","نانسي"],
"saintetienne":["Saint-Étienne","سانت إتيان"],
"lille":["Lille","ليل"],
"boulogne":["Boulogne","بولون"],
"ales":["Alès","أليس"],
"brest":["Brest","بريست"],
"salernitana":["Salernitana","ساليرنيتانا"],
"tosu":["Sagan Tosu","ساغان توسو"],
"vicenza":["Vicenza","فيتشنزا"],
"bologna":["Bologna","بولونيا"],
"independiente":["Independiente","إنديبندينتي"],
"sociedad":["Real Sociedad","ريال سوسيداد"],
"eibar":["Eibar","إيبار"],
"leverkusen":["Bayer Leverkusen","باير ليفركوزن"],
"dynamokyiv":["Dynamo Kyiv","دينامو كييف"],
"gijon":["Sporting Gijón","سبورتينغ خيخون"],
"valencia":["Valencia","فالنسيا"],
"melbournecity":["Melbourne City","ملبورن سيتي"],
"padova":["Padova","بادوفا"],
"sydney":["Sydney FC","سيدني"],
"delhi":["Delhi Dynamos","دلهي ديناموز"],
"ahlidubai":["Al Ahli Dubai","الأهلي دبي"],
"chemnitz":["Chemnitz","كيمنتس"],
"sadd":["Al Sadd","السد"],
"newcastle":["Newcastle United","نيوكاسل يونايتد"],
"stoke":["Stoke City","ستوك سيتي"],
"forest":["Nottingham Forest","نوتنغهام فورست"],
"villa":["Aston Villa","أستون فيلا"],
"nice":["Nice","نيس"],
"gharafa":["Al-Gharafa","الغرافة"],
"fulham":["Fulham","فولهام"],
"noordwijk":["Noordwijk","نوردفيك"],
"lens":["Lens","لانس"],
"blsany":["Chmel Blšany","خميل بلشاني"],
"sparta":["Sparta Prague","سبارتا براغ"],
"rennes":["Rennes","رين"],
"blackburn":["Blackburn Rovers","بلاكبيرن روفرز"],
"marsonia":["Marsonia","مارسونيا"],
"nkzagreb":["NK Zagreb","إن كيه زغرب"],
"duhail":["Al-Duhail","الدحيل"],
"besiktas":["Beşiktaş","بشكتاش"],
"haarlem":["Haarlem","هارلم"],
"bournemouth":["Bournemouth","بورنموث"],
"leeds":["Leeds United","ليدز يونايتد"],
"qpr":["Queens Park Rangers","كوينز بارك رينجرز"],
"auxerre":["Auxerre","أوكسير"],
"martigues":["Martigues","مارتيغ"],
"montpellier":["Montpellier","مونبلييه"],
"nimes":["Nîmes","نيم"],
"botafogo":["Botafogo","بوتافوغو"],
"chennaiyin":["Chennaiyin","تشيناي"],
"swindon":["Swindon Town","سويندون تاون"],
"anderlecht":["Anderlecht","أندرلخت"],
"hannover":["Hannover 96","هانوفر"],
"utrecht":["Utrecht","أوتريخت"],
"kb":["KB","كي بي كوبنهاغن"],
"brondby":["Brøndby","بروندبي"],
"marsala":["Marsala","مارسالا"],
"monza":["Monza","مونزا"],
"bastia":["Bastia","باستيا"],
"panathinaikos":["Panathinaikos","باناثينايكوس"],
"bandung":["Persib Bandung","بيرسيب باندونغ"],
"sabail":["Sabail","ساباييل"],
"cskasofia":["CSKA Sofia","سسكا صوفيا"],
"paok":["PAOK","باوك"],
"kerala":["Kerala Blasters","كيرالا بلاسترز"],
"toulouse":["Toulouse","تولوز"],
"nantes":["Nantes","نانت"],
"perugia":["Perugia","بيروجيا"],
"rangers":["Rangers","رينجرز"],
"sion":["Sion","سيون"],
"liege":["Standard Liège","ستاندار لييج"],
"shandong":["Shandong Taishan","شاندونغ تايشان"],
"caen":["Caen","كاين"],
"aztecs":["Los Angeles Aztecs","لوس أنجلوس أزتكس"],
"diplomats":["Washington Diplomats","واشنطن ديبلوماتس"],
"levante":["Levante","ليفانتي"],
"nacional":["Nacional (Uruguay)","ناسيونال الأوروغواياني"],
"cerezo":["Cerezo Osaka","سيريزو أوساكا"],
"penarol":["Peñarol","بينارول"],
"mumbai":["Mumbai City","مومباي سيتي"],
"kitchee":["Kitchee","كيتشي"],
"grenoble":["Grenoble","غرونوبل"],
"istres":["Istres","إيستر"],
"tours":["Tours","تور"],
"rosario":["Rosario Central","روساريو سنترال"],
"benfica":["Benfica","بنفيكا"],
"danubio":["Danubio","دانوبيو"],
"palermo":["Palermo","باليرمو"],
"saojoao":["União São João","أونياو ساو جواو"],
"palmeiras":["Palmeiras","بالميراس"],
"huracan":["Huracán","هوراكان"],
"millonarios":["Millonarios","ميوناريوس"],
"celta":["Celta Vigo","سيلتا فيغو"],
"sunderland":["Sunderland","سندرلاند"],
"coventry":["Coventry City","كوفنتري سيتي"],
"ettifaq":["Al-Ettifaq","الاتفاق"],
"brentford":["Brentford","برينتفورد"],
"instituto":["Instituto","إنستيتوتو"],
"frankfurt":["Eintracht Frankfurt","آينتراخت فرانكفورت"],
"genoa":["Genoa","جنوى"],
"nordstern":["Nordstern Basel","نوردشتيرن بازل"],
"shabab":["Al-Shabab","الشباب السعودي"],
"hajduk":["Hajduk Split","هايدوك سبليت"],
"cornella":["Cornellà","كورنيا"],
"gimnastic":["Gimnàstic","خيمناستيك"],
"hertha":["Hertha Berlin","هرتا برلين"],
"lask":["LASK","لاسك لينز"],
"redstar":["Red Star Belgrade","النجم الأحمر بلغراد"],
"subotica":["Spartak Subotica","سبارتاك سوبوتيتسا"],
"spartak":["Spartak Moscow","سبارتاك موسكو"],
"ferreira":["Paços de Ferreira","باسوس دي فيريرا"],
"wolves":["Wolverhampton Wanderers","وولفرهامبتون"],
"maritimo":["Marítimo","ماريتيمو"],
"vasco":["Vasco da Gama","فاسكو دا غاما"],
"kickers":["Stuttgarter Kickers","شتوتغارتر كيكرز"],
"bluestar":["Orange County Blue Star","أورانج كاونتي بلو ستار"],
"saprissa":["Saprissa","سابريسا"],
"albacete":["Albacete","ألباسيتي"],
"pyunik":["Pyunik","بيونيك"],
"shakhtar":["Shakhtar Donetsk","شاختار دونيتسك"],
"roeselare":["Roeselare","روسيلاره"],
"brugge":["Club Brugge","كلوب بروج"],
"colocolo":["Colo-Colo","كولو كولو"],
"paranaense":["Athletico Paranaense","أتلتيكو باراناينسي"],
"vitoriabahia":["Vitória (Brazil)","فيتوريا البرازيلي"],
"fortaleza":["Fortaleza","فورتاليزا"],
"pafos":["Pafos","بافوس"],
"sheffieldutd":["Sheffield United","شيفيلد يونايتد"],
"hull":["Hull City","هال سيتي"],
"wigan":["Wigan Athletic","ويغان أتلتيك"],
"rsfutebol":["RS Futebol","آر إس فوتيبول"],
"juventude":["Juventude","جوفينتودي"],
"dynamomoscow":["Dynamo Moscow","دينامو موسكو"],
"girona":["Girona","جيرونا"],
"charleroi":["Charleroi","شارلروا"],
"wydad":["Wydad Casablanca","الوداد البيضاوي"],
"cardiff":["Cardiff City","كارديف سيتي"],
"figueirense":["Figueirense","فيغيرينسي"],
"hoffenheim":["Hoffenheim","هوفنهايم"],
"truiden":["Sint-Truiden","سينت ترويدن"],
"guadalajara":["Guadalajara","غوادالاخارا"],
"dallas":["Atlético Dallas","أتلتيكو دالاس"],
"getafe":["Getafe","خيتافي"],
"zenit":["Zenit Saint Petersburg","زينيت سانت بطرسبرغ"],
"kuban":["Kuban Krasnodar","كوبان كراسنودار"],
"kairat":["Kairat","كايرات"],
"kyoto":["Kyoto Purple Sanga","كيوتو سانغا"],
"novara":["Novara","نوفارا"],
"udinese":["Udinese","أودينيزي"],
"mantova":["Mantova","مانتوفا"],
"betis":["Real Betis","ريال بيتيس"],
"nurnberg":["Nürnberg","نورنبرغ"],
"midtjylland":["Midtjylland","ميتييلاند"],
"esbjerg":["Esbjerg","إيسبيرغ"],
"osasuna":["Osasuna","أوساسونا"],
"elnacional":["El Nacional","إل ناسيونال"],
"recreativo":["Recreativo","ريكرياتيفو هويلفا"],
"quito":["LDU Quito","ليغا دي كيتو"],
"boyaca":["Lanceros Boyacá","لانسيروس بوياكا"],
"rayo":["Rayo Vallecano","رايو فاييكانو"],
"stromsgodset":["Strømsgodset","سترومسغودست"],
"vitesse":["Vitesse","فيتيس آرنهم"],
"halmstad":["Halmstad","هالمستاد"],
"seattle":["Seattle Sounders","سياتل ساوندرز"],
"shimizu":["Shimizu S-Pulse","شيميزو إس بولس"],
"piacenza":["Piacenza","بياتشنزا"],
"albinoleffe":["AlbinoLeffe","ألبينوليفي"],
"verona":["Hellas Verona","هيلاس فيرونا"],
"atalanta":["Atalanta","أتالانتا"],
"shrewsbury":["Shrewsbury Town","شروزبري تاون"],
"tranmere":["Tranmere Rovers","ترانمير روفرز"],
"blackpool":["Blackpool","بلاكبول"],
"torino":["Torino","تورينو"],
"burnley":["Burnley","بيرنلي"],
"oviedo":["Real Oviedo","ريال أوفييدو"],
"gladsaxe":["Gladsaxe-Hero","غلادساكسه هيرو"],
"hvidovre":["Hvidovre","فيدوفره"],
"reading":["Reading","ريدينغ"],
"northampton":["Northampton Town","نورثامبتون تاون"],
"rosenborg":["Rosenborg","روزنبورغ"],
"copenhagen":["Copenhagen","كوبنهاغن"],
"srem":["Srem","سريم"],
"ofk":["OFK Beograd","أو إف كيه بلغراد"],
"lokomotiv":["Lokomotiv Moscow","لوكوموتيف موسكو"],
"westbrom":["West Bromwich Albion","وست بروميتش ألبيون"],
"leipzig":["RB Leipzig","لايبزيغ"],
"earthquakes":["San Jose Earthquakes","سان خوسيه إيرثكويكس"],
"velez":["Vélez Sarsfield","فيليز سارسفيلد"],
"antwerp":["Royal Antwerp","رويال أنتويرب"],
"waalwijk":["RKC Waalwijk","فالفيك"],
"defensa":["Defensa y Justicia","ديفينسا إي خوستيسيا"],
"barnsley":["Barnsley","بارنسلي"],
"barranquilla":["Barranquilla","بارانكويلا"],
"junior":["Atlético Junior","أتلتيكو جونيور"],
"guimaraes":["Vitória Guimarães","فيتوريا غيماريش"],
"excelsiorre":["AS Excelsior (Réunion)","إكسلسيور (ريونيون)"],
"bilbao":["Athletic Bilbao","أتلتيك بلباو"],
"aik":["AIK","أيك سولنا"],
"willem":["Willem II","فيليم الثاني"],
"twente":["Twente","تفينتي"],
"aek":["AEK Athens","أيك أثينا"],
"salamanca":["Salamanca","سالامانكا"],
"americamg":["América Mineiro","أمريكا مينيرو"],
"watford":["Watford","واتفورد"],
"bolton":["Bolton Wanderers","بولتون واندررز"],
"perth":["Perth Glory","بيرث غلوري"],
"brighton":["Brighton","برايتون"],
"rioave":["Rio Ave","ريو آفي"],
"america":["Club América","أمريكا المكسيكي"],
"bristolcity":["Bristol City","بريستول سيتي"],
"valladolid":["Valladolid","بلد الوليد"],
"cremonese":["Cremonese","كريمونيزي"],
"bari":["Bari","باري"],
"sochaux":["Sochaux","سوشو"],
"troyes":["Troyes","تروا"],
"deportivo":["Deportivo La Coruña","ديبورتيفو لاكورونيا"],
"partizan":["Partizan","بارتيزان"],
"cagliari":["Cagliari","كالياري"],
"racing":["Racing Club","راسينغ الأرجنتيني"],
"chievo":["Chievo","كييفو فيرونا"],
"empoli":["Empoli","إمبولي"],
"charlton":["Charlton Athletic","تشارلتون أثلتيك"],
"liefering":["Liefering","ليفيرينغ"],
"rayyan":["Al-Rayyan","الريان"],
"uerdingen":["Bayer Uerdingen","باير أوردينغن"],
"clausenengen":["Clausenengen","كلاوسنينغن"],
"cobh":["Cobh Ramblers","كوف رامبلرز"],
"wanderers":["Western Sydney Wanderers","وسترن سيدني واندررز"],
"melbournevictory":["Melbourne Victory","ملبورن فيكتوري"],
"melbourneheart":["Melbourne Heart","ملبورن هارت"],
"spartarotterdam":["Sparta Rotterdam","سبارتا روتردام"],
"toronto":["Toronto FC","تورونتو"],
"notts":["Notts County","نوتس كاونتي"],
"koln":["Köln","كولن"],
"zabrze":["Górnik Zabrze","غورنيك زابجه"],
"kashima":["Kashima Antlers","كاشيما أنتلرز"],
"sambonifacese":["Sambonifacese","سامبونيفاتشيزي"],
"nagoya":["Nagoya Grampus","ناغويا غرامبوس"],
"pisa":["Pisa","بيزا"],
"revolution":["New England Revolution","نيو إنغلاند ريفولوشن"],
"hebei":["Hebei China Fortune","هيبي تشاينا فورتشن"],
"estudiantes":["Estudiantes","إستوديانتيس"],
"jets":["Newcastle Jets","نيوكاسل جتس"],
"teleoptik":["Teleoptik","تيليوبتيك"],
"eagles":["Go Ahead Eagles","غو أهيد إيغلز"],
"pachuca":["Pachuca","باتشوكا"],
"sandiego":["San Diego FC","سان دييغو"],
"ahlen":["Rot Weiss Ahlen","روت فايس آلن"],
"elche":["Elche","إلتشي"],
"ponferradina":["Ponferradina","بونفيرادينا"],
"nordlingen":["1861 Nördlingen","نوردلينغن"],
"strikers":["Fort Lauderdale Strikers","فورت لودرديل سترايكرز"],
"dijon":["Dijon","ديجون"],
"southport":["Southport","ساوثبورت"],
"fafe":["Fafe","فافي"],
"ribeirao":["Ribeirão","ريبيراو"],
"estudiantesba":["Estudiantes (Buenos Aires)","إستوديانتيس بوينس آيرس"],
"sanlorenzo":["San Lorenzo","سان لورينزو"],
"charlotte":["Charlotte FC","تشارلوت"],
"almeria":["Almería","ألميريا"],
"hiroshima":["Sanfrecce Hiroshima","سانفريتشي هيروشيما"],
"clermont":["Clermont","كليرمون"],
"granada":["Granada","غرناطة"],
"karagumruk":["Fatih Karagümrük","فاتح كاراغومروك"],
"amanat":["Amanat Baghdad","أمانة بغداد"],
"arles":["Arles","آرل"],
"jazira":["Al Jazira","الجزيرة الإماراتي"],
"levadiakos":["Levadiakos","ليفادياكوس"],
"stadetunisien":["Stade Tunisien","الملعب التونسي"],
"esperance":["Espérance de Tunis","الترجي التونسي"],
"eupen":["Eupen","أوبين"],
"husseindey":["NA Hussein Dey","نصر حسين داي"],
"racingparis":["Racing Paris","راسينغ باريس"],
"neunkirchen":["Borussia Neunkirchen","بوروسيا نوينكيرشن"],
"iwuanyanwu":["Iwuanyanwu Nationale","إيوانيانو ناشونال"],
"portsmouth":["Portsmouth","بورتسموث"],
"cherbourg":["Cherbourg","شيربورغ"],
"reims":["Reims","ريمس"],
"neom":["Neom","نيوم"],
"strasbourg":["Strasbourg","ستراسبورغ"],
"goa":["FC Goa","غوا"],
"servette":["Servette","سيرفيت"],
"benevento":["Benevento","بينيفينتو"],
"diriyah":["Al-Diriyah","الدرعية"],
"audax":["Audax","أوداكس البرازيلي"],
"delvalle":["Independiente del Valle","إنديبندينتي ديل فالي"],
"beerschot":["Beerschot","بيرسخوت"],
"furth":["Greuther Fürth","غرويتر فورت"],
"degla":["Wadi Degla","وادي دجلة"],
"stpauli":["St. Pauli","سانت باولي"],
"vejle":["Vejle","فايله"],
"laval":["Laval","لافال"],
"amiens":["Amiens","أميان"],
"medellin":["Independiente Medellín","إنديبندينتي ميديلين"],
"lecce":["Lecce","ليتشي"],
"castellon":["Castellón","كاستيون"],
"middlesbrough":["Middlesbrough","ميدلزبره"],
"santaana":["Santa Ana","سانتا آنا"],
"osijek":["Osijek","أوسييك"],
"munich1860":["1860 Munich","ميونخ 1860"],
"buducnost":["Budućnost","بودوتشنوست"],
"chiasso":["Chiasso","كياسو"],
"cesena":["Cesena","تشيزينا"],
"bellmare":["Bellmare Hiratsuka","بيلماري هيراتسوكا"],
"marinos":["Yokohama F. Marinos","يوكوهاما مارينوس"],
"iwata":["Júbilo Iwata","جوبيلو إيواتا"],
"yokohamafc":["Yokohama FC","يوكوهاما إف سي"],
"mannheim":["Waldhof Mannheim","فالدهوف مانهايم"],
"offenbach":["Kickers Offenbach","كيكرز أوفنباخ"],
"ascoli":["Ascoli","أسكولي"],
"ahlidoha":["Al Ahli (Qatar)","الأهلي القطري"],
"mainz":["Mainz 05","ماينز"],
"constanta":["FC Constanța","كونستانتسا"],
"sportul":["Sportul Studențesc","سبورتول ستودينتسك"],
"steaua":["Steaua București","ستيوا بوخارست"],
"dorados":["Dorados","دورادوس"],
"avispa":["Avispa Fukuoka","أفيسبا فوكوكا"],
"dukla":["Dukla Prague","دوكلا براغ"],
"atlas":["Atlas","أطلس المكسيكي"],
"leon":["León","ليون المكسيكي"],
"tbilisi":["Dinamo Tbilisi","دينامو تبليسي"],
"rustavi":["Rustavi","روستافي"],
"rubin":["Rubin Kazan","روبين كازان"],
"batumi":["Dinamo Batumi","دينامو باتومي"],
"stocksbridge":["Stocksbridge Park Steels","ستوكسبريدج بارك ستيلز"],
"halifax":["Halifax Town","هاليفاكس تاون"],
"fleetwood":["Fleetwood Town","فليتوود تاون"],
"oxford":["Oxford United","أكسفورد يونايتد"],
"wednesday":["Sheffield Wednesday","شيفيلد وينزداي"],
"rotherham":["Rotherham United","روثرهام يونايتد"],
"lyn":["Lyn","لين أوسلو"],
"tianjin":["Tianjin TEDA","تيانجين تيدا"],
"kuwait":["Kuwait SC","الكويت الكويتي"],
"kayseri":["Kayserispor","قيصري سبور"],
"olimpia":["Olimpia (Paraguay)","أوليمبيا الباراغواياني"],
"semassi":["Semassi","سيماسي"],
"hebros":["Hebros","هيبروس"],
"kashiwa":["Kashiwa Reysol","كاشيوا ريسول"],
"zeljeznicar":["Željezničar","جيليزنيتشار"],
"teplice":["Teplice","تبليتسه"],
"usti":["Ústí nad Labem","أوستي ناد لابم"],
"venezia":["Venezia","فينيزيا"],
"adana":["Adana Demirspor","أضنة دمير سبور"],
"amadora":["Estrela da Amadora","إستريلا أمادورا"],
"aktobe":["Aktobe","أكتوبي"],
"cobreloa":["Cobreloa","كوبريلوا"],
"atk":["ATK","أتلتيكو كولكاتا"],
"dulwich":["Dulwich Hamlet","دولويتش هاملت"],
"hassleholm":["IFK Hässleholm","هاسلهولم"],
"kawasaki":["Kawasaki Frontale","كاواساكي فرونتال"],
"sapporo":["Consadole Sapporo","كونسادول سابورو"],
"verdy":["Tokyo Verdy","طوكيو فيردي"],
"doncaster":["Doncaster Rovers","دونكاستر روفرز"],
"sabah":["Sabah","صباح الماليزي"],
"bromma":["Brommapojkarna","بروما بويكارنا"],
"sharjah":["Sharjah","الشارقة"],
"cskamoscow":["CSKA Moscow","سيسكا موسكو"],
"nuorese":["Nuorese","نوريزي"],
"torres":["Torres","توريس الإيطالي"],
"platense":["Platense","بلاتينسي"],
"hercules":["Hércules","هيركوليس"],
"baniyas":["Baniyas","بني ياس"],
"pune":["Pune City","بوني سيتي"],
"resita":["CSM Reșița","ريشيتسا"],
"craiova":["Universitatea Craiova","أونيفرسيتاتيا كرايوفا"]} };
})());
