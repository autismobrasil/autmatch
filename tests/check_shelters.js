// Checks the Shelters tab and per-item gifts, in English and Portuguese, without a network.
// Run from the repository root: npm install && node tests/check_shelters.js
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

// A small test hook lets the checks read the demo state. It is added here only, not in the app.
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')
  .replace('const S={', 'window.__ev=s=>eval(s);const S={');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const T = s => s.replace(/\s+/g, ' ').trim();

async function run(lang) {
  const errors = [];
  const dom = new JSDOM(html, {
    url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      if (lang === 'pt') w.localStorage.setItem('autmatch.lang', 'pt');
      w.fetch = () => Promise.reject(new Error('no network in tests'));
      w.addEventListener('error', e => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, $ = s => d.querySelector(s);
  const click = el => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(40);
  w.__ev("document.getElementById('splash').hidden=true;S.entered=true;S.user={n:'Test Guest',h:'@test',av:'#FF5A5F',city:'Penang'};S.email='guest@example.test';try{close()}catch(e){}");

  click($('#t-shelters')); await wait(40);
  const view = $('#v-shelters');
  check(view && !view.hidden && $('#t-shelters').getAttribute('aria-selected') === 'true', `${lang}: the Shelters tab opens`);
  check(view.querySelectorAll('.shc').length === 4, `${lang}: all 4 sample shelters are listed`);
  const city = async v => { const s = d.querySelector('select[data-shcity]'); s.value = v; s.dispatchEvent(new w.Event('change', { bubbles: true })); await wait(40); };
  check(d.querySelectorAll('[data-shcity]').length === 1 && d.querySelector('.shcs').textContent.startsWith({ en: 'CityAll', pt: 'CidadeTodas', ms: 'BandarSemua' }[lang]), `${lang}: the cities are one menu on one line`);
  await city('Kuala Lumpur');
  check(view.querySelectorAll('.shc').length === 2 && /Cheras/.test(view.textContent) && /Bangsar/.test(view.textContent), `${lang}: the city filter shows the 2 shelters in Kuala Lumpur`);
  await city('all');

  click(d.querySelector('[data-shpage="hp"]')); await wait(40);
  const page = $('#sheetIn');
  check(page.querySelectorAll('.shp').length === 3 && page.querySelectorAll('.tik').length >= 6, `${lang}: the shelter page lists its pets with item tickets`);
  const give = page.querySelector('[data-item]');
  const [pid, item] = give.dataset.item.split('|');
  const before = w.__ev(`itemsOf(petOf('${pid}')).find(t=>t.k==='${item}').r`);
  click(give); await wait(40);
  const amts = [...page.querySelectorAll('[data-amt]')];
  check(amts.length >= 2 && amts.every(a => a.dataset.itm === item), `${lang}: the item sheet offers amounts for that item`);
  click(amts[1]); await wait(40);
  check(page.textContent.includes(w.__ev(`I18N.tr(ITEM_DEF['${item}'].n)`).slice(1)), `${lang}: the review screen names the item`);

  click(page.querySelector('[data-donok]')); await wait(1400);
  const lab = (d.querySelector('label[for=qA]') || {}).textContent || '';
  const m = lab.match(/(\d+)\D+(\d+)/);
  if (m) { d.querySelector('#qA').value = String(+m[1] + +m[2]); d.querySelector('#qF').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true })); }
  await wait(300);
  const after = w.__ev(`itemsOf(petOf('${pid}')).find(t=>t.k==='${item}').r`);
  check(after > before, `${lang}: the gift goes to the chosen item`);
  const sum = w.__ev(`itemsOf(petOf('${pid}')).reduce((a,t)=>a+t.c,0)`), goal = w.__ev(`careGoal(petOf('${pid}'))`);
  check(Math.abs(sum - goal) < 0.01, `${lang}: the item costs add up to the care fund goal`);
  check((w.localStorage.getItem(w.__ev('DEMO_KEY')) || '').includes('itemGift'), `${lang}: item gifts are saved with the demo data`);

  w.__ev("close();meetPet('pebble')"); await wait(40);
  check($('#sheetIn').querySelectorAll('.tik').length >= 3, `${lang}: a pet sheet shows what its care fund pays for`);
  if (lang === 'pt') { const bad = (T($('#sheetIn').textContent + ' ' + $('#v-shelters').textContent).match(/.{0,40}(Food and daily care|See pets and needs|still needed).{0,40}/g) || []); check(!bad.length, 'pt: the new text is translated' + (bad.length ? ' (' + bad.join(' / ') + ')' : '')); }
  check(errors.length === 0, `${lang}: no script errors` + (errors.length ? ' (' + errors.join('; ') + ')' : ''));
  w.close();
}

(async () => {
  await run('en');
  await run('pt');
  if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
  console.log('All shelter checks passed');
})();
