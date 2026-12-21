// Checks the shelter listing volume input (RescuerPetCount) on every screen that shows it, in English, Portuguese and Malay.
// Run from the repository root: npm install && node tests/check_rpc.js
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

// A small test hook lets the checks read the demo state. It is added here only, not in the app.
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8')
  .replace('const S={', 'window.__ev=s=>eval(s);const S={');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

// English strings that must show in English and must not show in the other languages.
const EN = ['46 listings', 'Listings so far', 'In past data, pets from shelters', 'Smaller shelters with fewer',
  'Shelter listing volume', 'small rescuers', 'pattern in past listings', 'Pets this shelter has listed',
  'RescuerPetCount is optional', 'how many pets the shelter has listed', 'Rescuer size', 'Small rescuer', 'example number of listings'];
const LOCAL = { pt: ['Porte do protetor ou abrigo', '46 anúncios', 'Anúncios até agora: 4', 'Volume de anúncios do abrigo', 'pequenos resgatadores'],
  ms: ['Saiz penyelamat', '46 iklan', 'Iklan setakat ini: 4', 'Jumlah iklan rumah perlindungan', 'penyelamat kecil'] };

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
  const w = dom.window, d = w.document;
  await wait(40);
  w.__ev("document.getElementById('splash').hidden=true;S.entered=true;S.user={n:'Test Guest',h:'@test',av:'#FF5A5F',city:'Penang'};S.email='guest@example.test';try{close()}catch(e){}");
  const seen = [];
  const open = async (code, label) => {
    try { w.__ev(code); } catch (e) { errors.push(label + ': ' + e.message); }
    await wait(60);
    const c = d.body.cloneNode(true);
    c.querySelectorAll('script,style').forEach(e => e.remove());
    seen.push(c.textContent.replace(/\s+/g, ' '));
  };
  await open("show('v-shelters')", 'shelters');
  await open("shPage('lw')", 'shelter page');
  await open("modelCard()", 'model card');
  await open("S.setPage='data';show('v-set');renderSet()", 'data page');
  await open("tpSheet('new')", 'new pet form');
  await open("tpSheet('csv')", 'CSV form');
  let all = seen.join(' ');
  // Rescuer size picker on the new pet form: picking a size sets the count, typing a count picks the size.
  w.__ev("tpSheet('new')"); await wait(40);
  const f = d.querySelector('#tpF'), sel = f && f.elements.rsz, num = f && f.elements.RescuerPetCount;
  check(!!(sel && num) && sel.value === 'small' && num.value === '5', `${lang}: the new pet form has a rescuer size picker that matches the count (5 = small shelter, 3 to 10)`);
  if (sel && num) {
    sel.value = 'med'; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    check(num.value === '18', `${lang}: picking "medium shelter" sets 18 listings (middle of the notebook band 11 to 30)`);
    sel.value = 'large'; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    w.__ev('tpRun()'); await wait(40);
    const r = w.__ev("Math.round(AI.predictLongStay(S.tp)*100)"), shown = d.querySelector('#tpOut') && d.querySelector('#tpOut').textContent;
    check(num.value === '60' && w.__ev('S.tp.RescuerPetCount') === 60 && shown && shown.includes(r + '%'), `${lang}: picking "large shelter" scores the pet with 60 listings (${r}%)`);
    num.value = '25'; num.dispatchEvent(new w.Event('input', { bubbles: true }));
    check(sel.value === 'med', `${lang}: typing 25 picks "medium shelter"`);
    num.value = '2'; num.dispatchEvent(new w.Event('input', { bubbles: true }));
    check(sel.value === 'ind', `${lang}: typing 2 picks "independent rescuer"`);
    seen.push(f.textContent.replace(/\s+/g, ' '));
  }
  all = seen.join(' ');
  check(errors.length === 0, `${lang}: no script errors on the screens with shelter listing volume` + (errors.length ? ' ' + errors.join('; ') : ''));
  if (lang === 'en') {
    for (const k of EN) check(all.includes(k), `en: "${k}" shows`);
    check(/46 listings/.test(all) && /Listings so far: 4 \(sample\)/.test(all), 'en: shelter cards and pages show their listing counts');
    const bad = w.__ev("(()=>{const out=[];for(const p of pets){const s=shelters.find(x=>x.id===p.sh);if(s&&p.RescuerPetCount!==s.listed)out.push(p.id)}return out.concat(pets.filter(p=>p.sh).length?[]:['no shelter pets'])})()");
    check(Array.isArray(bad) && bad.length === 0, 'en: each shelter pet uses its shelter\'s listing count as RescuerPetCount');
    check(!!d.querySelector('[data-tpn="RescuerPetCount"],#tp-RescuerPetCount,[name="RescuerPetCount"]') || /Pets this shelter has listed/.test(all), 'en: the new pet form has a shelter listing volume field');
  } else {
    for (const k of EN) check(!all.includes(k), `${lang}: "${k}" is translated`);
    for (const k of LOCAL[lang]) check(all.includes(k), `${lang}: "${k}" shows`);
  }
  w.close();
}

(async () => {
  for (const lang of ['en', 'pt', 'ms']) await run(lang);
  console.log(failed ? `${failed} check(s) failed` : 'All shelter listing volume checks passed');
  process.exit(failed ? 1 : 0);
})();
