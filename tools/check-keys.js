'use strict';
/* Scans JS + HTML for i18n keys and reports any that are missing from i18n.js */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'public');
const i18nSrc = fs.readFileSync(path.join(root, 'js', 'i18n.js'), 'utf8');
const strBlock = i18nSrc.slice(i18nSrc.indexOf('const STR = {'), i18nSrc.indexOf('/* Dictionary of commentary'));
const keys = new Set();
strBlock.replace(/(?:^|[{,\s])'([a-zA-Z0-9_.]+)'\s*:/gm, (m, k) => { keys.add(k); return m; });
console.log('Defined keys:', keys.size);

const missing = new Map();
function scan(file, src){
  // direct calls: t('key') / t("key")
  src.replace(/\bt\(\s*['"]([a-zA-Z0-9_.]+)['"]/g, (m, k) => { if (!keys.has(k)) add(k, file); return m; });
  // data-i18n attributes
  src.replace(/data-i18n(?:-ph|-aria)?="([^"]+)"/g, (m, k) => { if (!keys.has(k)) add(k, file); return m; });
  // key: 'key' in maps for error codes
  src.replace(/'(on\.[a-zA-Z0-9_]+)'/g, (m, k) => { if (!keys.has(k)) add(k, file); return m; });
}
function add(k, file){
  if (!missing.has(k)) missing.set(k, new Set());
  missing.get(k).add(file);
}
const files = [];
function walk(dir){
  fs.readdirSync(dir, { withFileTypes: true }).forEach(d => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) walk(p);
    else if (/\.(js|html)$/.test(d.name)) files.push(p);
  });
}
walk(root);
files.forEach(f => {
  if (f.endsWith('i18n.js')) return;
  scan(f, fs.readFileSync(f, 'utf8'));
});

// Dynamic concatenations: gather prefix + suffix patterns like t(k + 'Sub'), where k='quiz.quick'
const dyn = new Map();
files.forEach(f => {
  if (!f.endsWith('.js')) return;
  const src = fs.readFileSync(f, 'utf8');
  // const x = [[5, 'quiz.quick'], ...]
  src.replace(/\[\s*\d+\s*,\s*'([a-zA-Z0-9_.]+)'\s*\]/g, (m, k) => {
    ['Sub'].forEach(suf => { if (!keys.has(k + suf)) add(k + suf, f); });
    return m;
  });
  // roundBtns / clockBtns map t(k + 'Sub') already covered; also array pairs of keys
  src.replace(/\bt\(\s*([a-zA-Z_$][\w$]*)\s*\+\s*'([^']+)'\s*\)/g, (m, v, suf) => {
    // find all string literals assigned around? just look for any key ending with suf
    const cands = [...keys].filter(k => k.endsWith(suf));
    if (!cands.length) add('?+' + suf, f);
    return m;
  });
});
if (!missing.size) console.log('All referenced i18n keys exist.');
else {
  console.log('MISSING KEYS:');
  missing.forEach((fs_, k) => console.log('  ' + k + '  <- ' + [...fs_].map(x => path.relative(root, x)).join(', ')));
  process.exitCode = 1;
}
