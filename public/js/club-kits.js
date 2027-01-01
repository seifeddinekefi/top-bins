/* CLUB COLOURS for Career Path and Daily Career: a plain shield, never a real badge.
   Name: pattern and two colours, drawn by kit-art.js like the El Último cards.
   A club that is not here gets a neutral green shield. */
(function(){
'use strict';
const KITS = {};
`
Real Madrid|trim fff c9a227
Barcelona|stripes 004d98 a50044
Manchester United|chief da291c 141414
Liverpool|trim c8102e f6eb61
Chelsea|trim 034694 fff
Arsenal|sides ef0107 fff
Manchester City|chief 6cabdd 1c2c5b
Bayern Munich|base dc052d 0066b2
Juventus|stripes f5f5f5 111
Paris Saint-Germain|band 0b2a5b da291c
Inter Milan|stripes 0068a8 111
AC Milan|stripes d8101f 111
Atlético Madrid|stripes cb3524 fff
Borussia Dortmund|chief fde100 111
Napoli|trim 12a0d7 fff
Roma|halves 8e1f2f f0bc42
Marseille|base fff 2faee0
Ajax|band fff d2122e
Porto|stripes fff 0a4fa3
Monaco|halves e51b22 fff
Fiorentina|trim 50308f fff
Boca Juniors|band 0a3a82 f7c600
West Ham United|sides 7a263a 8fc7ee
Tottenham Hotspur|base fff 132257
Feyenoord|halves d5001c fff
Sevilla|trim fff d00027
PSV Eindhoven|stripes e2001a fff
Groningen|sides 00873c fff
Southampton|stripes d71920 fff
Werder Bremen|trim 1d9053 fff
Everton|trim 003399 fff
Bayer Leverkusen|halves e32221 111
Parma|halves ffd200 1b4094
Genk|trim 0055a4 fff
Hamburg|base fff 0a4c9a
Fluminense|stripes 8a1538 00613c
Olympiacos|stripes d8000f fff
Stuttgart|band fff e32219
Real Zaragoza|base fff 1b3f94
LA Galaxy|trim fff 00245d
São Paulo|band fff e2001a
Metz|trim 7b1e3a fff
Al-Hilal|trim 0a4fa3 fff
Vissel Kobe|trim 8a1538 fff
Brescia|chief 0a4c9a fff
New York City FC|trim 6cace4 041e42
Wolfsburg|trim 65b32e fff
Sporting CP|stripes 008057 fff
Galatasaray|halves fdb912 a32638
Sampdoria|band 1b5497 fff
Lazio|trim 87d8f7 fff
Fenerbahçe|stripes 163962 ffed00
Anderlecht|trim 54278f fff
Derby County|base fff 111
Los Angeles FC|trim 111 c39e6d
Newell’s Old Boys|halves d5001c 111
Cannes|trim d5001c fff
Bordeaux|chief 001b50 fff
Dinamo Zagreb|trim 0a4fa3 fff
Birmingham City|trim 0a4fa3 fff
Como|trim 1c4c9c fff
Inter Miami|trim f7b5cd 231f20
Al-Nassr|halves f9d616 1c3f94
Corinthians|base fff 111
Red Bull Salzburg|base fff d2003c
Chicago Fire|band c8102e 0a1f44
Lyon|sides fff 1b3f94
Santos|stripes fff 111
Leicester City|trim 003090 fdbe11
Shanghai Shenhua|trim 0050a0 fff
Montreal Impact|stripes 0a4fa3 111
Antalyaspor|stripes d5001c fff
River Plate|band fff d5001c
Kaiserslautern|trim c8102e fff
Schalke 04|trim 004d9d fff
Salernitana|trim 7a1c30 fff
Dynamo Kyiv|trim fff 0a4fa3
Newcastle United|stripes fff 111
Nice|stripes d5001c 111
Fulham|sides fff 111
Leeds United|trim fff ffcd00
Internacional|trim d5001c fff
Monterrey|stripes fff 0a2a5e
Celtic|stripes fff 018749
Crystal Palace|stripes 1b458f c4122e
Bahia|stripes 0a4fa3 d5001c
Pumas UNAM|trim 0a2342 c5a35d
Livorno|trim 8a1538 fff
Talleres|stripes 0a2a5e fff
Banfield|stripes fff 00843d
Vitória Setúbal|stripes 00843d fff
Shanghai SIPG|trim d5001c fff
Argentinos Juniors|trim d5001c fff
Reggina|trim 7a1c30 fff
Swansea City|trim fff 111
Orlando City|trim 633492 fde192
Villarreal|trim ffe600 0a4fa3
Beveren|halves ffde00 0a4fa3
Grêmio|stripes 0d80bf 111
Flamengo|checks c52613 111
Atlético Mineiro|stripes 111 fff
Borussia Mönchengladbach|sides fff 009a44
Cruzeiro|trim 0a4fa3 fff
Molde|trim 0a4fa3 fff
Basel|halves d5001c 0a4fa3
Trabzonspor|stripes 7a1c30 59b7e8
Lech Poznań|trim 0a4fa3 fff
Al-Ittihad|stripes ffd400 111
Leyton Orient|trim d5001c fff
Millwall|trim 0a2a5e fff
Norwich City|trim fff200 00a650
Le Mans|halves d5001c ffd400
Guingamp|trim d5001c 111
Leganés|stripes fff 0a4fa3
Espanyol|stripes 007fc8 fff
Mallorca|trim d5001c 111
Anzhi|trim ffd400 00843d
Konyaspor|trim 00843d fff
Malmö|trim 87c3ea fff
New York Red Bulls|base fff d2003c
D.C. United|trim 111 d5001c
Le Havre|halves 7fb8e6 0a2a5e
Al-Ahli|trim 00843d fff
Heerenveen|stripes 0a4fa3 fff
Málaga|stripes 5aa9e6 fff
Preston North End|base fff 0a2a5e
İstanbul Başakşehir|halves f26522 0a2a5e
Nancy|trim fff d5001c
Saint-Étienne|trim 00843d fff
Lille|trim d5001c 0a2a5e
Brest|trim d5001c fff
Vicenza|stripes d5001c fff
Bologna|stripes 1a2f63 a21c26
Independiente|trim d5001c fff
Real Sociedad|stripes fff 0067b1
Eibar|stripes 0a3a82 a50044
Sporting Gijón|stripes d5001c fff
Valencia|trim fff 111
Melbourne City|trim 6cabdd fff
Padova|trim fff d5001c
Sydney FC|trim 6cabdd 0a2a5e
Al Sadd|trim fff 111
Stoke City|stripes d5001c fff
Nottingham Forest|trim d5001c fff
Aston Villa|sides 670e36 95bfe5
Lens|stripes d5001c ffd400
Sparta Prague|trim 7a1c30 fff
Rennes|sides d5001c 111
Blackburn Rovers|halves 0a4fa3 fff
Beşiktaş|stripes fff 111
Bournemouth|stripes d5001c 111
Queens Park Rangers|stripes fff 1d5ba4
Auxerre|base fff 0a4fa3
Montpellier|trim 0a2a5e f26522
Nîmes|trim d5001c fff
Botafogo|stripes 111 fff
Swindon Town|trim d5001c fff
Hannover 96|trim d5001c 111
Utrecht|halves fff d5001c
Brøndby|trim ffe100 0a4fa3
Monza|band d5001c fff
Bastia|trim 0a4fa3 fff
Panathinaikos|trim 00843d fff
CSKA Sofia|trim d5001c fff
PAOK|stripes 111 fff
Kerala Blasters|trim ffe100 0a4fa3
Chennaiyin|trim 0a4fa3 fff
Persib Bandung|trim 0a4fa3 fff
Toulouse|trim 5b2d82 fff
Nantes|stripes ffe100 00843d
Perugia|trim d5001c fff
Rangers|trim 1b458f fff
Sion|halves fff d5001c
Standard Liège|trim d5001c fff
Shandong Taishan|trim f26522 fff
Adana Demirspor|stripes 0a2a5e 6cabdd
AEK Athens|trim ffe100 111
Al Ahli (Qatar)|trim 00843d fff
AIK|trim 111 ffe100
Albacete|trim fff 111
Almería|stripes d5001c fff
Club América|trim ffe667 0a2a5e
América Mineiro|stripes 00843d 111
Amiens|trim fff 111
Royal Antwerp|trim d5001c fff
Ascoli|stripes fff 111
Atalanta|stripes 1d5ba4 111
ATK|stripes d5001c fff
Atlas|halves d5001c 111
Bari|trim fff d5001c
Barnsley|trim d5001c fff
Beerschot|trim 5b2d82 fff
Benevento|stripes ffe100 d5001c
Benfica|trim e2001a fff
Real Betis|stripes 00843d fff
Athletic Bilbao|stripes d5001c fff
Blackpool|trim f26522 fff
Bolton Wanderers|trim fff 0a2a5e
Brentford|stripes d5001c fff
Brighton|stripes 0057b8 fff
Bristol City|trim d5001c fff
Club Brugge|stripes 0a4fa3 111
Budućnost|trim 0a4fa3 fff
Burnley|sides 6c1d45 99d6ea
Caen|halves 0a4fa3 d5001c
Cagliari|halves a50044 0a2a5e
Cardiff City|trim 0a4fa3 fff
Castellón|stripes fff 111
Celta Vigo|trim 8ac3ee d5001c
Cerezo Osaka|trim e5007e 0a2a5e
Cesena|trim fff 111
Charleroi|stripes 111 fff
Charlotte FC|trim 1a85c8 111
Charlton Athletic|trim d5001c fff
Chievo|trim ffe100 0a4fa3
Clermont|trim b5121b 0a2a5e
Cobreloa|trim f26522 fff
Colo-Colo|trim fff 111
Copenhagen|trim fff 0a4fa3
Coventry City|trim 6cabdd fff
Cremonese|stripes b5121b 9a9a9a
CSKA Moscow|halves d5001c 0a2a5e
Danubio|band fff 111
Defensa y Justicia|trim ffe100 00843d
Deportivo La Coruña|stripes 0a4fa3 fff
Dijon|trim d5001c fff
Dukla Prague|trim ffe100 b5121b
Dynamo Moscow|trim 0a4fa3 fff
Go Ahead Eagles|stripes d5001c ffe100
San Jose Earthquakes|trim 0a4fa3 111
Elche|chief fff 00843d
Empoli|trim 0a4fa3 fff
Esbjerg|stripes 0a4fa3 fff
Espérance de Tunis|stripes ffe100 d5001c
Estudiantes|stripes d5001c fff
Al-Ettifaq|trim 00843d d5001c
Figueirense|stripes 111 fff
Fortaleza|stripes 0a4fa3 d5001c
Eintracht Frankfurt|stripes 111 d5001c
Greuther Fürth|stripes fff 00843d
Genoa|halves b5121b 0a2a5e
Getafe|trim 0057b8 fff
Girona|stripes d5001c fff
Granada|stripes b5121b fff
Guadalajara|stripes d5001c fff
Vitória Guimarães|trim fff 111
Hajduk Split|trim fff 0a4fa3
Hércules|stripes 0a4fa3 fff
Hertha Berlin|stripes 0a4fa3 fff
Hoffenheim|trim 1c63b7 fff
Hull City|stripes f5a12d 111
Huracán|trim fff d5001c
Instituto|stripes d5001c fff
Júbilo Iwata|trim 6cabdd fff
Al Jazira|halves 111 d5001c
Atlético Junior|stripes d5001c fff
Juventude|stripes 00843d fff
Fatih Karagümrük|trim d5001c 111
Kashima Antlers|trim b5121b 0a2a5e
Kashiwa Reysol|trim ffe100 111
Kawasaki Frontale|trim 1a9ad7 111
Kayserispor|halves ffe100 d5001c
Köln|base fff d5001c
Kuban Krasnodar|trim ffe100 00843d
Kyoto Purple Sanga|trim 5b2d82 fff
Lecce|stripes ffe100 d5001c
RB Leipzig|trim fff d5001c
León|trim 00843d fff
Levante|stripes 0a4fa3 a50044
Lokomotiv Moscow|halves d5001c 00843d
Mainz 05|trim d5001c fff
Waldhof Mannheim|trim 0a4fa3 111
Yokohama F. Marinos|trim 0a4fa3 d5001c
Marítimo|stripes 00843d d5001c
Independiente Medellín|trim d5001c 0a2a5e
Melbourne Heart|stripes d5001c fff
Melbourne Victory|trim 0a2a5e fff
Middlesbrough|chief d5001c fff
Midtjylland|trim 111 d5001c
Millonarios|trim 0a4fa3 fff
Mumbai City|trim 6cabdd fff
1860 Munich|trim 6cabdd fff
Nacional (Uruguay)|trim fff 0a4fa3
Nagoya Grampus|trim d5001c f5a12d
Notts County|stripes 111 fff
Nürnberg|trim 8a0f2a fff
Kickers Offenbach|trim d5001c fff
Osasuna|trim d5001c 0a2a5e
Real Oviedo|trim 0a4fa3 fff
Oxford United|trim ffe100 0a2a5e
Pachuca|stripes 0a4fa3 fff
Palermo|trim f4a6c6 111
Palmeiras|trim 00703c fff
Athletico Paranaense|stripes d5001c 111
Partizan|stripes 111 fff
Peñarol|stripes ffe100 111
Piacenza|trim d5001c fff
Pisa|stripes 0a2a5e 111
Portsmouth|trim 0a4fa3 fff
Racing Club|stripes 8ac3ee fff
Rayo Vallecano|band fff d5001c
Al-Rayyan|stripes d5001c 111
Reading|stripes 0a4fa3 fff
Recreativo|stripes 0a4fa3 fff
Red Star Belgrade|stripes d5001c fff
Reims|sides d5001c fff
New England Revolution|trim 0a2a5e d5001c
Rio Ave|stripes 00843d fff
Rosario Central|stripes 0a2a5e ffe100
Rosenborg|trim fff 111
Rubin Kazan|trim 8a0f2a 00843d
San Lorenzo|stripes 0a2a5e d5001c
Consadole Sapporo|stripes d5001c 111
Saprissa|trim 5b1a3a fff
Seattle Sounders|trim 5d9732 0a4fa3
Servette|trim 8a0f2a fff
Al-Shabab|stripes fff 111
Shakhtar Donetsk|stripes f26522 111
Sharjah|trim fff d5001c
Sheffield United|stripes d5001c fff
Shimizu S-Pulse|trim f5a12d 0a4fa3
Sochaux|trim ffe100 0a2a5e
Spartak Moscow|chief d5001c fff
Sparta Rotterdam|stripes d5001c fff
Stade Tunisien|stripes d5001c 00843d
Steaua București|halves d5001c 0a4fa3
St. Pauli|trim 5b3a1e fff
Strasbourg|trim 0095da fff
Sunderland|stripes d5001c fff
Dinamo Tbilisi|trim 0a4fa3 fff
Torino|trim 7a1c30 fff
Toronto FC|trim b5121b 9a9a9a
Troyes|trim 0a4fa3 fff
Sint-Truiden|trim ffe100 0a4fa3
Twente|trim d5001c fff
Udinese|stripes fff 111
Bayer Uerdingen|halves 0a4fa3 d5001c
Valladolid|stripes 5b2d82 fff
Vasco da Gama|band 111 fff
Vejle|trim d5001c fff
Vélez Sarsfield|trim fff 0a4fa3
Venezia|trim 111 f26522
Tokyo Verdy|trim 00843d fff
Hellas Verona|trim 0a2a5e ffe100
Vitesse|stripes ffe100 111
Vitória (Brazil)|halves d5001c 111
Western Sydney Wanderers|stripes d5001c 111
Watford|trim fbee23 111
Sheffield Wednesday|stripes 0a4fa3 fff
West Bromwich Albion|stripes 0a2a5e fff
Wigan Athletic|stripes 1d59af fff
Wolverhampton Wanderers|trim fdb913 231f20
Wydad Casablanca|trim d5001c fff
Željezničar|trim 0a4fa3 fff
Zenit Saint Petersburg|trim 0095da fff
`.trim().split('\n').forEach(row => { const [name, kit] = row.split('|'); KITS[name] = kit.split(' '); });

/* name: the club's English name, whatever the language on screen. No name: the shield of a club still hidden. */
const kitOf = name => KITS[name] ? [KITS[name][0], '#' + KITS[name][1], '#' + KITS[name][2]] : null;
const shield = name => name ? window.TB_ART.club(kitOf(name), name) : window.TB_ART.hidden();
/* The kit for a shirt, with a lettering colour that can be read on it. */
const isLight = hex => { const h = hex.length === 4 ? hex.replace(/[^#]/g, '$&$&') : hex, n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };
const shirtKit = name => { const k = kitOf(name); return k && [k[0], k[1], k[2], isLight(k[0] === 'band' ? k[2] : k[1]) ? '#111111' : '#ffffff']; };
window.TB_CLUBS = { shield, kitOf, has: name => name in KITS, shirtKit };
})();
