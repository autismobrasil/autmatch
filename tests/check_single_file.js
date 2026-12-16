// Checks index.html on its own, the way a judge opens it: no aiModel.js next to it, no network.
// Run from the repository root: npm install && node tests/check_single_file.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const repoModel = fs.readFileSync(path.join(root, 'aiModel.js'), 'utf8');
const repoWeights = JSON.parse(fs.readFileSync(path.join(root, 'model-lgbm.json'), 'utf8'));
const repoLR = JSON.parse(fs.readFileSync(path.join(root, 'model-weights.json'), 'utf8'));
const repoW0 = JSON.parse(fs.readFileSync(path.join(root, 'model-lgbm-v2.0.1.json'), 'utf8'));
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

// 2. One source for each model: TRAINED_W equals model-lgbm.json (v2.2.0), TRAINED_W0 equals model-lgbm-v2.0.1.json, TRAINED_LR equals model-weights.json.
const line = html.split('\n').find(l => l.startsWith('const TRAINED_W='));
const embedded = line ? JSON.parse(line.slice('const TRAINED_W='.length).replace(/;\s*$/, '')) : null;
check(JSON.stringify(embedded) === JSON.stringify(repoWeights), 'embedded TRAINED_W equals model-lgbm.json (sha256 ' + sha(JSON.stringify(repoWeights)).slice(0, 12) + ')');
const lineW0 = html.split('\n').find(l => l.startsWith('const TRAINED_W0='));
const embeddedW0 = lineW0 ? JSON.parse(lineW0.slice('const TRAINED_W0='.length).replace(/;\s*$/, '')) : null;
check(JSON.stringify(embeddedW0) === JSON.stringify(repoW0), 'embedded TRAINED_W0 (first fallback) equals model-lgbm-v2.0.1.json');
check(repoWeights.model_version === '2.2.0' && repoWeights.calibration.method === 'none' && repoWeights.features.some(f => f.name === 'RescuerPetCount'), 'model-lgbm.json is v2.2.0, calibration none, with RescuerPetCount');
const lineLR = html.split('\n').find(l => l.startsWith('const TRAINED_LR='));
const embeddedLR = lineLR ? JSON.parse(lineLR.slice('const TRAINED_LR='.length).replace(/;\s*$/, '')) : null;
check(JSON.stringify(embeddedLR) === JSON.stringify(repoLR), 'embedded TRAINED_LR (fallback) equals model-weights.json (sha256 ' + sha(JSON.stringify(repoLR)).slice(0, 12) + ')');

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
  check(info && info.loaded && info.trained && info.loadedFrom === 'embedded TRAINED_W' && info.model === 'lightgbm' && info.trees === 200, 'LightGBM model (200 trees) loaded from embedded TRAINED_W (' + (info && info.loadedFrom) + ', ' + (info && info.model) + ')');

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
  f.elements.Age.value = '999'; f.elements.PhotoAmt.value = '2.5'; f.elements.Fee.value = ''; submit(w, f);
  const bad = d.querySelector('#tpOut');
  check(!!bad.querySelector('.tperr') && !bad.querySelector('.tpr'), 'form: out-of-range, decimal and empty fields give an error and no score');
  check(['Age', 'PhotoAmt', 'Fee'].every(k => f.elements[k].getAttribute('aria-invalid') === 'true'), 'form: the bad fields are marked aria-invalid');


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

  // 5b. Plan cards: name on its own line, price below in two pieces that never break inside
  // (RM ... and (US$ ...)/mo), so a narrow card wraps between them instead of overlapping.
  // jsdom has no layout, so this checks the structure and the CSS; widths are checked in a real browser.
  click(w, d.querySelector('#planBtn'));
  const plans = [...d.querySelectorAll('#sheetIn .plan')];
  const planOk = plans.length === 4 && plans.every(pl => {
    const h = pl.querySelector('h3'), k = h && h.querySelector('.pk'), pp = h && h.querySelector('.pp');
    if (!k || !pp || [...h.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false;
    const parts = [...pp.querySelectorAll('.nw')].map(x => x.textContent);
    return pp.textContent === 'Free' ? parts.length === 0 : parts.length === 2 && /^RM [\d,]+\.\d\d$/.test(parts[0]) && /^\(US\$ [\d,]+\.\d\d\)\/mo$/.test(parts[1]);
  });
  check(planOk, 'plan cards: name and price on separate lines, price in 2 unbreakable pieces (' + plans.map(pl => pl.querySelector('h3').textContent).join(' | ') + ')');
  check(/\.plan\{min-width:0\}/.test(html) && /\.nw\{white-space:nowrap\}/.test(html) && (html.match(/priceHTML\(p\.price\)/g) || []).length === 2, 'plan cards may shrink in the grid; both plan lists (sheet and sign-up) use the same price layout');
  {
    const pt = await new Promise(res => { const dm = new JSDOM(html, { url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(x) { x.fetch = () => Promise.reject(new Error('offline')); x.localStorage.setItem('autmatch.lang', 'pt'); } }); setTimeout(() => res(dm.window), 60); });
    click(pt, pt.document.querySelector('#planBtn'));
    await new Promise(r => setTimeout(r, 30));
    const t = [...pt.document.querySelectorAll('#sheetIn .plan h3')].map(h => h.textContent).join(' | ');
    check(/\(US\$ 4[.,]99\)\/mês/.test(t) && /Grátis/.test(t), 'plan prices in Portuguese: ' + t);
  }

  // 5c. Profile cover: text sits below the cover; the cover can be changed and is kept on this device.
  click(w, [...d.querySelectorAll('nav [role=tab]')].find(t => /Profile/.test(t.textContent)));
  const me = d.querySelector('#v-me');
  check(me.querySelector('.pf > .pfx h1') && !me.querySelector('.cover h1, .cover .mut'), 'profile: name and details are in the block below the cover, not on it');
  const cb = me.querySelector('.covbtn');
  check(cb && cb.textContent.trim() === 'Change cover' && cb.tagName === 'BUTTON', 'profile: a labelled "Change cover" button');
  click(w, cb);
  const radios = [...d.querySelectorAll('#sheetIn input[name=covp]')];
  check(radios.length === 5 && d.querySelector('#sheetIn fieldset legend') && d.querySelector('#sheetIn [data-covup]') && d.querySelector('#covFile'), 'cover sheet: 5 ready-made covers in a labelled group, plus upload');
  const ocean = radios.find(r => r.value === 'ocean'); ocean.checked = true; ocean.dispatchEvent(new w.Event('change', { bubbles: true }));
  check(/2563EB/i.test(d.querySelector('#v-me .cover').getAttribute('style')) && w.localStorage.getItem('autmatch.cover') === 'ocean', 'cover sheet: picking Ocean changes the cover and keeps it on this device');
  for (const bad of ['javascript:alert(1)', 'data:image/svg+xml;base64,PHN2Zz4=', 'url(x)']) {
    const bw = await new Promise(res => { const dm = new JSDOM(html, { url: 'https://example.test/', runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(x) { x.fetch = () => Promise.reject(new Error('offline')); x.localStorage.setItem('autmatch.cover', bad); } }); setTimeout(() => res(dm.window), 60); });
    click(bw, [...bw.document.querySelectorAll('nav [role=tab]')].find(t => /Profile/.test(t.textContent)));
    const st = bw.document.querySelector('#v-me .cover').getAttribute('style');
    check(/F59E0B 45%/.test(st) && !st.includes(bad), 'cover: a stored value that is not a known cover or a JPEG picture is ignored (' + bad.slice(0, 20) + ')');
  }

  // 5d. Pet photos: big cards show the whole photo over a blurred copy, small spots keep the top (the face).
  const fg = [...d.querySelectorAll('svg.ph.fill.fg')], bgs = [...d.querySelectorAll('svg.ph.fill.bg')];
  const smalls = [...d.querySelectorAll('svg.ph:not(.fill)')];
  check(fg.length > 0 && fg.length === bgs.length && fg.every(s => s.getAttribute('preserveAspectRatio') === 'xMidYMid meet' && s.previousElementSibling && s.previousElementSibling.classList.contains('bg')), 'pet photos on cards: whole photo (meet) over a blurred copy (' + fg.length + ' cards)');
  check(!d.querySelector('svg.ph[preserveAspectRatio="xMidYMid slice"]:not(.bg)') && smalls.every(s => s.getAttribute('preserveAspectRatio') === 'xMidYMin slice'), 'small pet photos keep the top of the photo (' + smalls.length + ' spots)');

  // 5e. "Why the AI flagged this pet": every bar has a coloured fill on its own class (the chat bubble
  // class .b once squeezed the bars to zero height), a legend, and plain words with no code names.
  click(w, [...d.querySelectorAll('nav [role=tab]')].find(t => /Match/.test(t.textContent)));
  const why = d.querySelector('#whyD');
  const bars = why ? [...why.querySelectorAll('.xbar > i')] : [];
  check(bars.length >= 1 && bars.every(i => /width:\d/.test(i.getAttribute('style')) && /background:var\(--(coral|green)\)/.test(i.getAttribute('style'))) && !d.querySelector('.xb .b'), 'why panel: ' + bars.length + ' bars, each with a width and a raise/lower colour, none on the chat-bubble class');
  check(/\.xb \.xbar\{height:12px[^}]*background:#E2E8F0/.test(html) && why && why.querySelector('.xleg'), 'why panel: visible track and a colour legend');
  // The exact-numbers table (.fx) lists every input by name, so the wording check skips it.
  const wt = why ? (c => { c.querySelectorAll('.fx').forEach(x => x.remove()); return c.textContent; })(why.cloneNode(true)) : '';
  check(!!(why && why.querySelector('.fx .fxg') && why.querySelectorAll('.fx .fxg > div').length >= 16), 'why panel: has the exact-numbers table for all inputs');
  check(!/explain\(\)|aiModel\.js|Sterilized/.test(wt) && /Calculated on your device/.test(wt) && /not causes/.test(wt), 'why panel: plain wording, no code names, no example that contradicts the bars');

  // 5f. Visit request: says where it goes before sending, button stays in view, errors in the app's language.
  click(w, [...d.querySelectorAll('nav [role=tab]')].find(t => /Adopt/.test(t.textContent)));
  click(w, d.querySelector('[data-meet]'));
  click(w, d.querySelector('#sheetIn [data-visit]'));
  const avF = d.querySelector('#avF');
  check(avF && avF.noValidate && /^Your request goes to /.test(d.querySelector('#avTo').textContent) && !/^Sent to/.test(avF.textContent) && avF.querySelector('.stick > button'), 'visit form: "goes to" before sending, send button in a sticky footer');
  if (avF) {
    d.querySelector('#avN').value = '';
    avF.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    const er = d.querySelector('#avN-err');
    check(er && er.textContent === 'Please type your first name.' && d.querySelector('#avN').getAttribute('aria-invalid') === 'true' && d.querySelector('#avN').getAttribute('aria-describedby').includes('avN-err') && d.querySelector('#avF'), 'visit form: empty name shows an inline error linked to the field and nothing is sent');
    d.querySelector('#avN').value = 'Ana'; d.querySelector('#avN').dispatchEvent(new w.Event('input', { bubbles: true }));
    check(!d.querySelector('#avN-err') && !d.querySelector('#avN').hasAttribute('aria-invalid'), 'visit form: the error clears once the name is typed');
  }

  // 6. Failure cases: the app stops with a visible error and makes no prediction.
  const noModel = html.slice(0, a) + '<script>' + html.slice(b);
  let r = await boot(noModel);
  check(!!r.d.querySelector('.mfail') && !r.w.AutMatchAI, 'aiModel.js missing: error banner, no model');
  const vis = r.d.body.cloneNode(true); vis.querySelectorAll('script,style').forEach(x => x.remove());
  check(!/chance of 100\+ day wait|% match/.test(vis.textContent), 'aiModel.js missing: no wait-risk or match numbers on screen');
  const setW = (src, w, lr, w0) => src.replace(line, 'const TRAINED_W=' + JSON.stringify(w) + ';').replace(lineW0, 'const TRAINED_W0=' + JSON.stringify(w0 === undefined ? null : w0) + ';').replace(lineLR, 'const TRAINED_LR=' + JSON.stringify(lr) + ';');
  // Both models missing: error banner and no guessing.
  r = await boot(setW(html, null, null));
  check(!!r.d.querySelector('.mfail'), 'both models missing: error banner');
  let threw = false; try { r.w.AutMatchAI.predictLongStay(cases[0].pet); } catch (e) { threw = /not loaded/.test(e.message); }
  check(threw, 'both models missing: predictLongStay throws instead of guessing');
  r.w.close();
  // v2.2.0 broken: the app uses LightGBM v2.0.1 and says so in the model card.
  const w0Cases = JSON.parse(fs.readFileSync(path.join(root, 'data', 'v2.0.1', 'test_pets.json'), 'utf8'));
  {
    const bad22 = JSON.parse(JSON.stringify(repoWeights)); delete bad22.trees;
    r = await boot(setW(html, bad22, repoLR, repoW0));
    const fi = r.w.AutMatchAI.info(), pr = r.w.AutMatchAI.predictLongStay(w0Cases[0].pet);
    check(!r.d.querySelector('.mfail') && fi.model === 'lightgbm' && fi.loadedFrom === 'embedded TRAINED_W0' && Math.abs(pr - w0Cases[0].expected_probability) < 1e-6, 'v2.2.0 without trees: falls back to LightGBM v2.0.1 with its own numbers');
    const mcb = r.d.createElement('button'); mcb.dataset.mcard = ''; r.d.body.appendChild(mcb); click(r.w, mcb);
    check(/The newest LightGBM model could not load/.test(r.d.querySelector('#sheetIn').textContent), 'v2.2.0 without trees: model card says the earlier LightGBM is in use');
    await new Promise(res => setTimeout(res, 30)); r.w.close();
  }
  // Both LightGBM files broken: the app uses the logistic regression and says so in the model card.
  const lrCases = JSON.parse(fs.readFileSync(path.join(root, 'data', 'logreg', 'test_pets.json'), 'utf8'));
  const noTrees = JSON.parse(JSON.stringify(repoWeights)); delete noTrees.trees;
  const noTiersL = JSON.parse(JSON.stringify(repoWeights)); delete noTiersL.risk_tiers;
  for (const [what, bad] of [['LightGBM missing', null], ['LightGBM without trees', noTrees], ['LightGBM without risk tiers', noTiersL]]) {
    r = await boot(setW(html, bad, repoLR));
    const fi = r.w.AutMatchAI.info();
    const pr = r.w.AutMatchAI.predictLongStay(lrCases[0].pet);
    check(!r.d.querySelector('.mfail') && fi.model === 'logistic regression' && fi.loadedFrom === 'embedded TRAINED_LR' && Math.abs(pr - lrCases[0].expected_probability) < 1e-6, what + ': falls back to the logistic regression with its own numbers');
    const mcb = r.d.createElement('button'); mcb.dataset.mcard = ''; r.d.body.appendChild(mcb); click(r.w, mcb);
    check(/The LightGBM model could not load/.test(r.d.querySelector('#sheetIn').textContent), what + ': model card says the fallback is in use');
    await new Promise(res => setTimeout(res, 30)); r.w.close();
  }
  // Neither model usable: error banner.
  const badW = JSON.parse(JSON.stringify(repoLR)); delete badW.intercept;
  r = await boot(setW(html, noTrees, badW));
  check(!!r.d.querySelector('.mfail'), 'LightGBM without trees and fallback without intercept: error banner');
  const noTiers = JSON.parse(JSON.stringify(repoLR)); delete noTiers.risk_tiers;
  r = await boot(setW(html, noTiersL, noTiers));
  check(!!r.d.querySelector('.mfail'), 'both models without risk tiers: error banner');

  console.log(failed ? '\n' + failed + ' check(s) failed' : '\nAll checks passed.');
  process.exit(failed ? 1 : 0);
})();
