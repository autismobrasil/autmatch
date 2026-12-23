# Accessibility check of the donation flow

On December 23, 2026, we ran [axe-core](https://github.com/dequelabs/axe-core) on every screen of a simulated gift in AutMatch 2.8.3 (commit `cf22376`), using only the keyboard to move from one screen to the next.

**axe found no violations with its default rules, and the keyboard alone reached the receipt in all 24 runs.** We then measured by hand what axe could not decide, and found two texts on the welcome screen with contrast slightly below the minimum. They are listed below.

## What we tested

- **Tool:** axe-core 4.14.1 with its default rules, plus `target-size` (the size of touch targets), which axe leaves off. 92 rules in total, in Chrome 158.
- **24 runs:** 4 screen sizes, in English, Portuguese and Malay, in light and dark.
- **8 screens in each run:** the whole page was checked, not only the open panel.

Violations with the default rules, adding up the 3 languages and the 2 themes:

| Screen | 320x568 | 327x610 | 360x740 | 1350x600 |
| --- | --- | --- | --- | --- |
| Welcome | 0 | 0 | 0 | 0 |
| Choose the amount | 0 | 0 | 0 | 0 |
| Review | 0 | 0 | 0 | 0 |
| "Are you human?": email | 0 | 0 | 0 | 0 |
| "Are you human?": code | 0 | 0 | 0 | 0 |
| "Are you human?": sum | 0 | 0 | 0 | 0 |
| "Are you human?": wrong answer | 0 | 0 | 0 | 0 |
| Receipt | 0 | 0 | 0 | 0 |

**The extra rule, `target-size`, reported one control in 2 runs** (receipt, 320x568, Portuguese, light and dark). The line that opens the email form starts half behind the fixed button at the bottom. It is 44 px tall, and it is fully visible after scrolling the panel 42 px. After scrolling, axe no longer reports it.

## What axe could not decide

axe marks some results as "incomplete" when a person has to look. We measured them in the browser:

| Result | Where | What we found |
| --- | --- | --- |
| Contrast of text on a gradient | Buttons and welcome screen | At or above the minimum, except the two texts below |
| Contrast of the check mark in the shelter badge | Amount, review, receipt | White on blue, 5.2:1. The badge also has a text name |
| Contrast of text partly behind the fixed bar | Review, receipt | Above the minimum once scrolled into view |
| Link "Skip to main content" | All screens | It works on the home screen. While the welcome screen or a panel is open, the content behind it is blocked on purpose |

**The two texts below the minimum, both on the welcome screen:**

| Text | Measured | Minimum (WCAG 2.2 AA) |
| --- | --- | --- |
| Small note at the bottom of the red panel, on computers only: "Prototype with fictional sample data..." | 4.2 to 4.3:1 | 4.5:1 |
| First letters of the colored part of the title, in the light theme | 2.9:1 | 3:1 |

## Limits

An automatic check finds only part of the problems. It does not replace testing with people who use a screen reader, a keyboard or large text every day. This check covers the donation flow only, in Chrome, and it is not a statement of conformance with WCAG.

## Files

- [`axe-donation.js`](axe-donation.js): the script. The top of the file says how to run it.
- [`results.json`](results.json): the result of each screen in the 24 runs.

axe-core is not included in this repository. Its license is MPL-2.0, and the script says how to install it separately.
