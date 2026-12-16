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
| `aiModel.js` | The AI module: logistic regression for the long-wait risk, a rule-based compatibility score, and explanations. No dependencies. |
| `model-weights.json` | Weights, preprocessing and metrics exported by the Kaggle notebook (schema `autmatch.longstay.v1`). |
| `data/pets-sample.json` | The 12 fictional demo pets, with the probability, tier, wait days and goal the notebook expects. |
| `data/test_pets.json` | 3 fictional test cases used to check the browser model against the notebook. |
| `photos/` | The 12 AI-generated pet images (also embedded in `index.html`). |
| `tests/check_model.js` | A Node check that `aiModel.js` + `model-weights.json` match the notebook. |
| `tests/check_compute.js` | A Node check of the feature rules in `aiModel.js` (`equals`, `in`, `clip`). |
| `tests/check_single_file.js` | Opens `index.html` alone (no network) and checks that the embedded model is the same as `aiModel.js` and `model-weights.json`, that it gives the notebook's numbers, and that missing or broken weights stop the app with an error instead of guessing. |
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

`npm test` runs three checks. `check_model.js` loads `aiModel.js` with `model-weights.json`, scores the 3 fictional test pets and the 12 demo pets, and checks that every probability matches the notebook to within 1e-6. `check_compute.js` checks the feature rules (`equals`, `in` with a list of values, `clip`) on a small made-up model, and that unknown rules are refused. `check_single_file.js` needs `jsdom` (installed by `npm install`).

File fingerprints for this version (SHA-256): `model-weights.json` a4034566d2b3…1660, `aiModel.js` 51e3fdacdd8c…a05a.

## The model

- **Task:** will a pet wait more than 100 days (PetFinder `AdoptionSpeed` = 4)? About 28 in 100 listings did.
- **Data:** PetFinder.my listing data on Kaggle, `train.csv`, 14,993 listings. The Kaggle notebook's data source is the competition `petfinder-ai-fur-good`. No scraping.
- **Model:** logistic regression on 15 inputs from the listing (age, photo and video counts, quantity, fee, description length, mixed breed, type, gender, size, fur length, vaccinated, dewormed, sterilized, health). Names, IDs, description text, photos and sentiment files are not used by the app.
- **Split:** 80% training with 5-fold cross-validation, 20% held out for the final test.

### Results on the 20% held-out test set (2,999 pets)

| Metric | Model | Always guess the average |
| --- | --- | --- |
| AUC | 0.737 | 0.5 |
| Log loss | 0.522 | 0.593 |
| Brier score | 0.174 | 0.202 |
| Calibration error (ECE, 10 bins) | 0.024 | |

Calibration was evaluated (ECE above), not adjusted: no calibration step was applied to the model.

5-fold cross-validation on the training part: AUC 0.732, log loss 0.523.

An AUC of 0.737 is **moderate**: the model ranks pets better than chance, but it is often wrong about a single pet. It is a little weaker for senior pets and for listings with one photo or none. AutMatch shows the result as an estimate, never as a certainty.

### Care-fund goal

Goal = estimated days in care × a **sample** cost of US$ 5 (about RM 22) a day. The days are an expected value built from group averages, not a forecast for one pet. The 120 days used for a long wait is an assumption, and the app also shows the goal with 100 and 150 days.

## Money flow (simulated)

In this prototype, an **example** share of about 70% of what is paid in goes to shelters. The other ~30% is an **estimated operating cost**: card fees, fraud checks, moderation and hosting. The real split would be agreed with each partner shelter and published before any money moves. Donations always go to shelters, never to other users.

Amounts are shown in Malaysian ringgit with US dollars in brackets, for example RM 22.00 (US$ 5.00), at an **estimated** rate of US$ 1 = RM 4.40. It is not a live exchange rate.

Paid plans are optional. Requesting an adoption visit is free on every plan.

## For shelters (demo)

Open "For shelters" from Sponsor or from the judges panel. It has three tabs. Everything there is a demonstration with fictional pets: nothing is saved on a server or posted anywhere.

