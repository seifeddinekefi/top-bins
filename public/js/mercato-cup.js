/* MERCATO, after the auction: the line-ups, the live matches, the group table, the final and the winner.
   The server has already played the matches; this file turns their goals and chances into a show.
   Everything on screen follows from the time, so a phone that comes back late shows the same moment.
   mercato.js hands over its state and helpers in create(). */
(function(){
'use strict';
const { t, isRTL } = window.TB_I18N;
const TB = window.TB;
const { esc, crestHTML, kitOf, initials, Sound, Confetti } = TB;
const PLAY = window.TB_MERCATO_PLAY;
const LINES = ['FW', 'MF', 'DF', 'GK'];
const HOLD = { goal: 2700, chance: 1600, half: 1500 };   // the clock stops this long for each of them
const SHOT = { goal: 0.3, chance: 0.48 };                // this part of it is the shot, before anyone knows
const KICK = { ready: 0.45, fly: 0.86 };                 // one penalty: look at the last one, step up, shoot
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

window.TB_MERCATO_CUP = { create(o){
  const { state, net, nameOf, who, shirtHTML, squadHTML, money } = o;
  const el = id => document.getElementById(id);
  const S = () => state();
  const manager = id => S().players.find(p => p.id === id) || { id, name: '?', color: 0, team: [] };
  const mine = m => m.a === net().you || m.b === net().you;
  const idOf = (m, side) => (side ? m.b : m.a);
  const posOf = id => (S().cards[id] || {}).pos;
  const keeper = id => (manager(id).team.find(x => posOf(x[0]) === 'GK') || [])[0];
  let show = null;                                    // the match on this phone's big screen

  /* "Kevin De Bruyne" is "De Bruyne" under a shirt. */
  function shortName(id){
    const full = nameOf(id), words = full.split(' ');
    if (full.length <= 10 || words.length < 2) return full;
    const rest = words.slice(1).join(' ');
    return rest.length <= 12 ? rest : words[words.length - 1];
  }

  /* ============================================================
     THE LINE-UPS
     ============================================================ */
  function lineupHTML(p){
    return `<div class="mk-field" aria-hidden="true"><span class="mk-lines up"></span>${LINES.map(pos => `<div class="mk-row">${p.team.filter(x => posOf(x[0]) === pos).map(([id]) => {
      const c = S().cards[id];
      return `<span class="mk-pl"><span class="mk-pl-top">${shirtHTML(id)}<em class="lv-${c.level || 'hid'}">${c.r == null ? '?' : c.r}</em></span><b>${esc(shortName(id))}</b></span>`;
    }).join('')}</div>`).join('')}</div>`;
  }
  const strongest = () => S().players.slice().sort((a, b) => b.total - a.total);
  function powerHTML(only){
    return `<div class="mk-powers">${strongest().filter(p => !only || only.includes(p.id)).map((p, i) => `<details class="mk-power${p.id === net().you ? ' you' : ''}">
        <summary><b class="mk-no">${i + 1}</b>${crestHTML(p, 'crest-sm')}<span class="mk-pw"><b dir="auto">${p.bot ? '🤖 ' : ''}${esc(who(p.id))}</b><i style="--w:${Math.max(8, Math.min(100, (p.total - 70) / 28 * 100)).toFixed(0)}%;--i:${i}"></i></span><strong>${p.total}</strong></summary>
        <small class="mk-from">${esc(t('mk.made', { r: p.rating, b: p.bonus }))}</small><ul class="mk-squad">${squadHTML(p, true)}</ul></details>`).join('')}</div>`;
  }
  function teamsHTML(){
    const p = manager(net().you), first = p.team.length ? p : strongest()[0];
    return `<div class="mk-top"><span class="chip chip-main">${esc(t('mk.teams'))}</span><span class="mk-soon">${esc(t('mk.teamsSub'))}</span>${o.skipHTML()}</div>${o.clockHTML()}
      <div class="mk-lineup"><div class="mk-lineup-head">${crestHTML(first, 'crest-sm')}<b dir="auto">${esc(first === p ? t('mk.yourTeam') : who(first.id))}</b><strong>${first.total}</strong></div>${lineupHTML(first)}<ul class="sr">${squadHTML(first)}</ul></div>
      <div class="panel"><h3 class="panel-title">${esc(t('mk.strongest'))}</h3>${powerHTML()}</div>`;
  }

  /* ============================================================
     THE SHOW: WHAT HAPPENS WHEN
     ============================================================ */
  const kindOf = e => (e.half ? 'half' : e.goal ? 'goal' : 'chance');
  function build(){
    const s = S(), key = s.phase + s.cup.round;
    if (show && show.key === key && show.match === s.cup.now[show.at]) return show;
    const at = Math.max(0, s.cup.now.findIndex(mine)), m = s.cup.now[at], times = s.cup.times, k = s.lasts / (s.cup.full * 1000);
    const events = m.goals.map(g => Object.assign({ goal: true }, g)).concat(m.chances || [], { min: 45.5, half: true }).sort((x, y) => x.min - y.min);
    const play = times.play * 1000 * k, wanted = events.reduce((n, e) => n + HOLD[kindOf(e)] * k, 0), squeeze = Math.min(1, play * 0.62 / wanted), run = play - wanted * squeeze;
    const seed = m.a + m.b + key, rnd = PLAY.dice(seed);
    let held = 0;
    events.forEach(e => {
      const kind = kindOf(e);
      e.from = e.min / 90 * run + held; e.lasts = HOLD[kind] * k * squeeze; e.known = e.from + e.lasts * (SHOT[kind] || 0);
      held += e.lasts;
      if (e.half) return;
      const y = e.goal ? 43 + rnd() * 14 : e.how === 'save' ? 45 + rnd() * 10 : e.how === 'post' ? 39.5 : rnd() < 0.5 ? 27 : 73;
      e.end = [e.side ? 1 : 99, y];
    });
    const team = side => manager(idOf(m, side)).team.map(([id]) => ({ id, pos: posOf(id) || 'MF' }));
    const game = PLAY.create({ key: seed, teams: [team(0), team(1)], events, step: Math.min(9, 90 / (run / k / 480)) });
    show = { key, at, match: m, events, game, run, play, intro: times.intro * 1000 * k, pens: times.pens * 1000 * k, drawn: '', step: null, order: '', others: {}, score: '' };
    return show;
  }
  /* Where the show is now. part: intro, play, pens or done. */
  function moment(){
    const s = S(), sh = build(), e = s.lasts - (s.endsAt - o.now()) - sh.intro;
    if (e < 0) return { part: 'intro', min: 0, seen: 0, ev: null };
    const seen = sh.events.filter(x => e >= x.known).length;
    if (e >= sh.play){
      const after = e - sh.play, kicks = sh.match.kicks;
      if (kicks && after < sh.pens){
        const each = (sh.pens * 0.88) / (kicks.length + 1);
        const n = Math.min(kicks.length, Math.max(0, Math.floor(after / each))), f = after / each - n;
        return { part: 'pens', min: 90, seen, ev: null, kicks: n, kick: n === kicks.length ? 'seen' : f < KICK.ready && n ? 'seen' : f < KICK.fly ? 'ready' : 'fly' };
      }
      return { part: 'done', min: 90, seen, ev: null, kicks: kicks ? kicks.length : 0 };
    }
    const ev = sh.events.find(x => e >= x.from && e < x.from + x.lasts) || null;
    const held = sh.events.reduce((n, x) => n + Math.max(0, Math.min(x.lasts, e - x.from)), 0);
    return { part: 'play', min: Math.min(90, (e - held) / sh.run * 90 + 1e-6), seen, ev, known: !!ev && e >= ev.known, f: ev ? (e - ev.from) / (ev.known - ev.from || 1) : 0 };
  }
  const goalsOf = (sh, now) => sh.events.slice(0, now.seen).filter(e => e.goal);
  const scoreOf = goals => [goals.filter(g => !g.side).length, goals.filter(g => g.side).length];

  /* ============================================================
     THE BIG SCREEN
     ============================================================ */
  function sideHTML(m, side){
    const p = manager(idOf(m, side));
    return `<div class="mk-side${side ? ' away' : ''}">${crestHTML(p)}<b dir="auto">${esc(who(p.id))}</b></div>`;
  }
  const scoreHTML = ([a, b]) => `<b>${a}</b><i>:</i><b>${b}</b>`;
  /* The home team is filled with its colour, the away team only ringed with it, so two similar colours never mix. */
  function dotsHTML(m){
    const size = Math.max(...[0, 1].map(side => manager(idOf(m, side)).team.length));
    return [0, 1].map(side => { const p = manager(idOf(m, side)), k = kitOf(p);
      return p.team.map(([id], i) => `<i class="mk-dot${side ? ' away' : ''}${size > 7 ? ' small' : ''}" data-side="${side}" data-i="${i}" style="--c:${k.c};--ci:${k.ci}">${size > 7 ? '' : `<b>${esc(initials(nameOf(id)))}</b>`}</i>`).join(''); }).join('');
  }
  function numbersHTML(n){
    const row = (key, [a, b], pc) => `<div class="mk-num"><small>${esc(t(key))}</small><b>${a}${pc}</b><b>${b}${pc}</b><i style="--a:${a + b ? (a / (a + b) * 100).toFixed(0) : 50}%"></i></div>`;
    return row('mk.numBall', n.ball, '%') + row('mk.numShots', n.shots, '') + row('mk.numTarget', n.target, '');
  }
  function viewHTML(){
    const s = S(), sh = build(), m = sh.match, final = s.phase === 'final', rest = !mine(m) && !final && s.players.some(p => p.id === net().you);
    return `<div class="mk-top"><span class="chip chip-main">${esc(final ? t('mk.final') : t('mk.round', { n: s.cup.round, total: s.cup.rounds }))}</span>
        <span class="mk-steps" aria-hidden="true">${Array.from({ length: s.cup.rounds + 1 }, (_, i) => `<i class="${final || i < s.cup.round - 1 ? 'done' : ''}${i === (final ? s.cup.rounds : s.cup.round - 1) ? ' now' : ''}">${i === s.cup.rounds ? '🏆' : ''}</i>`).join('')}</span>${o.skipHTML()}</div>
      ${rest ? `<p class="mk-note">${esc(t('mk.rest'))}</p>` : ''}
      <section class="mk-live${final ? ' final' : ''}" id="mk-live" style="--home:${kitOf(manager(m.a)).c};--away:${kitOf(manager(m.b)).c}">
        <div class="mk-board">${sideHTML(m, 0)}<div class="mk-mid"><span class="mk-score" id="mk-score"></span><span class="mk-min" id="mk-min"></span></div>${sideHTML(m, 1)}</div>
        <div class="mk-bar"><i id="mk-bar"></i><em></em><span id="mk-marks"></span></div>
        <div class="mk-pitch" id="mk-pitch"><div class="mk-cam" id="mk-cam"><span class="mk-lines"></span><s class="mk-net"></s><s class="mk-net right"></s>${dotsHTML(m)}<i class="mk-ball" id="mk-ball"></i><b class="mk-tag" id="mk-tag" dir="auto"></b></div><div class="mk-over" id="mk-over"></div></div>
        <p class="mk-talk" id="mk-talk" role="status"></p>
        <div class="mk-nums" id="mk-nums"></div>
        <div class="mk-scorers" id="mk-scorers"></div>
      </section>
      ${final ? `<div class="panel"><h3 class="panel-title">${esc(t('mk.strongest'))}</h3>${powerHTML([m.a, m.b])}</div>` : `<div class="mk-others">${s.cup.now.map((x, i) => (i === sh.at ? '' : `<div class="mk-mini" data-match="${i}">${crestHTML(manager(x.a), 'crest-sm')}<b dir="auto">${esc(who(x.a))}</b><span class="mk-score"></span><b dir="auto">${esc(who(x.b))}</b>${crestHTML(manager(x.b), 'crest-sm')}</div>`)).join('')}</div>
      ${tableHTML(s.cup.before, true)}`}`;
  }
  function scorersHTML(goals){
    const list = side => { const by = {}; goals.filter(g => g.side === side).forEach(g => { (by[g.id] = by[g.id] || []).push(g.min + '′'); });
      return `<ul>${Object.keys(by).map(id => `<li><span dir="auto">${esc(nameOf(id))}</span> <small dir="ltr">${by[id].join(' ')}</small></li>`).join('')}</ul>`; };
    return goals.length ? list(0) + `<span aria-hidden="true">⚽</span>` + list(1) : '';
  }
  const missText = (m, e) => (e.how === 'save' ? t('mk.saved', { name: nameOf(keeper(idOf(m, 1 - e.side))) }) : t(e.how === 'post' ? 'mk.post' : 'mk.wide', { name: nameOf(e.id) }));
  function talk(m, now, sh){
    if (now.part === 'intro') return t('mk.kickoff');
    if (now.part === 'pens') return now.kick !== 'seen' ? t('mk.kickUp', { name: nameOf(taker(m, now.kicks)) }) : now.kicks ? t(m.kicks[now.kicks - 1] ? 'mk.kickIn' : 'mk.kickOut', { name: nameOf(taker(m, now.kicks - 1)) }) : t('mk.pensNow');
    if (now.part === 'done') return m.pens ? t('mk.pens', { a: Math.max(...m.pens), b: Math.min(...m.pens), name: who(idOf(m, m.pens[0] > m.pens[1] ? 0 : 1)) }) : t('mk.fullTime');
    if (now.ev && !now.known) return t('mk.shoots', { name: nameOf(now.ev.id) });
    const last = sh.events[now.seen - 1], goals = goalsOf(sh, now);
    if (last && last.half && now.ev) return t('mk.half');
    if (now.quiet){                                   // nothing for a while: how the match stands
      const [a, b] = scoreOf(goals), late = now.min >= 78;
      return a === b ? t(late ? 'mk.lateLevel' : 'mk.level') : t(late ? 'mk.lateLead' : 'mk.leads', { name: who(idOf(m, a > b ? 0 : 1)) });
    }
    return !last ? t('mk.started') : last.half ? t('mk.second') : last.goal ? t('mk.goalBy', { name: nameOf(last.id), min: last.min }) : missText(m, last);
  }
  /* Forwards kick first, the goalkeeper last. */
  function taker(m, n){
    const team = manager(idOf(m, n % 2)).team.map(x => x[0]).sort((a, b) => LINES.indexOf(posOf(a)) - LINES.indexOf(posOf(b)));
    return team[Math.floor(n / 2) % team.length];
  }
  function starOf(m){                                 // most goals for the winner
    const side = m.pens ? (m.pens[0] > m.pens[1] ? 0 : 1) : m.ga === m.gb ? -1 : m.ga > m.gb ? 0 : 1, n = {};
    m.goals.filter(g => g.side === side).forEach(g => { n[g.id] = (n[g.id] || 0) + 1; });
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  }
  function overHTML(m, now, goals){
    if (now.part === 'intro') return `<div class="mk-vs">${[0, 1].map(k => { const p = manager(idOf(m, k)); return `<span>${crestHTML(p)}<b dir="auto">${esc(who(p.id))}</b><small>${esc(t('mk.strength', { n: p.total }))}</small></span>`; }).join('<em>VS</em>')}</div>`;
    if (now.part === 'play' && now.ev && now.known && now.ev.goal){
      const e = now.ev, own = idOf(m, e.side) === net().you, against = mine(m) && !own;
      return `<div class="mk-goal${own ? ' own' : against ? ' against' : ''}">${shirtHTML(e.id)}<span><strong>${esc(t('mk.goal'))}</strong><b dir="auto">${esc(nameOf(e.id))}</b><small>${esc(t(`mk.means_${PLAY.meaning(goals)}`))}</small></span></div>`;
    }
    if (now.part === 'play' && now.ev && now.ev.half) return `<div class="mk-end"><strong>${esc(t('mk.half'))}</strong><span class="mk-score">${scoreHTML(scoreOf(goals))}</span></div>`;
    if (now.part === 'pens' || (now.part === 'done' && m.kicks)) return pensHTML(m, now);
    if (now.part === 'done') return `<div class="mk-end">${verdictHTML(m)}</div>`;
    return '';
  }
  /* Penalties from behind the kicker: the goal, the goalkeeper and the ball. */
  function pensHTML(m, now){
    const row = side => { const p = manager(idOf(m, side)), all = m.kicks.slice(0, now.kicks).filter((_, i) => i % 2 === side), from = Math.max(0, all.length - 5), k = all.slice(from);
      return `<div class="mk-kicks${side ? ' away' : ''}">${crestHTML(p, 'crest-sm')}<span>${Array.from({ length: 5 }, (_, i) => `<i class="${k[i] == null ? '' : k[i] ? 'in' : 'out'}">${k[i] === 0 ? '✕' : k[i] ? '✓' : ''}</i>`).join('')}</span></div>`; };
    const count = side => m.kicks.slice(0, now.kicks).filter((x, i) => x && i % 2 === side).length;
    const top = `<div class="mk-pens-top">${row(0)}<b class="mk-score">${scoreHTML([count(0), count(1)])}</b>${row(1)}</div>`;
    if (now.part === 'done') return `<div class="mk-pens">${top}${verdictHTML(m)}</div>`;
    const n = now.kick === 'seen' ? now.kicks - 1 : now.kicks, shot = now.kick !== 'ready', rnd = PLAY.dice(m.a + m.b + 'kick' + n), corner = rnd() < 0.5 ? -1 : 1, scored = m.kicks[n];
    /* In: the goalkeeper dives the other way. Out: saved, or over the bar. */
    const over = !scored && rnd() < 0.3, dive = scored || over ? -corner : corner, taking = manager(idOf(m, n % 2)), k = kitOf(taking);
    return `<div class="mk-pens">${top}<div class="mk-spot${shot ? ' shot' : ''}${now.kick === 'seen' ? (scored ? ' in' : ' out') : ''}${calm() ? ' still' : ''}" style="--x:${corner * (scored ? 36 : over ? 24 : 27)}%;--y:${over ? 106 : scored ? 30 + rnd() * 42 : 34}%;--dive:${dive};--c:${k.c}">
        <div class="mk-frame"><i class="mk-gk">🧤</i><i class="mk-pball"></i></div></div>
      <span class="mk-taker"><i style="--c:${k.c}"></i><b dir="auto">${esc(nameOf(taker(m, n)))}</b>${now.kick === 'seen' ? `<em class="${scored ? 'in' : 'out'}">${esc(t(scored ? 'mk.kickScored' : 'mk.kickMissed'))}</em>` : ''}</span></div>`;
  }
  function verdictHTML(m){
    const [a, b] = m.pens || [m.ga, m.gb], win = a === b ? null : idOf(m, a > b ? 0 : 1), star = starOf(m), me = net().you;
    const text = !win ? t('mk.drawn') : win === me ? t('mk.youWon') : mine(m) ? t('mk.youLost') : t('mk.winsMatch', { name: who(win) });
    return `<strong class="${win === me ? 'own' : mine(m) && win ? 'against' : ''}">${esc(text)}</strong>${star && !m.pens ? `<span>⭐ ${esc(t('mk.star', { name: nameOf(star) }))}</span>` : ''}`;
  }

  /* ---------------- Drawing one moment: only what changed is touched ---------------- */
  function tick(){
    const s = S(), live = el('mk-live');
    if ((s.phase !== 'round' && s.phase !== 'final') || !live) return;
    const sh = build(), m = sh.match, now = moment(), goals = goalsOf(sh, now), score = scoreOf(goals), min = Math.floor(now.min);
    if (live !== sh.live){ sh.live = live; sh.drawn = ''; sh.score = ''; sh.others = {}; sh.order = ''; sh.second = null; }
    move(sh, m, now);
    const past = sh.events[now.seen - 1];
    now.quiet = now.part === 'play' && !now.ev && now.min - (past ? past.min : 0) > 9;
    const step = [now.part, now.seen, now.ev ? now.known : '', now.kicks || 0, now.kick || '', now.quiet, now.quiet && now.min >= 78].join();
    if (step !== sh.drawn){
      const fresh = sh.step !== null && sh.step !== step;
      sh.drawn = sh.step = step; sh.second = null;    // the table follows a goal at once
      if (score.join() !== sh.score){
        const box = el('mk-score'), was = sh.score.split(',');
        box.innerHTML = scoreHTML(score);
        if (fresh && sh.score) box.querySelectorAll('b').forEach((b, i) => { if (+was[i] !== score[i]) b.classList.add('up'); });
        sh.score = score.join();
      }
      el('mk-talk').textContent = talk(m, now, sh);
      el('mk-over').innerHTML = overHTML(m, now, goals);
      const kick = now.kick === 'fly' && document.querySelector('.mk-spot');
      if (kick){ kick.classList.remove('shot'); void kick.offsetWidth; kick.classList.add('shot'); }   // from the spot into the air
      el('mk-scorers').innerHTML = scorersHTML(goals);
      el('mk-marks').innerHTML = sh.events.slice(0, now.seen).filter(e => !e.half).map(e => `<i class="${e.side ? 'away' : ''}${e.goal ? ' goal' : ''}${fresh && e === now.ev ? ' new' : ''}" style="inset-inline-start:${(e.min / 90 * 100).toFixed(1)}%">${e.goal ? '⚽' : ''}</i>`).join('');
      live.classList.toggle('shot', !!now.ev && !now.ev.half && !now.known);
      live.classList.toggle('scored', !!now.ev && now.known && !!now.ev.goal);
      live.classList.toggle('flip', !!now.ev && now.ev.side === 1);
      camera(now);
      if (fresh) hear(m, now);
    }
    const second = now.part + min;
    if (sh.second === second) return;
    sh.second = second;
    el('mk-min').textContent = now.part === 'done' ? t('mk.fullTime') : now.part === 'pens' ? t('mk.pensShort') : min + '′';
    el('mk-min').classList.toggle('on', now.part === 'play');
    el('mk-bar').style.transform = `scaleX(${(now.min / 90).toFixed(3)})`;
    el('mk-nums').innerHTML = numbersHTML(sh.game.numbers(now.min, now.seen));
    if (s.phase === 'final') return;
    s.cup.now.forEach((x, i) => {
      if (i === sh.at) return;
      const got = scoreOf(x.goals.filter(g => now.part !== 'intro' && g.min <= min)), box = document.querySelector(`[data-match="${i}"]`), key = got.join();
      if (sh.others[i] === key) return;
      box.querySelector('.mk-score').innerHTML = scoreHTML(got);
      if (sh.others[i] != null){ box.classList.remove('goal'); void box.offsetWidth; box.classList.add('goal'); }
      sh.others[i] = key;
    });
    liveTable(sh, now, min, score);
  }
  function hear(m, now){
    if (document.hidden) return;
    const own = now.ev && idOf(m, now.ev.side) === net().you, against = mine(m) && !own;
    if (now.part === 'play' && !now.seen && !now.ev && !now.quiet) Sound.whistle();
    else if (now.part === 'done') Sound.whistle('long');
    else if (now.part === 'pens'){ if (now.kick === 'fly') Sound.swoosh(0); else if (now.kick === 'seen') m.kicks[now.kicks - 1] ? Sound.lock() : Sound.ooh(); }
    else if (now.ev && now.ev.half) Sound.whistle('double');
    else if (now.ev && !now.known) Sound.swoosh(0);
    else if (now.ev && now.ev.goal){
      if (against) Sound.ooh(); else Sound.goal(own);
      if (own) Confetti.burst({ count: 46, x: 0.5, y: 0.4, power: 10, life: 1.5 });
    } else if (now.ev) Sound.ooh();
  }
  /* The camera goes closer for a shot, and back when it is over. */
  function camera(now){
    const near = now.part === 'play' && now.ev && !now.ev.half && !calm(), right = near && (now.ev.side === 0) !== isRTL();
    el('mk-cam').style.transform = near ? `translateX(${right ? -30 : 30}%) scale(1.6)` : '';
  }
  /* The ball and the 2 teams. */
  function move(sh, m, now){
    const pitch = el('mk-pitch'), w = pitch.clientWidth, h = pitch.clientHeight, rtl = isRTL(), game = sh.game, e = now.ev && !now.ev.half ? now.ev : null, min = now.part === 'play' ? now.min : 0;
    const first = sh.placed !== pitch, still = calm();
    const put = (x, px, py) => { x.style.transform = `translate(${((rtl ? 100 - px : px) / 100 * w).toFixed(1)}px,${(py / 100 * h).toFixed(1)}px)`; };
    const open = game.ball(min);
    let at = now.part === 'play' ? open.at : [50, 50], hot = now.part === 'play' ? [open.side, open.i] : [0, -1];
    if (e){
      const i = game.dots[e.side].findIndex(d => d.id === e.id), from = game.spot(e.side, i, e.min), feet = [from[0] + (e.side ? -2.4 : 2.4), from[1] + 2];
      const end = e.how === 'save' ? [e.side ? 5.5 : 94.5, e.end[1]] : e.end, f = now.known ? 1 : Math.max(0, Math.min(1, (now.f - 0.6) / 0.4));   // he aims, then it flies
      at = [feet[0] + (end[0] - feet[0]) * f, feet[1] + (end[1] - feet[1]) * f];
      if (e.how === 'post' && now.known) at = [e.side ? 7 : 93, 30];
      hot = [e.side, i];
    }
    put(el('mk-ball'), at[0], at[1]);
    const tag = el('mk-tag'), name = hot[1] < 0 ? '' : shortName(game.dots[hot[0]][hot[1]].id);
    if (tag.textContent !== name) tag.textContent = name;
    if (still && !first) return;
    sh.placed = pitch;
    if (first) pitch.classList.add('still');          // straight to their places the first time
    pitch.querySelectorAll('.mk-dot').forEach(d => {
      const side = +d.dataset.side, i = +d.dataset.i, on = side === hot[0] && i === hot[1];
      let [x, y] = game.spot(side, i, min);
      if (e && game.dots[side][i].pos === 'GK' && side !== e.side) y = now.known || now.f > 0.6 ? (e.how === 'save' ? e.end[1] : e.goal ? 100 - e.end[1] : 50) : 50;
      put(d, x, y);
      if (on) put(tag, Math.max(9, Math.min(91, x)), y);
      d.classList.toggle('hot', on);
    });
    if (first){ void pitch.offsetWidth; pitch.classList.remove('still'); }
  }

  /* ============================================================
     THE GROUP TABLE
     ============================================================ */
  function rowHTML(r, i, top){
    const p = manager(r.id), gd = r.gf - r.ga;
    return `<div class="mk-tr${r.id === net().you ? ' you' : ''}${top && i < 2 ? ' up' : ''}" role="row" data-row="${r.id}"><span role="cell" class="no">${i + 1}</span><span role="cell" class="n">${crestHTML(p, 'crest-sm')}<b dir="auto">${esc(who(r.id))}</b><em aria-hidden="true"></em></span><span role="cell">${r.p}</span><span role="cell" dir="ltr">${gd > 0 ? '+' + gd : gd}</span><strong role="cell">${r.pts}</strong></div>`;
  }
  function tableHTML(rows, top){
    return `<div class="panel mk-table"><div role="table"><div class="mk-tr head" role="row"><span></span><span role="columnheader" class="n">${esc(t('mk.thTeam'))}</span><span role="columnheader">${esc(t('mk.thP'))}</span><span role="columnheader">${esc(t('mk.thGD'))}</span><span role="columnheader">${esc(t('mk.thPts'))}</span></div>
      <div role="rowgroup"${top ? ' id="mk-rows"' : ''}>${rows.map((r, i) => rowHTML(r, i, top)).join('')}</div></div>${top ? `<small>${esc(t('mk.topTwo'))}</small>` : ''}</div>`;
  }
  /* The table as if every match ended now. */
  function liveTable(sh, now, min, score){
    const s = S(), box = el('mk-rows'); if (!box) return;
    let rows = s.cup.table;
    if (now.part !== 'done'){
      const row = Object.fromEntries(s.cup.before.map(r => [r.id, Object.assign({}, r)])), last = s.cup.table.map(r => r.id);
      if (now.part !== 'intro') s.cup.now.forEach((m, i) => {
        const [a, b] = i === sh.at ? score : scoreOf(m.goals.filter(g => g.min <= min));
        [[m.a, a, b], [m.b, b, a]].forEach(([id, f, g]) => { const r = row[id]; r.p++; r.gf += f; r.ga += g; r.pts += f > g ? 3 : f === g ? 1 : 0; });
      });
      rows = Object.values(row).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || last.indexOf(x.id) - last.indexOf(y.id));
    }
    const key = rows.map(r => [r.id, r.p, r.gf, r.ga, r.pts].join()).join('|');
    if (key === sh.order) return;
    const first = !sh.order; sh.order = key;
    const was = {}; box.querySelectorAll('[data-row]').forEach(e => { was[e.dataset.row] = e.offsetTop; });
    box.innerHTML = rows.map((r, i) => rowHTML(r, i, true)).join('');
    const start = s.cup.before.map(r => r.id);
    box.querySelectorAll('[data-row]').forEach((e, i) => {
      const moved = s.cup.round > 1 ? start.indexOf(e.dataset.row) - i : 0, mark = e.querySelector('em');
      if (moved){ mark.textContent = moved > 0 ? '▲' : '▼'; mark.className = moved > 0 ? 'rise' : 'fall'; }
      const dy = was[e.dataset.row] - e.offsetTop;
      if (dy && !first && e.animate && !calm()) e.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,1.2,.5,1)' });
    });
  }

  /* ============================================================
     AFTER THE FINAL
     ============================================================ */
  function resultHTML(){
    const m = S().cup.now[0];
    return `<section class="mk-live final"><h3 class="panel-title">${esc(t('mk.final'))}</h3><div class="mk-board">${sideHTML(m, 0)}<div class="mk-mid"><span class="mk-score">${scoreHTML([m.ga, m.gb])}</span></div>${sideHTML(m, 1)}</div>
      <div class="mk-scorers">${scorersHTML(m.goals)}</div>${m.pens ? `<p class="mk-talk">${esc(t('mk.pens', { a: Math.max(...m.pens), b: Math.min(...m.pens), name: who(idOf(m, m.pens[0] > m.pens[1] ? 0 : 1)) }))}</p>` : ''}</section>`;
  }
  function championsHTML(){
    const p = manager(S().winnerId);
    return `<div class="mk-lineup gold"><div class="mk-lineup-head">${crestHTML(p, 'crest-sm')}<b dir="auto">${esc(t('mk.champions', { name: '\u2068' + p.name + '\u2069' }))}</b><strong>${p.total}</strong></div>${lineupHTML(p)}<ul class="sr">${squadHTML(p)}</ul></div>`;
  }
  function bootHTML(){
    const list = S().cup.scorers || [];
    return !list.length ? '' : `<div class="panel"><h3 class="panel-title">${esc(t('mk.boot'))}</h3><div class="mk-boot">${list.map((x, i) => `<div class="${i ? '' : 'first'}">${shirtHTML(x.id)}<b dir="auto">${esc(nameOf(x.id))}</b><small dir="auto">${esc(who(x.by))}</small><strong>⚽ ${x.n}</strong></div>`).join('')}</div></div>`;
  }
  /* This phone's matches in the order they were played, the final last. */
  function myMatches(){
    const s = S(), you = net().you, f = s.cup.now[0], list = (s.cup.all || []).filter(m => m[0] === you || m[1] === you).map(m => (m[0] === you ? { id: m[1], own: m[2], other: m[3] } : { id: m[0], own: m[3], other: m[2] }));
    if (mine(f)) list.push(f.a === you ? { id: f.b, own: f.ga, other: f.gb, pens: f.pens } : { id: f.a, own: f.gb, other: f.ga, pens: f.pens && [f.pens[1], f.pens[0]] });
    return list;
  }
  function runHTML(){
    const s = S(), f = s.cup.now[0], list = myMatches();
    if (!list.length) return '';
    return `<div class="panel"><h3 class="panel-title">${esc(t('mk.yourRun'))}</h3><div class="mk-run">${list.map(({ id, own, other, pens }, i) => {
      const [x, y] = pens || [own, other], k = x > y ? 'w' : x < y ? 'l' : 'd';
      return `<div class="${k}">${i === s.cup.rounds || (mine(f) && i === list.length - 1) ? '<em aria-hidden="true">🏆</em>' : ''}${crestHTML(manager(id), 'crest-sm')}<b dir="ltr">${own}:${other}</b><small dir="auto">${esc(who(id))}</small><span>${esc(t(`mk.run_${k}`))}</span></div>`; }).join('')}</div></div>`;
  }
  return { teamsHTML, viewHTML, tick, tableHTML, resultHTML, championsHTML, bootHTML, runHTML, myMatches, powerHTML, mine };
} };
})();
