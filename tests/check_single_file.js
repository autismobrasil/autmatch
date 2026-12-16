// Checks index.html on its own, the way a judge opens it: no aiModel.js next to it, no network.
// Run from the repository root: npm install && node tests/check_single_file.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const repoModel = fs.readFileSync(path.join(root, 'aiModel.js'), 'utf8');
const repoWeights = JSON.parse(fs.readFileSync(path.join(root, 'model-weights.json'), 'utf8'));
const cases = JSON.parse(fs.readFileSync(path.join(root, 'data', 'test_pets.json'), 'utf8'));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) failed++; };

// 1. One source: the model code inside index.html is the repository's aiModel.js, byte for byte.
const HEAD = '<script>/* aiModel.js (same file as in the repository), inlined so index.html works on its own. */\n';
const a = html.indexOf(HEAD), b = html.indexOf('</script>', a);
const inlined = a < 0 ? '' : html.slice(a + HEAD.length, b);
check(inlined === repoModel, 'inlined aiModel.js equals repository aiModel.js (sha256 ' + sha(repoModel).slice(0, 12) + ')');
check(!/DEFAULT_WEIGHTS|WDM_FALLBACK|DAILY_COST\s*=\s*4\b/.test(html + repoModel), 'no placeholder weights or fallback constants in the code');

// 2. One source for the weights: TRAINED_W in index.html equals model-weights.json.
const line = html.split('\n').find(l => l.startsWith('const TRAINED_W='));
const embedded = line ? JSON.parse(line.slice('const TRAINED_W='.length).replace(/;\s*$/, '')) : null;
check(JSON.stringify(embedded) === JSON.stringify(repoWeights), 'embedded TRAINED_W equals model-weights.json (sha256 ' + sha(JSON.stringify(repoWeights)).slice(0, 12) + ')');

const boot = (src, community) => new Promise(res => {
  const errors = [];
  const dom = new JSDOM(src, { url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) { w.fetch = () => Promise.reject(new Error('offline')); if (community) w.localStorage.setItem('autmatch.community', 'on'); w.addEventListener('error', e => errors.push(e.message)); } });
  setTimeout(() => res({ w: dom.window, d: dom.window.document, errors }), 60);
});
const submit = (w, el) => el.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
const click = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

