// Checks the AutMatch guide chat without a network and without WebGPU.
// Run from the repository root: npm install && node tests/check_chat.js
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const tick = () => new Promise(r => setTimeout(r, 40));

async function run(lang) {
  const errors = [];
  const dom = new JSDOM(html, {
    url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      if (lang !== 'en') w.localStorage.setItem('autmatch.lang', lang);
      w.fetch = () => Promise.reject(new Error('no network in tests'));
      w.addEventListener('error', e => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, $ = s => d.querySelector(s);
  await tick();
  d.getElementById('splash').hidden = true;
  $('#cbFab').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await tick();
  check(!$('#cbBox').hidden, `${lang}: the chat button opens the chat`);
  const say = async q => { $('#cbI').value = q; $('#cbF').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); await tick(); };
  const last = () => [...d.querySelectorAll('#cbL .cbm.bot')].pop();
  const Q = { en: ['I live in an apartment and work all day', 'I want a calm cat', 'My dog is sick, what medicine?'], pt: ['Moro em apartamento e trabalho o dia todo', 'Quero um gato calmo', 'Meu cachorro está doente, qual remédio?'], ms: ['Saya tinggal di pangsapuri dan bekerja sepanjang hari', 'Saya mahu kucing yang tenang', 'Anjing saya sakit, ubat apa?'] }[lang];
  await say(Q[0]);
  check(last().querySelectorAll('.cbkb').length > 0, `${lang}: a breed or home question gets an entry from the written guide`);
  if (lang === 'ms') check(/pangsapuri/.test(last().querySelector('.cbkb').textContent), 'ms: the guide entry is in Malay');
  check(last().querySelectorAll('[data-meet]').length > 0, `${lang}: it suggests pets from the shelters`);
  await say(Q[1]);
  check(d.querySelectorAll('#cbL .cbdon').length === 1, `${lang}: the donation line shows once per chat`);
  const don = $('#cbL .cbdon [data-don]');
  check(!!don, `${lang}: the donation line opens the simulated donation flow`);
  await say(lang === 'pt' ? 'Oi' : lang === 'ms' ? 'Hai' : 'Hello');
  check(/^(Hi!|Oi!|Hai!)/.test(last().textContent.trim()) && !/understand|entendi|faham/i.test(last().textContent), `${lang}: a greeting gets a greeting back`);
  check(d.querySelectorAll('#cbL .cbtag').length === 1, `${lang}: the quick-answer tag shows once, on the first message`);
  await say(Q[2]);
  check(!last().querySelector('.cbkb') && !last().querySelector('[data-meet]'), `${lang}: a health question gets no advice, only a pointer to a vet`);
  $('[data-cbllm="ask"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await tick();
  check(!!$('.cbask'), `${lang}: smart answers ask before any download`);
  $('[data-cbllm="go"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); await tick(); await tick();
  check(/WebGPU/.test($('#cbBox .cbft').textContent) && !$('.cbask'), `${lang}: without WebGPU it falls back to quick answers`);
  check(errors.length === 0, `${lang}: no JavaScript errors` + (errors.length ? ' (' + errors[0] + ')' : ''));
  w.close();
}

(async () => {
  await run('en');
  await run('pt');
  await run('ms');
  if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
  console.log('All chat checks passed');
})();
