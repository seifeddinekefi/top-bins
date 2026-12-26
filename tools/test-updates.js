'use strict';
/* An update must wait for people who are playing: the server's /busy and scripts/wait-quiet.js. */
const path = require('path');
const { spawn } = require('child_process');
const WebSocket = require('ws');
const ROOT = path.join(__dirname, '..'), PORT = 3919, SITE = `http://127.0.0.1:${PORT}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let passed = 0, failed = 0;
function ok(cond, label){ if (cond) passed++; else { failed++; console.error('  ✗ ' + label); } }

async function client(){
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}`), msgs = [];
  ws.on('message', d => msgs.push(JSON.parse(d)));
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  return {
    ws, send: o => ws.send(JSON.stringify(o)),
    async wait(f){ for (let i = 0; i < 100; i++){ const m = msgs.find(f); if (m) return m; await sleep(30); } throw new Error('no message: ' + f); }
  };
}
const busyText = async () => (await fetch(SITE + '/busy')).text();
const busy = async () => JSON.parse(await busyText()).rooms;
function update(env){
  return new Promise(done => {
    const p = spawn(process.execPath, [path.join(ROOT, 'scripts/wait-quiet.js')], { env: { ...process.env, SITE, EVERY_MS: '100', FORCE: '', ...env } });
    let out = ''; p.stdout.on('data', d => { out += d; }); p.on('close', code => done({ code, out }));
  });
}
async function run(){
  for (let i = 0; i < 50; i++){ try { await busy(); break; } catch (e){ await sleep(100); } }
  ok(await busy() === 0, 'an empty site is quiet');
  const A = await client(), B = await client();
  A.send({ type: 'create', game: 'cards', name: 'Ana' });
  const code = (await A.wait(m => m.type === 'lobby')).code;
  ok(await busy() === 0, 'one person alone in a room holds nothing back');
  B.send({ type: 'join', code, name: 'Ben' });
  await A.wait(m => m.type === 'lobby' && m.players.length === 2);
  ok(await busy() === 1, 'a group getting ready counts');
  await sleep(700);
  ok(await busy() === 0, 'a group that does nothing for a while does not');
  A.send({ type: 'start' }); await A.wait(m => m.type === 'cardsState');
  await sleep(700);
  ok(await busy() === 1, 'a match counts, however long they think');
  ok(!(await busyText()).includes(code), 'nothing says which room');
  let done = false;
  const waiting = update({}).then(r => { done = true; return r; });
  const [urgent, late, gone] = await Promise.all([update({ FORCE: 'true' }), update({ MAX_MS: '300' }), update({ SITE: 'http://127.0.0.1:9' })]);
  ok(urgent.code === 0 && /Urgent/.test(urgent.out), 'an urgent update does not wait');
  ok(late.code === 0 && /long enough/.test(late.out), 'no update waits forever');
  ok(gone.code === 0 && /No answer/.test(gone.out), 'a site that does not answer is updated');
  ok(!done, 'an update waits while they play');
  A.send({ type: 'leave' }); B.send({ type: 'leave' });
  const r = await waiting;
  ok(r.code === 0 && /in use/.test(r.out) && /Nobody/.test(r.out), 'it goes ahead when they leave');
  A.ws.close(); B.ws.close();
}
const server = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), LIVE_DATA: 'off', GROUP_ACTIVE_MS: '500' }, stdio: 'ignore' });
const stop = setTimeout(() => { console.error('  ✗ took too long'); server.kill(); process.exit(1); }, 30000);
run().catch(e => { failed++; console.error('  ✗ ' + e.message); }).then(() => {
  clearTimeout(stop); server.kill();
  console.log(`Updates: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
});
