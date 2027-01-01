/* RAKCHA KOURAA — shared browser core: helpers, sound synthesis, confetti, goal line. */
(function(){
'use strict';
const { t, L } = window.TB_I18N;

const KITS = [
  { c: '#ff5252', ci: '#ffffff', name: 'Red', nameAr: 'أحمر' },
  { c: '#3d8bff', ci: '#ffffff', name: 'Blue', nameAr: 'أزرق' },
  { c: '#ffd23f', ci: '#231a00', name: 'Yellow', nameAr: 'أصفر' },
  { c: '#25d07a', ci: '#03200f', name: 'Green', nameAr: 'أخضر' },
  { c: '#ff8a3d', ci: '#241000', name: 'Orange', nameAr: 'برتقالي' },
  { c: '#b06bff', ci: '#ffffff', name: 'Purple', nameAr: 'بنفسجي' },
  { c: '#ff6fc0', ci: '#2a0018', name: 'Pink', nameAr: 'وردي' },
  { c: '#27d3e0', ci: '#002227', name: 'Cyan', nameAr: 'سماوي' },
  { c: '#f4f1e8', ci: '#1a1a1a', name: 'White', nameAr: 'أبيض' },
  { c: '#8a9bb0', ci: '#0c1218', name: 'Steel', nameAr: 'رمادي' }
];

const $ = (id) => document.getElementById(id);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}
function shuffle(arr){
  for (let i = arr.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function pick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(min, max){ return min + Math.floor(Math.random() * (max - min + 1)); }
function kitOf(p){ return KITS[((p && p.color) || 0) % KITS.length]; }
function kitName(k){ return window.TB_I18N.isRTL() ? k.nameAr : k.name; }
function initials(name){
  const clean = String(name || '').trim();
  if (!clean) return '?';
  /* Arabic: skip the article, keep the letters apart, and keep a number ("اللاعب 1" gives "ل1"). */
  if (/^[\u0600-\u06ff]/.test(clean)){
    const words = clean.split(/\s+/).map(w => (/^\d+$/.test(w) ? w.slice(0, 2) : Array.from(w.replace(/^ال(?=..)/, ''))[0]));
    return words.slice(0, 2).join('\u200c');
  }
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (Array.from(parts[0])[0] + Array.from(parts[1])[0]).toUpperCase();
  return Array.from(clean).slice(0, 2).join('').toUpperCase();
}
function crestHTML(p, extraClass){
  const k = kitOf(p);
  return `<span class="crest ${extraClass || ''}" style="--c:${k.c};--ci:${k.ci}">${esc(initials(p.name))}</span>`;
}
function loadJSON(key, fallback){
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch (e) { return fallback; }
}
function saveJSON(key, val){
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ }
}

/* Questions and footballers this phone has already seen, oldest first, so games bring new ones first. */
const STORE_SEEN = 'rakcha_seen_v1';
const seen = {
  all(){ return loadJSON(STORE_SEEN, null) || {}; },
  add(kind, id){
    if (!id) return;
    const s = seen.all(), list = s[kind] || [];
    if (list[list.length - 1] === id) return;
    s[kind] = list.filter(x => x !== id).concat(id).slice(-400);
    saveJSON(STORE_SEEN, s);
  },
  /* Never seen first, in random order, then the ones seen longest ago. */
  order(kind, items){
    const list = seen.all()[kind] || [];
    return shuffle(items.slice()).sort((a, b) => list.indexOf(a.id) - list.indexOf(b.id));
  }
};

/* Tonight's trophies follow this phone from room to room. A web page can't read a MAC address, so the
   phone makes its own random id once. The server keeps the total; ours is the spare copy. */
const STORE_PHONE = 'rakcha_phone_v1', STORE_NIGHT = 'rakcha_night_v1', NIGHT_MS = 12 * 60 * 60 * 1000;
const night = {
  /* Only if this phone has one already: looking at the home page doesn't make one. */
  id(){ const id = loadJSON(STORE_PHONE, null); return typeof id === 'string' ? id : undefined; },
  hello(){
    let id = loadJSON(STORE_PHONE, null);
    if (typeof id !== 'string'){
      id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
      saveJSON(STORE_PHONE, id);
    }
    const n = loadJSON(STORE_NIGHT, null);
    return { device: id, wins: n && Date.now() - n.at < NIGHT_MS ? n.wins : 0 };
  },
  save(wins){ saveJSON(STORE_NIGHT, { wins: wins || 0, at: Date.now() }); }
};

/* Suggestions under a "type a name" box. The page handles taps on [data-pid]. */
function suggestHTML(query, picked, opts){
  const o = opts || {}, S = window.TB_SEARCH, M = window.TB_MYSTERY, ar = window.TB_I18N.getLang() === 'ar', t = window.TB_I18N.t;
  const row = id => {
    const p = M.findPlayer(id), nat = M.NATIONS[p.nat], pos = M.POSITIONS[p.pos];
    return `<button type="button" class="ms-pick${picked === id ? ' sel' : ''}" ${o.act ? `data-act="${o.act}" ` : ''}data-pid="${id}" aria-pressed="${picked === id}">
      <span class="mp-main"><span class="mp-name">${esc(M.playerName(p, ar ? 'ar' : 'en'))}</span>
      <span class="mp-pos">${esc([ar ? nat.ar : nat.en, ar ? pos.ar : pos.en, p.born].filter(Boolean).join(' · '))}</span></span></button>`;
  };
  if (picked && M.findPlayer(picked)) return row(picked);
  const wait = S.loading() ? `<p class="ms-empty">${esc(t('pk.loading'))}</p>` : '';
  if (!S.ready(query)) return wait || `<p class="ms-empty">${esc(t(o.hint || 'pk.hint'))}</p>`;
  const found = S.find(query, o.skip);
  return found.map(row).join('') + (wait || (found.length ? '' : `<p class="ms-empty">${esc(t('pk.none'))}</p>`));
}

/* On a phone the keyboard covers half the page. While a name is typed, the box moves up so that the
   suggestions under it stay in view (body.naming in app.css makes the room for it). */
const LIST_ROOM = 215;                                       // the box's gap and about three and a half names
function keepListInView(box){
  const vv = window.visualViewport, height = vv ? vv.height : window.innerHeight, r = box.getBoundingClientRect();
  const top = r.top - (vv ? vv.offsetTop : 0), want = Math.max(8, height - r.height - LIST_ROOM);
  if (top > want + 4) window.scrollBy(0, top - want);
}
const stopNaming = (() => {
  if (!window.matchMedia('(pointer: coarse)').matches) return () => {};
  const isBox = el => !!(el && el.matches && el.matches('.ms-tools input[type="search"]'));
  const fix = () => { if (isBox(document.activeElement)) keepListInView(document.activeElement); };
  let leaving = 0;
  document.addEventListener('focusin', e => {
    if (!isBox(e.target)) return;
    clearTimeout(leaving);
    document.body.classList.add('naming');
    setTimeout(fix, 350);                                    // the keyboard may already be open
  });
  /* a moment later, so that nothing moves under a finger that is tapping a name */
  const stop = () => {
    clearTimeout(leaving);
    leaving = setTimeout(() => { if (!isBox(document.activeElement)) document.body.classList.remove('naming'); }, 300);
  };
  document.addEventListener('focusout', e => { if (isBox(e.target)) stop(); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fix);
  return stop;                                               // also called after a redraw: a box that is removed doesn't always say so
})();

/* The questions of Mystery Star: groups that open with a tap, or everything that matches a search.
   used: question id -> { yes }. The page handles taps on [data-cat] and [data-qid]. */
const CAT_ICONS = { pos: '📍', nat: '🌍', honors: '🏆', league: '🏟️', club: '🛡️', era: '📅' };
function questionsHTML(used, open, query){
  const M = window.TB_MYSTERY, fold = window.TB_SEARCH.fold, lang = window.TB_I18N.getLang(), t = window.TB_I18N.t;
  const row = q => {
    const u = used[q.id];
    return `<button type="button" class="qopt${u ? ' used' : ''}" data-act="mask" data-qid="${q.id}" ${u ? 'disabled' : ''}><span>${esc(M.questionText(q, lang))}</span>${
      u ? `<span class="qopt-ans ${u.yes ? 'yes' : 'no'}">${esc(u.yes ? t('ms.answerYes') : t('ms.answerNo'))}</span>` : ''}</button>`;
  };
  const words = fold(query || '').split(' ').filter(Boolean);
  if (words.length){
    const found = M.MYSTERY_QUESTIONS.filter(q => {
      const c = M.MYSTERY_CATS[q.cat], text = fold([q.en, q.ar, c.en, c.ar].join(' '));
      return words.every(w => text.includes(w));
    });
    return found.length ? `<div class="ms-qgrid">${found.map(row).join('')}</div>` : `<p class="ms-empty">${esc(t('ms.qNone'))}</p>`;
  }
  return Object.keys(M.MYSTERY_CATS).map(c => {
    const qs = M.MYSTERY_QUESTIONS.filter(q => q.cat === c), left = qs.filter(q => !used[q.id]).length;
    return `<button type="button" class="q-group" data-act="mcat" data-cat="${c}" aria-expanded="${open === c}"><span aria-hidden="true">${CAT_ICONS[c]}</span><b>${esc(M.MYSTERY_CATS[c][lang])}</b><small>${esc(t('ms.qLeft', { n: left }))}</small></button>${
      open === c ? `<div class="ms-qgrid">${qs.map(row).join('')}</div>` : ''}`;
  }).join('');
}
const secs = n => window.TB_I18N.t('g.secs', { n });

/* The highest place under the top bar where a message covers no button, box or "your turn" line. */
function toastSpot(el){
  /* A card that is still sliding counts where it will land, not where it is now. */
  const rest = x => {
    const r = x.getBoundingClientRect();
    if (!x.classList.contains('fcard') || !x.getAnimations || !x.getAnimations().length) return r;
    const m = new DOMMatrix(getComputedStyle(x).transform), w = x.offsetWidth, h = x.offsetHeight;
    const left = r.left + (r.width - w) / 2 - m.m41, top = r.top + (r.height - h) / 2 - m.m42;
    return { left, top, right: left + w, bottom: top + h, width: w, height: h };
  };
  const box = s => Array.from(document.querySelectorAll(s)).map(rest).filter(r => r.height && r.bottom > 0 && r.top < innerHeight);
  const bar = box('.screen.active > .topbar, .screen.active > .og-top, .screen.active > .home-top')[0];
  const people = box('.screen.active .tb-seat, .screen.active .fcard, .screen.active .jr-runners, .screen.active .fo');
  const busy = box('.screen.active button, .screen.active input, .screen.active select, .screen.active .turn-banner, .screen.active .who-row, .screen.active .jr, .screen.active [role="alert"]');
  const w = el.offsetWidth, h = el.offsetHeight, x = (innerWidth - w) / 2, first = Math.max(12, bar ? bar.bottom + 6 : 0);
  const free = (list, y) => !list.some(r => r.left < x + w && r.right > x && r.top < y + h + 2 && r.bottom > y - 2);
  const text = box('.screen.active .cd-last');
  for (const list of [busy.concat(people, text), busy.concat(people), busy])           // best is a place that hides no player, no card and no text either
    for (let y = first; y + h < innerHeight - 12; y += 4) if (free(list, y)) return y;
  return first;
}
function placeToast(){ const el = $('toast'); el.style.top = toastSpot(el) + 'px'; }
let toastTimer = null;
function toast(msg){
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  requestAnimationFrame(() => { placeToast(); el.classList.add('show'); });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function hideToast(){ clearTimeout(toastTimer); $('toast').classList.remove('show'); }
/* A class for names with a word (or, in all, more letters) too long for a small space: they get the narrow font. */
const longWord = (name, most) => (/[A-Za-z]/.test(name) && String(name).split(/[\s-]/).some(w => w.length >= most) ? ' narrow' : '');
const longName = name => (/[A-Za-z]/.test(name) && String(name).length > 9 ? ' narrow' : '');

/* ---------------- Sound (Web Audio, no files) ---------------- */
const Sound = (() => {
  let ctx = null, master = null, enabled = true;

  function ac(){
    if (!enabled) return null;
    if (!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended'){ try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  function noiseBuf(c, sec){
    const len = Math.max(1, Math.floor(c.sampleRate * sec));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function tone(c, o){
    const t0 = c.currentTime + (o.t || 0);
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.d);
    const g = c.createGain();
    const v = o.v == null ? 0.15 : o.v;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.d);
    osc.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + o.d + 0.06);
  }
  function noise(c, o){
    const t0 = c.currentTime + (o.t || 0);
    const src = c.createBufferSource();
    src.buffer = noiseBuf(c, o.d + 0.06);
    const filt = c.createBiquadFilter();
    filt.type = o.type || 'bandpass';
    filt.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f2) filt.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.d);
    filt.Q.value = o.q == null ? 0.8 : o.q;
    const g = c.createGain();
    const v = o.v == null ? 0.2 : o.v;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.d);
    src.connect(filt); filt.connect(g); g.connect(master);
    src.start(t0); src.stop(t0 + o.d + 0.06);
  }
  function whistleAt(c, t, d){
    [2850, 3420].forEach(f => {
      const t0 = c.currentTime + t;
      const osc = c.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      const lfo = c.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 38;
      const lg = c.createGain(); lg.gain.value = 170;
      lfo.connect(lg); lg.connect(osc.frequency);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.065, t0 + 0.02);
      g.gain.setValueAtTime(0.065, t0 + Math.max(0.04, d - 0.05));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      osc.connect(g); g.connect(master);
      osc.start(t0); lfo.start(t0);
      osc.stop(t0 + d + 0.06); lfo.stop(t0 + d + 0.06);
    });
    noise(c, { t: t, d: d, v: 0.045, type: 'highpass', f: 4200, q: 0.5, attack: 0.01 });
  }

  return {
    setEnabled(v){ enabled = !!v; },
    unlock(){ ac(); },
    pop(){ const c = ac(); if (c) tone(c, { f: 520, f2: 840, d: 0.08, v: 0.12, type: 'triangle' }); },
    /* El Último: a card landing, cards leaving the deck, a penalty. t is how long to wait, in seconds. */
    card(t){ const c = ac(); if (!c) return;
      noise(c, { t, d: 0.07, v: 0.24, type: 'highpass', f: 1700, q: 0.6, attack: 0.003 });
      tone(c, { t, f: 210, f2: 90, d: 0.13, v: 0.22, type: 'triangle' });
    },
    swoosh(t){ const c = ac(); if (c) noise(c, { t, d: 0.2, v: 0.13, type: 'bandpass', f: 700, f2: 2600, q: 0.9, attack: 0.07 }); },
    hit(t, mine){ const c = ac(); if (!c) return;
      tone(c, { t, f: mine ? 150 : 190, f2: 45, d: mine ? 0.5 : 0.32, v: 0.34, type: 'sine' });
      noise(c, { t, d: 0.18, v: 0.2, type: 'lowpass', f: 1500, f2: 240, q: 0.7, attack: 0.004 });
      if (mine) tone(c, { t: t + 0.1, f: 392, f2: 165, d: 0.42, v: 0.09, type: 'sawtooth' });
    },
    key(){ const c = ac(); if (c) tone(c, { f: 620, f2: 760, d: 0.05, v: 0.07, type: 'triangle' }); },
    tick(){ const c = ac(); if (!c) return; tone(c, { f: 1250, d: 0.055, v: 0.075, type: 'square' }); },
    lock(){ const c = ac(); if (!c) return;
      noise(c, { d: 0.06, v: 0.16, type: 'highpass', f: 2200, q: 0.6, attack: 0.004 });
      tone(c, { f: 340, f2: 180, d: 0.16, v: 0.16, type: 'triangle' });
    },
    hammer(){ const c = ac(); if (!c) return;
      [0, 0.17].forEach(t => { noise(c, { t, d: 0.05, v: 0.3, type: 'lowpass', f: 1500, q: 0.6, attack: 0.002 }); tone(c, { t, f: 230, f2: 95, d: 0.13, v: 0.3, type: 'triangle' }); });
    },
    timeUp(){ const c = ac(); if (c) tone(c, { f: 430, f2: 140, d: 0.34, v: 0.14, type: 'sawtooth' }); },
    whistle(kind){ const c = ac(); if (!c) return;
      if (kind === 'long'){ whistleAt(c, 0, 0.16); whistleAt(c, 0.22, 0.55); }
      else if (kind === 'double'){ whistleAt(c, 0, 0.13); whistleAt(c, 0.19, 0.13); }
      else whistleAt(c, 0, 0.26);
    },
    riser(){ const c = ac(); if (!c) return;
      noise(c, { d: 0.6, v: 0.16, type: 'bandpass', f: 260, f2: 2600, q: 1.2, attack: 0.5 });
      for (let i = 0; i < 10; i++) tone(c, { t: i * 0.055, f: 300 * Math.pow(1.12, i), d: 0.05, v: 0.055, type: 'square' });
    },
    goal(top){
      const c = ac(); if (!c) return;
      noise(c, { d: 1.7, v: 0.34, type: 'bandpass', f: 620, f2: 1000, q: 0.5, attack: 0.1 });
      noise(c, { d: 1.5, v: 0.13, type: 'highpass', f: 1800, q: 0.4, attack: 0.14 });
      const notes = top ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [392, 523.25, 659.25];
      notes.forEach((f, i) => tone(c, { t: 0.05 + i * 0.085, f, d: 0.3, v: 0.13, type: 'triangle' }));
      if (top) tone(c, { t: 0.05 + notes.length * 0.085, f: 1568, d: 0.5, v: 0.11, type: 'triangle' });
    },
    ooh(){ const c = ac(); if (c) noise(c, { d: 0.85, v: 0.26, type: 'bandpass', f: 760, f2: 380, q: 0.7, attack: 0.16 }); },
    win(){
      const c = ac(); if (!c) return;
      noise(c, { d: 2.6, v: 0.36, type: 'bandpass', f: 620, f2: 1000, q: 0.5, attack: 0.15 });
      noise(c, { d: 2.4, v: 0.15, type: 'highpass', f: 1800, q: 0.4, attack: 0.2 });
      const seq = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
      const times = [0, 0.12, 0.24, 0.36, 0.6, 0.84, 1.08, 1.32];
      const durs = [0.1, 0.1, 0.1, 0.2, 0.2, 0.2, 0.2, 0.75];
      seq.forEach((f, i) => {
        tone(c, { t: 0.05 + times[i], f, d: durs[i] + 0.08, v: 0.15, type: 'triangle' });
        tone(c, { t: 0.05 + times[i], f: f / 2, d: durs[i] + 0.08, v: 0.06, type: 'sine' });
      });
    }
  };
})();

