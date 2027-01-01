/* "Report a problem": a short message to the site's owner, through the visitor counter (js/counter.js).
   Any element with data-report="<where>" opens it. */
(function(){
'use strict';
const TB = window.TB;
const { $, esc, Sound } = TB;
const { t } = window.TB_I18N;
const KINDS = { bug: 'rp.bug', fact: 'rp.fact', idea: 'rp.idea' };
let kind = 'bug', where = '', sending = false;

function render(){
  $('rp-kinds').innerHTML = Object.keys(KINDS).map(k => `<button type="button" data-kind="${k}" class="${k === kind ? 'active' : ''}" aria-pressed="${k === kind}">${esc(t(KINDS[k]))}</button>`).join('');
  $('rp-label').textContent = t(kind === 'idea' ? 'rp.ideaLabel' : 'rp.label');
  $('rp-text').placeholder = t(kind === 'idea' ? 'rp.ideaPh' : 'rp.ph');
  $('rp-send').textContent = t(sending ? 'rp.sending' : 'rp.send');
  $('rp-send').disabled = sending;
}
function open(from, about){
  Sound.pop();
  where = from;
  if (about) kind = about;
  $('rp-ask').hidden = false; $('rp-send').hidden = false; $('rp-done').hidden = true; $('rp-err').hidden = true;
  render();
  TB.showSheet($('report-sheet'));
}
function fail(key){ $('rp-err').textContent = t(key); $('rp-err').hidden = false; }
function send(e){
  e.preventDefault();
  if (sending) return;
  const text = $('rp-text').value.replace(/\s+/g, ' ').trim();
  if (text.length < 3){ fail('rp.need'); $('rp-text').focus(); return; }
  sending = true; $('rp-err').hidden = true; render();
  TB.count.report(kind, text, where).then(() => {
    $('rp-text').value = '';
    $('rp-done').textContent = t('rp.done');
    $('rp-ask').hidden = true; $('rp-send').hidden = true; $('rp-done').hidden = false;
  }, () => fail('rp.failed')).then(() => { sending = false; render(); });
}

TB.openReport = open;
document.addEventListener('click', e => { const b = e.target.closest('[data-report]'); if (b) open(b.dataset.report); });
$('rp-kinds').addEventListener('click', e => {
  const b = e.target.closest('[data-kind]'); if (!b) return;
  kind = b.dataset.kind; render();
  $('rp-kinds').querySelector('.active').focus();
});
$('rp-form').addEventListener('submit', send);
window.TB_I18N.onLangChange(render);
})();
