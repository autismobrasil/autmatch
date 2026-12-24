# How to retrain the wait-risk model with new data

This guide takes you from a new data file to a new model running in the app. It is written for a developer who knows Python and git.

The app uses LightGBM 2.2.0. It is trained in a public Kaggle notebook, [autmatch-lgbm-v22](https://www.kaggle.com/code/fernandogiovannelli/autmatch-lgbm-v22), and runs in the browser from a JSON file. There is no server to update: a new model is a change to a few files in this repository.

1. [Prepare the data](#1-prepare-the-data)
2. [Set up the training](#2-set-up-the-training)
3. [Train](#3-train)
4. [Decide if the new model is better](#4-decide-if-the-new-model-is-better)
5. [Put the new model in the app](#5-put-the-new-model-in-the-app)
6. [Update the version, the tests and the texts](#6-update-the-version-the-tests-and-the-texts)
7. [Check and publish](#7-check-and-publish)

[What was tested](#what-was-tested) says which of these steps we ran, and on what.

## 1. Prepare the data

The notebook reads one file, `train/train.csv`, with one row per listing. It uses these 17 columns of the PetFinder.my format and ignores any other:

| Column | What it holds |
| --- | --- |
| `Type` | 1 dog, 2 cat |
| `Age` | Age in months. The model caps it at 48. |
| `Breed1` | Breed code. The model only asks if it is 307 (mixed breed), 265 (domestic medium hair) or 266 (domestic short hair). |
| `Gender` | 1 male, 2 female, 3 mixed group |
| `MaturitySize` | 1 small to 4 extra large, 0 not given |
| `FurLength` | 1 short, 2 medium, 3 long, 0 not given |
| `Vaccinated`, `Dewormed`, `Sterilized` | 1 yes, 2 no, 3 not sure |
| `Health` | 1 healthy, 2 minor injury, 3 serious injury, 0 not given |
| `Quantity` | Pets in the listing |
| `Fee` | Adoption fee, 0 if free |
| `VideoAmt`, `PhotoAmt` | Number of videos and photos |
| `Description` | The listing text. Only the number of words is used. |
| `RescuerID` | Who listed the pet. Used to split the data and to count listings per shelter. |
| `AdoptionSpeed` | The outcome, from 0 to 4. See below. |

`AdoptionSpeed` is 0 for a pet adopted on the day it was listed, 1 for days 1 to 7, 2 for days 8 to 30, 3 for days 31 to 90, and 4 for a pet still not adopted after 100 days. The model learns one question: is it 4?

Points to watch in new data:

- **Give every pet 100 days.** Leave out listings that are not adopted yet and are less than 100 days old. Their outcome is not known, and any label would be a guess.
- **Use what the listing said when it was published.** Photos or text added later leak the outcome.
- **Fix the codes first.** A missing number becomes 0, and the notebook does not warn about unknown codes.
- **Include whole shelters.** `RescuerPetCount`, the 16th input, is the number of rows with the same `RescuerID`. If you sample single pets, that count is wrong.
- **Check your right to use the data.** The competition data is for non-commercial use only (competition rules, Section 4). Never commit it: `.gitignore` already blocks `*.csv`.

## 2. Set up the training

**Always work on a copy of the notebook.** The original is the frozen record of 2.2.0 and its last checks must keep their numbers. On Kaggle use **Copy & Edit**, or download the `.ipynb` file from its page.

On your own computer, with Python 3.10 or newer:

```
python3 -m venv venv
venv/bin/pip install lightgbm scikit-learn pandas scipy jupyter
```

The original run used Kaggle with "Pin to original environment". Another environment gives slightly different numbers even with the same data: we measured a CV AUC of 0.7646 instead of 0.7606. To compare two models, train both in the same environment.

Change these lines in your copy:

| Where | Change |
| --- | --- |
| First code cell, `MODEL_VERSION` | A new number, for example `"2.6.0"`. The numbers 2.3 to 2.5 are taken by rejected tests. |
| First code cell, `BASE_CANDIDATES` | Put first the folder that contains `train/train.csv` |
| First code cell, `OUTPUT_DIR` | A folder that already exists, for the exported files |
| First code cell, `NOTEBOOK_URL` | The address of your copy |
| Calibration cell, right after `chosen_cal = min(...)` | Add the line `chosen_cal = "none"` |
| Calibration cell, the texts `reason` and `note` | They quote the 2.2.0 numbers. Write the new ones. |

**Why force the calibration to "none":** the notebook picks the best of three options, and with new data it can pick Platt or isotonic. `model/aiModel.js` applies neither, so the app would show wrong probabilities. Compare the three errors that the cell prints. If "none" is clearly worse, first add that calibration to `aiModel.js`.

## 3. Train

On Kaggle, choose **Run All**. On your computer:

```
venv/bin/jupyter nbconvert --to notebook --execute --allow-errors --output trained.ipynb your-copy.ipynb
```

It takes seconds to a few minutes and needs no GPU. In order, the notebook:

1. keeps 20% of the listings apart as the final test, with no shelter on both sides;
2. runs a 5-fold cross-validation on the other 80%, also split by shelter;
3. trains 200 trees on the 80% and scores the final test once;
4. checks that the exported trees give the same probabilities as LightGBM, to within 1e-6;
5. writes the files to `OUTPUT_DIR`.

**Two cells will stop with an `AssertionError`, and that is expected.** The last two code cells compare the result with the 2.2.0 numbers (`+21.94%`, `0.7606`, `0.7681` and others). New data gives new numbers. By then the files are already written. Any other error is a real problem. Once a new model is accepted, write its numbers in those checks in your copy, so that the next run is checked too.

The files used below keep "v2.2" in their names, which is the name of the format:

- `model-lgbm-v2.2.json`: the model and its metrics
- `pets-sample-v2.2.json` and `test_pets_v2.2.json`: fictional pets with the expected results
- `autmatch_report_v2.2.json`: the full report

## 4. Decide if the new model is better

Do not compare the new AUC with 0.7681. That number comes from other pets. Score both models on the same new test set: add this cell to your copy after the holdout cell (section 5 of the notebook), with the path to this repository.

```python
cur = json.load(open("/path/to/autmatch/model/model-lgbm.json"))
def leaf(n, row):
    while "leaf_value" not in n:
        n = n["left_child"] if row[n["feature"]] <= n["threshold"] else n["right_child"]
    return n["leaf_value"]
rows = X_te_full.to_dict("records")
p_cur = sigmoid(np.array([cur["init_score"] + sum(leaf(t, r) for t in cur["trees"]) for r in rows]))
p_new = apply_cal(raw_te)
for name, p in [("current", p_cur), ("new", p_new)]:
    print(name, "AUC", round(roc_auc_score(y_te, p), 4), "| Brier", round(brier_score_loss(y_te, p), 4),
          "| ECE", round(compute_ece_10bin(y_te, p), 4), "| top 20% capture", compute_top20_capture(y_te, p)[0])
```

If the new file also holds listings from the original data, the current model may have seen some of these pets in training, which helps it unfairly.

Replace the model only if all of this is true:

- the AUC is better by more than the spread between the folds (`auc_std` in the report);
- the Brier score and the ECE (calibration error) are equal or better;
- no group in `subgroups_holdout` and no shelter size in `shelter_size_fairness_holdout` drops by more than 0.01 in AUC;
- the compact file, `model-lgbm-v2.2-compact.json`, stays at or under 220 KB.

This follows the rule in the [README](../README.md#the-model). If the current model has become clearly worse on recent pets, that is also a good reason to retrain. Write the decision down either way.

## 5. Put the new model in the app

The model lives in two places that must match: `model/model-lgbm.json`, and a copy inside `index.html`, on the line that starts with `const TRAINED_W=`. The app also needs a few fields that the notebook does not write. The script below does it all. Save it outside the repository as `swap_model.py` and fill in every field of `DATA`: with 0 rows, the model card says "Pending from the notebook".

```python
import json, math, shutil, sys
from pathlib import Path

# Describe the new data. The model card in the app shows it.
DATA = {
    "competition": "name of the data source",
    "source_url": "https://example.org/where-the-data-comes-from",
    "file": "train/train.csv",
    "rows": 0,
    "unique_rescuers": 0,
    "dataset_download_date": "YYYY-MM-DD",
    "dataset_version": "how to identify this version of the data",
    "competition_data_rule_citation": "the licence or permission to use this data",
}

out, repo = Path(sys.argv[1]), Path(sys.argv[2])
new = json.loads((out / "model-lgbm-v2.2.json").read_text(encoding="utf-8"))
old = json.loads((repo / "model/model-lgbm.json").read_text(encoding="utf-8"))

# 1. Refuse a model that the app would read wrongly.
def splits(n):
    if "leaf_value" not in n:
        yield n["decision_type"], n["missing_type"]
        yield from splits(n["left_child"])
        yield from splits(n["right_child"])

assert new["schema"] == "autmatch.longstay.v2", "unknown schema"
assert new["calibration"]["method"] == "none", "the app applies no calibration"
assert new["features"] == old["features"], "the inputs changed: the app needs code changes too"
assert {s for t in new["trees"] for s in splits(t)} == {("<=", "None")}, "split type the app does not store"

# 2. Add the fields that the app's pages read.
m = new["notebook_metrics"]
cv, ho, tiers = m["train_5fold_cv"], m["holdout_after_calibration"], new["risk_tiers"]
cv["per_fold"], cv["ece_10bin"] = cv["per_fold_uncal"], cv["ece_uncal_mean"]
m["holdout_20pct_test"] = {k: ho[k] for k in ("n", "auc", "logloss", "brier", "ece_10bin")}
m["holdout_20pct_test"]["focus_gain_top20"] = {
    "longstay_capture_rate_pct": ho["top20_capture_pct"],
    "random_baseline_capture_pct": 20.0,
    "lift_vs_random": ho["lift_vs_random"],
}
p = m["positive_rate"] = tiers["medium"]
size = m["shelter_size_fairness_holdout"]
q = sum(b["n_pets"] * b["actual_longstay_rate"] for b in size) / sum(b["n_pets"] for b in size)
m["baseline_constant"] = {  # always guessing the average, on the same test set
    "auc": 0.5,
    "logloss": round(-(q * math.log(p) + (1 - q) * math.log(1 - p)), 4),
    "brier": round(q * (1 - p) ** 2 + (1 - q) * p ** 2, 4),
}
m["unit_economics_1000_users"] = old["notebook_metrics"]["unit_economics_1000_users"]
kept = {k: v for k, v in old["data_provenance"].items() if k not in DATA}
kept["model_version"] = new["model_version"]

app = {}
for k, v in new.items():
    if k == "trees":
        app["app_copy_note"] = "App copy of the notebook export, made with docs/RETRAIN.md. The trees and metrics are unchanged."
    app[k] = v
    if k == "source_notebook":
        app["data_provenance"] = {**DATA, **kept}

# 3. Write the model file, and the same model with short tree keys inside index.html.
def dump(o):
    return json.dumps(o, separators=(",", ":"), ensure_ascii=False)

def short(n):
    if "leaf_value" in n:
        return {"w": n["leaf_value"]}
    return {"f": n["feature"], "t": n["threshold"], "d": n["default_left"], "v": n["internal_value"],
            "l": short(n["left_child"]), "r": short(n["right_child"])}

page = repo / "index.html"
lines = page.read_bytes().decode("utf-8").split("\n")
at = [i for i, s in enumerate(lines) if s.startswith("const TRAINED_W=")]
assert len(at) == 1, "const TRAINED_W= not found once in index.html"
lines[at[0]] = "const TRAINED_W=" + dump({**app, "trees": [short(t) for t in app["trees"]]}) + ";"
page.write_bytes("\n".join(lines).encode("utf-8"))
(repo / "model/model-lgbm.json").write_bytes(dump(app).encode("utf-8"))

# 4. Copy the expected results that the tests use, and the report.
shutil.copyfile(out / "pets-sample-v2.2.json", repo / "data/pets-sample.json")
shutil.copyfile(out / "test_pets_v2.2.json", repo / "data/test_pets.json")
shutil.copyfile(out / "autmatch_report_v2.2.json", repo / "docs/autmatch_report_v2.2.json")
print("Model", new["model_version"], "is in", repo)
```

Run it on a new branch, with the notebook's `OUTPUT_DIR` first and the repository second:

```
git checkout -b new-model
python3 swap_model.py /path/to/output /path/to/autmatch
```

Do not embed the notebook's compact file. It rounds the numbers to 5 decimals, and the tests ask for the full values.

## 6. Update the version, the tests and the texts

The version number is also written by hand in some places. To list them:

```
git grep -n -o -E '2\\?\.2\\?\.0' -- index.html tests README.md
```

| File | What to change |
| --- | --- |
| `index.html` | "LightGBM 2.2.0 did not load" and its Portuguese and Malay versions. The English sentence is also the key of the translation, so change it in every place at once. |
| `index.html`, the line `const VALIDATION=` | The comparison table in "For judges". Update `split_info` and `lightgbm_16_features` under `rescuer_grouped`. The other rows were measured on the original data: train them again on the new data, or remove them together with the sentence below the table. |
| `index.html` | The sentences about the original data: "official PetFinder.my data", "14,993 shelter listings", and the data terms on the model card. To list them: `git grep -n -o -E '.{0,40}official.{0,40}' -- index.html`. The Portuguese and Malay versions use the English sentence as their key too. |
| `tests/check_model.js`, `tests/check_single_file.js` | The version they expect |
| `tests/browser.js` | Some checks use the demo pets' current scores, such as Bramble having the highest risk or a fund at 52%. Read each one that fails, confirm that the app is right, then update the number. |
| `README.md` | The section "The model", the file table and the fingerprints (`sha256sum model/*`) |
| `CHANGELOG.md`, `package.json`, the app version | As for any release |

This line, in your copy of the notebook, prints the values of `split_info`: pets in training and test, shelters in training and test, and the share of long waits in each.

```python
print(len(tr_idx), len(te_idx), len(set(groups[tr_idx])), len(set(groups[te_idx])), y_tr.mean().round(4), y_te.mean().round(4))
```

Do not change the tolerance in `check_model.js` (1e-6) to make a test pass. A larger difference means that the app and the notebook do not compute the same thing.

## 7. Check and publish

```
node tests/check_model.js
npm install
npm test
npm run test:browser
```

The first command needs only Node.js. It scores the 12 demo pets and the 4 test cases with the app's own code and compares them with the notebook.

Then open the app from this folder (`python3 -m http.server 8000`) and look at **For judges** and the model card: the version, the data source and the metrics must be the new ones.

Merge to `main` only when every check passes. GitHub Pages publishes `main` by itself. To go back to the earlier model, revert that merge.

## What was tested

On 24 December 2026 we followed this guide on copies of the notebook and of this repository:

- **Training:** the whole notebook ran on 15,000 made-up listings, in Jupyter on Linux with Python 3.13, LightGBM 4.7.0, scikit-learn 1.10.0, pandas 3.1.2, NumPy 2.5.5 and SciPy 1.18.1. Only the two expected checks stopped. scikit-learn warned that the `C` option of `LogisticRegression`, used in the calibration cell, will be removed in its version 1.14.
- **The script, with the current model:** it rebuilt `model/model-lgbm.json` and `index.html` exactly as they are, except for the text of `app_copy_note`. All 1,057 browser checks passed.
- **The script, with the made-up model:** `check_model.js` passed after the version change. In the browser, 1,017 checks passed and 40 failed, all of them about the demo pets' scores and funds or about where the model overstates the risk.

We did not test a real second data set, a run on Kaggle with new data, or `npm test` with a different model. The 2.2.0 numbers were reproduced on Kaggle only.
