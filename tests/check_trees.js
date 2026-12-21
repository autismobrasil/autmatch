// Checks the LightGBM tree reader in aiModel.js with a small hand-made model.
// Every expected score below was worked out by hand from LightGBM's own split rules
// (numerical "<=" with missing_type None / Zero / NaN and default_left, categorical "==").
// This is not a check against the LightGBM library itself: that check is check_model.js,
// which compares model-lgbm.json with the notebook's expected probabilities in data/.
// Run from the repository root: node tests/check_trees.js
const path = require('path');
const AI = require(path.join(__dirname, '..', 'model', 'aiModel.js'));

let failed = 0, maxDiff = 0, n = 0;
const ok = (cond, what) => { if (!cond) { failed++; console.log('FAIL ' + what); } };
const near = (a, b, what) => { const d = Math.abs(a - b); maxDiff = Math.max(maxDiff, d); n++; ok(d < 1e-12, what + ': got ' + a + ', expected ' + b); };
const clone = o => JSON.parse(JSON.stringify(o));

function model(extra) {
  return Object.assign({
    schema: 'autmatch.longstay.v2', model_type: 'lightgbm', objective: 'binary', output: 'sigmoid',
    init_score: 0.2,
    risk_tiers: { high: 0.6, medium: 0.4 },
    features: [{ name: 'Age', label: 'Age' }, { name: 'PhotoAmt', label: 'Photos' }, { name: 'Type', label: 'Species' }, { name: 'Fee', label: 'Fee' }],
    trees: [
      { tree_structure: { split_feature: 0, threshold: 12, decision_type: '<=', default_left: true, missing_type: 'None', internal_value: 0.1,
        left_child: { leaf_value: -0.5 },
        right_child: { split_feature: 'PhotoAmt', threshold: 2.5, decision_type: '<=', default_left: false, missing_type: 'NaN', internal_value: 0.3,
          left_child: { leaf_value: 0.6 }, right_child: { leaf_value: 0.1 } } } },
      { tree_structure: { split_feature: 2, threshold: '2||5', decision_type: '==', default_left: false, missing_type: 'NaN', internal_value: -0.05,
        left_child: { leaf_value: -0.2 },
        right_child: { split_feature: 3, threshold: 0, decision_type: '<=', default_left: false, missing_type: 'Zero', internal_value: 0.05,
          left_child: { leaf_value: 0.3 }, right_child: { leaf_value: -0.1 } } } },
      { root: 0, nodes: [
        { id: 0, split_feature: 'Age', threshold: 60, decision_type: '<=', default_left: true, missing_type: 'None', internal_value: 0, left_child: 1, right_child: 2 },
        { id: 1, leaf_value: -0.05 }, { id: 2, leaf_value: 0.4 }] }
    ]
  }, extra || {});
}

const sig = z => 1 / (1 + Math.exp(-z));
const cases = [
  ['A young, many photos, cat, free', { Age: 6, PhotoAmt: 5, Type: 2, Fee: 0 }, -0.55],
  ['B age and photos missing, dog, free', { Type: 1, Fee: 0 }, -0.45],
  ['C photos missing (NaN side), type 5', { Age: 30, Type: 5, Fee: 10 }, 0.05],
  ['D old, 1 photo, type missing, fee -1', { Age: 72, PhotoAmt: 1, Fee: -1 }, 1.5],
  ['E threshold edge 2.5, type 2.7 read as 2', { Age: 13, PhotoAmt: 2.5, Type: 2.7, Fee: 5 }, 0.55],
  ['F text "12", negative type, empty fee', { Age: '12', PhotoAmt: 3, Type: -1, Fee: '' }, -0.45]
];

AI.useWeights(model(), 'test');
ok(AI.info().model === 'lightgbm' && AI.info().trees === 3, 'info() says lightgbm with 3 trees');
cases.forEach(([name, pet, raw]) => {
  near(AI.rawScore(pet), raw, name + ' raw score');
  near(AI.predictLongStay(pet), sig(raw), name + ' probability');
  const c = AI.contributions(pet).reduce((a, x) => a + x.contribution, 0);
  near(AI.baseValue(pet) + c, raw, name + ' start value + contributions = raw score');
});

