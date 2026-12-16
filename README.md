# AutMatch

AutMatch is a prototype app for the Kaggle **PetFinder.my "AI Fur Good"** contest. It helps animal shelters raise money and find homes for the pets most likely to wait a long time.

A small AI model runs inside the browser. It estimates each pet's chance of waiting more than 100 days for adoption, and AutMatch uses that estimate to give long-wait pets more visibility and a larger care-fund goal.

> **Demo only.** All pets, shelters and people in the app are fictional. Pet photos are AI-generated images. Donations, plans and payments are simulated, and no real money moves. The sign-in is simulated too: no Google or other account is used.

## Links

- Live prototype: https://claude.ai/artifact/8iXnCeKiRQh5mkyCWvTT72
- GitHub Pages copy (after Pages is turned on for this repository): https://autismobrasil.github.io/autmatch/
- Kaggle notebook (model training): https://www.kaggle.com/code/fernandogiovannelli/autmatch-longstay-v1

## What is in this repository

| File | What it is |
| --- | --- |
| `index.html` | The whole app in one file (HTML, CSS, JS). `aiModel.js`, the trained weights, the QR code library (qrcode-generator 1.4.4, MIT) and the 12 small pet photos are embedded. Only the PDF certificate needs the internet (jsPDF from a CDN); without it, the app offers to print the certificate instead. |
| `aiModel.js` | The AI module: reads the LightGBM trees (or the earlier logistic regression) for the long-wait risk, a rule-based compatibility score, and explanations. No dependencies. |
| `model-lgbm.json` | The model the app uses: LightGBM, 200 small decision trees on 15 inputs, with its metrics, exported by the Kaggle notebook (schema `autmatch.longstay.v2`, model version 2.0.1). |
| `model-weights.json` | The earlier logistic regression (schema `autmatch.longstay.v1`, model version 1.1.0). The app uses it only if `model-lgbm.json` cannot be read, and the model card then says so. |
| `data/pets-sample.json` | The 12 fictional demo pets, with the probability, tier, wait days and goal the notebook expects from the LightGBM model. |
| `data/test_pets.json` | 4 fictional test cases used to check the browser model against the notebook. |
| `data/logreg/` | The same pets and cases with the numbers the notebook expects from the logistic regression, to check the fallback. |
| `autmatch_report.json` | The notebook's full report for this model version: both validation schemes, metrics, groups, calibration, assumptions and the test cases. |
| `photos/` | The 12 AI-generated pet images (also embedded in `index.html`). |
| `tests/check_trees.js` | A Node check of the tree reader in `aiModel.js` on a small hand-made model, and that broken tree files are refused. |
| `tests/check_model.js` | A Node check that `aiModel.js` gives the notebook's numbers with `model-lgbm.json` and with `model-weights.json`. |
| `tests/check_compute.js` | A Node check of the feature rules in `aiModel.js` (`equals`, `in`, `clip`). |
| `tests/check_chat.js` | Opens `index.html` with no network and no WebGPU and checks the chat in English, Portuguese and Malay: answers from the written guide, pet suggestions, one donation line per chat, no advice on health questions, and the fallback when smart answers cannot run. |
| `tests/check_ms.js` | Opens `index.html` in Bahasa Melayu and checks the language page, the AI-translation note, and switching between the 3 languages with nothing left over. |
| `tests/check_shelters.js` | Opens `index.html` with no network and checks the Shelters tab in English and Portuguese: the city filter, a shelter page with item tickets, a gift to one item, and that the item costs add up to the care fund goal. |
| `tests/check_single_file.js` | Opens `index.html` alone (no network) and checks that the embedded models are the same as `aiModel.js`, `model-lgbm.json` and `model-weights.json`, that it gives the notebook's numbers, that a broken LightGBM file falls back to the logistic regression, and that if neither model loads the app stops with an error instead of guessing. |
| `CHANGELOG.md` | What changed in each version. |

The training data (`train.csv`) is **not** in this repository. The app never uses real listings.

## How to open it

Download the repository and open `index.html` in any modern browser. No server, build step or install is needed.

To serve it locally instead:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## How to test the model

With Node.js installed, from the repository root:

```
npm install
npm test
```

