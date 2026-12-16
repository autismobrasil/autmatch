// Checks that aiModel.js + model-weights.json give the probabilities the Kaggle notebook expects.
// Run from the repository root: node tests/check_model.js
const path = require('path');
const fs = require('fs');
const AI = require(path.join(__dirname, '..', 'aiModel.js'));
const root = path.join(__dirname, '..');
const weights = JSON.parse(fs.readFileSync(path.join(root, 'model-weights.json'), 'utf8'));
const cases = JSON.parse(fs.readFileSync(path.join(root, 'data', 'test_pets.json'), 'utf8'));
const pets = JSON.parse(fs.readFileSync(path.join(root, 'data', 'pets-sample.json'), 'utf8'));

Promise.resolve(AI.load(weights)).then(() => {
  const errors = AI.validate ? AI.validate(weights) : [];
  if (errors && errors.length) { console.error('Weights do not validate:', errors); process.exit(1); }
  let worst = 0;
  for (const c of cases) {
    const p = AI.predictLongStay(c.pet);
    worst = Math.max(worst, Math.abs(p - c.expected_probability));
    console.log(c.case.padEnd(28), p.toFixed(6), 'expected', c.expected_probability.toFixed(6), 'tier', AI.riskTier(p));
  }
  const list = Array.isArray(pets) ? pets : (pets.pets || []);
  for (const pet of list) {
    if (typeof pet.expected_probability !== 'number') continue;
    worst = Math.max(worst, Math.abs(AI.predictLongStay(pet) - pet.expected_probability));
  }
  console.log('Largest difference:', worst.toExponential(2));
  if (worst > 1e-6) { console.error('FAIL: difference above 1e-6'); process.exit(1); }
  console.log('OK: browser model matches the notebook.');
});