/* ---------------- Confetti ---------------- */
const Confetti = (() => {
  const canvas = $('confetti');
  if (!canvas) return { burst(){} };
  const ctx = canvas.getContext('2d');
  let parts = [], running = false, last = 0, W = 0, H = 0, dpr = 1;
  const COLORS = ['#c6ff3a', '#ffd34d', '#ff5f5f', '#3d8bff', '#ff8a3d', '#ffffff', '#27d3e0', '#b06bff'];

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function burst(opts){
    opts = opts || {};
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const n = opts.count || 70;
    const ox = opts.x == null ? 0.5 : opts.x;
    const oy = opts.y == null ? 0.35 : opts.y;
    const dir = opts.dir == null ? -Math.PI / 2 : opts.dir;
    const cone = opts.cone == null ? Math.PI * 1.5 : opts.cone;
    const power = opts.power || 11;
    for (let i = 0; i < n; i++){
      const ang = dir + (Math.random() - 0.5) * cone;
      const sp = power * (0.45 + Math.random() * 0.8);
      parts.push({
        x: W * ox + (Math.random() - 0.5) * 40, y: H * oy + (Math.random() - 0.5) * 24,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * (opts.rise || 1),
        g: 0.27 + Math.random() * 0.12, drag: 0.992,
        w: 5 + Math.random() * 6, h: 8 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.32,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        shape: Math.random() < 0.28 ? 'circle' : 'rect',
        life: 0, maxLife: (opts.life || 2.1) + Math.random() * 0.9
      });
    }
    if (!running){ running = true; last = performance.now(); requestAnimationFrame(tick); }
  }

  function tick(now){
    const dt = Math.min(3, (now - last) / 16.667) || 1; last = now;
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--){
      const p = parts[i];
      p.life += dt / 60;
      p.vy += p.g * dt;
      p.vx *= Math.pow(p.drag, dt); p.vy *= Math.pow(p.drag, dt);
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.life > p.maxLife || p.y > H + 40){ parts.splice(i, 1); continue; }
      const fade = Math.min(1, Math.max(0, (p.maxLife - p.life) / 0.5));
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'circle'){
        ctx.beginPath(); ctx.ellipse(0, 0, p.w / 2, p.h / 2, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * (0.25 + 0.75 * Math.abs(Math.cos(p.life * 7 + p.rot))));
      }
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(tick);
    else { running = false; parts = []; ctx.clearRect(0, 0, W, H); }
  }

  return { burst };
})();

