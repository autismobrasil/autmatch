# Security

AutMatch is a prototype with fictional pets, simulated payments and a simulated login. It has no server of its own: the app is one static page, and what a visitor types stays in that visitor's browser.

## What the app does to stay safe

- Text typed by a visitor is escaped before it goes on the page. Pictures and ids read back from the browser's storage are checked against a fixed format first.
- No API keys, tokens or passwords exist in the code. The payment, e-mail and phone steps are simulations.
- The libraries (jsPDF, qrcode-generator and WebLLM) are pinned copies in `vendor/`, loaded only when needed. jsPDF and qrcode-generator are also checked with Subresource Integrity.
- The optional AI chat model is the only large download. It starts only when the visitor turns it on, and it runs on the visitor's device.
- The tests run on every push with read-only access to the repository (`.github/workflows/tests.yml`).

## Which version is supported

Only the version published at https://autismobrasil.github.io/autmatch/ (the `main` branch).

## How to report a problem

1. Open the **Security** tab of this repository and choose **Report a vulnerability**, if the button is there.
2. If it is not, open an issue that says only "Security report, please contact me", with no details of the problem.

Please include the page, the steps, the browser and what you expected. Do not test with real personal data.