(async () => {
  // 3. The page alone loads the trained model and shows no error.
  const { w, d, errors } = await boot(html);
  const info = w.AutMatchAI && w.AutMatchAI.info();
  check(errors.length === 0, 'index.html alone: no JavaScript errors ' + JSON.stringify(errors));
  check(!d.querySelector('.mfail'), 'index.html alone: no model error banner');
  check(info && info.loaded && info.trained && info.loadedFrom === 'embedded TRAINED_W', 'model loaded from embedded TRAINED_W (' + (info && info.loadedFrom) + ')');

  // 4. Same numbers as the notebook, through the model and through the "Test a new pet" form.
  let worst = 0;
  const btn = d.createElement('button'); btn.dataset.tp = ''; d.body.appendChild(btn); click(w, btn);
  for (const c of cases) {
    const p = w.AutMatchAI.predictLongStay(c.pet);
    worst = Math.max(worst, Math.abs(p - c.expected_probability));
    const f = d.querySelector('#tpF');
    for (const [k, v] of Object.entries(c.pet)) if (f.elements[k]) f.elements[k].value = String(v);
    submit(w, f);
    const out = d.querySelector('#tpOut').textContent;
    const pct = +(out.match(/(\d+)% chance of 100\+ day wait/) || [])[1];
    const days = +(out.match(/about (\d+) days in care/) || [])[1];
    check(pct === Math.round(c.expected_probability * 100), c.case + ': form shows ' + pct + '%, notebook ' + (c.expected_probability * 100).toFixed(1) + '%');
    if (typeof c.expected_wait_days === 'number') check(Math.abs(days - c.expected_wait_days) <= 0.5, c.case + ': form shows ' + days + ' days, notebook ' + c.expected_wait_days);
  }
  check(worst <= 1e-6, cases.length + ' notebook cases, tolerance 1e-6, largest difference ' + worst.toExponential(2));

  // 5. The form refuses bad input instead of scoring it.
  const f = d.querySelector('#tpF');
  f.elements.Age.value = '999'; f.elements.PhotoAmt.value = '2.5'; f.elements.Breed1.value = ''; submit(w, f);
  const bad = d.querySelector('#tpOut');
  check(!!bad.querySelector('.tperr') && !bad.querySelector('.tpr'), 'form: out-of-range, decimal and empty fields give an error and no score');
  check(['Age', 'PhotoAmt', 'Breed1'].every(k => f.elements[k].getAttribute('aria-invalid') === 'true'), 'form: the bad fields are marked aria-invalid');


  // 5b. Shelter tools: CSV scoring, listing checklist, shelter panel, model card, economics.
  const btn2 = (k, v) => { const e = d.createElement('button'); e.dataset[k] = v || ''; d.body.appendChild(e); click(w, e); };
  btn2('tp');
  const f2 = d.querySelector('#tpF');
  Object.entries({ Vaccinated: 2, Dewormed: 2, Sterilized: 2, Fee: 100, PhotoAmt: 1, VideoAmt: 0 }).forEach(([k, v]) => f2.elements[k].value = String(v));
  submit(w, f2);
  const tips = [...d.querySelectorAll('#tpOut .tpt li span:first-child')].map(x => x.textContent);
  const allowed = /photos|video|description|fee|Vaccinate|Deworm|Sterilize/i;
  check(tips.length > 0 && tips.length <= 3 && tips.every(x => allowed.test(x)) && !tips.some(x => /age|species|breed|health/i.test(x)), 'checklist: at most 3 tips, only fields a shelter can change (' + tips.join('; ') + ')');
  check(!!d.querySelector('#tpCamp') && d.querySelector('#tpCamp').value.length > 40, 'campaign text is filled and editable');
  check(/Range: RM/.test(d.querySelector('#tpOut').textContent), 'goal shows a range');
  btn2('tpv', 'csv'); btn2('csvex');
  const csvOut = d.querySelector('#csvOut').textContent;
  const rowsTbl = [...d.querySelectorAll('#csvOut tbody tr')];
  const pcts = rowsTbl.map(r => +r.children[1].textContent.replace('%', ''));
  check(rowsTbl.length === 4 && /1 row with errors/.test(csvOut) && /Row 6/.test(csvOut), 'CSV example: 4 pets scored, the bad row 6 reported');
  check(pcts.every((x, i) => i === 0 || pcts[i - 1] >= x), 'CSV: table ordered by chance of a long wait');
  const bento = cases.find(c => c.case === 'high_risk_fictional_dog');
  const bRow = rowsTbl.find(r => r.children[0].textContent.trim() === 'Bento');
  const bPct = bRow ? +bRow.children[1].textContent.replace('%', '') : NaN;
  check(bPct === Math.round(bento.expected_probability * 100), 'CSV: Bento (same pet as high_risk_fictional_dog) shows ' + bPct + '%, notebook ' + (bento.expected_probability * 100).toFixed(1) + '%');
  d.querySelector('#csvT').value = 'Name,Type\nX,1'; submit(w, d.querySelector('#csvF'));
  check(/Missing columns/.test(d.querySelector('#csvOut').textContent), 'CSV: missing columns are reported');
  btn2('tpv', 'panel');
  check(d.querySelectorAll('#sheetIn .tpp li').length >= 2, 'shelter panel lists pets that need attention and incomplete profiles');
  btn2('mcard');
  const mc = d.querySelector('#sheetIn').textContent;
  check(/AUC/.test(mc) && /Senior/.test(mc) && !/undefined|NaN/.test(mc), 'model card reads the weights file, shows limits, no undefined or NaN');
  btn2('judges');
  const jt = d.querySelector('#sheetIn').textContent;
  check(/Honest economics/.test(jt) && /1%/.test(jt) && /7%/.test(jt) && /not a measured result/.test(jt), 'judges panel: 1%, 3%, 7% scenarios and the simulation note');

  // 6. Failure cases: the app stops with a visible error and makes no prediction.
  const noModel = html.slice(0, a) + '<script>' + html.slice(b);
  let r = await boot(noModel);
  check(!!r.d.querySelector('.mfail') && !r.w.AutMatchAI, 'aiModel.js missing: error banner, no model');
  const vis = r.d.body.cloneNode(true); vis.querySelectorAll('script,style').forEach(x => x.remove());
  check(!/chance of 100\+ day wait|% match/.test(vis.textContent), 'aiModel.js missing: no wait-risk or match numbers on screen');
  const noW = html.replace(line, 'const TRAINED_W=null;');
  r = await boot(noW);
  check(!!r.d.querySelector('.mfail'), 'weights missing: error banner');
  let threw = false; try { r.w.AutMatchAI.predictLongStay(cases[0].pet); } catch (e) { threw = /not loaded/.test(e.message); }
  check(threw, 'weights missing: predictLongStay throws instead of guessing');
  r.w.close();
  const badW = JSON.parse(JSON.stringify(repoWeights)); delete badW.intercept;
  r = await boot(html.replace(line, 'const TRAINED_W=' + JSON.stringify(badW) + ';'));
  check(!!r.d.querySelector('.mfail'), 'weights invalid (no intercept): error banner');
  const noTiers = JSON.parse(JSON.stringify(repoWeights)); delete noTiers.risk_tiers;
  r = await boot(html.replace(line, 'const TRAINED_W=' + JSON.stringify(noTiers) + ';'));
  check(!!r.d.querySelector('.mfail'), 'weights without risk tiers: error banner');

  console.log(failed ? '\n' + failed + ' check(s) failed' : '\nAll checks passed.');
  process.exit(failed ? 1 : 0);
})();