/* ---------------- Goal line reveal (shared by local + online quiz) ---------------- */
/* play: the ball rolls along the line and stops at the answer, LINE_SECONDS after the start. */
const LINE_SECONDS = 3;
function renderGoalLine(container, ans, entries, play){
  const vals = entries.filter(e => e.value !== null && e.value !== undefined).map(e => e.value);
  let lo = Math.min(ans, ...vals), hi = Math.max(ans, ...vals);
  const span = hi - lo;
  const pad = span === 0 ? Math.max(1, Math.abs(ans) * 0.25) : Math.max(1, span * 0.14);
  lo -= pad; hi += pad;
  const range = hi - lo;
  const x = (v) => ((v - lo) / range) * 100;

  let html = '<div class="gl-track"></div>';
  html += `<div class="gl-answer" style="left:${x(ans).toFixed(2)}%"><span class="gl-ball">⚽</span><span class="gl-anslabel">${ans}</span></div>`;
  const placed = entries.filter(e => e.value !== null && e.value !== undefined)
    .map((e, i) => ({ e, i }))
    .sort((a, b) => (a.e.value - b.e.value) || (a.i - b.i));
  placed.forEach((item, order) => {
    const e = item.e, k = kitOf(e);
    const lvl = order % 3;
    html += `<div class="gl-token${e.win ? ' win' : ''}" style="left:${x(e.value).toFixed(2)}%;--c:${k.c};--ci:${k.ci};--lvl:${lvl};--d:${(0.18 + order * 0.09).toFixed(2)}s" title="${esc(e.name)}: ${e.value}">${esc(initials(e.name))}</div>`;
  });
  container.innerHTML = html;
  container.classList.toggle('play', !!play);
  if (!play) return;
  const label = container.querySelector('.gl-anslabel'), ball = container.querySelector('.gl-answer');
  container.style.setProperty('--to', x(ans).toFixed(2) + '%');
  (function count(){                                        // the number under the ball follows it
    if (!label.isConnected) return;
    const at = parseFloat(getComputedStyle(ball).left) / (container.clientWidth || 1), stopped = !ball.getAnimations || ball.getAnimations().every(a => a.playState === 'finished');
    label.textContent = stopped ? ans : Math.max(Math.min(0, ans), Math.round(lo + at * range));      // the line starts a little before 0
    if (!stopped) requestAnimationFrame(count);
  })();
}

