# AutMatch

AutMatch is a prototype app for the Kaggle **PetFinder.my "AI Fur Good"** contest. It helps animal shelters raise money and find homes for the pets most likely to wait a long time.

A small AI model runs inside the browser. It estimates each pet's chance of waiting more than 100 days for adoption, and AutMatch uses that estimate to give long-wait pets more visibility and a larger care-fund goal.

> **Demo only.** All pets, shelters and people in the app are fictional. Pet photos are AI-generated images. Donations, plans and payments are simulated, and no real money moves. Sign-in with Google is simulated too.

## Links

- Live prototype: https://claude.ai/artifact/8iXnCeKiRQh5mkyCWvTT72
- Kaggle notebook (model training): https://www.kaggle.com/code/fernandogiovannelli/autmatch-longstay-v1

## What is in this repository

| File | What it is |
| --- | --- |
| `index.html` | The whole app in one file (HTML, CSS, JS). The trained weights and the 12 small pet photos are embedded, so it works offline. |
| `aiModel.js` | The AI module: logistic regression for the long-wait risk, a rule-based compatibility score, and explanations. No dependencies. |
| `model-weights.json` | Weights, preprocessing and metrics exported by the Kaggle notebook (schema `autmatch.longstay.v1`). |
| `data/pets-sample.json` | The 12 fictional demo pets, with the probability, tier, wait days and goal the notebook expects. |
| `data/test_pets.json` | 3 fictional test cases used to check the browser model against the notebook. |
| `photos/` | The 12 AI-generated pet images (also embedded in `index.html`). |
| `tests/check_model.js` | A Node check that the browser model matches the notebook. |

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
node tests/check_model.js
```

It loads `aiModel.js` with `model-weights.json`, scores the fictional test pets and checks that every probability matches the notebook to within 1e-6.

## The model

- **Task:** will a pet wait more than 100 days (PetFinder `AdoptionSpeed` = 4)? About 28 in 100 listings did.
- **Data:** official competition data, `petfinder-adoption-prediction/train/train.csv`, 14,993 listings. No scraping.
- **Model:** logistic regression on 15 inputs from the listing (age, photo and video counts, quantity, fee, description length, mixed breed, type, gender, size, fur length, vaccinated, dewormed, sterilized, health). Names, IDs, description text, photos and sentiment files are not used by the app.
- **Split:** 80% training with 5-fold cross-validation, 20% held out for the final test.

### Results on the 20% held-out test set (2,999 pets)

| Metric | Model | Always guess the average |
| --- | --- | --- |
| AUC | 0.737 | 0.5 |
| Log loss | 0.522 | 0.593 |
| Brier score | 0.174 | 0.202 |
| Calibration error (ECE, 10 bins) | 0.024 | |

5-fold cross-validation on the training part: AUC 0.732, log loss 0.523.

An AUC of 0.737 is **moderate**: the model ranks pets better than chance, but it is often wrong about a single pet. It is a little weaker for senior pets and for listings with one photo or none. AutMatch shows the result as an estimate, never as a certainty.

### Care-fund goal

Goal = estimated days in care × a **sample** cost of $5 a day. The 120 days used for a long wait is an assumption, and the app also shows the goal with 100 and 150 days.

## Money flow (simulated)

In this prototype, an **example** share of about 70% of what is paid in goes to shelters. The rest covers card fees, fraud checks, moderation and hosting. The real share would be agreed with each partner shelter and published. Donations always go to shelters, never to other users.

## Accessibility

Text size options, high contrast, calm mode (less motion), alt text on every pet image, captions on videos, and full keyboard use. English is the main language, with a Portuguese translation.

## License

MIT. See `LICENSE`.
