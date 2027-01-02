# ⚽ RAKCHA KOURAA — Football Party Games (v2)

A bilingual (English / العربية) football party game site with five party games and two daily ones. In Arabic the site is called ركشة كورة. It used to be called Top Bins, and the old address, top-bins.onrender.com, still works.

**Play it: https://rakchakoura.tech/**

| Game | Local (pass one device) | Online (everyone on their own phone) |
|---|---|---|
| **🌟 Daily Star** and **🧭 Daily Career** — a new footballer to find every day. | ✅ 1 player | — |
| **⭐ Mystery Star** — 1 v 1 "guess my secret footballer" duel. | ✅ 2 players | ✅ 2–8 players, room + QR code |
| **🃏 El Último** — every card must connect to the last one. | — | ✅ 2–8 players, room + QR code |
| **🕵️ Football Impostor** — one player doesn't know the secret footballer. | — | ✅ 3–8 players, room + QR code |
| **🧭 Career Path** — name the footballer from his clubs. | — | ✅ 1–8 players (alone against computers), room + QR code |
| **🔨 Mercato** — bid for footballers, then your teams play a cup. | — | ✅ 1–8 players, computers fill up to 4 teams |
| **🎯 Numbers Quiz** — numeric football quiz with nearest-guess scoring. | ✅ 1–8 players | ✅ 1–8 players (alone against computers), room + QR code |

No build step, no framework: a zero-dependency browser client (plain HTML/CSS/JS) served by a small Node server (`ws` for realtime rooms, `qrcode` for lobby QR codes).

---

## Quick start

Needs **Node 18+** (developed on Node 24).

```bat
cd /d E:\footballgame
npm install
npm start
```

or, if Node isn't on your PATH:

```bat
set "PATH=E:\node;%PATH%" && E:\node\node.exe server.js
```

Then open **http://localhost:3000** on this computer.

The console prints both addresses:

```
  On this computer :  http://localhost:3000
  On phones (Wi-Fi):  http://192.168.0.102:3000
```

### Playing with phones (same Wi-Fi)