/* ---------------- Club Legends (local hall of fame) ---------------- */
const STORE_HOF = 'rakcha_hof_v1';
function renderHallOfFame(){
  const hof = loadJSON(STORE_HOF, {});
  const rows = Object.keys(hof).map(k => hof[k]).filter(e => e && e.name && e.wins > 0);
  rows.sort((a, b) => (b.wins - a.wins) || (b.played - a.played) || a.name.localeCompare(b.name));
  const box = $('hall-of-fame');
  if (!box) return;
  if (!rows.length){ box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = `<h3>${t('home.hofTitle')}</h3>` + rows.slice(0, 5).map((e, i) => `
    <div class="hof-row">
      <span class="hof-rank">${i + 1}</span>
      <span class="hof-name">${esc(e.name)}</span>
      <span class="hof-wins">${e.wins}<small>${e.wins === 1 ? t('quiz.win') : t('quiz.wins')}</small></span>
    </div>`).join('');
}
function recordMatchResult(players, winnerIds){
  if (!players || !players.length) return;
  const hof = loadJSON(STORE_HOF, {});
  players.forEach(p => {
    const key = String(p.name || '').trim().toLowerCase();
    if (!key) return;
    if (!hof[key]) hof[key] = { name: String(p.name).trim(), wins: 0, played: 0 };
    hof[key].name = String(p.name).trim();
    hof[key].played += 1;
    if (winnerIds.indexOf(p.id) !== -1) hof[key].wins += 1;
  });
  saveJSON(STORE_HOF, hof);
}

window.TB = Object.assign(window.TB || {}, {
  KITS, questionsHTML, secs, placeToast, $, $$, esc, shuffle, pick, randInt, kitOf, kitName, initials, crestHTML,
  loadJSON, saveJSON, seen, night, suggestHTML, stopNaming, toast, hideToast, longWord, longName, Sound, Confetti, renderGoalLine, LINE_SECONDS, renderHallOfFame, recordMatchResult,
  STORE_HOF
});
})();