// Contributions along the path for case A: Age -0.6 (tree 0) and -0.05 (tree 2), Species -0.15 (tree 1).
const cA = Object.fromEntries(AI.contributions(cases[0][1]).map(x => [x.name, x.contribution]));
near(cA.Age, -0.65, 'A contribution of Age');
near(cA.Type, -0.15, 'A contribution of Species');
near(cA.PhotoAmt, 0, 'A contribution of Photos (not on the path)');
near(AI.baseValue({}), 0.25, 'start value = init_score + the three roots');
const ex = AI.explain(cases[0][1], 3);
ok(ex[0].label === 'Age' && ex[0].direction === 'lowers' && ex[1].label === 'Species', 'explain() lists Age first, then Species');
ok(AI.riskTier(AI.predictLongStay(cases[3][1])) === 'high' && AI.riskTier(AI.predictLongStay(cases[0][1])) === 'low', 'risk tiers come from the file');

// clip and compute work for trees too: Age 72 capped at 48 goes left in tree 2.
const mc = model(); mc.features[0].clip = [0, 48];
AI.useWeights(mc, 'test clip');
near(AI.rawScore(cases[3][1]), 1.05, 'D with Age capped at 48');
const mi = model(); mi.features[2] = { name: 'IsCatType', label: 'Cat', source: 'Breed1', compute: 'in', values: [265, 266] };
mi.trees[1].tree_structure.split_feature = 'IsCatType'; mi.trees[1].tree_structure.threshold = '1';
AI.useWeights(mi, 'test compute');
near(AI.rawScore({ Age: 6, PhotoAmt: 5, Breed1: 266, Fee: 0 }), -0.55, 'compute "in" feeds a "==" split');

// LightGBM's own dump_model() shape: tree_info[].tree_structure, feature_names.
const md = model(); md.tree_info = md.trees; delete md.trees; md.feature_names = md.features.map(f => f.name);
AI.useWeights(md, 'test dump shape');
near(AI.rawScore(cases[3][1]), 1.5, 'tree_info shape gives the same score');
const ms = model({ sigmoid: 2 });
AI.useWeights(ms, 'test sigmoid');
near(AI.predictLongStay(cases[3][1]), sig(3), 'sigmoid parameter 2 doubles the raw score');

// Failure cases: each file must be refused, and the model already loaded must stay.
AI.useWeights(model(), 'good');
const bad = [
  ['decision type ">"', m => { m.trees[0].tree_structure.decision_type = '>'; }, /decision_type/],
  ['unknown missing_type', m => { m.trees[0].tree_structure.missing_type = 'Sometimes'; }, /missing_type/],
  ['split on a feature that does not exist', m => { m.trees[0].tree_structure.split_feature = 'Colour'; }, /split feature/],
  ['feature index out of range', m => { m.trees[0].tree_structure.split_feature = 9; }, /split feature/],
  ['leaf without a value', m => { m.trees[0].tree_structure.left_child = {}; }, /leaf_value/],
  ['split with one child', m => { delete m.trees[0].tree_structure.right_child; }, /one child/],
  ['split without internal_value', m => { delete m.trees[0].tree_structure.internal_value; }, /internal_value/],
  ['"<=" split without default_left', m => { delete m.trees[0].tree_structure.default_left; }, /default_left/],
  ['category list that is not numbers', m => { m.trees[1].tree_structure.threshold = 'cat||dog'; }, /categories/],
  ['model_type xgboost', m => { m.model_type = 'xgboost'; }, /model_type/],
  ['multiclass', m => { m.num_class = 3; }, /num_class/],
  ['feature_names in another order', m => { m.feature_names = ['Type', 'Age', 'PhotoAmt', 'Fee']; }, /same order/],
  ['loop in a flat tree', m => { m.trees[2].nodes[0].left_child = 0; }, /loop|deep/],
  ['no trees', m => { m.trees = []; }, /trees/],
  ['unknown schema', m => { m.schema = 'autmatch.longstay.v3'; }, /schema/]
];
bad.forEach(([name, edit, re]) => {
  const m = model(); edit(m);
  let msg = '';
  try { AI.useWeights(m, 'bad'); } catch (e) { msg = e.message; }
  ok(re.test(msg), 'refuses ' + name + ' (message: ' + (msg || 'none') + ')');
  ok(AI.info().loadedFrom === 'good', 'after refusing ' + name + ', the earlier model is still loaded');
});

// The logistic regression file (v1) still loads as the documented baseline.
const v1 = require(path.join(__dirname, '..', 'model', 'model-weights.json'));
AI.useWeights(clone(v1), 'v1 baseline');
ok(AI.info().model === 'logistic regression', 'model-weights.json (v1, logistic regression) still loads');

console.log((failed ? failed + ' tree checks FAILED' : 'tree checks OK') + ': ' + cases.length + ' hand-worked pets, ' + n + ' comparisons, ' + bad.length + ' refused files; largest difference ' + maxDiff.toExponential(2));
process.exit(failed ? 1 : 0);
