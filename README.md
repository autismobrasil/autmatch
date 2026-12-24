# AutMatch

![AutMatch logo: a paw whose pad is the infinity symbol](brand/autmatch-logo.png)

**AutMatch: AI that finds the pets who wait longest**

The name: "Aut" because AutMatch was made by an autistic creator, and "Match" for the moment a pet and a family find each other. The infinity symbol in the paw is the neurodiversity symbol.

## For judges, in 5 lines

1. **Problem:** about 28 in 100 PetFinder.my listings waited more than 100 days for a home, and those pets get the least attention.
2. **AI:** a small LightGBM model (16 inputs, AUC 0.768 on rescuer groups it never saw) runs inside the browser and estimates each pet's chance of a long wait, with the reasons in plain words.
3. **Fundraising:** the higher the chance, the more visibility the pet gets and the larger its care fund. People give in Malaysian ringgit and see where every part goes.
4. **Try it (2 minutes):** open the [live prototype](https://autismobrasil.github.io/autmatch/) and tap **Quick tour for judges**: see a pet, understand its risk, donate, then see the same app as the shelter. No account, no card, nothing to install.
5. **Check it:** [demo video](https://youtu.be/r21xgbAqIZw), [training notebook](https://www.kaggle.com/code/fernandogiovannelli/autmatch-lgbm-v22), and `npm test` in this repository.

AutMatch is a prototype app for the Kaggle **PetFinder.my "AI Fur Good"** contest. It helps animal shelters raise money and find homes for the pets most likely to wait a long time.

A small AI model runs inside the browser. It estimates each pet's chance of waiting more than 100 days for adoption, and AutMatch uses that estimate to give long-wait pets more visibility and a larger care-fund goal.

> **Demo only.** All pets, shelters and people in the app are fictional. Pet photos and shelter logos are AI-generated images (see [`docs/IMAGES.md`](docs/IMAGES.md)). Donations, plans and payments are simulated, and no real money moves. The sign-in is simulated too: no Google or other account is used.

## Links

- Demo video: https://youtu.be/r21xgbAqIZw
- Live prototype: https://autismobrasil.github.io/autmatch/ (add `?w=360` to preview it at phone width on a computer)
- Mirror of the same file: https://claude.ai/artifact/8iXnCeKiRQh5mkyCWvTT72
- Kaggle notebook (model 2.2.0 training): https://www.kaggle.com/code/fernandogiovannelli/autmatch-lgbm-v22
- Earlier notebook (logistic regression baseline): https://www.kaggle.com/code/fernandogiovannelli/autmatch-longstay-v1
- Model 2.3 was trained and tested but not adopted, because it failed the subgroup check. The app stays on 2.2.0.

AutMatch is an independent entry. It is not made by, endorsed by or affiliated with PetFinder.my or Kaggle.

## Layout

On a phone the bar has six items: **Home**, **Match**, **Donate**, **Adopt**, **More** and **Profile**. Home opens first, with one tap to donate and to see the shelters, then long-stay pets to donate to and the demo feed. More holds Shelters, Videos, For shelters, Learn, Communities, Club and Settings; on a computer they are in the side bar. Settings › Display › Theme switches between Light, Dark and Automatic.

## What is in this repository

```
index.html        the whole app: HTML, CSS and JavaScript in one file
model/            the AI module and the model files
data/             fictional demo pets and test cases, no real listings
docs/             notebook reports, model tests, accessibility check and the origin of every image
photos/           AI-generated pet photos and shelter logos
brand/            AutMatch logo, icon and link preview image
vendor/           the 3 open-source libraries, with their licences
tests/            automatic checks
.github/          runs the checks on every push
```

| File | What it is |
| --- | --- |
| `index.html` | The app. The AI module, the trained weights and the images are embedded, so the file also opens on its own. It stays at the root because GitHub Pages serves it from there. |
| `model/aiModel.js` | The AI module: reads the LightGBM trees (or the earlier logistic regression) for the long-wait risk, a rule-based compatibility score, and explanations. No dependencies. |
| `model/model-lgbm.json` | The model the app uses: LightGBM 2.2.0, 200 small decision trees on 16 inputs, with its metrics, exported by the Kaggle notebook (schema `autmatch.longstay.v2`, no calibration step). The app copy adds a few fields from 2.0.1 that the app reads (the data source, the baseline and the money example); `app_copy_note` in the file lists them. |
| `model/model-weights.json` | The earlier logistic regression (schema `autmatch.longstay.v1`, model version 1.1.0). Embedded in the app as the only fallback, used only if LightGBM 2.2.0 cannot be read. |
| `model/model-lgbm-v2.0.1.json` | The earlier LightGBM model (15 inputs). A reference for the tests. It is **not** in the app. |
| `data/pets-sample.json`, `data/test_pets.json` | 12 fictional demo pets and 4 test cases, with the probability, risk level, wait days and goal the notebook expects from 2.2.0. `data/v2.0.1/` and `data/logreg/` hold the same for the two earlier models. |
| [`docs/RETRAIN.md`](docs/RETRAIN.md) | How to retrain the model with new data and put it in the app, step by step. |
| `docs/autmatch_report_v2.2.json` | The notebook's report for 2.2.0: calibration choice, cross-validation per fold, risk levels, results by shelter size and by group, and the test cases. |
| `docs/autmatch_report.json` | The notebook's report for 2.0.1, with both validation schemes. |
| `docs/model-tests/` | The record of the 1,033 model tests we ran on 21 December 2026: settings and results of each one. None passed the bar. |
| `docs/accessibility/` | The automatic accessibility check (axe) of the donation flow, done with the keyboard only: script, results and limits. |
| `docs/IMAGES.md` | Origin of the 24 AI-generated images: 16 pets and 8 shelter logos. |
| `vendor/` | jsPDF 2.5.1 (MIT), qrcode-generator 1.4.4 (MIT) and WebLLM 0.2.89 (Apache 2.0). They load only when needed. |
| `CHANGELOG.md`, `SECURITY.md` | What changed in each version, and how to report a security problem. |

### Model size

| What | Size | Compressed (gzip) |
| --- | --- | --- |
| Model as embedded in the app (short keys, same values) | 228 KB | 40 KB |
| Trees alone, as embedded | 216 KB | |
| `model/model-lgbm.json` (readable export) | 535 KB | 43 KB |
| Whole app, `index.html` | 1.7 MB | 614 KB |

The training data (`train.csv`) is **not** in this repository. The app never uses real listings.

## How to open it

Download the repository and open `index.html` in any modern browser. No server, build step or install is needed.

**Internet:** the app loads nothing from other sites. The AI match, the donations and the shelter tools also work offline. The PDF certificate and the QR codes use the copies in `vendor/`; if `index.html` is opened without that folder, the app offers to print the certificate instead. The one download from outside is optional: the language model for "Smart answers" in the chat, and only after the person agrees.

**For judges:** on the first screen, under **Continue as guest**, tap **Quick tour for judges · 2 min** (a bordered button with the line "Evaluation demo · No subscription or payment"; it is also under **Continue as guest** on the sign-in screen). It skips the welcome, enters as a guest with the full plan (simulated, no payment) and opens Home with 4 things to try in order: AI match, Why this pet?, model card and Adopt. Every welcome screen also has **Skip**. On the plans screen you can switch to the free Visitor plan to see the locks, then back; in the demo this only unlocks features, with no subscription, card or payment.

To serve it locally instead:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## How to test

With Node.js 20 or newer, from the repository root:

```
npm install
npm test
npm run test:browser
```

The same checks run on GitHub on every push (`.github/workflows/tests.yml`).

**`npm test`** runs these files and prints the total:

| File | What it checks |
| --- | --- |
| `check_model.js` | Every probability matches the notebook to within 1e-6, with the same risk level and wait days, for the 3 models (largest difference 4.9e-7). |
| `check_trees.js`, `check_compute.js` | The tree reader and the feature rules on small made-up models, and that broken files and unknown rules are refused. |
| `check_single_file.js` | `index.html` alone, with no network, holds the same models as `model/`, gives the notebook's numbers, falls back to the logistic regression if LightGBM is broken, and stops with an error if neither loads. |
| `check_explain.js` | The explanation of every pet adds up to the model score. |
| `check_chat.js` | The chat in 3 languages: written guide, pet suggestions, one donation line, no health advice. |
| `check_ms.js` | Bahasa Melayu, and switching between the 3 languages with nothing left over. |
| `check_shelters.js` | The Shelters tab, gifts to one item, and that item costs add up to the goal. |
| `check_rpc.js` | The shelter's listing count on every screen that shows it. |
| `check_fixes.js` | Fixes from earlier reviews, so they do not come back. |

**`npm run test:browser`** opens the app in real Chrome at 360 px, in English, Portuguese and Malay, in light at 100% text size and in dark at 120%. It checks that no screen is wider than the phone, that a donation reaches its receipt, that nothing is requested from other sites and that there are no errors. At the size of a small phone (327 x 610) it also goes through the shelter account, the switch of profile, the first visit in 3 steps and the judges' tour.

File fingerprints for this version (SHA-256): `model/model-lgbm.json` 64934cb475c1…7c4a, `model/model-lgbm-v2.0.1.json` 160bbff51fcd…5db4, `model/model-weights.json` 60b117f36150…644d, `model/aiModel.js` 932e855d736c…89da.

## The model

Model version 2.2.0. Every number below comes from `model/model-lgbm.json` and `docs/autmatch_report_v2.2.json`, exported by the Kaggle notebook. The earlier 2.0.1 numbers are in `docs/autmatch_report.json`.

- **Task:** will a pet wait more than 100 days (PetFinder `AdoptionSpeed` = 4)? About 28 in 100 listings did.
- **Data:** `petfinder-adoption-prediction/train/train.csv`, 14,993 listings from 5,595 shelters, from the Kaggle competition `petfinder-ai-fur-good` (the notebook's only data source). No scraping. The training data is not in this repository. Data terms: [official competition rules](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules), Section 4 (4.a, 4.b): the competition data is used only for non-commercial purposes (this competition) and is not redistributed. Demo pets are fictional with AI-generated photos, and the public model file keeps only the tree parameters.
- **Model:** LightGBM, 200 small decision trees (up to 15 leaves each), on 16 inputs: 15 from the listing (age capped at 48 months, photo and video counts, quantity, fee, description length, mixed or domestic breed, type, gender, size, fur length, vaccinated, dewormed, sterilized, health) and the shelter's listing volume (`RescuerPetCount`: how many pets the shelter has listed, counting this one, capped at 1 to 100). "Mixed or domestic breed" is 1 when `Breed1` is 307 (mixed-breed dog), 265 or 266 (domestic cats). `RescuerID` is used only to count each shelter's listings; names, description text, photos and sentiment files are not used. The trees run in the browser (`model/aiModel.js`).
- **Two separate parts:** the match % on a pet (how well it fits your home) is a rule-based compatibility score in `model/aiModel.js` that also learns from your likes and passes; it is not trained on PetFinder data and is not the LightGBM model. LightGBM only estimates the chance of a 100+ day wait. The Match order combines both.
- **Backup model:** if the LightGBM file cannot be read, the app switches to the logistic regression model and says so in a yellow "Backup model in use" bar on Home, Match and Donate and at the top of the model card. It never switches silently.
- **Calibration:** none. The probability is the sigmoid of the trees' sum. In grouped cross-validation this had the lowest calibration error (0.026, against 0.031 with Platt scaling and 0.032 with isotonic regression).
- **Split:** by rescuer group (`RescuerID`, the account that listed the pets; most are shelters or rescuers, but it is not a verified shelter ID). 80% for training with 5-fold cross-validation, also grouped by `RescuerID`, and 20% held out for the final test: 2,529 pets from 1,119 rescuer groups the model never saw (0 overlap). Random seed 42. This is closer to a new shelter joining AutMatch than a random split.

### Results (split by rescuer group, main numbers)

| Metric | 20% held-out test (2,529 pets, new rescuer groups) | 5-fold CV on the training part (mean ± spread) | Always guess the average |
| --- | --- | --- | --- |
| AUC | 0.768 | 0.761 ± 0.019 | 0.5 |
| Log loss | 0.497 | 0.504 ± 0.038 | 0.592 |
| Brier score | 0.164 | 0.168 ± 0.016 | 0.201 |
| Calibration error (ECE, 10 bins) | 0.032 | 0.026 | |

**Focus on the pets who wait longest:** the 20% of test pets the model ranks highest hold 43.0% of all the pets who really waited 100+ days, 2.15 times what a random 20% would hold.

### Model selection (v2.1 to v2.5)

Model 2.2.0 is frozen. Before the v2.5 round of tests we fixed a rule: a variant replaces 2.2.0 only if (a) its grouped CV AUC is better by more than the spread between folds, or with a 95% CI fully above zero, (b) no subgroup drops by more than 0.01, (c) the trees stay at or under 220 KB in the notebook's compact JSON format, and (d) Brier score and ECE are equal or better. The choice is made on CV only. The 5 grouped folds are bit-for-bit the same in v2.2, v2.4 and v2.5. 95% CIs use a bootstrap over rescuers (`RescuerID`, B = 2,000).

| Variant | CV AUC (80%) | Test AUC (20%, new rescuer groups) | Decision |
| --- | --- | --- | --- |
| **v2.2.0 (used in the app)** | **0.7606 ± 0.0190** | **0.7681 [0.7384, 0.7953]** | Kept. Brier 0.1638, ECE 0.0319 on the test; about 197 KB in the notebook's compact format (216 KB as embedded in the app). |
| v2.1, photo features | | +0.003 over the base | Rejected: small gain, much heavier app. |
| v2.4a, tuned regularization, no text | 0.7616 | 0.7717 | Rejected: JSON 333 KB (+71%). |
| v2.4b to v2.4d, plus description text | 0.7643 to 0.7666 | 0.7567 to 0.7677 | Rejected: lower on new shelters and subgroup drops over 0.01 (seniors up to −0.036, large shelters −0.023). |
| Text only | 0.6335 | 0.6074 | Text style does not carry over to new shelters. |
| v2.5e, mixed-breed dog and domestic cat split, plus monotone limits on shelter volume and photo count | 0.7654 ± 0.0211 (+0.0048, CI [+0.0009, +0.0098]) | Not opened | Rejected by the rule: ECE 0.0271 against 0.0264 (+0.0007). Brier 0.1664 (better), 193 KB, 6 of 7 subgroups better. Next step after the contest. |

The 20% test set was also reported for v2.1 to v2.4, but no variant was chosen from it. It stayed closed for v2.5 and was opened once more on 21 December 2026, in round 1 of the tests below, again with no variant chosen from it. The CI of a difference (paired, same folds and rescuers) is much narrower than the spread between folds, because it compares the two models on the same pets.

### 1,033 more tests, none passed

On 21 December 2026 we ran 1,033 more tests in four rounds (15, 100, 900 and 18). The bar was a grouped CV AUC above 0.7776: the 0.7646 of 2.2.0, run again in the same environment, plus the spread between folds (0.0130). The best run reached 0.7740, so none passed and the app stays on 2.2.0. The settings and results of every run are in [docs/model-tests](docs/model-tests/README.md).

### Shelter listing volume

Pets from shelters with few listings waited longer in the past data. On the held-out test, 39% of pets from small rescuers (1 or 2 listings) waited 100+ days, against 11% at shelters with 31 or more. So the model gives pets from small rescuers a higher risk, and AutMatch shows them first for donations. This is a pattern in past listings, not a judgment of any shelter. The model is least accurate for very large shelters (31+ listings): it predicts 16% where 11% really waited, 295 pets.

### Validation schemes

| Model | Split by shelter: CV AUC | Split by shelter: test AUC | Split by shelter: long waits in top 20% |
| --- | --- | --- | --- |
| Logistic regression 1.1.0 (fallback in the app) | 0.713 ± 0.016 | 0.718 | 39.3% (1.97x) |
| LightGBM 2.0.1, 15 inputs (reference, not in the app) | 0.740 ± 0.010 | 0.747 | 41.6% (2.08x) |
| **LightGBM 2.2.0, 16 inputs (used in the app)** | **0.761 ± 0.019** | **0.768** | **43.0% (2.15x)** |
| LightGBM plus description words (reference only) | 0.740 ± 0.010 | 0.735 | 40.1% (2.01x) |

A random split, shown in `docs/autmatch_report.json` for 2.0.1, puts the same shelters in training and test, so its numbers look better and are kept for comparison only.

**Risk levels:** high from 0.4505, the top 20% of the grouped out-of-fold predictions in training; some risk from 0.2802, the grouped training rate of long waits.

An AUC of 0.77 is **moderate**: the model ranks pets better than chance, but it is often wrong about a single pet. AutMatch shows the result as an estimate, never as a certainty. By group on the held-out test, the largest gap is domestic medium-hair cats (`Breed1` 265): the model predicts 29% where 21% really waited 100+ days (228 pets). Senior pets (over 60 months) are only 68 pets in the test set, so their numbers are uncertain.

### Care-fund goal

Goal = estimated days in care × a **sample** cost of RM 21 (US$ 5) a day. The days are an expected value built from group averages, not a forecast for one pet. The 120 days used for a long wait is an assumption, and the app also shows the goal with 100 and 150 days.

## Money flow (simulated)

**A gift goes whole to the pet's care fund, minus the card fee.** The app keeps nothing from it. The example fee is 3% + RM 1 for each gift, the price Stripe lists for local cards in Malaysia (checked in December 2026). For a gift of RM 21 (US$ 5) that is RM 19.37 for the pet and RM 1.63 of fee, almost one day of care at the sample cost of RM 21 a day. The review and the receipt show the same two parts to the cent, and they always add up to the gift. The lowest gift is RM 15 (US$ 4), because a smaller one loses more than 10% to the fee; the highest is RM 4,200. The tip, when there is one, has its own row in both. Gifts made in an older version of the demo keep the split they had.

**A tip for the app is optional and apart.** It is never chosen beforehand, refusing it takes no tap, and it never changes what the pet gets. Tips, plans and, in a real service, sponsors would pay for running the app.

**Monthly plans** are different: after a card fee of about 7%, an **example** share of about 70% goes to shelters and about 30% pays for running the app. The real terms would be agreed with each partner shelter and published before any money moves. Donations always go to shelters, for their pets, and never to other users.

Amounts show in one currency at a time. The app opens in Malaysian ringgit (RM), and the "RM ⇄ US$" button in the top strip switches every amount to US dollars and back; the choice is kept on the device. The conversion uses a **reference rate for December 2026** of US$ 1 = RM 4.20 (the market rate was about 4.18 on 16 December 2026), fixed in this prototype. It is not a live exchange rate, and switching never changes a donation already made.

Cents appear in the parts of a gift (review, receipt, the list of your donations and the example in "How the money flows"). Goals, funds, totals and plans show whole amounts; elsewhere only amounts under 1 show decimals. Plans cost RM 21, RM 42 and RM 84 a month (US$ 5, US$ 10 and US$ 20, simulated). Paid plans are optional. Requesting an adoption visit is free on every plan.

## Shelter account (demo)

One login has two sides: a personal profile and a shelter. In Profile, use Personal | Shelter at the top (or the name, or Menu › Switch profile). On a computer, the round button beside the logo does the same on any tab. Nothing is lost when you switch.

- **My pets:** each pet with its wait risk, the money still needed and the change to the listing that lowers the risk most. "Edit" changes the listing and shows the risk before and after; a demo pet can be put back as it was.
- **Pause or adopted:** a paused or adopted pet leaves Adopt, Match and every donation suggestion, and can come back at any time.
- **Needs:** ask for something with a goal, such as a roof repair. It shows on the shelter page, where people can give to it (simulated).
- **Register a pet:** the same 16 fields the model reads, a photo and a name. The risk shows at the bottom of the form and moves while you type. A saved pet appears in Adopt and Match, on this device only.
- **Donations:** the gifts made in this demo to that shelter's pets. **Tools:** the shelter panel and the tests described below.
- **Two shelters:** Sunny Tails Rescue is ready as an example, and you can add one of your own. Its pets show in Adopt after a simulated verification.

Everything is simulated and stays in the browser. Reset the demo in Settings to erase it.

## For shelters (demo)

Open "For shelters" from the Tools of a shelter account, from the Donate list (Home › See all) or from the judges panel. It has three tabs. Everything there is a demonstration with fictional pets: nothing is saved on a server or posted anywhere.

- **Test a new pet.** Type a listing with the 16 fields the model reads, including how many pets the shelter has listed. Each field must be a whole number in its range, or the app says which field is wrong. The app shows the chance of a 100+ day wait, the risk level, 3 reasons in plain words, the expected days in care and the care-fund goal, using the same `predictLongStay` and `explain` as the rest of the app.
  - **Goal range:** the goal is also shown with a long wait of 100 and 150 days, read from `wait_days_sensitivity` in `model/model-lgbm.json`, next to the central value of 120 days.
  - **Where the money goes:** example categories (food 40%, vet care and vaccines 35%, shelter space and cleaning 25%). Each shelter would publish its own.
  - **Listing checklist:** the app re-scores only things a shelter can change (photos, video, description length, fee, vaccination, deworming, sterilizing) and lists up to 3 that lower the risk. Age, species, breed and health are never suggested. These are associations the model learned from past listings, not guarantees.
  - **Campaign text:** an editable text made from a fixed template with the listing's own details, in English, Portuguese or Malay. No sad or alarming wording.
- **Score many (CSV).** Paste a CSV or load a file (up to 1 MB and 500 rows; it stays in the browser). Columns: `Type, Age, Breed1, Gender, MaturitySize, FurLength, Vaccinated, Dewormed, Sterilized, Health, Quantity, Fee, VideoAmt, PhotoAmt`, plus optional `Name`, `Description` and `RescuerPetCount` (when it is empty, the app uses the number of pets in the file). Rows with a value out of range are listed with the field that failed. The rest are sorted by risk, with the total care-fund goal and its range. "Use the example" loads 5 fictional rows, one of them with a deliberate error.
- **Shelter panel.** The demo pets that need the most attention (wait risk × money still needed) and the profiles that are incomplete (fewer than 3 photos, no video, or a description under 25 words).

## Model card

Settings and the judges panel open a model card. Every number on it is read from the model file inside the app; anything the file does not have is shown as "Pending from the notebook". It covers the data and its source, the task, the 16 inputs, a section on shelter listing volume, held-out and cross-validation results next to an always-guess-the-average baseline, how it was tested (split by shelter, with the random split as a reference, for all three models), risk levels, calibration per tenth, results by group, limitations and when not to trust the model. Two current limitations it shows: domestic medium-hair cats (the model predicts 29% where 21% really waited 100+ days, from 228 pets in the held-out set), and the mixed-breed input, which may not describe cats well. If the app had to fall back to an earlier model, the model card says so at the top.

## Honest economics

The judges panel shows an example for 1,000 users a month, with a real running cost instead of zero. About US$ 500 comes in (plans, one gift of US$ 5 from each of 20 people, and tips of 5%): about US$ 36 is fees, about US$ 352 goes to shelters and pets, and about US$ 112 pays for running the app.

- **Running cost:** about US$ 72 a month with 3% of subscribers (US$ 70 with 1%, US$ 76 with 7%). These are list prices checked in December 2026 for a database and sign-in, email, hosting and a web address, plus the fixed fee of each plan payment. The AI costs nothing to run, because it runs on the phone. People's time, taxes and a second person to moderate are not included.
- **When it does not close:** with 1% of subscribers the app is short by US$ 38 to 46 a month, depending on the tip, and by US$ 48 with no tips at all. With 3% it is close to zero: 3 short with tips of 2%, 5 over with tips of 10%. With 7% about US$ 82 to 90 is left. It takes 33 subscribers with no tips, 32 with tips of 2%, 31 with 5% and 28 with 10%. Where it is short, the money would have to come from more plans or from sponsors, never from the gifts.
- **Assumptions:** the mix of plans, the 20 gifts a month and the tip of 10% are guesses, not measurements. These are illustrations, not forecasts.

- The model file (`model/model-lgbm.json`) still carries an older money example, added from 2.0.1, that sets hosting and AI cost to zero because the model runs in the browser. That is not a real cost estimate: a real app would pay for a server, storage, payments and moderation.
- "More money for long-wait pets" comes from an **offline simulation** on past labels of the held-out shelters: with a long wait of 120 days, pets who really waited 100+ days get 33.99% of the budget against 27.88% for an even split (+21.94%; +19.39% at 100 days, +24.86% at 150 days; source: `docs/autmatch_report_v2.2.json`, `wait_days_sensitivity`). It is not a measured result: no real money was given to any pet.
- **How we would measure real impact (plan, not done yet):** with partner shelters, show half of the visitors the AI order and half a random order for 8 weeks. Main measure: the share of donations that reaches pets who go on to wait 100+ days. Also watch the days to adoption for high-risk pets.

## The AutMatch guide (chat)

A round button at the bottom right opens a chat. People can ask which pet could fit their home, or about breeds, in English, Portuguese or Malay.

- **Quick answers (default):** come from a short pet guide written for this app (17 topics: kinds of dogs and cats, apartments, time alone, children, other pets, first pet) and from the model's scores for the demo pets. They need no download.
- **Smart answers (optional):** after the person agrees, the browser downloads a small open model, Qwen2.5-0.5B-Instruct (Apache 2.0), once, and runs it with WebLLM (`@mlc-ai/web-llm` 0.2.89, Apache 2.0). The model only rewords the guide entries and pets that the app picked, and its text is marked as AI-generated. It needs WebGPU (for example a recent Chrome or Edge on a computer). If it cannot run, the chat keeps the quick answers. Download size and speed were not measured yet.
- **Donations:** once per chat, the app (never the language model) suggests a gift to the shelter of a pet with a high risk of a long wait. Payments are simulated.
- Health questions get no advice, only a pointer to a vet or the shelter. Questions stay on the device.

## Shelters tab and gifts to one item

The Shelters screen (in the Profile menu on a phone, in the side bar on a computer) lists the 4 sample partner shelters, with a filter by city (Kuala Lumpur, Petaling Jaya, Shah Alam). The shelter names are made up. A shelter page shows its pets, most at risk of a long wait first, and how many pets the shelter has listed (sample numbers). The model reads that count: in past data, pets from shelters with few listings waited longer, so the app shows them first.

Each pet's care fund goal still comes from the model (estimated days in care × the sample daily cost). The app splits that goal into items: a vet check-up, then vaccines, deworming and neutering when the pet's listing says they are not done, and food and daily care for the rest. The item costs are samples. A person can give to one item. The gift, minus the card fee, goes to that item, and anything above its cost goes to the pet's food and daily care. When a gift is larger than what the pet's goal still needs, the rest goes to the next pet with the highest wait risk at the same shelter, and the review and the receipt show each part. Payments are simulated.

## Community features

Feed, videos, stories, lives, messages, courses and communities are always on. They are a browser demo: posts, chats and photos are saved on this device only, with no server.

## Abuse protection

Every gift asks "Are you a human?" before anything is given, whatever its value. So do coupons, using points and buying a course (a course that is free in the plan opens without it), and judges can open it from "For judges". The first time it takes an email, a code (simulated, shown on the screen) and a simple sum; after that, only the sum. The limit of 3 gifts a minute and 20 a day counts finished gifts only: closing the check does not use it. Sending the receipt by email is optional, and in the demo no email is sent.

Abuse protection (timing checks, a simple quiz and limits on points and donations) runs in the browser only. It is a demonstration of the idea, not real protection: a production app would need server-side checks.

## Accessibility

The text size can be set to 90%, 100%, 110% or 120% (A- and A+ in Settings › Accessibility), and the phone's own zoom still works. High contrast, calm mode (on by default: no auto-advancing stories or live counters), alt text on every pet image, visible focus, focus kept inside open panels, and touch targets of at least 44 px for the main controls. English is the main language, with a Portuguese translation and a Bahasa Melayu translation made by AI that a native speaker has not checked yet. Checked so far with automated tests, in jsdom and in real Chrome at 360 px with text at 100% and 120%, light and dark. On 23 December 2026 the author, who is sighted, completed a full demo donation in version 2.8.3 with TalkBack on their own Android phone, in Portuguese, from the welcome screen to the receipt, including the sum in the human check. **Not yet tested:** the rest of the app with TalkBack, other screen readers, keyboard-only use outside the donation, browser zoom at 200% and 400%, and real users with disabilities. We do not claim conformance with any accessibility standard.

The [axe and keyboard check of the donation flow](docs/accessibility/) has the result for each screen and size, and what we found by hand.

## How this was made

Created and maintained by Fernando ([@autismobrasil](https://github.com/autismobrasil)).

The code, the texts and this README were written with help from AI (Claude), under the direction of the author. The Portuguese and Malay texts were translated with AI help. The pet photos were made with Google's Nano Banana and the shelter logos with Muse; the list and the prompts are in [`docs/IMAGES.md`](docs/IMAGES.md). Functional in this prototype: the model, its explanations, Match, Adopt, the shelter tools and the CSV scoring. Demo only: sign-in, plans, payments, chat calls, social features and the server-side parts. Roadmap: the items below. `package-lock.json` pins the test tools, and the libraries the app uses are fixed copies in `vendor/`. The model was trained in the Kaggle notebook linked above.

## Roadmap (not in this version)

An embeddable widget for shelter websites, a share card, DuitNow and other local payments, recurring donations, a supporter badge, an equity chart by group, a company mode, collective campaigns and more advanced insights. A real backend (accounts, payments, moderation) would come before any of these.

## License

MIT. See `LICENSE`. The libraries in `vendor/` keep their own licences, next to each file.
