/*!
 * AutMatch AI module (aiModel.js) v1.0.0
 * MIT License. No dependencies. Runs 100% in the browser (and in Node for tests).
 *
 * Two jobs:
 *  1. predictLongStay(pet)  -> 0..1 probability that the pet waits > 100 days
 *                              (PetFinder AdoptionSpeed == 4). Logistic regression
 *                              whose weights come from model-weights.json.
 *  2. compatibility(pet, prefs, learned) -> 0..100 match score between an adopter
 *                              and a pet (rules + what the adopter liked so far).
 *
 * To plug in the trained Kaggle model, replace model-weights.json (same schema,
 * "autmatch.longstay.v1"), or call AutMatchAI.load(objectOrUrl). See HANDOFF_ANTIGRAVITY.md.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AutMatchAI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Same content as model-weights.json, used when the file can't be fetched.
  var DEFAULT_WEIGHTS = {
    schema: 'autmatch.longstay.v1',
    trained: false,
    status: 'PLACEHOLDER weights for UI testing.',
    notebook_metrics: { baseline_constant: { logloss: 0.5929, auc: 0.5 }, logreg_5fold_cv: { logloss: 0.5552, auc: 0.6749 }, positive_rate: 0.28 },
    intercept: -0.95,
    risk_tiers: { high: 0.40, medium: 0.28 },
    features: [
      { name: 'Age', kind: 'numeric', transform: 'log1p', mean: 1.9, std: 1.0, weight: 0.35, label: 'Age' },
      { name: 'PhotoAmt', kind: 'numeric', transform: 'log1p', mean: 1.5, std: 0.6, weight: -0.30, label: 'Number of photos' },
      { name: 'VideoAmt', kind: 'numeric', transform: 'log1p', mean: 0.04, std: 0.2, weight: -0.04, label: 'Has video' },
      { name: 'Quantity', kind: 'numeric', transform: 'log1p', mean: 0.9, std: 0.4, weight: 0.10, label: 'Pets in the listing' },
      { name: 'Fee', kind: 'numeric', transform: 'log1p', mean: 0.6, std: 1.6, weight: -0.02, label: 'Adoption fee' },
      { name: 'DescWords', kind: 'numeric', compute: 'wordCount', source: 'Description', transform: 'log1p', mean: 3.8, std: 0.9, weight: -0.06, label: 'Description length' },
      { name: 'IsMixedBreed', kind: 'numeric', compute: 'equals', source: 'Breed1', value: 307, transform: 'none', mean: 0.4, std: 0.49, weight: 0.15, label: 'Mixed breed' },
      { name: 'Type', kind: 'categorical', weights: { '1': 0, '2': -0.15 }, label: 'Species' },
      { name: 'MaturitySize', kind: 'categorical', weights: { '1': -0.10, '2': 0, '3': 0.15, '4': 0.10 }, label: 'Size when grown' },
      { name: 'FurLength', kind: 'categorical', weights: { '1': 0, '2': -0.05, '3': -0.15 }, label: 'Fur length' },
      { name: 'Sterilized', kind: 'categorical', weights: { '1': 0.30, '2': -0.20, '3': 0.05 }, label: 'Sterilized' },
      { name: 'Vaccinated', kind: 'categorical', weights: { '1': 0.10, '2': -0.10, '3': 0.05 }, label: 'Vaccinated' },
      { name: 'Health', kind: 'categorical', weights: { '1': 0, '2': 0.20, '3': 0.40 }, label: 'Health' }
    ]
  };

  var W = DEFAULT_WEIGHTS;
  var loadedFrom = 'built-in defaults';

  function sigmoid(z) { return 1 / (1 + Math.exp(-z)); }
  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }

  function rawValue(f, pet) {
    if (f.compute === 'wordCount') {
      var t = String(pet[f.source] || '').trim();
      return t ? t.split(/\s+/).length : 0;
    }
    if (f.compute === 'equals') return num(pet[f.source]) === num(f.value) ? 1 : 0;
    return pet[f.name];
  }

  function transform(f, x) {
    x = num(x);
    if (f.clip) x = Math.min(f.clip[1], Math.max(f.clip[0], x));
    if (f.transform === 'log1p') x = Math.log(1 + Math.max(0, x));
    var sd = num(f.std) || 1;
    return (x - num(f.mean)) / sd;
  }

  /** Each feature's push on the log-odds, for the "Why this score?" panel. */
  function contributions(pet) {
    return W.features.map(function (f) {
      var c;
      if (f.kind === 'categorical') {
        var k = String(rawValue(f, pet));
        c = f.weights && f.weights[k] != null ? num(f.weights[k]) : num(f.default);
      } else {
        c = num(f.weight) * transform(f, rawValue(f, pet));
      }
      return { name: f.name, label: f.label || f.name, value: rawValue(f, pet), contribution: c };
    });
  }

  function predictLongStay(pet) {
    var z = num(W.intercept);
    contributions(pet).forEach(function (c) { z += c.contribution; });
    return sigmoid(z);
  }

  function riskTier(p) {
    var t = W.risk_tiers || { high: 0.4, medium: 0.28 };
    return p >= t.high ? 'high' : p >= t.medium ? 'medium' : 'low';
  }

  /** Top k reasons, largest effect first. direction: 'raises' or 'lowers' the risk. */
  function explain(pet, k) {
    return contributions(pet)
      .filter(function (c) { return Math.abs(c.contribution) > 0.01; })
      .sort(function (a, b) { return Math.abs(b.contribution) - Math.abs(a.contribution); })
      .slice(0, k || 3)
      .map(function (c) { return { label: c.label, direction: c.contribution > 0 ? 'raises' : 'lowers', size: Math.abs(c.contribution) }; });
  }

  function validate(obj) {
    var errs = [];
    if (!obj || typeof obj !== 'object') return ['Not an object'];
    if (obj.schema !== 'autmatch.longstay.v1') errs.push('schema must be "autmatch.longstay.v1"');
    if (!isFinite(obj.intercept)) errs.push('intercept must be a number');
    if (!Array.isArray(obj.features) || !obj.features.length) errs.push('features must be a non-empty array');
    (obj.features || []).forEach(function (f, i) {
      if (!f.name) errs.push('feature ' + i + ' has no name');
      if (f.kind === 'categorical') { if (!f.weights || typeof f.weights !== 'object') errs.push(f.name + ': categorical needs weights {value: weight}'); }
      else if (f.kind === 'numeric') { if (!isFinite(f.weight)) errs.push(f.name + ': numeric needs weight'); }
      else errs.push((f.name || i) + ': kind must be numeric or categorical');
    });
    return errs;
  }

  /** Load weights from an object or a URL (same folder: './model-weights.json'). */
  function load(src) {
    var p = typeof src === 'string'
      ? fetch(src, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      : Promise.resolve(src);
    return p.then(function (obj) {
      var errs = validate(obj);
      if (errs.length) throw new Error('Invalid weights: ' + errs.join('; '));
      W = obj; loadedFrom = typeof src === 'string' ? src : 'object';
      return info();
    });
  }

  function info() {
    return { schema: W.schema, trained: !!W.trained, status: W.status || '', metrics: W.notebook_metrics || null, features: W.features.length, loadedFrom: loadedFrom };
  }

  // ---------- Adopter <-> pet compatibility (rules + learning from likes) ----------
  // prefs: {species:'any'|1|2, home:'apartment'|'house', away:'low'|'mid'|'high',
  //         kids:bool, otherPets:bool, firstTime:bool}
  // pet (beyond Kaggle columns, from the shelter form): Energy 1-3, GoodWithKids, GoodWithPets
  function ageGroup(m) { return m < 12 ? 'young' : m < 84 ? 'adult' : 'senior'; }
  function keysOf(pet) { return ['type:' + pet.Type, 'size:' + pet.MaturitySize, 'age:' + ageGroup(num(pet.Age)), 'energy:' + pet.Energy]; }

  function compatibility(pet, prefs, learned) {
    prefs = prefs || {}; learned = learned || {};
    var s = 62, why = [];
    function add(v, txt) { s += v; if (txt) why.push({ text: txt, good: v > 0 }); }
    if (prefs.species && prefs.species !== 'any') add(num(prefs.species) === num(pet.Type) ? 10 : -25, num(prefs.species) === num(pet.Type) ? 'The species you prefer' : 'Not the species you prefer');
    if (prefs.home === 'apartment') add(num(pet.MaturitySize) >= 3 ? -12 : 6, num(pet.MaturitySize) >= 3 ? 'Large for an apartment' : 'Good size for an apartment');
    if (prefs.home === 'house' && num(pet.Energy) === 3) add(6, 'Lots of energy, and you have space');
    if (prefs.away === 'high') add(num(pet.Energy) === 3 ? -10 : num(pet.Type) === 2 ? 6 : 0, num(pet.Energy) === 3 ? 'Needs company most of the day' : num(pet.Type) === 2 ? 'Copes well with time alone' : '');
    if (prefs.away === 'low' && num(pet.Energy) >= 2) add(4, 'You are home a lot');
    if (prefs.kids) add(pet.GoodWithKids ? 8 : -15, pet.GoodWithKids ? 'Good with children' : 'Not yet tested with children');
    if (prefs.otherPets) add(pet.GoodWithPets ? 6 : -12, pet.GoodWithPets ? 'Gets along with other pets' : 'Prefers to be the only pet');
    if (prefs.firstTime) add(num(pet.Health) > 1 || num(pet.Energy) === 3 ? -6 : 4, num(pet.Health) > 1 || num(pet.Energy) === 3 ? 'Better with some experience' : 'Easy for a first-time adopter');
    var l = keysOf(pet).reduce(function (a, k) { return a + num(learned[k]); }, 0);
    if (l) add(Math.max(-15, Math.min(15, l * 4)), l > 0 ? 'Similar to pets you liked' : 'Different from pets you liked');
    return { score: Math.max(25, Math.min(99, Math.round(s))), reasons: why.filter(function (w) { return w.text; }) };
  }

  /** Online learning from a like (+1) or a pass (-0.6). Returns a new object. */
  function learn(learned, pet, liked) {
    var out = Object.assign({}, learned || {});
    keysOf(pet).forEach(function (k) { out[k] = num(out[k]) + (liked ? 1 : -0.6); });
    return out;
  }

  return { load: load, validate: validate, info: info, predictLongStay: predictLongStay, riskTier: riskTier, explain: explain, contributions: contributions, compatibility: compatibility, learn: learn, DEFAULT_WEIGHTS: DEFAULT_WEIGHTS };
});
