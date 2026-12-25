'use strict';
/* Tonight's trophies, kept per phone so that a new room does not start the scoreboard again.
   A browser can't read a phone's MAC address, so each browser makes a random id once and sends it with
   "create" and "join". It is never shown to other players. The phone also keeps a copy of its own total,
   used only when this server has restarted and forgotten it. */
const NIGHT_MS = 12 * 60 * 60 * 1000;   // a night ends after this long without playing
const MAX_PHONES = 5000, MAX_WINS = 99;

function create(clock){
  const now = clock || Date.now, phones = new Map();   // device id -> { wins, at }, oldest first
  function put(id, wins){
    phones.delete(id);
    phones.set(id, { wins, at: now() });
    if (phones.size > MAX_PHONES) phones.delete(phones.keys().next().value);
  }
  return {
    cleanId(id){ return typeof id === 'string' && /^[a-z0-9]{16,40}$/i.test(id) ? id : null; },
    /* Trophies this phone brings into a room. claimed = the phone's own copy. */
    arrive(id, claimed){
      const known = phones.get(id), n = Math.floor(Number(claimed));
      const wins = known && now() - known.at < NIGHT_MS ? known.wins : n > 0 ? Math.min(n, MAX_WINS) : 0;
      put(id, wins);
      return wins;
    },
    save(id, wins){ if (id) put(id, wins); }
  };
}
module.exports = { create, NIGHT_MS };
