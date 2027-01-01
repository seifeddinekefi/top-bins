'use strict';
/* Packs El Maestro into one page to try it before it is on the site: node tools/build-maestro-preview.js out.html
   It uses the site's own files; only the small script below stands in for app.js. */
const fs = require('fs'), path = require('path');
const pub = path.join(__dirname, '..', 'public'), read = f => fs.readFileSync(path.join(pub, f), 'utf8');
const SCRIPTS = ['mystery-data', 'player-search', 'i18n', 'core', 'kit-art', 'club-kits', 'maestro-data', 'maestro-coach', 'maestro-text', 'maestro-iq', 'maestro-road', 'maestro-engine', 'maestro-play', 'maestro-scenes', 'maestro-finals', 'maestro-logic', 'maestro-pitch', 'shell', 'maestro'];
const css = ['style.css', 'app.css', 'maestro.css'].map(f => `<style>${read(f)}</style>`).join('\n')          // one each, as on the site
  .replace(/url\((fonts\/[^)]+)\)/g, (m, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(pub, f)).toString('base64')})`);
const shell = `(function(){
const I = window.TB_I18N, TB = window.TB, $ = TB.$; let on = true;
window.TB_MAESTRO_PREVIEW = true;
TB.show = () => {}; TB.screen = () => 'screen-maestro';
const paint = () => { $('snd').textContent = on ? '🔊' : '🔇'; $('lng').textContent = I.getLang() === 'ar' ? 'English' : 'العربية'; document.title = I.getLang() === 'ar' ? 'المايسترو' : 'El Maestro'; };
$('snd').addEventListener('click', () => { on = !on; TB.Sound.setEnabled(on); paint(); });
$('lng').addEventListener('click', () => I.setLang(I.getLang() === 'ar' ? 'en' : 'ar'));
I.onLangChange(() => { paint(); window.TB_MAESTRO_SCREEN.rerender(); });
window.addEventListener('load', () => { I.setLang(I.getLang(), true); paint(); window.TB_MAESTRO_SCREEN.open(); });
})();`;
const code = SCRIPTS.map(n => `<script>${(n === 'shell' ? shell : read(`js/${n}.js`)).replace(/<\/script/g, '<\\/script')}</script>`).join('\n');
const page = `<!DOCTYPE html>
<html lang="en" dir="ltr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>El Maestro</title>
<meta name="claude:search" content="A football IQ quiz game played as a match, in English and Arabic. Play the killer pass, mark runners, judge offsides in the VAR room, solve IQ puzzles and answer football questions to score goals and get a football IQ. Dark green stadium look with a grumpy cartoon coach.">
${css}</head><body>
<div class="bg-pitch" aria-hidden="true"></div><div class="bg-glow" aria-hidden="true"></div>
<div id="app"><section class="screen active" id="screen-maestro"><header class="topbar"><button class="icon-btn" id="btn-em-back" type="button" aria-label="Back">←</button><h2 id="em-title" style="white-space:nowrap;font-size:1.6rem"></h2><span style="flex:1"></span>
<button class="icon-btn" id="snd" type="button" aria-label="Sound">🔊</button><button class="pill-btn" id="lng" type="button"></button></header><div id="em-root"></div></section></div>
<div id="toast" class="toast" role="status"></div><canvas id="confetti"></canvas>
${code}
</body></html>`;
fs.writeFileSync(process.argv[2] || 'maestro-preview.html', page);
console.log('written', Math.round(page.length / 1024) + ' KB');
