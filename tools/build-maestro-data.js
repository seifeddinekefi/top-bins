'use strict';
/* Writes public/js/maestro-data.js: the careers El Maestro asks about, copied from lib/career-data.js so that the game
   runs on the phone alone. Run it again after changing that file (tools/test-maestro.js notices when you forget). */
const fs = require('fs'), path = require('path');
const { CAREERS, CLUBS, WELL_KNOWN } = require('../lib/career-data.js');
const { STARS } = require('../public/js/mystery-data.js');

function build(){
  const people = {}, clubs = {};
  Object.keys(CAREERS).forEach(id => {
    people[id] = CAREERS[id].map(c => c.key).filter((k, i, a) => k !== a[i - 1]);
    people[id].forEach(k => { clubs[k] = CLUBS[k]; });
  });
  const famous = Object.keys(CAREERS).filter(id => STARS.easy.includes(id) || WELL_KNOWN.includes(id));
  return `/* EL MAESTRO — careers and clubs. Made by tools/build-maestro-data.js from lib/career-data.js: don't edit by hand.
   people: clubs in order. famous: the household names. clubs: [English, Arabic]. */
(function(root, data){
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.TB_MAESTRO_DATA = data;
})(typeof self !== 'undefined' ? self : this, (() => {
const people = {};
${JSON.stringify(Object.keys(people).map(id => id + ' ' + people[id].join(' ')).join('\n')).replace(/\\n/g, '\\n\\\n')}.split('\\n').forEach(row => { const [id, ...clubs] = row.split(' '); people[id] = clubs; });
return { people,
famous: '${famous.join(' ')}'.split(' '),
clubs: ${JSON.stringify(clubs).replace(/\],/g, '],\n')} };
})());
`;
}
const FILE = path.join(__dirname, '..', 'public', 'js', 'maestro-data.js');
if (require.main === module) fs.writeFileSync(FILE, build());
module.exports = { build, FILE };
