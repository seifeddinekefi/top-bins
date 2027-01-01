/* SHIRTS AND SHIELDS, drawn as SVG. Colours only: never a real badge, a real shirt design or a sponsor.
   A kit is [pattern, colour, second colour, lettering]. The size comes from --art (app.css).
   window.TB_ART: shirt(kit, letters), club(kit, name), hidden(). */
(function(){
'use strict';
const BODY = 'M35 9C40 19 60 19 65 9L77 14C75 23 74 31 74 40 74 60 75 77 76 91 60 96 40 96 24 91 25 77 26 60 26 40 26 31 25 23 23 14Z';
const SLEEVE = 'M23 14C15 17 10 23 7 31L2 46Q10 53 20.5 54L26 41C26 31 25 23 23 14Z';
const CUFF = 'M3.7 41L2 46Q10 53 20.5 54L22.6 48.8Q12 48 3.7 41Z';
const COLLAR = 'M35 9L39 7C43 14.5 57 14.5 61 7L65 9C60 19.5 40 19.5 35 9Z';
const SHAPES = {
  a: 'M50 3C62 9 76 11 90 10 92 52 82 80 50 97 18 80 8 52 10 10 24 11 38 9 50 3Z',
  b: 'M12 6H88V54C88 76 68 86 50 97 32 86 12 76 12 54Z',
  c: 'M50 3A47 47 0 1 1 49.9 3Z',
  d: 'M50 3L66 9 90 8C86 24 92 36 90 54 87 78 66 88 50 97 34 88 13 78 10 54 8 36 14 24 10 8L34 9Z'
};
/* Letters, shape and g(old) or s(ilver) rim. The shapes are deliberately not the ones on the clubs' real badges. */
const CLUBS = {};
`
Real Madrid|RMA a g
Barcelona|BAR c g
Manchester United|MUN b s
Manchester City|MCI b s
Liverpool|LIV c s
Chelsea|CHE b s
Arsenal|ARS c s
Bayern Munich|BAY a s
Juventus|JUV c g
Paris Saint-Germain|PSG d g
Inter Milan|INT b s
AC Milan|MIL c s
Atlético Madrid|ATL c s
Borussia Dortmund|DOR a s
Napoli|NAP b s
Roma|ROM c g
Marseille|MAR d s
Ajax|AJA d s
Porto|POR c g
Tottenham Hotspur|TOT b s
Bayer Leverkusen|LEV a s
Sevilla|SEV c s
Valencia|VAL c g
Fiorentina|FIO a g
Monaco|MON c g
Benfica|BEN d g
Sporting CP|SPO c s
D.C. United|DCU a s
Shanghai Shenhua|SHE b s
`.trim().split('\n').forEach(row => { const [name, look] = row.split('|'); CLUBS[name] = look.split(' '); });

/* Any other club: PSV, or first letters of its words, or the start of its only word. */
function lettersOf(name){
  const words = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/^Al[- ]/, '').split(/[\s-]+/).filter(w => /^[A-Za-z]/.test(w) && w !== 'FC');
  const caps = words.find(w => /^[A-Z]{3,4}$/.test(w));
  if (caps) return caps;
  if (words.length < 2) return (words[0] || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
  return words.map(w => /^[A-Z]{2}$/.test(w) ? w : w[0]).join('').slice(0, 3).toUpperCase();
}
function lookOf(name){
  if (CLUBS[name]) return CLUBS[name];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return [lettersOf(name), 'abcd'[h % 4], h % 3 ? 's' : 'g'];
}

const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stop = (at, color, op) => `<stop offset="${at}" stop-color="${color}"${op == null ? '' : ` stop-opacity="${op}"`}/>`;
/* Shared by every drawing on the page. Not display:none, which would switch the gradients off. */
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<clipPath id="ka-body"><path d="${BODY}"/></clipPath><clipPath id="ka-sleeve"><path d="${SLEEVE}"/></clipPath>
${Object.keys(SHAPES).map(k => `<clipPath id="ka-in-${k}"><path d="${SHAPES[k]}" transform="translate(6.5 6.5) scale(.87)"/></clipPath>`).join('')}
<linearGradient id="ka-side">${stop(0, '#000', .42)}${stop(.22, '#000', .08)}${stop(.4, '#fff', .26)}${stop(.62, '#fff', 0)}${stop(1, '#000', .46)}</linearGradient>
<linearGradient id="ka-down" x2="0" y2="1">${stop(0, '#fff', .2)}${stop(.35, '#fff', 0)}${stop(1, '#000', .34)}</linearGradient>
<linearGradient id="ka-arm" x2=".9" y2="1">${stop(0, '#fff', .28)}${stop(.5, '#000', .05)}${stop(1, '#000', .5)}</linearGradient>
<linearGradient id="ka-s" x2=".7" y2="1">${stop(0, '#fff')}${stop(.3, '#b9c4c9')}${stop(.5, '#f7fafb')}${stop(.72, '#7d8a91')}${stop(1, '#dfe6e9')}</linearGradient>
<linearGradient id="ka-g" x2=".7" y2="1">${stop(0, '#fff3bf')}${stop(.3, '#d9a52e')}${stop(.5, '#ffeaa0')}${stop(.74, '#9a6a10')}${stop(1, '#f3cf6b')}</linearGradient>
<linearGradient id="ka-gloss" x2="0" y2="1">${stop(0, '#fff', .5)}${stop(1, '#fff', .04)}</linearGradient>
</defs></svg>`;

const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
function pattern(kind, a, b, shirt){
  const all = rect(0, 0, 100, 100, a);
  if (kind === 'stripes') return all + (shirt ? [30.6, 46.1, 61.6].map(x => rect(x, 0, 7.8, 100, b)) : [17, 39, 61, 83].map(x => rect(x, 0, 11, 100, b))).join('');
  if (kind === 'halves') return all + rect(50, 0, 50, 100, b);
  if (kind === 'band') return all + (shirt ? rect(41, 0, 18, 100, b) : rect(35, 0, 30, 100, b));
  if (kind === 'sides') return all + (shirt ? rect(24, 0, 6, 100, b) + rect(70, 0, 6, 100, b) : rect(0, 0, 26, 100, b) + rect(74, 0, 26, 100, b));
  if (kind === 'chief') return all + (shirt ? `<path d="M20 0H80V26Q50 38 20 26Z" fill="${b}"/>` : rect(0, 0, 100, 34, b));
  if (kind === 'base') return all + (shirt ? `<path d="M24 100V62L31 100ZM76 100V62L69 100Z" fill="${b}"/>${rect(0, 86, 100, 14, b)}` : `<path d="M0 66L50 78 100 66V100H0Z" fill="${b}"/>`);
  if (kind === 'checks'){
    const size = shirt ? 10 : 12.5; let out = '';
    for (let y = 0; y < 10; y++) for (let x = (y + 1) % 2; x < 10; x += 2) out += `M${x * size} ${y * size}h${size}v${size}h-${size}z`;
    return `${all}<path d="${out}" fill="${b}"/>`;
  }
  return all + (shirt && kind === 'trim' ? `<path d="M23 14Q28 40 25 95L28.5 95Q30 40 23 14ZM77 14Q72 40 75 95L71.5 95Q70 40 77 14Z" fill="${b}"/>` : '');
}
const FOLDS = '<g fill="none" stroke-linecap="round"><path d="M27 42Q35 47 39 57M73 42Q64 48 61 58M27 60Q38 66 44 78M73 62Q63 68 58 81M30 88Q36 80 34 70" stroke="#000" stroke-opacity=".17" stroke-width="2.2"/><path d="M28.5 40.500Q37 45 41 55M71.5 40.500Q63 46 59.5 56M29 58.500Q40 64 46 76" stroke="#fff" stroke-opacity=".2" stroke-width="1.3"/></g>';
const letters = (text, y, size, fill, edge, width) => `<text x="50" y="${y}" text-anchor="middle" font-size="${size}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width="${width}" stroke-linejoin="round" paint-order="stroke"` : ''}>${esc(text)}</text>`;
const draw = (cls, inner) => `<svg class="art ${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${inner}</svg>`;

function shirt([kind, a, b, ink], text){
  const arms = kind === 'halves' ? [a, b] : kind === 'sides' ? [b, b] : [a, a];
  const cuffs = kind === 'halves' ? [b, a] : kind === 'sides' ? [a, a] : [b, b];
  const sleeve = i => `<g${i ? ' transform="translate(100) scale(-1 1)"' : ''}><g clip-path="url(#ka-sleeve)">${kind === 'checks' ? pattern(kind, a, b, true) : rect(0, 0, 30, 60, arms[i])}<path d="${CUFF}" fill="${cuffs[i]}"/></g><path d="${SLEEVE}" fill="url(#ka-arm)"/></g>`;
  const busy = kind === 'stripes' || kind === 'checks' || kind === 'halves';                 // lettering needs an edge to stay readable
  return draw('shirt', `${sleeve(0)}${sleeve(1)}<g clip-path="url(#ka-body)">${pattern(kind, a, b, true)}${FOLDS}${rect(22, 0, 56, 100, 'url(#ka-side)')}${rect(22, 0, 56, 100, 'url(#ka-down)')}</g>
<path d="M39 7C45 9.5 55 9.5 61 7 57 14 43 14 39 7Z" fill="#000" fill-opacity=".62"/><path d="${COLLAR}" fill="${b}"/><path d="${COLLAR}" fill="url(#ka-side)"/>
<path d="M23 14C25 23 26 31 26 41M77 14C75 23 74 31 74 41" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".9"/>${text ? letters(text, 63, 32, ink || '#fff', busy && (/^#[ef]/i.test(ink) ? '#111' : '#fff'), 5) : ''}`);
}
function shield([kind, a, b], text, shape, rim){
  const path = SHAPES[shape];
  return draw('shield', `<path d="${path}" fill="url(#ka-${rim})"/><path d="${path}" transform="translate(4 4) scale(.92)" fill="#0b1512"/><g clip-path="url(#ka-in-${shape})">${pattern(kind, a, b, false)}${kind === 'trim' ? `<path d="${path}" transform="translate(6.5 6.5) scale(.87)" fill="none" stroke="${b}" stroke-width="15"/>` : ''}<path d="M0 0H100V34Q50 52 0 62Z" fill="url(#ka-gloss)" opacity=".55"/>${rect(0, 0, 100, 100, 'url(#ka-down)')}</g>${letters(text, text.length > 2 ? 61 : 64, [0, 48, 42, 33, 27][text.length], '#fff', '#0a1210', 8)}`);
}
/* kit: null for a club without known colours. */
const club = (kit, name) => shield(kit || ['plain', '#3c5a4d', '#3c5a4d'], ...lookOf(name));
const hidden = () => shield(['plain', '#24453a', '#24453a'], '?', 'a', 's').replace('art shield', 'art shield hid');

window.TB_ART = { shirt, club, hidden, lettersOf };
document.body.insertAdjacentHTML('afterbegin', DEFS);
/* Pictures written into the page itself: data-shirt="pattern colour second lettering text", data-club="pattern colour second|name". */
document.querySelectorAll('[data-shirt]').forEach(el => { const k = el.dataset.shirt.split(' '); el.innerHTML = shirt(k, k[4]); });
document.querySelectorAll('[data-club]').forEach(el => { const [kit, name] = el.dataset.club.split('|'); el.innerHTML = club(kit.split(' '), name); });
})();
