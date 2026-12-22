# Model tests: 1,033 runs, none passed the bar

On 21 December 2026 we tried to beat the model the app uses (LightGBM 2.2.0). We ran 1,033 tests in four rounds, almost all with different settings. **None passed the bar, so the app stays on 2.2.0.**

## The bar, and how each round was judged

**The bar: a cross-validated AUC above 0.7776.** We ran 2.2.0 again in the same environment as these tests and got 0.7646 ± 0.0130. The bar is that average plus one spread between folds: 0.7646 + 0.0130 = 0.7776. A smaller gain could come only from the way the pets were split.

**The first step was the same for all 1,033 runs:** same question (will this pet wait 100+ days?), same 80% of the pets, same 5 folds grouped by rescuer, same AUC, same bar. No run got past this step.

**The second step was not the same in every round:**

| | Round 1 | Rounds 2, 3 and 4 |
| --- | --- | --- |
| Step 1: CV AUC above 0.7776 | Yes, every run | Yes, every run |
| Step 2: the 3 best runs tested again on 3 new splits | No | Yes, even though none had passed step 1. To pass, the average AUC had to be above 0.7776 and the calibration error (ECE) at most 0.030 |
| Held-out 20% | Opened once, for the best run of the round, although it had not passed | To be opened only if a run passed step 2. None did, so it stayed closed |

So rounds 2 to 4 had one more check than round 1. This does not change the result: no run of any round passed step 1, and none of the 9 runs tested again passed step 2.

## Results

[`results.csv`](results.csv) has one line per run: the settings and the cross-validation results. It has no competition data, only settings and averages.

| Round | What we tried | Runs | Best CV AUC | Passed |
| --- | --- | --- | --- | --- |
| 1 | Hand-picked ideas: average outcome per breed, state and color, limits on the direction of an effect, simple listing features, a blend with logistic regression | 15 | 0.7718 | 0 |
| 2 | Random search over the settings | 100 | 0.7728 | 0 |
| 3 | A larger random search, with wider ranges | 900 | 0.7740 | 0 |
| 4 | Words from the listing description | 18 | 0.7673 | 0 |
| **Total** | | **1,033** | **0.7740** | **0** |

The second step, for the 3 best runs of rounds 2, 3 and 4:

| Round | Run | First CV AUC | Average of 3 new splits | ECE | Passed |
| --- | --- | --- | --- | --- | --- |
| 2 | `rs_007` | 0.7728 | 0.7701 | 0.0302 | No |
| 2 | `rs_028` | 0.7725 | 0.7704 | 0.0274 | No |
| 2 | `rs_003` | 0.7722 | 0.7703 | 0.0281 | No |
| 3 | `r3_821` | 0.7740 | 0.7711 | 0.0294 | No |
| 3 | `r3_843` | 0.7732 | 0.7708 | 0.0290 | No |
| 3 | `r3_474` | 0.7731 | 0.7698 | 0.0301 | No |
| 4 | `B_tfidf_300_C0.5` | 0.7673 | 0.7619 | 0.0300 | No |
| 4 | `B_tfidf_200_C0.1` | 0.7670 | 0.7608 | 0.0292 | No |
| 4 | `A_binary_100` | 0.7667 | 0.7633 | 0.0261 | No |

## The held-out test

The held-out 20% (2,529 pets from 1,119 rescuers the models never saw) was opened **once**, in round 1, for the best run of that round, `D3_extra_te_mono_reg`: AUC 0.7699, 95% CI [0.7418, 0.7961], Brier 0.1630, ECE 0.0259. That is 0.0018 above 2.2.0 (0.7681), far inside the uncertainty. No version was chosen from it.

## What to know when reading the table

- **2 of the 1,033 runs repeat known settings.** `anchor_v22` uses the settings of 2.2.0 and `anchor_D3` those of the best run of round 1. They check that round 2 measures the same thing. So there are 1,031 new versions in 1,033 runs.
- **Many runs are slightly above 2.2.0 on average**, but by less than the spread between folds. We do not count that as a real gain. We did not compute paired confidence intervals in these rounds.
- **The published CV AUC of 2.2.0 is 0.7606 ± 0.0190.** It comes from the original notebook environment. The 0.7646 above is the same model run again next to these tests, so the comparison is fair.
- All runs used 5 folds grouped by rescuer on the 80% training part, on CPU, in private Kaggle notebooks, with numpy, pandas, scikit-learn and LightGBM.

## Columns of `results.csv`

| Column | Meaning |
| --- | --- |
| `round`, `label` | Round 1 to 4 and the name of the run |
| `cv_auc`, `cv_std`, `cv_brier`, `cv_ece` | Average over the 5 folds, and the spread of the AUC |
| `passed_cv_bar` | `yes` if `cv_auc` is above 0.7776 |
| `num_leaves` to `subsample` | LightGBM settings. `max_depth` -1 means no limit. In rounds 1 and 4 `subsample` had no effect, because row sampling was not switched on. |
| `target_encoding`, `te_smoothing_m`, `te_min_count` | Which categories were replaced by their average outcome, computed out of fold, with the smoothing and the minimum number of pets. |
| `extra_text`, `extra_breed_color`, `extra_form` | Simple extra inputs: shape of the text, second breed and number of colors, and form fields such as free adoption or having a name |
| `monotone` | `yes` if effects were limited to one direction (for example, more photos never raise the risk) |
| `logreg_blend_weight` | Share of a logistic regression in the final score |
| `words_form`, `words_repr`, `words_vocab`, `words_logreg_C` | Round 4 only. `A`: the words go straight into the trees. `B`: a logistic regression reads the words and its out-of-fold score goes into the trees. Then the word format, how many words, and the regularization. |
| `n_inputs`, `trees_json_kb` | Number of inputs (not recorded in round 4), and the size of the model in the notebook's compact JSON, without the word table of round 4. Rounds 1 and 2 measure a model trained on the whole 80%, rounds 3 and 4 the model of the last fold. |
