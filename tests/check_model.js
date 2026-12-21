// Checks that aiModel.js gives the probabilities, risk levels and wait days the Kaggle
// notebook expects, for the 4 test cases and the 12 demo pets (16 cases), with all three model files:
//   model/model-lgbm.json         (LightGBM v2.2.0, used by the app)      against data/test_pets.json and data/pets-sample.json
//   model/model-lgbm-v2.0.1.json  (LightGBM v2.0.1, first fallback)       against data/v2.0.1/
//   model/model-weights.json      (logistic regression, last fallback)    against data/logreg/
// v2.2.0 uses calibration "none": the expected numbers are sigmoid(raw tree sum), with no Platt step.
// Run from the repository root: node tests/check_model.js
const path = require('path');
const fs = require('fs');
const AI = require(path.join(__dirname, '..', 'model', 'aiModel.js'));
const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const TOL = 1e-6;

function run(weightsFile, dataDir) {
  const weights = read(weightsFile);
  const cases = read(path.join(dataDir, 'test_pets.json'));
  const pets = read(path.join(dataDir, 'pets-sample.json'));
  const errors = AI.validate(weights);
  if (errors.length) { console.error(weightsFile + ' does not validate:', errors); return 1; }
  AI.useWeights(weights, weightsFile);
  console.log('\n' + weightsFile + ' (' + AI.info().model + ') against ' + dataDir + '/');
  const wd = weights.wait_days_model || {};
  const days = p => wd.mu0_days + p * (wd.mu1_days - wd.mu0_days);
  const rows = cases.map(c => ({ name: c.case, pet: c.pet, c }))
    .concat((Array.isArray(pets) ? pets : (pets.pets || [])).map(p => ({ name: (p.id || '') + ' ' + (p.name || ''), pet: p, c: p })));
  let worst = 0, n = 0, bad = 0;
  for (const r of rows) {
    if (typeof r.c.expected_probability !== 'number') continue;
    n++;
    const p = AI.predictLongStay(r.pet), d = Math.abs(p - r.c.expected_probability), tier = AI.riskTier(p);
    worst = Math.max(worst, d);
    const tierOk = !r.c.expected_tier || r.c.expected_tier === tier;
    const daysOk = typeof r.c.expected_wait_days !== 'number' || Math.abs(days(p) - r.c.expected_wait_days) <= 0.05 + 1e-9;
    if (d > TOL || !tierOk || !daysOk) bad++;
    console.log(r.name.padEnd(28), p.toFixed(6), 'expected', r.c.expected_probability.toFixed(6),
      '| tier', tier, tierOk ? 'ok' : 'expected ' + r.c.expected_tier,
      '| days', days(p).toFixed(1), daysOk ? 'ok' : 'expected ' + r.c.expected_wait_days);
  }
  console.log(n + ' cases, tolerance ' + TOL + ', largest difference: ' + worst.toExponential(2));
  if (!n || bad) { console.error('FAIL: ' + bad + ' case(s) differ from the notebook'); return 1; }
  console.log('OK: browser model matches the notebook.');
  return 0;
}

const v22 = read('model/model-lgbm.json');
if (!(v22.model_version === '2.2.0' && v22.calibration && v22.calibration.method === 'none')) { console.error('FAIL: model-lgbm.json should be v2.2.0 with calibration "none"'); process.exit(1); }
const failed = run('model/model-lgbm.json', 'data') + run('model/model-lgbm-v2.0.1.json', path.join('data', 'v2.0.1')) + run('model/model-weights.json', path.join('data', 'logreg'));
process.exit(failed ? 1 : 0);