1. On the computer, open the site, pick **Mystery Star → Play online** (or **Numbers Quiz → Play online**), enter your name and **create a room**.
2. The lobby shows a **4-character room code**, a **QR code** and a **join link** (`http://<LAN-IP>:3000/?code=CODE`).
3. Players scan the QR with their phone camera (or type the code at the site's home page **Join a room** box, or open the link — the code is pre-filled).
4. The host presses **Start** once everyone is in the lobby.

Notes:
- When you run it on your own computer, phones must be on the **same Wi-Fi / LAN**. To play from different homes, put it online (see **Putting it online**).
- If the printed LAN IP is wrong (multiple network adapters, VPN, etc.) start the server with an override:
  ```bat
  set HOST_IP=192.168.1.50
  set PORT=3000
  npm start
  ```
- If phones can't connect, allow Node through Windows Firewall (private networks) for the port shown (default `3000`).
- `PORT` changes the HTTP/WebSocket port; `HOST_IP` only changes the address written into the QR/link when you opened the site as `localhost`. `PUBLIC_URL` forces the address used in every invite.

### One room for the whole night

A room holds up to 8 players. After each match the host taps "Play again" for the same game, or goes back to the room to switch between the games; nobody needs a new code. Each match won adds a 🏆 to the room's scoreboard, and the scoreboard follows each phone into every new room that night. It starts again after 12 hours without playing.

Browsers can't read a phone's MAC address, so each browser makes a random id the first time and sends it when it creates or joins a room (`lib/night.js`). Other players never see it. The phone keeps a copy of its own total in case the server restarts. Private windows, another browser or clearing the site's data count as a new phone. The same id lets a phone that restarted get its seat back by typing the room code.

### Arriving during a match

Someone who joins while a match is running waits for the next one (`room.waiting` in `server.js`). They watch the El Último table without seeing anyone's cards, or see who is playing in the other games. They get a seat when the host starts the next match, taking a computer's place if the table is full.

### Tournament night

In the room settings the host picks a single match or a tournament of 3, 5 or 7. Each match gives 5 points for first place, 3 for second, 2 for third and 1 for everyone else who finished (`POINTS` in `lib/cup.js`). Last place gets 0, and so does everyone who shares it, so in games with one winner and no other places only the winner scores. Equal places get equal points, and leaving a match scores nothing. The 🏆 button at the top of every match opens the table at any time. The game can change between matches. The most points after the last match wins; more matches won breaks a tie.

### This week's winners

The home page lists who won the most online matches since Monday, midnight UTC (`lib/weekly.js`, `public/js/week.js`). Tournaments won break a tie. A match counts when at least two phones played it and it lasted 30 seconds or more, so leaving at once can't be used to collect wins. An open home page asks for the table again every 30 seconds and whenever someone comes back to it. A page that is older than the site opens the newest version by itself on the home page (`keepNewest` in `public/js/app.js`), so an update also reaches phones that keep the page open for days.

The free host wipes the server's memory at every restart, so each visitor's phone keeps a signed copy of the board and hands it back on its next visit. An update also copies the board from the server it replaces. `WEEK_KEY` signs the copies: Render makes it from `render.yaml`. Without it the board is lost at each restart (`"lasting": false` in `/week.json`). Wins can still be lost if the server restarts before any phone saved them.

`lib/weekly-names.js` holds wins to add by hand, and names to hide.

### Reactions, sharing and stats

- **Reactions:** 😂 🔥 😡 👏 😱 😭 pop up from the player's seat, at most one every 0.7 seconds. The list is in both `server.js` and `public/js/online.js`.
- **Share the result:** `public/js/share.js` draws the podium as a picture and opens the phone's share menu, or saves the picture.
- **My stats:** wins, streaks and badges (`public/js/stats.js`), saved only on the phone. Matches against only computers are counted separately.

### What's new

A note tells players about the latest updates. It opens by itself once on each phone after an update, and from "What's new" on the home page. It also asks for ideas, which arrive like problem reports.
**When something new is added or a game changes, add it at the top of `public/js/news-data.js`**, in English and Arabic, and say exactly what was added. Bug fixes don't go there. A new `id` opens the note once more for everyone; adding to the newest entry without changing its `id` doesn't.

### Visitor counter

`public/js/counter.js` sends visits, games opened and matches started or finished to [GoatCounter](https://goatcounter.com/). Set `CODE` there to the account's code; while it is empty, nothing is sent. `lib/pages/privacy-*.html` describe what is sent, so change them together. "Report a problem" (`public/js/report.js`) uses the same counter: each message appears on the owner's page as an event that starts with `report`.

### Removing players

The host sees a ✕ next to each player in the room, and a 👥 button during a match. The first tap asks, the second removes. In El Último and the Mystery Star group hunt, a player who does nothing for three turns in a row is removed automatically (`missedTurns` in `public/js/cards-data.js`). A removed player can come back with the room code after the match and keeps their trophies.

### Losing connection

If a phone locks, changes network or refreshes, it returns to its seat by itself. The seat is held for 60 seconds. In a duel, not returning in time is a forfeit. In the quiz, a question waits up to 15 seconds, then the match goes on, and the player can still come back later by typing the room code on the same device. Pressing **Leave** gives the seat up.

---

## Putting it online

GitHub stores the code and runs the tests (`.github/workflows/ci.yml`); [Render](https://render.com) runs the Node server (`render.yaml`). GitHub Pages can't be used because it only serves static files and the game needs a live server.

1. Push this folder to a GitHub repository, branch `main`.
2. In Render, choose **New → Blueprint** and pick the repository.
3. From then on, every push to `main` is tested, and deployed only if the tests pass and nobody is playing.

Good to know: the free plan sleeps after 15 minutes without traffic and takes about a minute to wake. Rooms live in memory, so a deploy or restart ends matches in progress.

**Updates wait for a quiet moment.** After the tests, `scripts/wait-quiet.js` asks the live site's `/busy` every 20 seconds how many rooms are in use, and lets the update through when nobody is playing, or after an hour. A room is in use while a match runs, or while two or more people are in it and did something in the last 5 minutes. For an urgent fix, write `[now]` in the commit message to skip the wait. A match that starts while Render installs the update can still be cut off.

### Slow connections

`lib/site.js` serves the site. Every file is compressed, versioned by its content and downloaded only once; the page arrives with its text and styles inside. After the first visit `public/sw.js` keeps a copy on the phone, so the site opens at once and the one-phone games work with no signal. While the free server wakes up, creating or joining a room keeps trying for 90 seconds. Restart the server after changing anything in `public/`.

`npm test` never touches the internet, and fonts are served from `public/fonts` (licences in `LICENSES.txt`).

---

### Search engines and privacy

With `PUBLIC_URL` set, the server answers `/robots.txt` and `/sitemap.xml` (`lib/site.js`). `/privacy` and `/ar/privacy` are `lib/pages/privacy-en.html` and `privacy-ar.html`: update them whenever the site starts keeping something new about players.

## Game 1 — ⭐ Mystery Star (main game)

During a match the hidden stars stand face to face (`public/js/face-off.js`): every answer becomes a clue under the shirt, and a known country or club gives the shirt its colours.

A 1 v 1 duel. Each player secretly picks any footballer they can think of (see [Any footballer](#any-footballer)); then you take turns trying to work out **your opponent's** secret star.

**Rules**
1. Both players pick a secret footballer (kept on their own phone online, or on a hidden hand-off screen locally).
2. Players alternate turns. On your turn you may **ask one question** chosen from the list — each question can be used **only once in the whole duel** (if you use it, your opponent can't).
3. The answer is computed automatically from the footballer's data (YES / NO) and shown to both players; used questions stay visible with their answer, and become locked for both.
4. After seeing the answer you either **make a guess** or **end your turn** (passing the turn to your rival). You can also guess before asking.
5. **Correct guess → you win immediately.** **Wrong guess → you lose immediately.** The game-over screen reveals both secret stars and the full question history.

**Online with 2 players:** the duel above. If a player leaves mid-duel, the other wins.

**Online with 3 to 8 players (group hunt):** the server hides one star and everyone hunts it. Players take turns (60 seconds each) to ask one question, and everybody sees the answers. A wrong guess knocks you out. The first correct guess wins, or the last player standing.

**Question categories (42 questions):** Position (4), Nationality (10), Honours (7), Leagues played in (7), Clubs played for (12), Era (2). Questions are facts about the footballers (e.g. "Has he won the World Cup?", "Has he scored in a World Cup final?"), each balanced to have at least 4 YES and 4 NO answers among the 64 checked footballers, and each of those has a unique answer fingerprint.

**Bilingual:** every footballer name, position, nation label and question exists in English and Arabic; the answer engine is shared by the browser and the server (`public/js/mystery-data.js`).

---

## Being found on Google

Each game has its own page with its rules and tips, in English (`/el-ultimo`) and Arabic (`/ar/el-ultimo`). The text is in `lib/guides.js` and the pictures in `public/guides`. Their Play button opens `/?play=el-ultimo`, which starts that game (`PLAY` in `public/js/app.js`). `/ar` is the Arabic home page. A game that changed its name keeps its old address in `was`, which sends people to the new one (`/link-up` to `/el-ultimo`). All of them are in `/sitemap.xml`, and each page names its other language (`hreflang`). When a rule of a game changes, change its page too.

## El Último (online)

Play a card that connects to the last one. No card fits? Take one from the deck: if it connects you can play it, otherwise your turn passes. The first player with no cards left wins, but the last card can't be a special one (🟥 🔄 🃏 +2 🔀): with only a special card left, draw.

- **Cards:** 172 footballers, 25 coaches, 27 clubs, 11 countries, 5 leagues and 7 achievements (such as "Won 3+ Champions Leagues").
- **Connections:** a player to his clubs, country, leagues and achievements; two players who share a club, country or league; a club to its league, country and trophies, or to another club in the same league; a country to its league and trophies. A coach connects to the clubs and national teams he coached, his country, leagues and trophies won as a coach, footballers who played for a club he coached or share his country, and other coaches in the same way.
- **Shared clubs:** two people connect through any club they share, also one without a card (`public/js/cards-careers.js`, such as Tottenham for Kane and Conte). Being in the first-team squad counts, even without a league match; reserve teams and assistant coaches don't. A coach also connects to footballers from a country whose national team he coached. A shared league only counts for the five leagues with a card.
- **Special cards:** 🟥 skips the next player, 🔄 changes direction (another turn with two players), 🃏 connects to anything. **+2** makes the next player take 2 cards and lose the turn, unless they answer with their own +2, which adds up and moves on. 🔀 swaps your whole hand with a player you choose. Only 🃏 changes the card to match.
- **Computer players:** the host can add them in the room, or start with one tap from "Play vs computer" on the home page, which skips the room page. A person who joins a full room takes a computer's seat. They only use what a person in their seat can see (`lib/cards-bot.js`), and have three skill levels. A win counts for trophies only when at least two people played.
- **Look:** clubs get a shield and countries and footballers a shirt, drawn by `public/js/kit-art.js` in the colours of `CLUB_KITS` and `NATION_KITS` (`public/js/cards-data.js`). Shapes and letters are our own: no real badges, shirt designs or sponsors.
- **Last card!** With one card left, press the button. Two seconds later the others can catch you if you haven't, and you draw 2.
- **Time:** 45 seconds a turn; running out draws a card and passes. If the player whose turn it is loses connection, the turn is cut to 15 seconds.
- **Room settings:** 5, 7 or 10 cards each. Hints are off by default: a wrong card costs one extra card and the turn. With hints on, the cards that fit light up. The host can switch them in the room or during a match (⚙️).

To change the rules or the deck, edit `RULES` and the card tables at the top of `public/js/cards-data.js`; the extra footballers and the coaches are in `public/js/cards-people.js`. The rules engine is `lib/cards-game.js`.

---

## Football Impostor (online)

Everyone sees the same secret footballer except one player, the impostor.

1. Players take turns giving one short typed clue (45 seconds each, 1 to 3 rounds, 2 by default). The impostor never goes first. Clues can't repeat or contain the footballer's name.
2. Everyone votes for who they think the impostor is (90 seconds). A tie or a wrong vote means the impostor wins.
3. A caught impostor has one guess at the footballer. A right guess steals the win.

An impostor win is worth 2 🏆; otherwise each other player gets 1 🏆. The host can let the impostor see the footballer's position (on by default). To change the rules, edit `RULES` in `lib/impostor-game.js`.

Players sit around a table in speaking order and can write their clue before their turn. The votes and the last guess are revealed on the full screen (`public/js/impostor-reveal.js`).

---

## Career Path (online)

A footballer's clubs appear one by one, from first to last (7 seconds each). The first player to name him scores a point. A wrong guess locks you until the next club. After the last club there are 15 seconds left. A match has 5, 7 or 10 footballers; most points wins, and players level at the top share the win.

Clubs are in `lib/career-data.js` (checked against Wikipedia in December 2026; the 287 added on 1 January 2027 were also compared with Wikidata; later moves are found automatically, see **Keeping the data right**). The timings are in `RULES` in `lib/career-game.js`. Players are only ever sent the clubs already on the table. The shields are drawn in each club's colours by `public/js/club-kits.js`; they are not real logos.

The journey on screen (the shirt that changes colours, the road and the reveal) is `public/js/journey.js`, shared with the daily games. Computer players for this game and Numbers Quiz are in `lib/party-bots.js`: the level sets how close their numbers are, and in Career Path how often they know the answer (two computers solve about 25%, 60% or 90% of footballers).

---

## Mercato (online)

An auction, then a cup. Rules in `lib/mercato-game.js`, computer managers in `lib/mercato-bot.js`, screens in `public/js/mercato.js`.

- Everyone has 20 million for each place in the team (5, 7 or 11). Nobody can bid for the first 3 seconds, then each bid gives 8 more. A bid carries the price that was on the phone, so a late one is refused instead of costing more.
- 1 million is always kept aside for each empty place, so every team can be finished. When only one manager still needs a position, they choose one of three simple footballers at the end.
- A phone that is gone keeps its team: a computer looks after it until the person is back.
- **Ratings** are our own, in `lib/mercato-players.js`: 522 footballers, from 94 up for legends. Nothing comes from another game or website. Teammates who share a club or a country add up to 3.
- **The matches** are decided by the server in one go: goals, missed chances and penalty kicks. `public/js/mercato-cup.js` turns them into a live show from the clock alone, and `public/js/mercato-play.js` fills the minutes between them with passes, runs and match numbers (the same on every phone), so every phone sees the same moment and a late one catches up. Lengths are in `RULES.seconds`.
- **Records** (`public/js/mercato-records.js`): cups, most cups in a row, biggest win and best team, from cups played alone. They stay on the phone and show after the final, in My stats and as one line on the home page.
- `node tools/test-mercato.js` plays thousands of whole games. `RUNS=20000` plays more. `MERCATO_SPEED=8` makes the server's clock run 8 times faster for testing.

## Daily games

- **Daily Star:** six guesses to find a secret footballer. Each guess shows how close its country, position, clubs, leagues and trophies are.
- **Daily Career:** clubs in order, one more after each miss.

Everyone gets the same two footballers, new at midnight UTC. `lib/daily.js` picks them: Daily Star only repeats after all 64, Daily Career after at least 35 days, and they never share a footballer within a week. `/daily.json` sends today's games; the phone keeps them, with the player's progress and streak.

## Mind Reader (one phone)

Think of any footballer; the Professor asks yes or no questions and names him. He gets three guesses and at most 30 questions. It runs on the phone alone and works offline once it has been played online.

- **The brain** (`public/js/mind-engine.js`): every one of the 17,000 footballers has a weight, starting from how well known he is (Arabic speakers get a little more weight for Arab countries). Each answer changes the weights, and the next question is the one expected to narrow them down most, preferring things people know. A wrong answer makes the right footballer less likely but never removes him. Limits and confidence levels are in `RULES`.
- **What he knows** (`public/js/mind-data.js`, one row per footballer in the order of `footballers.js`): clubs, leagues, trophies, World Cup and Euro squads, position, height, matches and goals for the country, famous teammates and more. Made by a script from Wikipedia in December 2026 and not updated automatically. `tools/test-mind.js` fails if the two files stop matching.
- **The Professor** and the screens are in `public/js/mind.js`. The score between him and you stays on the phone.

## El Maestro (one player)

A football IQ test played as a match: five live challenges, four questions at half-time (two IQ puzzles, two about football), three in the second half, and a last minute to risk or keep. It runs on the phone alone, also without a signal. `node tools/build-maestro-preview.js out.html` packs it into a single page, for trying changes before they go live.

- **Rules** (`public/js/maestro-engine.js`): the order of the match, the shouts and the score. Two right answers in a row score a goal, two wrong ones let one in.
- **The IQ** (`public/js/maestro-iq.js`): worked out like computer IQ tests do it (item response theory). Each challenge has a difficulty and a chance of luck, the last six matches count, and the screen shows the range the real value is most likely in. 100 is the middle of the scale. Speed and the match result don't count. The difficulties start as our estimates, and `node tools/test-maestro.js` shows with invented players how exact the result is.
- **Learning the difficulties** (`lib/maestro-learn.js`): after each match the phone posts its right and wrong answers to `/maestro.json`, without a name or an id, and the server works out how much harder or easier each kind of challenge is than we thought. It keeps only totals, in memory and in signed copies on visitors' phones like the weekly leaderboard (`WEEK_KEY`). After a restart the copy with the most matches wins, so a few matches can be lost but none count twice. Anyone can post made-up answers; the limit per minute and the limit on each correction (`PER_MINUTE`, `MOST`) keep the damage small. Change `VERSION` when the estimates in `HARD` or the kinds change. `node tools/test-maestro-learn.js` shows how fast it learns.
- **Live challenges** (`public/js/maestro-play.js`): killer pass, man marking, VAR room, build-up and blind pass, in metres and seconds. A pass is worked out from who can reach the ball first, offside included.
- **Checked scenes** (`public/js/maestro-scenes.js`): killer passes and build-ups that are neither too easy nor impossible, made by `node tools/build-maestro-scenes.js 80` (a minute or two; add `killer` or `plan` for only one). Run it again after changing `KILLER`, `PLAN` or `MAN`. Killer passes are checked by invented people with normal reactions and rough taps (`person`), because a pass that exists on paper can be impossible for a hand.
- **The picture** (`public/js/maestro-pitch.js`): the stadium, the cameras and the players, drawn on a canvas without a library.
- **Half-time** (`public/js/maestro-logic.js`): puzzles made new each time, always with one answer and with answers that give nothing away by themselves, plus moves between clubs from the career data (about 1,200 next clubs and 2,300 pairs of clubs) and 72 cases for the referee (checked against the Laws of the Game 2026/27).
- **Finals** (`public/js/maestro-finals.js`): 634 missing men and 208 scorers from 96 finals (World Cup, Euro, Champions League, Copa América, Africa Cup of Nations and more), taken from Wikipedia's match pages in January 2027. The goals of every final were added up and compared with its score. `tools/test-maestro.js` fails if somebody is on both lists, a question is there twice or a name has no Arabic.
- **No repeats** (`asked` in `maestro.js`, `fresh` in `maestro-logic.js`): the phone remembers the questions it has asked, and none comes back before all the others of its kind were asked.
- **The road** (`public/js/maestro-road.js`): five matches to the Champions League final, each opponent with a trick (less time, one mistake is a goal, more passes and offsides, one goal behind). A win goes one step up, a defeat means the same match again. Nero answers the first twelve challenges too, at a level that follows the player's own.
- **Real moments** (`public/js/maestro-coach.js`): 60 decisions by coaches, checked against match pages in January 2027. The first option is what really happened.
- **Careers** (`public/js/maestro-data.js`): made by `node tools/build-maestro-data.js`; run it after changing `lib/career-data.js`.
- **Teammates:** one is right nine times in ten, one is wrong nine times in ten and one is guessing. The phone remembers who is who.

## Difficulty

The host picks easy, normal or hard in the room (the quiz on one phone has it too).

- **Footballers** (Mystery Star for 3 or more, Football Impostor, Career Path): `STARS` in `public/js/mystery-data.js`. Easy is superstars only, normal is every famous name, hard leaves the superstars out and adds less famous ones. 287 footballers can be the secret one. Career Path has its own 391 careers in `lib/career-data.js`: normal uses them all, easy the superstars and `WELL_KNOWN` (137), hard everyone else (254).
- **Quiz:** every question has a level, set in `public/js/questions-more.js`. Normal mixes all of them.
- **El Último:** how well the computer plays.

The daily games are the same for everyone and keep to the 64 footballers checked by hand.

## Any footballer

In Daily Star, Daily Career, Mystery Star, Career Path and the impostor's last guess, you type any footballer's name and tap the right spelling. In Career Path and Daily Career that tap is the answer; the other games ask you to confirm. No list is shown before you type.

- **Two lists.** The 64 footballers in `public/js/mystery-data.js` are checked by hand, and the daily games only use them. The file also holds 161 who only appear in Career Path (`CAREER_ONLY`) and 223 more that can be the secret star (`MORE_STARS` and `HARDER`), whose birth year, position and big clubs are the same in Wikipedia and Wikidata. `public/js/footballers.js` is the long list of about 17,000 that people can pick and guess from.
- **Where it comes from.** The long list was made by a script from Wikipedia in December 2026: the big European leagues, World Cup squads since 1970 and the national teams of Algeria, Morocco, Tunisia and Egypt. Birth years, positions and big clubs of the 3,000 with the longest articles were compared with Wikidata. A club counts only after a league appearance for its first team. It is not updated automatically, and mistakes are possible. To correct someone, change their row (the format is at `addPlayers()` in `mystery-data.js`).
- **Search.** `public/js/player-search.js` ignores accents, understands Arabic, forgives one wrong letter and shows the most famous first.
- **Slow internet.** The long list is only downloaded when one of these games opens, then kept on the phone. Until it arrives, those 448 can be found.

## Keeping the data right

- **Transfers:** five seconds after starting and then every 24 hours, `lib/live-data.js` compares the clubs of the footballers in `lib/career-sources.js` with Wikipedia. A move that has been there for three days is added to every game without a deploy. If Wikipedia can't be reached the checked data stays, and it tries again in an hour. `LIVE_DATA=off` turns this off.
- **Trophies and quiz answers** are not updated automatically. Quiz answers that can still change say "by the end of 2026", so they stay correct. After a big tournament, update the honours in `public/js/mystery-data.js`.
- **No repeats:** each phone remembers the questions and footballers it has seen, and a room brings out the ones nobody there has seen first (`lib/fresh.js`).

---

## Game 2 — 🎯 Numbers Quiz

A numeric football quiz for 1–8 players (local) or 2–8 players (online), 332 questions about the World Cup, Euro, AFCON and Copa América, the Champions League, the Premier League, the other big leagues, legends, and records and rules. Every question has a verified English + Arabic version with a fact line.

**Setup options**
- **Match length:** Quick 5 rounds · Classic 7 rounds · Marathon 10 rounds
- **Shot clock:** On 20s · Relaxed 45s · Off (no rush)

**Each round**
- The active player sees the question and types a number guess on the keypad (or keyboard), optionally arming the **Captain's armband** and locking in. Locally the device is passed to the next player between turns; online everyone answers on their own phone at the same time and the reveal starts when all have locked in (or the shot clock hits 0 — non-submitters score nothing).
- **Scoring:** only the closest valid guess(es) score — exact answer = **2 goals** (top corner), otherwise closest = **1 goal**; ties all win. **Captain** doubles your goals for one round, **once per match** (only if you actually submit a number). **Derby Day** — one random round (never first or last) is worth **double goals** for everyone.
- **Extra Time:** if players are still tied on goals after the last round, sudden-death rounds keep going until there is a winner (Extra Time rounds are never double).
- **Full Time:** champion, final table (exact guesses, shots, average miss) and awards — Sniper (most exact hits), Captain Fantastic (most captain points), Woodwork (most closest-without-winning rounds), Spray & Pray (biggest average miss). Local games record results in the **Club Legends** hall of fame on the home screen.

**Online:** the host picks the match length and shot clock in the lobby before starting; everyone sees the change live. The host can start a rematch after Full Time. If a player drops out mid-match, their missing guesses count as blank and the rest play on; the host role passes to a remaining player.

---

## 🌐 Language & layout

- The **🌐 button** (home, setup, lobby, game screens) switches **English ⇄ العربية** instantly and is remembered (`localStorage`).
- Arabic switches the page to **RTL** (`dir="rtl"`), Cairo typography, and Arabic text for all questions, facts, options, footballers, awards and toasts. Names you type stay as typed.

---

## Project layout

```
rakcha-kouraa/
├─ server.js                 Node static server + WebSocket rooms + game engines (Mystery Star, Quiz)
├─ package.json              npm start / test, deps: ws, qrcode
├─ lib/                      site.js (serves public/), cards-game.js, impostor-game.js, career-game.js, career-data.js,
│                            daily.js, fresh.js (no repeats), live-data.js + wiki.js + career-sources.js (transfers)
├─ public/
│  ├─ index.html             All screens (home, quiz, Mystery Star, online lobby, online game shell)
│  ├─ style.css              v1 base theme (pitch background, panels, quiz keypad, etc.)
│  ├─ app.css                v2 additions: bilingual/RTL typography, home cards, Mystery Star, online/lobby
│  └─ js/
│     ├─ questions.js        Numbers Quiz question bank (EN): CATEGORIES, QUESTIONS
│     ├─ questions-ar.js     Arabic overlay for every question (attached by id)
│     ├─ questions-more.js   227 more questions in both languages, made from tables, and the difficulty of all
│     ├─ mystery-data.js     The 64 checked footballers, questions (42), answerQuestion() engine
│     ├─ footballers.js      The long list of footballers, downloaded when needed
│     ├─ mind-data.js        What Mind Reader knows about each of them, downloaded when needed
│     ├─ mind-engine.js      Mind Reader's questions and guesses (shared with the tests)
│     ├─ mind.js             Mind Reader screens and the Professor
│     ├─ player-search.js    Finds a footballer by name
│     ├─ i18n.js             EN/AR dictionary + helpers (t, L, pickLine, setLang, applyStaticI18n…)
│     ├─ core.js             Shared helpers: sound, confetti, kits/crests, goal line, hall of fame
│     ├─ quiz.js             Local pass-and-play Numbers Quiz
│     ├─ mystery.js          Local pass-and-play Mystery Star
│     ├─ online.js           Online client: WebSocket, lobby/QR, online Mystery Star, online Quiz
│     ├─ daily.js            Daily Star and Daily Career
│     ├─ journey.js          The footballer's journey and reveal (Career Path, daily games)
│     ├─ face-off.js         The hidden stars of Mystery Star, face to face
│     ├─ news-data.js        The updates players are told about (add each new one here)
│     ├─ news.js             The "What's new" note
│     └─ app.js              Screen router, home screen, language toggle, deep link ?code=
└─ tools/
   ├─ test-data.js           Data validation (bilingual coverage, balances, duplicates)
   ├─ test-logic.js          Logic + i18n + HTML shell checks
   ├─ test-online.js         End-to-end protocol tests against a spawned server (over 200 checks)
   ├─ check-keys.js          Every data-i18n key used exists in i18n.js
   └─ check-ids.js           Every getElementById target exists in index.html
```

### Customising content

- **Quiz questions:** add an object `{ id, cat, q, a, unit, fact }` to `QUESTIONS` in `public/js/questions.js` (categories in `CATEGORIES`), then add the Arabic version keyed by the same `id` in `public/js/questions-ar.js` (`q.ar = { q, unit, fact }`). Run `node tools/test-data.js` — it fails if any Arabic text is missing or an id is duplicated. A new Arabic `unit` also goes in `AR_FORMS` (same file as `QUESTIONS`): Arabic changes the word after a number.
- **More quiz questions:** add a row to a table in `public/js/questions-more.js` (a season's top scorer and goals, or a footballer's national team numbers); both languages are written from it. Set the level of a question from `questions.js` there too.
- **Mystery Star players:** add a row to the roster table in `public/js/mystery-data.js` (id, English name, Arabic name, nation code, position `GK/DF/MF/FW`, clubs, leagues, honours, eras, optional extra attributes). Answers are derived from those fields via `answerQuestion(qid, player)`.
- **Mystery Star questions:** add `{ id, cat, en, ar }` to `MYSTERY_QUESTIONS`; the `id` is also the attribute key looked up on each player. `node tools/test-data.js` checks that every question is split at least 4 YES / 4 NO and that every player's full answer vector is unique.

---

## Controls

- **Quiz guess:** on-screen keypad, or keyboard digits `0–9`, `Backspace`, `Delete`/`Esc` to clear, `Enter` to lock in. `Enter` also advances hand-off / reveal screens.
- **Footballers:** type a name, tap the footballer, then confirm.

---

## Tests

```bat
set "PATH=E:\node;%PATH%"
E:\node\node.exe tools\test-data.js      :: data integrity (bilingual, balances, no duplicates)
E:\node\node.exe tools\test-logic.js     ::  bank, roster, i18n, shell
E:\node\node.exe tools\test-online.js    :: over 200 checks: static server + full online protocol (≈25s, includes a real 20s clock test)
E:\node\node.exe tools\check-keys.js     :: i18n key audit
E:\node\node.exe tools\check-ids.js      :: DOM id audit 
```

`npm test` runs these three plus `tools/test-cards.js` (connections, rules and 300 simulated card matches), `tools/test-impostor.js`, `tools/test-career.js`, `tools/test-daily.js` and `tools/test-players.js` (the long list and the search).

---

## Online protocol (for reference)

WebSocket JSON messages on the same port as the site.

- Client → server: `create {game:'mystery'|'quiz', name}`, `join {code, name, token?}`, `resume {code, token}`, `hb`, `leave`, `setGame {game}` (host, lobby), `setOptions {options:{rounds,clock}}` (host, quiz, lobby), `start` (host), `rematch {again?}` (host, after game over; `again: true` starts the same game at once), `mysteryPick {pid}`, `mysteryAsk {qid}`, `mysteryEndTurn`, `mysteryGuess {pid}`, `impClue {text}`, `impVote {target}`, `impGuess {pid}`, `cardPlay {uid}`, `cardDraw`, `cardPass`, `quizSubmit {value,captain}`, `quizReady`, `react {e}`.
- Server → client: `watch` (to people waiting), `waiting {names, joined}`, `result {id, game, place, winners, people, cup}` (once, when a match ends), `react {id, e}`, `joined`, `lobby` (players, options, `joinUrl`, QR data URL), `error` (`ROOM_NOT_FOUND`, `ROOM_FULL`, `SEAT_GONE`, `REPLACED`, `SERVER_BUSY`), `mysteryState` (never contains secrets), `mysteryOver` (reveals both secrets), `quizState` (question/ reveal /final; answers and other players' guesses are never sent during a question).
- Rooms are 4-character codes (unambiguous alphabet), in-memory only, and are deleted when the last player leaves or stays away for 60 seconds. `joined` carries a private seat `token` used by `resume`. Server pings clients every 25s to drop dead sockets.