- **Test a new pet.** Type a listing with the 15 fields the model reads. Each field must be a whole number in its range, or the app says which field is wrong. The app shows the chance of a 100+ day wait, the risk level, 3 reasons in plain words, the expected days in care and the care-fund goal, using the same `predictLongStay` and `explain` as the rest of the app.
  - **Goal range:** the goal is also shown with a long wait of 100 and 150 days, read from `wait_days_sensitivity` in `model-weights.json`, next to the central value of 120 days.
  - **Where the money goes:** example categories (food 40%, vet care and vaccines 35%, shelter space and cleaning 25%). Each shelter would publish its own.
  - **Listing checklist:** the app re-scores only things a shelter can change (photos, video, description length, fee, vaccination, deworming, sterilizing) and lists up to 3 that lower the risk. Age, species, breed and health are never suggested. These are associations the model learned from past listings, not guarantees.
  - **Campaign text:** an editable text made from a fixed template with the listing's own details, in English or Portuguese. No sad or alarming wording.
- **Score many (CSV).** Paste a CSV or load a file (up to 1 MB and 500 rows; it stays in the browser). Columns: `Type, Age, Breed1, Gender, MaturitySize, FurLength, Vaccinated, Dewormed, Sterilized, Health, Quantity, Fee, VideoAmt, PhotoAmt`, plus optional `Name` and `Description`. Rows with a value out of range are listed with the field that failed. The rest are sorted by risk, with the total care-fund goal and its range. "Use the example" loads 5 fictional rows, one of them with a deliberate error.
- **Shelter panel.** The demo pets that need the most attention (wait risk × money still needed) and the profiles that are incomplete (fewer than 3 photos, no video, or a description under 25 words).

## Model card

Settings and the judges panel open a model card. Every number on it is read from the weights inside the app; anything the file does not have is shown as "Pending from the notebook". It covers the data and its source, the task, the 15 inputs, held-out and cross-validation results next to an always-guess-the-average baseline, risk levels, calibration per tenth, results by group, limitations and when not to trust the model. Two current limitations it shows: senior pets (the model predicts 44% where 31% really waited 100+ days, from 78 pets in the held-out set), and the mixed-breed input, which may not describe cats well.

## Honest economics

The judges panel shows what 1,000 monthly users would pay in if 1%, 3% or 7% chose a plan (average plan US$ 7.99, card fees about 7%, the ~70% example share for shelters). These are illustrations, not forecasts.

- The notebook sets hosting and AI cost to zero because the model runs in the browser. A real app would pay for a server, storage, payments and moderation.
- "+17.8% more money for long-wait pets" comes from a simulation on past labels (33% of the budget against 28% for an even split). It is not a measured result.
- **How we would measure real impact (plan, not done yet):** with partner shelters, show half of the visitors the AI order and half a random order for 8 weeks. Main measure: the share of donations that reaches pets who go on to wait 100+ days. Also watch the days to adoption for high-risk pets.

## Community mode

Feed, videos, stories, lives, Messenger, courses and communities sit behind Community mode, which is off by default. With it off, the app shows Sponsor, Match, Adopt and Profile.

## Bot shield

The bot shield (timing checks, a simple quiz and limits on points and donations) runs in the browser only. It is a demonstration of the idea, not real protection: a production app would need server-side checks.

## Accessibility

Text size options, high contrast, calm mode (on by default: no auto-advancing stories or live counters), alt text on every pet image, visible focus, focus kept inside open panels, and touch targets of at least 44 px for the main controls. English is the main language, with a Portuguese translation. Checked so far with automated tests in jsdom. Not yet tested: keyboard-only use and zoom at 200% and 400% in a real browser, a screen reader, and real users.

## How this was made

The app code and the README were written with help from AI tools, and the pet photos are AI-generated images. The model was trained in the Kaggle notebook linked above.

## Roadmap (not in this version)

An embeddable widget for shelter websites, a share card, Malay language, DuitNow and other local payments, recurring donations, a supporter badge, an equity chart by group, a company mode, collective campaigns and more advanced insights. A real backend (accounts, payments, moderation) would come before any of these.

## License

MIT. See `LICENSE`.
