'use strict';
/* Holds an update back until nobody is playing. GitHub runs this after the tests, and Render deploys
   only when it has finished (autoDeployTrigger in render.yaml). It ends after an hour at the latest.
   FORCE=true skips the wait, for urgent fixes: write [now] in the commit message. */
const SITE = (process.env.SITE || 'https://rakchakoura.tech').replace(/\/+$/, '');
const EVERY_MS = Number(process.env.EVERY_MS) || 20000;
const MAX_MS = Number(process.env.MAX_MS) || 60 * 60 * 1000;
const QUIET_CHECKS = 2;              // in a row, so a short gap between two matches doesn't count
const FAILED_CHECKS = 3;             // a site that doesn't answer has no match to protect

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function roomsInUse(){
  const res = await fetch(SITE + '/busy', { signal: AbortSignal.timeout(90000), cache: 'no-store' });   // a sleeping site takes a minute to wake
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const { rooms } = await res.json();
  if (!Number.isInteger(rooms)) throw new Error('unexpected answer');
  return rooms;
}
(async () => {
  if (process.env.FORCE === 'true'){ console.log('Urgent update: not waiting.'); return; }
  const start = Date.now();
  let quiet = 0, failed = 0;
  for (;;){
    try {
      const n = await roomsInUse();
      failed = 0; quiet = n ? 0 : quiet + 1;
      console.log(n ? `${n} room(s) in use, waiting.` : 'Nobody is playing.');
    } catch (e){ quiet = 0; failed++; console.log('No answer from the site: ' + e.message); }
    if (quiet >= QUIET_CHECKS || failed >= FAILED_CHECKS){ console.log('Updating now.'); return; }
    if (Date.now() - start + EVERY_MS > MAX_MS){ console.log('Waited long enough. Updating now.'); return; }
    await sleep(EVERY_MS);
  }
})();