`npm test` runs six checks. `check_trees.js` checks the tree reader on a small hand-made model. `check_model.js` loads `aiModel.js` with `model-lgbm.json`, scores the 4 fictional test pets and the 12 demo pets, and checks that every probability matches the notebook to within 1e-6, with the same risk level and wait days (largest difference 4.99e-7). It does the same for the fallback, `model-weights.json`, against `data/logreg/`. `check_compute.js` checks the feature rules (`equals`, `in` with a list of values, `clip`) on a small made-up model, and that unknown rules are refused. `check_chat.js` checks the chat, and `check_shelters.js` checks the Shelters tab and gifts to one item. `check_single_file.js`, `check_chat.js` and `check_shelters.js` need `jsdom` (installed by `npm install`).

File fingerprints for this version (SHA-256): `model-lgbm.json` 678f75b2bbc5…25ec, `model-weights.json` 79945296c1a1…88a4, `aiModel.js` 932e855d736c…89da.

## The model

Model version 2.0.1. Every number below comes from `model-lgbm.json` and `autmatch_report.json`, exported by the Kaggle notebook.

- **Task:** will a pet wait more than 100 days (PetFinder `AdoptionSpeed` = 4)? About 28 in 100 listings did.
- **Data:** `petfinder-adoption-prediction/train/train.csv`, 14,993 listings from 5,595 shelters, from the Kaggle competition `petfinder-ai-fur-good` (the notebook's only data source). Downloaded 2026-12-16; file version: Kaggle competition petfinder-ai-fur-good (bundled petfinder-adoption-prediction/train/train.csv, Kaggle file timestamp 2026-12-07T15:59:43Z, 14,993 rows). No scraping. The training data is not in this repository. Still to confirm: that the official AI Fur Good rules allow this file.
- **Model:** LightGBM, 200 small decision trees (up to 15 leaves each), on 15 inputs from the listing (age capped at 48 months, photo and video counts, quantity, fee, description length, mixed or domestic breed, type, gender, size, fur length, vaccinated, dewormed, sterilized, health). "Mixed or domestic breed" is 1 when `Breed1` is 307 (mixed-breed dog), 265 or 266 (domestic cats). Names, IDs, description text, photos and sentiment files are not used by the app. The trees run in the browser (`aiModel.js`), about 0.01 ms per pet in the notebook.
- **Split:** by shelter (`RescuerID`). 80% for training with 5-fold cross-validation, also grouped by shelter, and 20% held out for the final test: 12,464 pets from 4,476 shelters for training, 2,529 pets from 1,119 other shelters for the test, with no shelter in both. Random seed 42. This is closer to a new shelter joining AutMatch than a random split.

### Results (split by shelter, main numbers)

| Metric | 20% held-out test (2,529 pets, new shelters) | 5-fold CV on the training part (mean ± spread) | Always guess the average |
| --- | --- | --- | --- |
| AUC | 0.747 | 0.740 ± 0.010 | 0.5 |
| Log loss | 0.511 | 0.517 ± 0.010 | 0.592 |
| Brier score | 0.169 | 0.172 ± 0.004 | 0.201 |
| Calibration error (ECE, 10 bins) | 0.017 | 0.028 ± 0.005 | |

**Focus on the pets who wait longest:** the 20% of test pets the model ranks highest hold 41.6% of all the pets who really waited 100+ days, 2.08 times what a random 20% would hold.

Calibration was evaluated, not adjusted: no calibration step was applied to the model.

### Both validation schemes

| Model | Split by shelter: CV AUC | Split by shelter: test AUC | Split by shelter: long waits in top 20% | Random split (reference): test AUC | Random split: long waits in top 20% |
| --- | --- | --- | --- | --- | --- |
| Logistic regression 1.1.0 (fallback) | 0.713 ± 0.016 | 0.718 | 39.3% (1.97x) | 0.716 | 37.1% (1.86x) |
| **LightGBM 2.0.1, 15 inputs (used in the app)** | **0.740 ± 0.010** | **0.747** | **41.6% (2.08x)** | 0.755 | 39.8% (1.99x) |
| LightGBM plus description words (reference only) | 0.740 ± 0.010 | 0.735 | 40.1% (2.01x) | 0.774 | 42.0% (2.10x) |

The random split (2,999 test pets) puts 939 shelters in both training and test, so the model has already seen how those shelters write and list their pets. Its numbers look better for that reason and are shown for comparison only. Adding the description words helps on the random split but not on new shelters, probably because that model learns the standard texts of shelters it has already seen, so the app does not use them.

**Risk levels:** high from 0.447, the top 20% of the grouped out-of-fold predictions in training; some risk from 0.2802, the grouped training rate of long waits. On the held-out test, the high level flags 20.5% of pets with precision 0.58 and recall 0.42 (at 0.50: 0.62 and 0.32). A comparison of the cost of a wrong flag against a missed pet is still to do.

An AUC of 0.75 is **moderate**: the model ranks pets better than chance, but it is often wrong about a single pet. AutMatch shows the result as an estimate, never as a certainty. By group on the held-out test, the largest gap is domestic medium-hair cats (`Breed1` 265): the model predicts 27% where 21% really waited 100+ days (228 pets). Senior pets (over 60 months) are only 68 pets in the test set, so their numbers are uncertain.

### Care-fund goal

Goal = estimated days in care × a **sample** cost of RM 22 (about US$ 5) a day. The days are an expected value built from group averages, not a forecast for one pet. The 120 days used for a long wait is an assumption, and the app also shows the goal with 100 and 150 days.

## Money flow (simulated)

In this prototype, card fees come off first. Of what is left, an **example** share of about 70% goes to shelters, and the other ~30% is an **estimated operating cost**: fraud checks, moderation and hosting. The real split would be agreed with each partner shelter and published before any money moves. Donations always go to shelters, never to other users.

Amounts are shown in Malaysian ringgit with US dollars in brackets, for example RM 22.00 (US$ 5.00), at an **estimated** rate of US$ 1 = RM 4.40. It is not a live exchange rate.

Paid plans are optional. Requesting an adoption visit is free on every plan.

## For shelters (demo)

Open "For shelters" from Sponsor or from the judges panel. It has three tabs. Everything there is a demonstration with fictional pets: nothing is saved on a server or posted anywhere.

- **Test a new pet.** Type a listing with the 15 fields the model reads. Each field must be a whole number in its range, or the app says which field is wrong. The app shows the chance of a 100+ day wait, the risk level, 3 reasons in plain words, the expected days in care and the care-fund goal, using the same `predictLongStay` and `explain` as the rest of the app.
  - **Goal range:** the goal is also shown with a long wait of 100 and 150 days, read from `wait_days_sensitivity` in `model-lgbm.json`, next to the central value of 120 days.
  - **Where the money goes:** example categories (food 40%, vet care and vaccines 35%, shelter space and cleaning 25%). Each shelter would publish its own.
  - **Listing checklist:** the app re-scores only things a shelter can change (photos, video, description length, fee, vaccination, deworming, sterilizing) and lists up to 3 that lower the risk. Age, species, breed and health are never suggested. These are associations the model learned from past listings, not guarantees.
  - **Campaign text:** an editable text made from a fixed template with the listing's own details, in English, Portuguese or Malay. No sad or alarming wording.
- **Score many (CSV).** Paste a CSV or load a file (up to 1 MB and 500 rows; it stays in the browser). Columns: `Type, Age, Breed1, Gender, MaturitySize, FurLength, Vaccinated, Dewormed, Sterilized, Health, Quantity, Fee, VideoAmt, PhotoAmt`, plus optional `Name` and `Description`. Rows with a value out of range are listed with the field that failed. The rest are sorted by risk, with the total care-fund goal and its range. "Use the example" loads 5 fictional rows, one of them with a deliberate error.
- **Shelter panel.** The demo pets that need the most attention (wait risk × money still needed) and the profiles that are incomplete (fewer than 3 photos, no video, or a description under 25 words).

## Model card

Settings and the judges panel open a model card. Every number on it is read from the model file inside the app; anything the file does not have is shown as "Pending from the notebook". It covers the data and its source, the task, the 15 inputs, held-out and cross-validation results next to an always-guess-the-average baseline, how it was tested (split by shelter, with the random split as a reference, for all three models), risk levels, calibration per tenth, results by group, limitations and when not to trust the model. Two current limitations it shows: domestic medium-hair cats (the model predicts 27% where 21% really waited 100+ days, from 228 pets in the held-out set), and the mixed-breed input, which may not describe cats well. If the app had to fall back to the logistic regression, the model card says so at the top.

## Honest economics

The notebook's example for 1,000 users a month: US$ 499.50 paid in, about US$ 35.49 in card fees, US$ 464.01 left, of which about US$ 324.81 (70%) would go to shelters and US$ 139.20 (30%) to running costs. The judges panel also shows what would come in if 1%, 3% or 7% of users chose a plan. These are illustrations, not forecasts.

- The notebook sets hosting and AI cost to zero because the model runs in the browser. A real app would pay for a server, storage, payments and moderation.
- "More money for long-wait pets" comes from an **offline simulation** on past labels of the held-out shelters: with a long wait of 120 days, pets who really waited 100+ days get 33.2% of the budget against 27.9% for an even split (+19.2%; +16.9% at 100 days, +21.8% at 150 days). It is not a measured result: no real money was given to any pet.
- **How we would measure real impact (plan, not done yet):** with partner shelters, show half of the visitors the AI order and half a random order for 8 weeks. Main measure: the share of donations that reaches pets who go on to wait 100+ days. Also watch the days to adoption for high-risk pets.

## The AutMatch guide (chat)

A round button at the bottom right opens a chat. People can ask which pet could fit their home, or about breeds, in English, Portuguese or Malay.

- **Quick answers (default):** come from a short pet guide written for this app (17 topics: kinds of dogs and cats, apartments, time alone, children, other pets, first pet) and from the model's scores for the demo pets. They need no download.
- **Smart answers (optional):** after the person agrees, the browser downloads a small open model, Qwen2.5-0.5B-Instruct (Apache 2.0), once, and runs it with WebLLM (`@mlc-ai/web-llm` 0.2.89, Apache 2.0). The model only rewords the guide entries and pets that the app picked, and its text is marked as AI-generated. It needs WebGPU (for example a recent Chrome or Edge on a computer). If it cannot run, the chat keeps the quick answers. Download size and speed were not measured yet.
- **Donations:** once per chat, the app (never the language model) suggests a gift to the shelter of a pet with a high risk of a long wait. Payments are simulated.
- Health questions get no advice, only a pointer to a vet or the shelter. Questions stay on the device.

## Shelters tab and gifts to one item

The Shelters tab lists the 4 sample partner shelters, with a filter by city (Kuala Lumpur, Petaling Jaya, Shah Alam). The shelter names are made up. A shelter page shows its pets, most at risk of a long wait first.

Each pet's care fund goal still comes from the model (estimated days in care × the sample daily cost). The app splits that goal into items: a vet check-up, then vaccines, deworming and neutering when the pet's listing says they are not done, and food and daily care for the rest. The item costs are samples. A person can give to one item. After card fees, the shelter share (example ~70%) goes to that item, and anything above its cost goes to the pet's food and daily care. Payments are simulated.

## Community mode

Feed, videos, stories, lives, Messenger, courses and communities sit behind Community mode, which is off by default. With it off, the app shows Sponsor, Match, Adopt, Shelters and Profile.

## Bot shield

The bot shield (timing checks, a simple quiz and limits on points and donations) runs in the browser only. It is a demonstration of the idea, not real protection: a production app would need server-side checks.

## Accessibility

Text size options, high contrast, calm mode (on by default: no auto-advancing stories or live counters), alt text on every pet image, visible focus, focus kept inside open panels, and touch targets of at least 44 px for the main controls. English is the main language, with a Portuguese translation and a Bahasa Melayu translation made by AI that a native speaker has not checked yet. Checked so far with automated tests in jsdom. Not yet tested: keyboard-only use and zoom at 200% and 400% in a real browser, a screen reader, and real users.

## How this was made

The app code and the README were written with help from AI tools, and the pet photos are AI-generated images. The model was trained in the Kaggle notebook linked above.

## Roadmap (not in this version)

An embeddable widget for shelter websites, a share card, Malay language, DuitNow and other local payments, recurring donations, a supporter badge, an equity chart by group, a company mode, collective campaigns and more advanced insights. A real backend (accounts, payments, moderation) would come before any of these.

## License

MIT. See `LICENSE`.
