// Checks the feature rules in aiModel.js on a small made-up model:
// compute 'equals', compute 'in' (list of values), clip, and an unknown compute.
'use strict';
const assert = require('assert');
const AI = require('../model/aiModel.js');
const base = {
  schema: 'autmatch.longstay.v1',
  intercept: 0,
  risk_tiers: { high: 0.5, medium: 0.3 },
  features: [
    { name: 'IsMixedBreed', kind: 'numeric', transform: 'none', mean: 0, std: 1, weight: 1, compute: 'in', source: 'Breed1', values: [307, 265, 266] },
    { name: 'Age', kind: 'numeric', transform: 'none', mean: 0, std: 1, weight: 0.01, clip: [0, 48] }
  ]
};
const z = p => Math.log(p / (1 - p));
AI.useWeights(JSON.parse(JSON.stringify(base)), 'test');
const cases = [
  [{ Breed1: 307, Age: 10 }, 1 + 0.1],
  [{ Breed1: 265, Age: 10 }, 1 + 0.1],
  [{ Breed1: 266, Age: 10 }, 1 + 0.1],
  [{ Breed1: 179, Age: 10 }, 0 + 0.1],
  [{ Breed1: '307', Age: 200 }, 1 + 0.48],
  [{ Breed1: 307, Age: -5 }, 1 + 0]
];
let worst = 0;
for (const [pet, want] of cases) {
  const got = z(AI.predictLongStay(pet));
  worst = Math.max(worst, Math.abs(got - want));
  assert(Math.abs(got - want) < 1e-9, JSON.stringify(pet) + ': ' + got + ' vs ' + want);
}
// 'equals' still works
const eq = JSON.parse(JSON.stringify(base));
eq.features[0] = { name: 'IsMixedBreed', kind: 'numeric', transform: 'none', mean: 0, std: 1, weight: 1, compute: 'equals', source: 'Breed1', value: 307 };
AI.useWeights(eq, 'test');
assert(Math.abs(z(AI.predictLongStay({ Breed1: 307, Age: 0 })) - 1) < 1e-9);
assert(Math.abs(z(AI.predictLongStay({ Breed1: 265, Age: 0 })) - 0) < 1e-9);
// 'in' without a list, and an unknown compute, are refused when the weights load
for (const bad of [{ compute: 'in' }, { compute: 'between' }]) {
  const w = JSON.parse(JSON.stringify(base));
  delete w.features[0].values;
  Object.assign(w.features[0], bad);
  assert.throws(() => AI.useWeights(w, 'test'), /compute/);
}
console.log('compute checks OK: ' + cases.length + " 'in'/clip cases, 2 'equals' cases, 2 failure cases; largest difference " + worst.toExponential(2));
