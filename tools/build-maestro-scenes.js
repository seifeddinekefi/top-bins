'use strict';
/* Finds fair killer passes and build-up puzzles and writes public/js/maestro-scenes.js. Takes a few minutes with one process:
   node tools/build-maestro-scenes.js 120. Run it again after changing the numbers in maestro-play.js.
   Only one of the two, and the other stays as it is: node tools/build-maestro-scenes.js 120 killer */
const fs = require('fs'), path = require('path'), { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os');
const P = require('../public/js/maestro-play.js');
if (!isMainThread){
  const { kind, d, n, from } = workerData, rows = [];
  for (let seed = from; rows.length < n; seed++){
    const s = (kind === 'killer' ? P.drawKiller : P.drawPlan)(P.dice(seed), d), ok = kind === 'killer' ? P.checkKiller(s, P.dice(seed + 7)) : P.checkPlan(s);
    if (ok) rows.push(kind === 'killer' ? [seed].concat(ok) : [seed]);
  }
  parentPort.postMessage(rows);
} else {
  const n = Number(process.argv[2]) || 120, out = { killer: [[], [], []], plan: [[], [], []] }, jobs = [], parts = 4, only = process.argv[3];
  const old = only && require('../public/js/maestro-scenes.js');
  ['killer', 'plan'].forEach(kind => (only && kind !== only ? (out[kind] = old[kind], []) : [0, 1, 2]).forEach(d => { for (let i = 0; i < parts; i++) jobs.push({ kind, d, n: Math.ceil(n / parts), from: 1 + i * 1e8 }); }));
  let busy = 0;
  const next = () => {
    if (!jobs.length){ if (!busy) write(); return; }
    const job = jobs.shift(); busy++;
    new Worker(__filename, { workerData: job }).on('message', rows => { out[job.kind][job.d].push(...rows); }).on('exit', () => { busy--; next(); });
  };
  const write = () => {
    fs.writeFileSync(path.join(__dirname, '..', 'public', 'js', 'maestro-scenes.js'), `/* EL MAESTRO — killer passes and build-up puzzles that were checked to be fair. Made by tools/build-maestro-scenes.js.
   By difficulty. Killer pass: [seed, best moment in tenths of a second, x, y]. Build-up: [seed]. */
(function(root, data){
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.TB_MAESTRO_SCENES = data;
})(typeof self !== 'undefined' ? self : this, ${JSON.stringify(out).replace(/\]\],/g, ']],\n')});
`);
    console.log('written', Object.keys(out).map(k => k + ' ' + out[k].map(x => x.length)).join(', '));
  };
  for (let i = 0; i < Math.max(1, os.cpus().length); i++) next();
}
