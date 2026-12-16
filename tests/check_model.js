// Checks that aiModel.js + model-weights.json give the probabilities, risk levels
// and wait days the Kaggle notebook expects, for every case in data/test_pets.json
// and every pet in data/pets-sample.json.
// Run from the repository root: node tests/check_model.js
const path = require('path');
const fs = require('fs');
const AI = require(path.join(__dirname, '..', 'aiModel.js'));
const root = path.join(__dirname, '..');
const weights = JSON.parse(fs.readFileSync(path.join(root, 'model-weights.json'), 'utf8'));
const cases = JSON.parse(fs.readFileSync(path.join(root, 'data', 'test_pets.json'), 'utf8'));
const pets = JSON.parse(fs.readFileSync(path.join(root, 'data', 'pets-sample.json'), 'utf8'));
const TOL = 1e-6;

Promise.resolve(AI.load(weights)).then(() => {
  const errors = AI.validate(weights);
  if (errors.length) { console.error('Weights do not validate:', errors); process.exit(1); }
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
  if (!n || bad) { console.error('FAIL: ' + bad + ' case(s) differ from the notebook'); process.exit(1); }
  console.log('OK: browser model matches the notebook.');
});
