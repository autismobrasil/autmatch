# Changelog

## 1.1.0 (2026-12-16)

Fixes after four external reviews, plus shelter tools. All pets and amounts are still fictional, and no real payment is possible.

### Model and honesty
- `aiModel.js` has no built-in weights any more. Without `model-weights.json` (or with a broken one) the app shows an error and no score, instead of guessing.
- The copy of `aiModel.js` inside `index.html` is byte-for-byte the same as the file in the repository. `tests/check_single_file.js` checks this.
- New feature rule `compute: 'in'` with a `values` list (for example a mixed-breed flag for several breed codes). `equals`, `wordCount` and `clip` still work. Unknown rules, or `in` without a list, are refused when the weights load.
- The status text in `model-weights.json` now says "calibration evaluated" instead of "calibrated", because no calibration was applied. No number changed.
- Cross-validation Brier score and calibration error are shown as pending, because the weights file repeats the held-out values there.
- "+17.8%" is described as a simulation on past labels, not a measured result.

### Product decisions
- Adoption visits are free on every plan.
- About 30% is shown as an estimated operating cost, with the real split to be agreed and published with each shelter.
- Amounts in Malaysian ringgit with US dollars in brackets, at an estimated rate of 4.40.
- The sign-in button says "Continue (simulated login)", with no third-party logo.
- Courses and communities sit behind Community mode, which is off by default.

### New: for shelters (demo)
- Test a new pet: range checks on every field, 3 reasons in plain words, goal range for 100 and 150 days, example money categories, a listing checklist limited to things a shelter can change, and an editable campaign text.
- Score many pets from a CSV, with range checks per row and a total goal.
- Shelter panel: pets that need the most attention and incomplete profiles.
- Model card: data, inputs, results, calibration, groups, limitations and when not to trust it, all read from the weights.
- Honest economics in the judges panel: 1%, 3% and 7% conversion, the hosting assumption and an A/B test plan.

### Tests
- `npm test` runs `check_model.js`, `check_compute.js` and `check_single_file.js`.
