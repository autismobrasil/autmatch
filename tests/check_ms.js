// Checks the Bahasa Melayu language option and switching between the 3 languages.
// Run from the repository root: npm install && node tests/check_ms.js
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace('const S={', 'window.__ev=s=>eval(s);const S={');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const tick = () => new Promise(r => setTimeout(r, 40));

(async () => {
  const errors = [];
  const dom = new JSDOM(html, {
    url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.localStorage.setItem('autmatch.lang', 'ms');
      w.fetch = () => Promise.reject(new Error('no network in tests'));
      w.addEventListener('error', e => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, $ = s => d.querySelector(s);
  await tick();
  w.eval('window.__I18N = I18N');
  const body = () => d.body.textContent;
  check(d.documentElement.lang === 'ms', 'ms: the page language is ms');
  check(/Log masuk ke AutMatch|Seterusnya|Mula/.test(body()) || /Bantu/.test(body()), 'ms: the first screen is in Malay');
  d.getElementById('splash').hidden = true;
  const tab = $('#t-shelters');
  check(!!tab && /Rumah perlindungan/.test(tab.textContent), 'ms: the Shelters tab is in Malay');
  check(w.__I18N.tr('Choose the app language. Your choice is saved on this device.') === 'Pilih bahasa aplikasi. Pilihan anda disimpan pada peranti ini.', 'ms: a sentence is translated from the Malay list');
  check(w.__I18N.tr('Raised RM 44.00 (US$ 10.00)').includes('RM 44.00'), 'ms: amounts keep the English number format');
  // the language page offers 3 languages and says the Malay text is an AI translation
  w.__ev("S.setPage='lang';show('v-set');renderSet()"); await tick();
  const radios = [...d.querySelectorAll('input[name="lang"]')].map(r => r.value);
  check(radios.join(',') === 'en,pt,ms', 'the language page offers English, Português and Bahasa Melayu');
  check(/diterjemahkan oleh AI/.test($('#v-set').textContent), 'ms: the language page says the Malay text is an AI translation');
  // switch ms -> pt -> en and back
  w.__I18N.set('pt'); await tick();
  check(d.documentElement.lang === 'pt' && /Abrigos/.test($('#t-shelters').textContent), 'switching to Português works');
  check(!/Rumah perlindungan/.test($('#t-shelters').textContent), 'no Malay is left after switching to Português');
  w.__I18N.set('en'); await tick();
  check(d.documentElement.lang === 'en' && /Shelters/.test($('#t-shelters').textContent), 'switching back to English restores the English text');
  w.__I18N.set('ms'); await tick();
  check(/Rumah perlindungan/.test($('#t-shelters').textContent), 'switching to Bahasa Melayu again works');
  check(w.localStorage.getItem('autmatch.lang') === 'ms', 'the choice is saved on this device');
  check(errors.length === 0, 'no JavaScript errors' + (errors.length ? ' (' + errors[0] + ')' : ''));
  w.close();
  if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
  console.log('All Malay checks passed');
})();
