/*!
 * AutMatch AI module (aiModel.js) v2.0.0
 * MIT License. No dependencies. Runs 100% in the browser (and in Node for tests).
 *
 * Two jobs:
 *  1. predictLongStay(pet)  -> 0..1 probability that the pet waits > 100 days
 *                              (PetFinder AdoptionSpeed == 4). Two model files are accepted:
 *                              - "autmatch.longstay.v2" (model_type "lightgbm"): gradient-boosted
 *                                trees, read by a small tree walker in this file;
 *                              - "autmatch.longstay.v1": the earlier logistic regression, kept
 *                                as the documented baseline and fallback.
 *  2. compatibility(pet, prefs, learned) -> 0..100 match score between an adopter
 *                              and a pet (rules + what the adopter liked so far).
 *
 * There are no built-in weights. Call AutMatchAI.load(objectOrUrl) with the trained
 * model file (schema "autmatch.longstay.v2" or "autmatch.longstay.v1") before any prediction. If no weights
 * are loaded, every prediction throws an error instead of guessing.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AutMatchAI = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var W = null;
  var loadedFrom = 'not loaded';
  function need() { if (!W) throw new Error('AutMatch model weights are not loaded. Call AutMatchAI.load(weights) first.'); }

  function sigmoid(z) { return 1 / (1 + Math.exp(-z)); }
  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }

  function rawValue(f, pet) {
    if (f.compute === 'wordCount') {
      var t = String(pet[f.source] || '').trim();
      return t ? t.split(/\s+/).length : 0;
    }
    if (f.compute === 'equals') return num(pet[f.source]) === num(f.value) ? 1 : 0;
    if (f.compute === 'in') {
      if (!Array.isArray(f.values)) throw new Error('model-weights.json: feature ' + f.name + " uses compute 'in' without a values list");
      var v = num(pet[f.source]);
      return f.values.some(function (x) { return num(x) === v; }) ? 1 : 0;
    }
    if (f.compute) throw new Error('model-weights.json: feature ' + f.name + ' uses an unknown compute: ' + f.compute);
    return pet[f.name];
  }

  function transform(f, x) {
    x = num(x);
    if (f.clip) x = Math.min(f.clip[1], Math.max(f.clip[0], x));
    if (f.transform === 'log1p') x = Math.log(1 + Math.max(0, x));
    var sd = num(f.std) || 1;
    return (x - num(f.mean)) / sd;
  }

  // ---------- Model v2: LightGBM trees ----------
  // Values follow LightGBM's own rules (src/io/tree.h, NumericalDecision / CategoricalDecision):
  //  - numerical "<=": a missing value (NaN) counts as 0 unless missing_type is "NaN";
  //    with missing_type "Zero" a zero (or NaN) goes to default_left's side; with "NaN" a NaN does;
  //    otherwise value <= threshold goes left.
  //  - categorical "==": NaN or a negative value goes right; an integer in the threshold
  //    list ("1||3||5") goes left; anything else goes right.
  var ZERO = 1e-35;
  function isLeaf(n) { return n && n.leaf_value != null && n.left_child == null; }

  function treeValue(f, pet) {
    var v = rawValue(f, pet);
    if (v === undefined || v === null || v === '') return NaN;
    var x = Number(v);
    if (!isFinite(x)) return NaN;
    if (f.clip) x = Math.min(f.clip[1], Math.max(f.clip[0], x));
    return x;
  }

  function goLeft(n, x) {
    var dt = n.decision_type, mt = n.missing_type || 'None';
    if (dt === '<=') {
      if (isNaN(x) && mt !== 'NaN') x = 0;
      if ((mt === 'Zero' && Math.abs(x) <= ZERO) || (mt === 'NaN' && isNaN(x))) return !!n.default_left;
      return x <= n._thr;
    }
    if (dt === '==') {
      if (isNaN(x) || x < 0) return false;
      return n._cats.indexOf(Math.trunc(x)) >= 0;
    }
    throw new Error('Unknown decision_type ' + dt);
  }

  function nodeValue(n) { return isLeaf(n) ? Number(n.leaf_value) : Number(n.internal_value); }

  /** Walks every tree; returns the raw score and, per feature, the change in node value along the path. */
  function walk(pet) {
    var xs = W.features.map(function (f) { return treeValue(f, pet); });
    var raw = num(W.init_score), bias = num(W.init_score), by = {};
    W._trees.forEach(function (root) {
      var n = root;
      bias += nodeValue(n);
      while (!isLeaf(n)) {
        var next = goLeft(n, xs[n._fi]) ? n.left_child : n.right_child;
        var nm = W.features[n._fi].name;
        by[nm] = (by[nm] || 0) + (nodeValue(next) - nodeValue(n));
        n = next;
      }
      raw += Number(n.leaf_value);
    });
    return { raw: raw, bias: bias, by: by, xs: xs };
  }

  /** Each feature's push on the log-odds, for the "Why this score?" panel. */
  function contributions(pet) {
    need();
    if (W._kind === 'trees') {
      var w = walk(pet);
      return W.features.map(function (f, i) {
        return { name: f.name, label: f.label || f.name, value: isNaN(w.xs[i]) ? null : w.xs[i], contribution: w.by[f.name] || 0 };
      });
    }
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

  /** Log-odds before the sigmoid. For trees: init_score + the sum of the leaves reached. */
  function rawScore(pet) {
    need();
    if (W._kind === 'trees') return walk(pet).raw;
    var z = num(W.intercept);
    contributions(pet).forEach(function (c) { z += c.contribution; });
    return z;
  }

  function predictLongStay(pet) {
    need();
    var s = W._kind === 'trees' && W.sigmoid != null ? num(W.sigmoid) : 1;
    return sigmoid(s * rawScore(pet));
  }

  /** For trees: the starting value (init_score + every root's value), so that
   *  bias + the sum of contributions equals the raw score. */
  function baseValue(pet) {
    need();
    return W._kind === 'trees' ? walk(pet).bias : num(W.intercept);
  }

  function riskTier(p) {
    need();
    var t = W.risk_tiers;
    if (!t || !isFinite(t.high) || !isFinite(t.medium)) throw new Error('model file has no risk_tiers');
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

  function validateFeatures(obj, errs, numericOnly) {
    if (!Array.isArray(obj.features) || !obj.features.length) { errs.push('features must be a non-empty array'); return; }
    var seen = {};
    obj.features.forEach(function (f, i) {
      if (!f || !f.name) { errs.push('feature ' + i + ' has no name'); return; }
      if (seen[f.name]) errs.push('feature ' + f.name + ' appears twice');
      seen[f.name] = 1;
      if (!numericOnly) {
        if (f.kind === 'categorical') { if (!f.weights || typeof f.weights !== 'object') errs.push(f.name + ': categorical needs weights {value: weight}'); }
        else if (f.kind === 'numeric') { if (!isFinite(f.weight)) errs.push(f.name + ': numeric needs weight'); }
        else errs.push(f.name + ': kind must be numeric or categorical');
      }
      if (f.compute != null && ['wordCount', 'equals', 'in'].indexOf(f.compute) < 0) errs.push(f.name + ': unknown compute "' + f.compute + '"');
      if (f.compute === 'in' && (!Array.isArray(f.values) || !f.values.length)) errs.push(f.name + ": compute 'in' needs a values list");
      if (f.compute && !f.source) errs.push(f.name + ': compute needs a source field');
      if (f.clip != null && !(Array.isArray(f.clip) && f.clip.length === 2 && isFinite(f.clip[0]) && isFinite(f.clip[1]) && f.clip[0] <= f.clip[1])) errs.push(f.name + ': clip must be [low, high]');
    });
  }

  // Accepts LightGBM's dump_model() shape ({tree_info:[{tree_structure:{...}}]}) or
  // trees:[{tree_structure:{...}}] or trees:[{root}] with the same node fields, nested.
  // A flat tree is also accepted: {nodes:[...], root:id} where left_child/right_child are ids.
  function treeList(obj) {
    var list = obj.trees || obj.tree_info;
    if (!Array.isArray(list)) return null;
    return list.map(function (t) {
      if (t && t.tree_structure) return t.tree_structure;
      if (t && Array.isArray(t.nodes)) return unflatten(t);
      return t;
    });
  }

  function unflatten(t) {
    var byId = {};
    t.nodes.forEach(function (n, i) { var id = n.id != null ? n.id : n.node_id != null ? n.node_id : i; byId[String(id)] = n; });
    var root = byId[String(t.root != null ? t.root : (t.nodes[0].id != null ? t.nodes[0].id : 0))];
    var seen = 0, limit = t.nodes.length + 1;
    function build(n) {
      if (!n) throw new Error('a child id points to no node');
      if (++seen > limit) throw new Error('the tree has a loop');
      var c = {}; for (var k in n) c[k] = n[k];
      if (n.left_child != null || n.right_child != null) { c.left_child = build(byId[String(n.left_child)]); c.right_child = build(byId[String(n.right_child)]); }
      return c;
    }
    return build(root);
  }

  // Checks every node and prepares it (feature index, parsed threshold). Returns a list of problems.
  function prepareTree(root, ti, obj, names, errs) {
    var count = 0;
    function visit(n, depth) {
      if (++count > 100000 || depth > 64) { errs.push('tree ' + ti + ' is too deep or too large'); return; }
      if (!n || typeof n !== 'object') { errs.push('tree ' + ti + ' has an empty node'); return; }
      if (n.left_child == null && n.right_child == null) {
        if (!isFinite(n.leaf_value)) errs.push('tree ' + ti + ': a leaf has no leaf_value');
        return;
      }
      if (n.left_child == null || n.right_child == null) { errs.push('tree ' + ti + ': a split has only one child'); return; }
      var sf = n.split_feature != null ? n.split_feature : n.feature; // LightGBM dump uses split_feature; the notebook export uses feature (a name)
      var fi = typeof sf === 'number' ? sf : names.indexOf(sf);
      if (!(fi >= 0 && fi < names.length) || Math.floor(fi) !== fi) errs.push('tree ' + ti + ': split feature "' + sf + '" is not one of the features');
      if (!isFinite(n.internal_value)) errs.push('tree ' + ti + ': a split has no internal_value');
      var mt = n.missing_type == null ? 'None' : n.missing_type;
      if (['None', 'Zero', 'NaN'].indexOf(mt) < 0) errs.push('tree ' + ti + ': unknown missing_type "' + mt + '"');
      if (n.decision_type === '<=') {
        if (!isFinite(n.threshold)) errs.push('tree ' + ti + ': a "<=" split needs a numeric threshold');
        if (typeof n.default_left !== 'boolean') errs.push('tree ' + ti + ': a split needs default_left true or false');
        n._thr = Number(n.threshold);
      } else if (n.decision_type === '==') {
        var cats = String(n.threshold).split('||').map(Number);
        if (!cats.length || cats.some(function (c) { return !isFinite(c) || c < 0 || Math.floor(c) !== c; })) errs.push('tree ' + ti + ': a "==" split needs categories like "1||3"');
        n._cats = cats;
      } else errs.push('tree ' + ti + ': unknown decision_type "' + n.decision_type + '" (only "<=" and "==" are read)');
      n._fi = fi;
      visit(n.left_child, depth + 1); visit(n.right_child, depth + 1);
    }
    visit(root, 0);
  }

  function validate(obj) {
    var errs = [];
    if (!obj || typeof obj !== 'object') return ['Not an object'];
    if (obj.schema === 'autmatch.longstay.v2') {
      if (obj.model_type !== 'lightgbm') errs.push('model_type must be "lightgbm"');
      if (obj.objective != null && !/^binary/.test(String(obj.objective))) errs.push('objective must be binary');
      if (obj.output != null && obj.output !== 'sigmoid') errs.push('output must be "sigmoid"');
      if (obj.output_transform != null && obj.output_transform !== 'sigmoid') errs.push('output_transform must be "sigmoid"');
      if (obj.init_score != null && !isFinite(obj.init_score)) errs.push('init_score must be a number');
      if (obj.sigmoid != null && !(isFinite(obj.sigmoid) && obj.sigmoid > 0)) errs.push('sigmoid must be a positive number');
      if (obj.num_class != null && Number(obj.num_class) !== 1) errs.push('num_class must be 1');
      validateFeatures(obj, errs, true);
      var trees = treeList(obj);
      if (!trees || !trees.length) errs.push('trees must be a non-empty array');
      else if (!errs.length) {
        var names = obj.features.map(function (f) { return f.name; });
        if (Array.isArray(obj.feature_names) && obj.feature_names.join('|') !== names.join('|')) errs.push('feature_names and features are not in the same order');
        trees.forEach(function (t, i) { try { prepareTree(t, i, obj, names, errs); } catch (e) { errs.push('tree ' + i + ': ' + e.message); } });
        if (!errs.length) Object.defineProperty(obj, '_prepared', { value: trees, configurable: true });
      }
      return errs;
    }
    if (obj.schema !== 'autmatch.longstay.v1') return ['schema must be "autmatch.longstay.v2" or "autmatch.longstay.v1"'];
    if (!isFinite(obj.intercept)) errs.push('intercept must be a number');
    validateFeatures(obj, errs, false);
    return errs;
  }

  /** Load weights from an object or a URL (same folder: './model-weights.json'). */
  function load(src) {
    var p = typeof src === 'string'
      ? fetch(src, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      : Promise.resolve(src);
    return p.then(function (obj) { return useWeights(obj, typeof src === 'string' ? src : 'object'); });
  }

  /** Same as load(object), but synchronous. Throws if the weights are invalid. */
  function useWeights(obj, from) {
    var errs = validate(obj);
    if (errs.length) throw new Error('Invalid weights: ' + errs.join('; '));
    W = obj; loadedFrom = from || 'object';
    W._kind = obj.schema === 'autmatch.longstay.v2' ? 'trees' : 'logistic';
    W._trees = obj._prepared || null;
    return info();
  }

  function info() {
    if (!W) return { loaded: false, trained: false, status: 'not loaded', metrics: null, features: 0, loadedFrom: loadedFrom };
    return { loaded: true, schema: W.schema, model: W._kind === 'trees' ? 'lightgbm' : 'logistic regression', trees: W._trees ? W._trees.length : 0, trained: !!W.trained, status: W.status || '', metrics: W.notebook_metrics || null, features: W.features.length, loadedFrom: loadedFrom };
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

  return { load: load, useWeights: useWeights, validate: validate, info: info, predictLongStay: predictLongStay, rawScore: rawScore, baseValue: baseValue, riskTier: riskTier, explain: explain, contributions: contributions, compatibility: compatibility, learn: learn };
});
