/* EL MAESTRO, the picture: a night stadium seen by a television camera, drawn on a canvas without any library.
   Places are in metres as in maestro-play.js (x across, y from the goal line) and z is the height. Players are drawn
   about twice their real size, so that they can be told apart on a phone. */
(function(){
'use strict';
const BIG = 2.6, TAU = Math.PI * 2;
const KITS = {
  us: { shirt: '#ffd34d', dark: '#d79a12', shorts: '#12251d', socks: '#ffd34d', ink: '#231a00' },
  them: { shirt: '#c3202f', dark: '#7e0d1a', shorts: '#f1f1ef', socks: '#c3202f', ink: '#ffffff' },
  keeper: { shirt: '#2aa7b8', dark: '#136672', shorts: '#10333a', socks: '#2aa7b8', ink: '#ffffff' },
  referee: { shirt: '#22252e', dark: '#0e1015', shorts: '#22252e', socks: '#22252e', ink: '#ffffff' }
};
const SKIN = ['#f0c7a0', '#c98e62', '#8a5a3b', '#5f3b26', '#dca77c'], HAIR = ['#1a120c', '#2b1b10', '#5a3a1e', '#0d0a08', '#a67c3d'];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const mix = (a, b, k) => a + (b - a) * k;

/* Cameras: where it stands, where it looks, and how wide it sees (metres across at the place it looks at). */
const CAMS = {
  behind: { eye: [34, 74, 46], to: [34, 25, 0], wide: 61 },         // behind your team: passes and marking
  puzzle: { eye: [34, 66, 56], to: [34, 26, 0], wide: 65 },         // higher: the build-up
  blind: { eye: [34, 74, 46], to: [34, 26, 0], wide: 70 },           // the whole width, also near the camera
  tv: { eye: [-26, 46, 26], to: [35, 24, 0], wide: 44 },              // from the stand, at an angle: the VAR room
};
function create(canvas){
  const g = canvas.getContext('2d'), back = document.createElement('canvas'), b = back.getContext('2d');
  let w = 0, h = 0, ratio = 1, cam = null, backKey = '';
  function size(){
    const r = canvas.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width || (Math.round(r.width) === w && Math.round(r.height) === h && ratio === k)) return;
    w = Math.round(r.width); h = Math.round(r.height); ratio = k;
    [canvas, back].forEach(c => { c.width = w * k; c.height = h * k; });
    backKey = '';
  }
  function look(c){
    const f = unit(sub(c.to, c.eye)), right = unit(cross([0, 0, 1], f)), up = cross(f, right), d = Math.hypot(...sub(c.to, c.eye));
    /* y grows away from the goal, so the picture is turned to keep x from left to right */
    cam = { c, f, right: right.map(v => -v), up, zoom: Math.min(w, h) * d / c.wide };
  }
  /* metres to pixels: [x, y, pixels in one metre] */
  function to(x, y, z){
    const v = sub([x, y, z || 0], cam.c.eye), depth = Math.max(0.5, dot(v, cam.f)), k = cam.zoom / depth;
    return [w / 2 + dot(v, cam.right) * k, h / 2 - dot(v, cam.up) * k, k, depth];
  }
  /* a tap on the picture to a place on the grass */
  function ground(px, py){
    const dir = [0, 1, 2].map(i => cam.f[i] + cam.right[i] * (px - w / 2) / cam.zoom + cam.up[i] * (h / 2 - py) / cam.zoom);
    if (dir[2] > -0.001) return null;
    const k = -cam.c.eye[2] / dir[2];
    return { x: cam.c.eye[0] + dir[0] * k, y: cam.c.eye[1] + dir[1] * k };
  }
  /* what is behind the camera is cut off, so that big shapes don't fold over the picture */
  const depth = p => dot(sub([p[0], p[1], p[2] || 0], cam.c.eye), cam.f);
  function front(pts, close){
    const D = pts.map(depth);
    if (D.every(d => d > 1)) return pts;
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++){
      if (D[i] > 1) out.push(pts[i]);
      const j = (i + 1) % n;
      if ((j || close) && (D[i] > 1) !== (D[j] > 1)){ const k = (1 - D[i]) / (D[j] - D[i]); out.push([0, 1, 2].map(c => mix(pts[i][c] || 0, pts[j][c] || 0, k))); }
    }
    return out;
  }
  const poly = (q, pts, close) => { q.beginPath(); front(pts, close).forEach((p, i) => { const s = to(...p); if (i) q.lineTo(s[0], s[1]); else q.moveTo(s[0], s[1]); }); if (close) q.closePath(); };
  const face = (q, pts, fill) => { poly(q, pts, true); q.fillStyle = fill; q.fill(); };
  const arc = (x, y, r, a, z) => { const out = []; for (let i = 0; i <= 28; i++){ const t = a + (z - a) * i / 28; out.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } return out; };

  /* ---------------- The stadium: drawn once for each camera ---------------- */
  let seats = null;
  function stadium(q){
    const sky = q.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#040b14'); sky.addColorStop(0.5, '#0a1a24'); sky.addColorStop(1, '#0a1a24');
    q.fillStyle = sky; q.fillRect(0, 0, w, h);
    const eye = cam.c.eye, turned = cam.f[1] > 0;
    /* stands: behind the goal we attack, along the far side, behind our own goal */
    const stand = (a, c, out) => {
      for (let row = 0; row < 14; row++){
        const z = 1.6 + row * 1.15, o = 5 + row * 1.5, p = k => [mix(a[0], c[0], k) + out[0] * o, mix(a[1], c[1], k) + out[1] * o];
        face(q, [[...p(0), z], [...p(1), z], [...p(1), z + 1.4], [...p(0), z + 1.4]], row % 2 ? '#0d1c26' : '#0b1821');
        seats = seats || Array.from({ length: 3900 }, () => [Math.random(), Math.random(), Math.floor(Math.random() * 7), Math.random()]);
        for (let i = row; i < seats.length; i += 14){
          const s = seats[i], e = to(...p(s[0]), z + 0.5 + s[1] * 0.4);
          if (e[0] < -5 || e[0] > w + 5 || e[1] < -5 || e[3] < 1) continue;
          q.globalAlpha = 0.35 + 0.5 * s[3]; q.fillStyle = ['#ffd34d', '#e9e4d2', '#8fa2ad', '#c3202f', '#3e5664', '#ffd34d', '#5b6f7b'][s[2]];
          const d = Math.max(1, e[2] * 0.42); q.fillRect(e[0] - d / 2, e[1] - d, d, d * 1.25);
        }
        q.globalAlpha = 1;
      }
    };
    if (turned) stand([90, 105], [-22, 105], [0, 1]); else stand([-50, 0], [118, 0], [0, -1]);
    if (eye[0] < 0) stand([68, -20], [68, 120], [1, 0]);
    /* grass */
    face(q, [[-30, -6], [98, -6], [98, 112], [-30, 112]], '#115932');       // wider than the pitch, for wide screens
    const step = 5.5;
    for (let i = -1; i < 20; i++) face(q, [[-4, i * step], [72, i * step], [72, (i + 1) * step], [-4, (i + 1) * step]], i % 2 ? '#1b7a46' : '#176d3e');
    /* light falls in the middle, and the edges stay dark */
    const mid = to(34, turned ? 60 : 24, 0), glow = q.createRadialGradient(mid[0], mid[1], 10, mid[0], mid[1], Math.max(w, h) * 0.75);
    glow.addColorStop(0, 'rgba(214,255,190,.17)'); glow.addColorStop(0.5, 'rgba(0,0,0,0)'); glow.addColorStop(1, 'rgba(0,8,6,.5)');
    /* lines */
    const line = (pts, close) => { poly(q, pts, close); q.stroke(); };
    q.strokeStyle = 'rgba(255,255,255,.72)'; q.lineWidth = Math.max(1, to(34, turned ? 75 : 24, 0)[2] * 0.14); q.lineJoin = 'round';
    [0, 1].forEach(end => {
      const Y = y => end ? 105 - y : y;
      line([[13.85, Y(0)], [13.85, Y(16.5)], [54.15, Y(16.5)], [54.15, Y(0)]]); line([[24.85, Y(0)], [24.85, Y(5.5)], [43.15, Y(5.5)], [43.15, Y(0)]]);
      line(arc(34, Y(11), 9.15, end ? Math.PI + 0.64 : 0.64, end ? TAU - 0.64 : Math.PI - 0.64)); line(arc(34, Y(11), 0.25, 0, TAU), true);
    });
    if (eye[1] > 60) line([[0, 62], [0, 0], [68, 0], [68, 62]]); else line([[0, 105], [0, 0], [68, 0], [68, 105], [0, 105]]);
    line([[0, 52.5], [68, 52.5]]); line(arc(34, 52.5, 9.15, 0, TAU), true);
    q.fillStyle = glow; q.fillRect(0, 0, w, h);
    /* boards and the goal */
    const board = (a, c, n) => {
      for (let i = 0; i < n; i++){
        const p = mix(0, 1, i / n), e = mix(0, 1, (i + 1) / n), A = [mix(a[0], c[0], p), mix(a[1], c[1], p)], C = [mix(a[0], c[0], e), mix(a[1], c[1], e)];
        face(q, [[...A, 0], [...C, 0], [...C, 2], [...A, 2]], i % 2 ? '#0c2b1f' : '#c6ff3a');
        if (depth([...A, 1]) < 1 || depth([...C, 1]) < 1) continue;
        const s = to((A[0] + C[0]) / 2, (A[1] + C[1]) / 2, 1), l = to(...A, 1), m = to(...C, 1);
        q.save(); q.translate(s[0], s[1]); q.rotate(Math.atan2((m[1] - l[1]) * Math.sign(m[0] - l[0] || 1), Math.abs(m[0] - l[0]))); q.fillStyle = i % 2 ? '#c6ff3a' : '#0c2b1f';
        q.font = `900 ${Math.max(5, s[2] * 1.35)}px "Barlow Condensed","Arial Narrow",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.direction = 'ltr';
        q.fillText(i % 2 ? 'EL MAESTRO' : 'RAKCHA KOURAA', 0, 0, Math.abs(m[0] - l[0]) * 0.9); q.restore();
      }
    };
    if (turned) board([75, 110], [-7, 110], 6); else board([-34.3, -5], [102.3, -5], 10);
    if (eye[0] < 0) board([73, -4], [73, 110], 8);
    goalNet(q, turned ? 105 : 0, turned ? 1 : -1);
    /* floodlights */
    const shade = q.createLinearGradient(0, 0, 0, h * 0.3); shade.addColorStop(0, 'rgba(2,8,12,.75)'); shade.addColorStop(1, 'rgba(2,8,12,0)'); q.fillStyle = shade; q.fillRect(0, 0, w, h * 0.3);
    [0.08, 0.92].forEach(k => { const l = q.createRadialGradient(w * k, 0, 2, w * k, 0, w * 0.42); l.addColorStop(0, 'rgba(235,250,255,.75)'); l.addColorStop(0.12, 'rgba(210,240,255,.28)'); l.addColorStop(1, 'rgba(210,240,255,0)'); q.fillStyle = l; q.fillRect(0, 0, w, h * 0.6); });
  }
  const GOAL = { l: 27.6, r: 40.4, z: 4.3, deep: 3.4 };                // as much bigger as the players are
  function goalNet(q, y, s){
    const e = y + s * GOAL.deep;
    q.strokeStyle = 'rgba(255,255,255,.3)'; q.lineWidth = 0.8;
    for (let x = GOAL.l; x <= GOAL.r + 0.01; x += 0.8){ poly(q, [[x, y, GOAL.z], [x, y + s * 1.5, GOAL.z], [x, e, 0]]); q.stroke(); }
    for (let k = 0; k <= 1.01; k += 0.2){ const yy = mix(y + s * 1.5, e, k), z = mix(GOAL.z, 0, k); poly(q, [[GOAL.l, y, z], [GOAL.l, yy, z], [GOAL.r, yy, z], [GOAL.r, y, z]]); q.stroke(); }
    q.strokeStyle = '#fff'; q.lineCap = 'round'; q.lineWidth = Math.max(2, to(34, y, 0)[2] * 0.32);
    poly(q, [[GOAL.l, y, 0], [GOAL.l, y, GOAL.z], [GOAL.r, y, GOAL.z], [GOAL.r, y, 0]]); q.stroke(); q.lineCap = 'butt';
  }

  /* ---------------- People ---------------- */
  /* man: { x, y, kit, no, face: [dx, dy] on the pitch, step: metres run so far, run: 0 to 1, id (looks), ring, dim, arrow } */
  function person(m){
    const s = to(m.x, m.y, 0), u = s[2] * BIG, X = s[0], Y = s[1], kit = KITS[m.kit];
    if (s[3] < 2) return;
    const fx = dot([m.face[0], m.face[1], 0], cam.right), toUs = dot([m.face[0], m.face[1], 0], cam.f) < 0;       // turned to the left or right, towards us or away
    const run = m.run, swing = Math.sin(m.step * 1.15), bob = Math.abs(Math.cos(m.step * 1.15)) * 0.05 * run * u, lean = fx * 0.16 * run * u;
    const side = Math.min(1, Math.abs(fx)), skin = SKIN[m.id % 5], hair = HAIR[(m.id * 3 + 1) % 5];
    if (m.dim) g.globalAlpha = m.dim;
    const hip = Y - 0.86 * u - bob, neck = Y - 1.5 * u - bob, cx = X + lean * 0.4, tx = X + lean;
    g.lineCap = 'round'; g.lineJoin = 'round';
    /* legs: thigh, sock, boot */
    const leg = k => {
      const a = swing * k * run, kx = cx + k * 0.1 * u * (1 - side * 0.7) + a * 0.3 * u * fx, ky = Y - 0.46 * u - Math.max(0, a) * 0.07 * u;
      const lift = Math.max(0, -a * (toUs ? 1 : 1)) * 0.3 * u * run, ax = X + k * 0.13 * u * (1 - side * 0.6) + a * 0.42 * u * fx - (a < 0 ? fx * 0.12 * u : 0), ay = Y - 0.05 * u - lift;
      g.strokeStyle = skin; g.lineWidth = 0.15 * u; g.beginPath(); g.moveTo(cx + k * 0.1 * u * (1 - side * 0.6), hip); g.lineTo(kx, ky); g.stroke();
      g.strokeStyle = kit.socks; g.lineWidth = 0.14 * u; g.beginPath(); g.moveTo(kx, ky + 0.04 * u); g.lineTo(ax, ay - 0.04 * u); g.stroke();
      g.strokeStyle = '#0b0d10'; g.lineWidth = 0.11 * u; g.beginPath(); g.moveTo(ax - fx * 0.03 * u, ay); g.lineTo(ax + fx * 0.15 * u, ay + 0.01 * u); g.stroke();
      g.strokeStyle = kit.shorts; g.lineWidth = 0.22 * u; g.beginPath(); g.moveTo(cx + k * 0.09 * u * (1 - side * 0.6), hip); g.lineTo(mix(cx, kx, 0.55) + k * 0.04 * u, mix(hip, ky, 0.5)); g.stroke();
    };
    const arm = k => {
      const a = -swing * k * run, sx = tx + k * 0.25 * u * (1 - side * 0.55), sy = neck + 0.12 * u, ex = sx + k * 0.1 * u * (1 - side * 0.4) + a * 0.2 * u * fx, ey = sy + 0.27 * u, hx = ex + a * 0.2 * u * fx + fx * 0.1 * u * run, hy = ey + (0.22 - 0.24 * run) * u;
      g.strokeStyle = skin; g.lineWidth = 0.1 * u; g.beginPath(); g.moveTo(ex, ey); g.lineTo(hx, hy); g.stroke();
      g.strokeStyle = kit.dark; g.lineWidth = 0.15 * u; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    };
    const first = fx >= 0 ? -1 : 1;
    arm(first); leg(first); leg(-first);
    /* shirt */
    const ws = (0.3 - side * 0.09) * u, wh = (0.2 - side * 0.03) * u, grd = g.createLinearGradient(tx - ws, 0, tx + ws, 0);
    grd.addColorStop(0, kit.shirt); grd.addColorStop(0.55, kit.shirt); grd.addColorStop(1, kit.dark);
    g.fillStyle = grd; g.beginPath(); g.moveTo(tx - ws, neck + 0.09 * u); g.quadraticCurveTo(tx, neck - 0.07 * u, tx + ws, neck + 0.09 * u); g.lineTo(cx + wh, hip + 0.06 * u); g.quadraticCurveTo(cx, hip + 0.12 * u, cx - wh, hip + 0.06 * u); g.closePath(); g.fill();
    arm(-first);
    /* the number: as big as the shirt allows, over the arm, and narrower but still there when he runs sideways */
    if (m.no != null){
      g.save(); g.translate(tx, mix(neck, hip, 0.52)); g.scale(1 - side * 0.25, 1);
      g.font = `900 ${0.62 * u}px "Barlow Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
      g.strokeStyle = kit.shirt; g.lineWidth = 0.12 * u; g.strokeText(m.no, 0, 0); g.fillStyle = kit.ink; g.fillText(m.no, 0, 0); g.restore();
    }
    /* head */
    const hx = tx + lean * 0.35, hy = neck - 0.17 * u, hr = 0.145 * u;
    g.strokeStyle = skin; g.lineWidth = 0.12 * u; g.beginPath(); g.moveTo(tx, neck + 0.03 * u); g.lineTo(hx, hy); g.stroke();
    g.fillStyle = skin; g.beginPath(); g.ellipse(hx, hy, hr * 0.9, hr * 1.08, 0, 0, TAU); g.fill();
    g.fillStyle = hair; g.beginPath();
    if (toUs) g.ellipse(hx, hy - hr * 0.35, hr * 0.95, hr * 0.8, 0, Math.PI, TAU); else g.ellipse(hx - fx * hr * 0.25, hy - hr * 0.12, hr * 0.95, hr * 0.98, 0, 0, TAU);
    g.fill();
    g.globalAlpha = 1;
    return { x: X, y: Y, top: hy - hr, u };
  }
  const circle = (x, y, r) => arc(x, y, r, 0, TAU);
  function shadow(m){
    const s = to(m.x, m.y, 0), u = s[2] * BIG;
    g.fillStyle = `rgba(0,0,0,${0.3 * (m.dim || 1)})`;
    [[-0.5, 0.06], [0.5, 0.06]].forEach(([dx, dy]) => { g.beginPath(); g.ellipse(s[0] + dx * 0.45 * u, s[1] + dy * u, 0.44 * u, 0.1 * u, dx * 0.16, 0, TAU); g.fill(); });
  }
  function ring(p, r, color, width, fill, dash){
    poly(g, circle(p.x, p.y, r), true);
    if (fill){ g.fillStyle = fill; g.fill(); }
    g.setLineDash(dash || []); g.strokeStyle = color; g.lineWidth = width; g.stroke(); g.setLineDash([]);
  }
  function way(a, c, color, width, dash, head){
    const A = to(a.x, a.y, 0), C = to(c.x, c.y, 0);
    g.setLineDash(dash || []); g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round'; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(C[0], C[1]); g.stroke(); g.setLineDash([]);
    if (head){ const t = Math.atan2(C[1] - A[1], C[0] - A[0]), q = width * 3.2; g.fillStyle = color; g.beginPath(); g.moveTo(C[0] + Math.cos(t) * q * 0.6, C[1] + Math.sin(t) * q * 0.6); g.lineTo(C[0] + Math.cos(t + 2.5) * q, C[1] + Math.sin(t + 2.5) * q); g.lineTo(C[0] + Math.cos(t - 2.5) * q, C[1] + Math.sin(t - 2.5) * q); g.fill(); }
  }
  function ball(p){
    const z = p.z || 0, s = to(p.x, p.y, z + 0.3), f = to(p.x, p.y, 0), r = Math.max(3, s[2] * 0.42);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(f[0] + r * 0.3, f[1] + 1, r * 1.1, r * 0.45, 0, 0, TAU); g.fill();
    const c = g.createRadialGradient(s[0] - r * 0.3, s[1] - r * 0.4, r * 0.1, s[0], s[1], r); c.addColorStop(0, '#fff'); c.addColorStop(0.7, '#e7ebee'); c.addColorStop(1, '#9aa5ad');
    g.fillStyle = c; g.beginPath(); g.arc(s[0], s[1], r, 0, TAU); g.fill();
    const a = (p.spin || 0); g.fillStyle = '#1a2126';
    for (let i = 0; i < 3; i++){ const t = a + i * TAU / 3; g.beginPath(); g.arc(s[0] + Math.cos(t) * r * 0.55, s[1] + Math.sin(t) * r * 0.55, r * 0.26, 0, TAU); g.fill(); }
  }
  /* A sign over somebody's head. */
  function tag(p, text, color, ink){
    const s = to(p.x, p.y, 0), u = s[2] * BIG, y = s[1] - 2.02 * u, size = Math.max(15, u * 0.42);
    g.font = `900 ${size}px "Barlow Condensed","Cairo",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const wd = Math.max(size * 1.25, g.measureText(text).width + size * 0.8);
    g.fillStyle = color; g.beginPath(); g.moveTo(s[0] - 4, y + size * 0.6); g.lineTo(s[0], y + size * 0.95); g.lineTo(s[0] + 4, y + size * 0.6); g.fill();
    g.beginPath(); if (g.roundRect) g.roundRect(s[0] - wd / 2, y - size * 0.7, wd, size * 1.35, size * 0.4); else g.rect(s[0] - wd / 2, y - size * 0.7, wd, size * 1.35); g.fill();
    g.fillStyle = ink || '#10231f'; g.fillText(text, s[0], y + 1);
  }
  /* Number signs for several players: above the heads, pushed apart so none hides another, each with a line to its man. */
  function signs(list, color, ink, size){
    const wd = size * 1.5, hg = size * 1.3, all = list.map(([p, text]) => { const s = to(p.x, p.y, 0), u = s[2] * BIG, top = s[1] - 1.95 * u; return { hx: s[0], hy: top, x: s[0], y: top - size * 1.05, text }; });
    for (let n = 0; n < 12; n++){
      all.forEach((a, i) => all.slice(i + 1).forEach(c => {
        const dx = c.x - a.x, dy = c.y - a.y, px = wd + 3 - Math.abs(dx), py = hg + 3 - Math.abs(dy);
        if (px <= 0 || py <= 0) return;
        if (px < py){ const k = px / 2 * (dx < 0 ? -1 : 1); a.x -= k; c.x += k; } else if (dy < 0) c.y -= py; else a.y -= py;
      }));
      all.forEach(a => { a.x = Math.min(w - wd / 2 - 4, Math.max(wd / 2 + 4, a.x)); });
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.font = `900 ${size}px "Barlow Condensed","Arial Narrow",sans-serif`;
    g.strokeStyle = color; g.lineWidth = 3; g.lineCap = 'round';
    all.forEach(a => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.hx, a.hy); g.stroke(); });
    all.forEach(a => {
      g.fillStyle = color; g.beginPath(); if (g.roundRect) g.roundRect(a.x - wd / 2, a.y - hg / 2, wd, hg, size * 0.35); else g.rect(a.x - wd / 2, a.y - hg / 2, wd, hg); g.fill();
      g.fillStyle = ink; g.fillText(a.text, a.x, a.y + 1);
    });
  }
  /* The VAR wall: a see-through curtain standing on the offside line. */
  function curtain(y, k){
    const s = 34 * k;
    poly(g, [[34 - s, y, 0], [34 + s, y, 0], [34 + s, y, 4.6], [34 - s, y, 4.6]], true); g.fillStyle = 'rgba(64,180,255,.2)'; g.fill();
    poly(g, [[34 - s, y], [34 + s, y]]); g.strokeStyle = '#59c8ff'; g.lineWidth = 2.5; g.stroke();
  }

  /* draw({ cam, men, ball, under(api), over(api), dark }) */
  function draw(scene){
    size();
    if (!w) return;
    look(scene.cam);
    const still = CAMS[scene.still], key = still ? scene.still : '';
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (key){
      if (key !== backKey){ b.setTransform(ratio, 0, 0, ratio, 0, 0); b.clearRect(0, 0, w, h); stadium(b); backKey = key; }
      g.drawImage(back, 0, 0, w, h);
    } else stadium(g);
    const api = { ring, way, tag, signs, curtain, to, g, w, h };
    scene.men.forEach(shadow);
    if (scene.under) scene.under(api);
    scene.men.slice().sort((p, q) => to(q.x, q.y, 0)[3] - to(p.x, p.y, 0)[3]).forEach(person);
    if (scene.ball) ball(scene.ball);
    if (scene.over) scene.over(api);
    if (scene.dark){ g.fillStyle = `rgba(3,10,8,${scene.dark})`; g.fillRect(0, 0, w, h); }
  }
  return { draw, ground, to, near(p, px, py){ const s = to(p.x, p.y, 0); return Math.hypot(s[0] - px, s[1] - 0.8 * s[2] * BIG - py) / (s[2] * BIG); } };
}
const between = (a, b, k) => ({ eye: a.eye.map((v, i) => mix(v, b.eye[i], k)), to: a.to.map((v, i) => mix(v, b.to[i], k)), wide: mix(a.wide, b.wide, k) });
window.TB_MAESTRO_PITCH = { create, CAMS, between, KITS };
})();
