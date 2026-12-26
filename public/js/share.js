/* SHARE THE RESULT — draws the end of a match as a picture and hands it to the phone's share menu
   (WhatsApp, Instagram...). Where sharing files isn't possible, the picture is saved instead. */
(function(){
'use strict';
const TB = window.TB;
const { t, isRTL } = window.TB_I18N;
const W = 1080, H = 1350;
const STEPS = [[540, 300, '#ffd34d'], [230, 215, '#cfd8dc'], [850, 160, '#d98f52']];      // 1st, 2nd, 3rd: centre, height, colour

const round = (g, x, y, w, h, r) => (g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h));     // older iPhones: square corners

/* o: { game, title, rows: [{ name, color, ci, letters, note }] } best first, up to three. */
function draw(o){
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = W; c.height = H;
  const face = getComputedStyle(document.documentElement).getPropertyValue('--font-d') || 'sans-serif';
  const text = (s, x, y, size, color, max, weight) => {
    let px = size;
    const set = () => { g.font = `${weight || 900} ${px}px ${face}`; };
    set();
    while (px > 24 && g.measureText(s).width > max){ px -= 3; set(); }
    g.fillStyle = color; g.fillText(s, x, y);
  };
  g.textAlign = 'center'; g.direction = isRTL() ? 'rtl' : 'ltr';
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0f4a2c'); bg.addColorStop(1, '#04120b');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.035)';
  for (let i = 0; i < 6; i += 2) g.fillRect(i * W / 6, 0, W / 6, H);
  g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 6;
  g.beginPath(); g.arc(W / 2, H, 420, Math.PI, 0); g.stroke();
  text('RAKCHA KOURAA', W / 2, 130, 84, '#c6ff3a', 900);
  text(o.game, W / 2, 196, 44, '#cfe5d6', 900, 700);
  g.font = '150px sans-serif'; g.fillText('🏆', W / 2, 380);
  text(o.title, W / 2, 490, 92, '#ffffff', 980);
  const floor = 1190;
  const shift = o.rows.length === 2 ? 155 : 0;             // two players: centre the pair
  o.rows.slice(0, 3).forEach((r, i) => {
    const [at, h, color] = STEPS[i], x = at + shift, top = floor - h, y = top - 170;
    g.fillStyle = color; g.beginPath(); round(g, x - 145, top, 290, h, [22, 22, 0, 0]); g.fill();
    text(String(r.place), x, top + 105, 100, 'rgba(0,0,0,.65)', 200);
    g.fillStyle = r.color; g.beginPath(); round(g, x - 58, y - 60, 116, 116, 30); g.fill();
    text(r.letters, x, y + 18, 54, r.ci, 100);
    text(r.name, x, top - 52, 46, '#ffffff', 280);
    text(r.note, x, top - 14, 30, '#cfe5d6', 280, 700);
  });
  text(t('sh.play'), W / 2, 1256, 36, '#cfe5d6', 900, 700);
  g.direction = 'ltr';
  text(location.host, W / 2, 1314, 52, '#c6ff3a', 900);
  return c;
}
async function shareResult(o){
  try { await document.fonts.ready; } catch (e) {}
  const blob = await new Promise(done => draw(o).toBlob(done, 'image/png'));
  if (!blob) return;
  const file = new File([blob], 'rakcha-kouraa.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })){
    try { await navigator.share({ files: [file] }); return; }
    catch (e){ if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  TB.toast(t('sh.saved'));
}
TB.shareResult = shareResult;
})();
