/* WHAT'S NEW: the updates players are told about, newest first. Add one here with every update they can notice.
   A new id opens the note once on every phone. To add to today's note without opening it again, keep its id.
   id: unique, made of the date. items: an emoji, then [title, text] in English and in Arabic. */
(function(){
'use strict';
const UPDATES = [
  { id: '2027-01-01-2', date: '2027-01-01', items: [
    { ico: '🧭', en: ['Career Path: 287 new footballers', 'There are now 391 careers to guess, so the same ones stop coming back.'],
      ar: ['مسيرة نجم: 287 لاعبًا جديدًا', 'أصبح هناك 391 مسيرة للتخمين، فلن تتكرر المسيرات نفسها.'] }
  ] },
  { id: '2027-01-01', date: '2027-01-01', items: [
    { ico: '🃏', en: ['Link-Up: 83 new cards', '62 footballers, 11 coaches, 8 clubs such as Tottenham and Benfica, plus Morocco and Uruguay.'],
      ar: ['لينك أب: 83 بطاقة جديدة', '62 لاعبًا و11 مدربًا و8 أندية مثل توتنهام وبنفيكا، مع المغرب والأوروغواي.'] },
    { ico: '⚡', en: ['Career Path: answer faster', 'Tap a footballer’s name and your answer is sent. The list now stays above your keyboard.'],
      ar: ['مسيرة نجم: أجب أسرع', 'اضغط على اسم اللاعب فتُرسل إجابتك فورًا. والقائمة تبقى الآن فوق لوحة المفاتيح.'] },
    { ico: '🏆', en: ['This week’s winners, always up to date', 'The table on the home page now refreshes by itself.'],
      ar: ['الفائزون هذا الأسبوع أولًا بأول', 'الجدول في الصفحة الرئيسية يتحدّث الآن وحده.'] }
  ] },
  { id: '2026-12-29', date: '2026-12-29', items: [
    { ico: '📅', en: ['Weekly leaderboard', 'Win an online match against friends and your name goes on the home page.'],
      ar: ['ترتيب أسبوعي', 'افز بمباراة أونلاين على أصدقائك ليظهر اسمك في الصفحة الرئيسية.'] },
    { ico: '📊', en: ['Tournament table', 'Open it at any time, even during a match.'],
      ar: ['جدول الدورة', 'افتحه في أي وقت، حتى أثناء المباراة.'] }
  ] }
];
if (typeof module !== 'undefined' && module.exports) module.exports = UPDATES;
else window.TB_NEWS = UPDATES;
})();
