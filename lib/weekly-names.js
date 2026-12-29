'use strict';
/* Two lists for the weekly leaderboard that are changed by hand.
   BY_HAND: wins from before the site counted them, under the Monday their week began. For example:
     '2026-12-28': [{ name: 'Ana', wins: 3 }, { name: 'Ben', wins: 1, cups: 1 }]
   HIDDEN: names that must not appear on the home page, for example a rude one. */
const BY_HAND = {};
const HIDDEN = [];
module.exports = { BY_HAND, HIDDEN };
