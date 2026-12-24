'use strict';
/* Checks that every $('id') / getElementById('id') used by JS exists in index.html (or is generated dynamically). */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const jsDir = path.join(root, 'js');
const allJs = fs.readdirSync(jsDir).filter(f => f.endsWith('.js') && f !== 'i18n.js').map(f => ({ f, src: fs.readFileSync(path.join(jsDir, f), 'utf8') }));
const htmlIds = new Set();
html.replace(/\bid="([^"]+)"/g, (m, id) => { htmlIds.add(id); return m; });
const jsIds = new Set();
allJs.forEach(x => { x.src.replace(/\bid="([^"$]+)"/g, (m, id) => { jsIds.add(id); return m; }); });

let bad = 0;
allJs.forEach(({ f, src }) => {
  const ids = new Set();
  src.replace(/(?<!\$)\$\(\s*'([^']+)'\s*\)/g, (m, id) => { ids.add(id); return m; });
  src.replace(/getElementById\(\s*'([^']+)'\s*\)/g, (m, id) => { ids.add(id); return m; });
  ids.forEach(id => {
    if (!htmlIds.has(id) && !jsIds.has(id)){
      console.log('  missing id: #' + id + '  (used in ' + f + ')');
      bad++;
    }
  });
});
// querySelector('#id')
allJs.forEach(({ f, src }) => {
  src.replace(/querySelector(?:All)?\(\s*'#([a-zA-Z0-9_-]+)'/g, (m, id) => {
    if (!htmlIds.has(id) && !jsIds.has(id)){ console.log('  missing id (qs): #' + id + '  (used in ' + f + ')'); bad++; }
    return m;
  });
});
console.log(bad ? `Found ${bad} missing ids.` : 'All referenced IDs exist.');
if (bad) process.exitCode = 1;
