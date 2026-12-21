// Checks that the "why" bars are faithful to the model: for every case and every model file,
// start value + the sum of each input's push equals the model's raw score, and the bars are the
// largest pushes. Then opens index.html and checks the exact-numbers table on the screens that show bars.
// Run from the repository root: npm install && node tests/check_explain.js
const path = require('path');
const fs = require('fs');
const AI = require(path.join(__dirname, '..', 'model', 'aiModel.js'));
const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };

for (const [file, dir] of [['model/model-lgbm.json', 'data'], ['model/model-lgbm-v2.0.1.json', 'data/v2.0.1'], ['model/model-weights.json', 'data/logreg']]) {
  AI.useWeights(read(file), file);
  const pets = read(path.join(dir, 'test_pets.json')).map(c => c.pet).concat(read(path.join(dir, 'pets-sample.json')));
  let worst = 0, topOk = true, signOk = true;
  for (const p of pets) {
    const cs = AI.contributions(p), sum = cs.reduce((a, c) => a + c.contribution, 0);
    worst = Math.max(worst, Math.abs(AI.baseValue(p) + sum - AI.rawScore(p)));
    const top = cs.filter(c => Math.abs(c.contribution) > 0.01).sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)).slice(0, 3);
    const ex = AI.explain(p, 3);
    if (ex.length !== top.length || ex.some((x, i) => x.label !== top[i].label || Math.abs(x.size - Math.abs(top[i].contribution)) > 1e-12)) topOk = false;
    if (ex.some((x, i) => (x.direction === 'raises') !== (top[i].contribution > 0))) signOk = false;
  }
  check(worst < 1e-9, `${file}: start value + all pushes = model score for ${pets.length} pets (largest gap ${worst.toExponential(1)})`);
  check(topOk && signOk, `${file}: the 3 bars are the 3 largest pushes, with the right direction`);
}

(async () => {
  const { JSDOM } = require('jsdom');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('const S={', 'window.__ev=s=>eval(s);const S={');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (const lang of ['en', 'pt', 'ms']) {
    const errors = [];
    const dom = new JSDOM(html, { url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true,
      beforeParse(w) { if (lang !== 'en') w.localStorage.setItem('autmatch.lang', lang); w.fetch = () => Promise.reject(new Error('no network')); w.addEventListener('error', e => errors.push(e.message)); } });
    const w = dom.window, d = w.document;
    await wait(40);
    w.__ev("document.getElementById('splash').hidden=true;S.entered=true;S.user={n:'Test Guest',h:'@test',av:'#FF5A5F',city:'Penang'};S.email='guest@example.test';try{close()}catch(e){}");
    const tables = () => [...d.querySelectorAll('.fxg')];
    const nb = x => +x.replace('−', '-').replace(',', '.');
    const sumOk = t => { const pushes = [...t.querySelectorAll(':scope > div:not(.fxh):not(.fxf) > span:last-child')].map(td => nb(td.textContent));
      const ft = [...t.querySelectorAll(':scope > .fxf > span:last-child')].map(td => td.textContent); const b = nb(ft[0]), z = nb(ft[1]);
      return Math.abs(b + pushes.reduce((a, x) => a + x, 0) - z) < 0.01 * (pushes.length + 1) && /%$/.test(ft[2]); };
    w.__ev("show('v-match')"); await wait(60);
    const t1 = tables();
    check(t1.length >= 1 && t1[0].querySelectorAll(':scope > div:not(.fxh):not(.fxf)').length === 16 && sumOk(t1[0]), `${lang}: the match card has the 16-input table, and its numbers add up`);
    w.__ev("tpSheet('new')"); await wait(60);
    w.__ev('tpRun()'); await wait(60);
    const t2 = tables().filter(t => d.querySelector('#sheetIn').contains(t));
    check(t2.length === 1 && sumOk(t2[0]), `${lang}: the new pet result has the table, and its numbers add up`);
    if (lang !== 'en') {
      const txt = [...d.querySelectorAll('.fx')].map(x => x.textContent).join(' ');
      check(!/Exact numbers|Push on the score|Start value|Model score|numbers behind/.test(txt), `${lang}: the table is translated`);
    }
    check(errors.length === 0, `${lang}: no script errors` + (errors.length ? ' ' + errors.join('; ') : ''));
    w.close();
  }
  console.log(failed ? `${failed} check(s) failed` : 'All explanation checks passed');
  process.exit(failed ? 1 : 0);
})();
