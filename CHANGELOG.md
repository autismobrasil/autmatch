# Changelog

## 2.8.3 (2026-12-23)

Corrections only, no new feature. Each one was first seen in 2.8.2, and round 20 of `tests/browser.js` checks it in the three languages, with the money ones in RM and in US$. The AI model, the money rules, the prices and what people saved on their device stay the same. Version 2.8.2 (commit 94ba2f7) is the safe version to go back to.

- **A gift larger than what the goal still needs:** all of it went to one pet, above its goal. Now it completes that care fund and the rest goes to the next pet with the highest wait risk at the same shelter. RM 1,000 for Bramble is RM 941.00 for Bramble, RM 28.00 for Biscuit and RM 31.00 of fee. The review, the receipt, both funds and the list of donations show the same parts, and they add up.
- **Limits count finished gifts only:** closing the check used one of the 3 gifts a minute and 20 a day. The same for coupons and for using points. Who reached the limit is still stopped.
- **Quick gift in Videos:** it offered RM 8, below the minimum of RM 15. Now it offers RM 21 and RM 42 (US$ 5 and 10), and the review and the confirmation refuse a smaller amount.
- **Language changed in the middle of a visit:** the sample posts, the videos and the sample profile text stayed in the old language. Now they change at once. What a person typed is never translated.
- **Clearer messages:** a wrong sum is said inside the check, next to the answers, and stays there; a wrong email on the receipt shows one message instead of two; "Abuse protection" says that the email code comes only the first time; the check is for using points, not for earning them.
- **Portuguese and Malay:** the course purchase, "+50 Passed a course quiz", the description of the certificate's QR code and the course discount are translated.
- **Review and receipt** show the shelter's full name. Elsewhere it stays the first name and the badge.
- **Focus:** after the receipt of a gift opened on the welcome screen, the focus goes to "I want to donate" on Home.
- **Small phones:** "You pay" stays in sight in the review, and the top buttons are drawn larger (34 and 42 px) with the same 44 px of touch.

## 2.8.2 (2026-12-23)

One change. The AI model, the money rules, the plan prices and what people saved on their device stay the same. Version 2.8.1 (commit e9fe953) is the safe version to go back to.

- **Every gift asks "Are you a human?":** in 2.8 and 2.8.1 it appeared only on the third gift in 10 minutes or above RM 420. Now it comes before every gift, small or big, in every place where a gift starts. Closing it gives nothing. The email and the code are asked once; after that, only the simple sum. The review, the check, "For judges", the limits page, the account settings and the README say so, in the three languages.

## 2.8.1 (2026-12-23)

Four small adjustments, each one first seen in 2.8. The AI model, the plan prices and what people saved on their device stay the same. Version 2.8 (commit 1c719ba) is the safe version to go back to.

- **Cents in the parts of a gift:** the review and the receipt show the exact split, in RM and in US$. A gift of RM 42 is RM 39.74 for the pet and RM 2.26 of fee; before, it was rounded to RM 40 and RM 2. The list of your donations and the example in "How the money flows" show the same cents. Goals, funds, totals and plans stay whole. Gifts saved by 2.8 or before keep the split they had.
- **The tip has its own row in the review,** above "You pay", as it already had on the receipt.
- **Courses:** the rule said that courses always ask for the "Are you human?" check. Only buying one asks for it; a course that is free in the plan opens without it. The sentence now says so, in the three languages.
- **Top buttons:** every one now takes a 44 px touch, also the currency and "For judges", which had 29 px on phones. The page starts at the same height as before.

## 2.8 (2026-12-23)

A clearer donation. The AI model, the plan prices and what people saved on their device stay the same. Version 2.7.9 (commit 7c34194) is the safe version to go back to.

- **The gift goes to the pet:** it goes whole to the care fund, minus the card fee (example: 3% + RM 1). Before, about 65% went to the shelter. A tip for the app is optional, apart and never chosen beforehand. Gifts saved by an older version keep the split they had. Monthly plans do not change.
- **A check only when needed:** a first, ordinary gift goes straight to the receipt. "Are you a human?" appears on the third gift in 10 minutes or above RM 420. Coupons, courses and points always ask for it. Judges can open it from their page, which says that a real app does this on the server. The email is optional, at the end, for the receipt.
- **What each value buys:** RM 21, 42 and 84 pay for almost 1, 2 and 4 days of care, at the sample cost and after the fee. The RM 8 button is gone, because it lost too much to the fee. "Other amount" takes RM 15 to RM 4,200 and says clearly what is wrong with an invalid value.
- **A sentence instead of a number:** Home says "Bramble may wait more than 100 days for a family", only for pets with a high risk. The 68% stays below it, smaller, with a link to the explanation.
- **One name:** "Donate" from the first button to the receipt. "Sponsor" is gone.
- **Welcome screen:** "I want to donate" comes first and opens the gift of the pet with the highest risk. "Continue as guest" and the judges' tour stay below it.
- **Sums for 1,000 users:** a real running cost (about US$ 72 a month) instead of zero, three levels of tips, and the cases where the money does not cover the costs.

## 2.7.9 (2026-12-22)

Two fixes, each one first seen in 2.7.8. The model, the prices and the numbers stay the same. The code is frozen again after it.

- **Log out erases the demo data:** it now removes everything the demo saved on the device, including the shelter registration with its contact, the shelter account with its pets, and the communities the person created. These three used to stay. A warning comes first, in the three languages, and Cancel changes nothing. Language, theme, currency and accessibility settings stay. Without a log out, what people saved is kept, as before.
- **Letters in avatars:** the colours behind white letters are darker, so every one reaches a contrast of at least 4.5 to 1, in light and in dark. On the sample screens this changes only Mei Ling's circle (3.15 before, 4.71 now), because the others show a photo. A community created without a photo also gets the darker colours.

## 2.7.8 (2026-12-22)

Three fixes for screen readers and voice control, each one first seen in 2.7.7 with an automatic check (axe). Nothing changes on the screen. The model, the prices and the numbers stay the same, and what people saved on their device is kept. The code is frozen again after it.

- **Names of buttons:** the name of the wait risk button and of the currency button now starts with the words written on it, in the three languages, so a person can say what they see. Messages also says how many are new.
- **Club:** the title after the page title is now one level below it. It skipped a level.
- **Stories, highlights and saved pets:** they are read as buttons. They were marked as list items, which hid that they can be pressed.

## 2.7.7 (2026-12-22)

Five adjustments, each one first seen in 2.7.6. The model, the prices and the numbers stay the same, and what people saved on their device is kept. The code is frozen again after it.

- **Home in Portuguese:** the first circle reads "Sua história". It said "Seu story". The label stays in one line, also with text at 120%.
- **Check before a gift:** step 3 is now a simple sum, such as "1 + 2 = ?", with three numbers to tap. It replaces the drawings of animals, in the three languages and everywhere the check is used. A screen reader reads the question in words, then the three answers, then whether the answer was right.
- **Receipt:** it now has a sample number, a date and a time, and opens again from Donate, Your donations. Gifts saved by an older version stay in the list and open too. They say that no number or date was saved, because the app does not make one up. The transfers in the profile name the pet, and say "Today" only for a gift of today. The receipt still says that it is simulated.
- **Split bar:** on a receipt and on the review, a screen reader now hears only the amounts of that gift. Before, the bar always announced the general 65, 28 and 7 percent. The bar is drawn from the same amounts.
- **Visits:** a pet takes one request. After it is sent, every button of that pet says "Request sent", and a second tap says that the visit was already asked for. A pet registered on this device has no visit button.

## 2.7.6 (2026-12-22)

One change, asked for after seeing 2.7.5 on a phone. The model, the texts and the numbers stay the same, and what people saved on their device is kept. The code is frozen again after it.

- **Chat button on phones:** when there is content under it, the button becomes a whole round icon of 36 px. In 2.7.5 it was 22 px and easy to miss. It still keeps off words, and it may cover the edge of a photo or the empty end of a row. It also finds its place again when a sheet is closed with the phone's back key. The full button (48 px) and the one on computers do not change.

## 2.7.5 (2026-12-22)

The model does not change: LightGBM 2.2.0, same file, same scores. What people saved on their device is kept, and donations already made keep their value. Fixes only: each one was first reproduced in 2.7.4. After this version the code is frozen.

- **Mini course screen:** the lesson screen is always 16:9, so a real video would fit whole. In a low computer window it was almost 3 times as wide as it was high. The list of lessons takes the width that is left, and the controls sit on one line.
- **Totals after a gift:** "Given in total" now grows by exactly the amount on the receipt. It used to be estimated again from the part that shelters receive, so a gift of RM 4 could add RM 5. "Received by shelters" was already right.
- **Profile photo:** when the device has no room, the photo is not kept and the notice says so. It used to say "saved".
- **Saved picture:** what is stored for the profile picture never goes back to the page as code. The drawn pictures people chose are kept.
- **Delete two posts:** each deleted post keeps its own Undo.
- **Match on phones:** the lines under the buttons are no longer cut by the bottom bar, and the wait risk is whole on the first screen from 360 x 740 up.
- **Chat button on phones:** beside the content it is now a small whole icon, not a strip that looked cut, and it looks for a place with no words under it.
- **Wording:** "Request sent", "Redeemed" and "Code:" now follow the chosen language, and the simulated inbox has a plain border.

## 2.7.4 (2026-12-22)

The model does not change: LightGBM 2.2.0, same file, same scores. What people saved on their device is kept, and donations already made keep their value. Fixes only: each one was first reproduced in 2.7.3.

- **Shelter panel with larger text:** at 120%, and in "View as: Phone" on a computer, the third tab was cut and the wait risk covered the money. Both fit now.
- **Pet page:** the AI badge no longer slides over the title and the close button when scrolling.
- **Dark theme:** the switches in Accessibility are visible when off, and high contrast draws light borders.
- **Numbers that agree:** the CSV total is the sum of the goals in the list, and each progress bar shows the same percent in RM and in US$.
- **Register after a test:** when the shelter's own number of listings changes the wait risk, the form says why.
- **Panel order:** the text now says what the order is: wait risk × money still needed.
- **Wording:** "1 point", "1 pet" and "1 like" in the three languages, "Match 72%" without a doubled sign, short notices that were still in English, the label of the picture on your own post, and the browser tab title in the chosen language.
- **Match on taller phones:** the explanation starts above the bottom bar.
- **Notices at 120%:** they no longer cover the buttons at the top.
- **Robot check:** a quick right answer is accepted after 0.7 s instead of 1.2 s.
- **"For judges" button on full pages:** the page text ran behind it when scrolling, and on a phone it covered the top of Videos. It now has a strip of its own, and in Videos it no longer covers the options.
- **Menu for screen readers:** "More" and "For judges" open a sheet, so they are buttons and no longer tabs.

## 2.7.3 (2026-12-22)

The model does not change: LightGBM 2.2.0, same file, same scores. What people saved on their device is kept, and donations already made keep their value.

- **Switch profile in one tap.** A "Personal | Shelter" control at the top of Profile. On a computer, a round button beside the logo shows the active profile on every tab; on a phone, a bar shows it while the shelter is active.
- **Your own posts.** Edit the text, the photo and the tagged pet, or delete with Undo. An edited post says so, and each profile changes only its own posts.
- **Shelter profile.** Pause or resume a listing, mark a pet as adopted, and create needs with a goal, such as a roof repair. A paused or adopted pet leaves Adopt, Match, Videos buttons and every donation suggestion, and can come back at any time. People see the needs on the shelter page and can give to each one (simulated).
- **Where the model is weaker.** The model card and "How the AI decides" now also name medium-hair cats and shelters with 31 or more pets, where the model overstates the risk, with the numbers of its own report.
- **Videos on low windows.** No line between the photo and the colour around it.
- **Messages on a computer** no longer cover the currency button.

## 2.7.2 (2026-12-22)

The model does not change: LightGBM 2.2.0, same file, same scores. What people saved on their device is kept, and donations already made keep their value.

- **One currency at a time.** The "RM ⇄ US$" button in the top strip switches every amount in the app, receipts included. It opens in RM and remembers the choice.
- **Computer layout fills the window.** Every tab uses the whole middle column. Videos show the pet's own photo, blurred, at the sides instead of black bands. Course lessons open in a larger window.
- **Low windows and browser zoom.** Checked from 80% to 200% zoom on a 1360 x 600 window: the first screen, the menu, every window and the Videos buttons fit or scroll, and nothing is cut.
- **Judges' list.** Closing anything opened from the list goes back to the list, at the same place, with check marks on what was seen. A "For judges" button shows on those screens, in the top strip and in the computer menu.
- **Help card on Home.** The wait risk sits beside the name when it fits, and the buttons moved up.
- **Phone view on a computer.** The chat opens whole inside the phone frame, and its button no longer covers Profile.
- **No automatic translation on top of the app.** The page asks the browser not to translate it, because an automatic translation changed the meaning of the payment notices. English, Portuguese and Malay are in the app.
- **Small fixes.** The home settings line in the chat is no longer cut; the Malay word for Match fits inside its ring; form fields have names.

## 2.7.1 (2026-12-22)

The model does not change: LightGBM 2.2.0, same file, same scores. What people saved on their device is kept.

- **Accessibility button at the top,** on every screen, on phone and computer. It opens one panel with text size (A- and A+), theme and language. The choices are the same ones as in Settings and are kept.
- **Computer layout checked screen by screen** from 1024 to 1920 px, light and dark, in three languages:
  - the wait risk stays on one line, and the "report or block", "see the 3 bars" and plan buttons are centred and whole;
  - course lessons fit the window, and a finished course shows the final quiz instead of an empty column;
  - trending topics and pet filters are all visible without scrolling sideways;
  - plans fit in the first visit and in the plan window, with labels that no longer overlap;
  - in short windows the chat button no longer touches the menu;
  - the automatic theme says it follows the computer, not the phone.
- **Community replies** are whole again, on phone and computer (cut since 2.7.0).
- **Pet cards in the AutMatch guide** show the risk once, "Wait risk: 42%", with the details in labels under the photo.
- **Keyboard.** Closing any window gives the focus back to the button that opened it.
- **Translations** of the certificate buttons and of two course buttons that were still in English.

## 2.7.0 (2026-12-22)

The model does not change: LightGBM 2.2.0, same file, same scores. What people saved with 2.6.7 on their device is kept.

- **Shelter account (simulated, on this device only).** Register a pet and see its wait risk while you type; edit a listing and see the risk before and after; donations and tools of the shelter in one place. It uses the same form, result and panel as "Test a new pet".
- **Switch profile.** Personal and shelter in the same login, without signing out and without losing anything. Sunny Tails Rescue is ready as an example, and you can add your own shelter.
- **Judges' tour in 4 steps.** See the pet, understand the risk, donate, see it as the shelter. It starts in the personal profile with the top plan and ends there.
- **Project links together** on the judges' screen: video, notebook and code.
- **First visit in 3 steps.** See the pet, understand the risk, donate. It can be skipped, shows once, covers no button and stays out of the Donate page.
- **From testers' comments.** Language is the first row of Settings. The donation screen says which shelter looks after the pet whose care fund gets the gift.

## 2.6.7 (2026-12-21)

The model does not change: LightGBM 2.2.0, same file, same scores.

**Correction on the same day, after a check on a real phone**
- A course lesson fits the screen without scrolling at 100% text size. At 120%, the quiz and an open transcript still scroll.
- Videos: two taps on the picture like it (and never take the like away), hearts are whole, there is no seam behind the photo, and the quick donation box covers no name or caption.
- The chat with a shelter has a Donate button. Closing the donation goes back to the chat.
- Shared posts show the first name of the shelter. The Sponsor button is on the same line as its link. The verified mark follows the size of the text next to it.
- The Activist plan is full blue, and the ticks of the 4 plans line up with the plan name. The last points notice still in English is translated.
- "Try a better listing" says it is a simulation with nothing to upload. Each result has its label and "before → after" on a line that never splits, and the options have the same space between them. The model and its numbers did not change.

**Second correction (2026-12-22), again from a check on the phone**
- A whole post fits between the top and bottom bars. Every sheet taller than the phone keeps its main button in view: review, receipt, shelter registration, pet page and visit request.
- Every screen opened from another one has a 44 px back arrow. The arrow and the phone's own Back return to the same place.
- Profiles have no cover: photo, name and four numbers at the top, then the @ and the bio. The covers of communities stay.
- Stories: a tap on the left of the first picture opens the last picture of the shelter before.
- The receipt shows exactly what the pet's fund went up by. A gift made with points has no card fee line. Spending points never lowers the level.
- "Where your donation goes" uses the split of the receipt: about 65% to the shelter, 28% operating costs, 7% card fees.
- Impact links to the partner shelters instead of repeating them.
- Cats whose tail is cut in the photo now sit at the edge of the picture. "Sponsor" shows the title, photo and fund of that pet.
- In Portuguese, words about a pet follow its gender. Missing Portuguese and Malay texts were added.

**Third correction (2026-12-22): phone and computer together**
- Shelters show their first name and the verified badge on every screen. Screen readers still say the full name.
- "I'm a shelter" is the first card of Partner shelters, and it is also in the Profile menu and in the search. "Test a new pet" has a shorter form, "Score many" takes a file or pasted text, and the result opens with what to do first.
- Donations: the sheet, the review and the receipt use the same three names, colours and shares. The review says which pet's care fund gets the shelter part. The pages for one pet no longer ask to pick a shelter.
- Videos: the icons beside the video are readable on light photos, the menu has a label, the caption is never cut short, and the options sheet has four equal speeds. Sample videos say the picture is AI-generated.
- Computer: about 20 fixes. Every screen fits from 1024 px up, plans and pets use the width, videos have next and previous arrows, and the chat button is always in view.
- The three welcome screens fit a small phone in the three languages.
- Data saved by 2.6.6 opens without loss, with the shelter's name of today. A community without a picture shows its letter on colour.
- New browser tests: a first visit by real taps, data saved by 2.6.6, and the computer version at three sizes.

**Fourth correction (2026-12-22): donating is easier to find**
- The phone bar has six items: Home, Match, Donate, Adopt, More and Profile, with Donate and Adopt in the middle. More holds Shelters, Videos, For shelters, Learn, Communities, Club and Settings. The menu inside Profile keeps the account items.
- Home opens with "I want to donate", "Where the money goes" and "See shelters", in view without scrolling.
- Profile, courses and saved pets: texts and buttons line up, empty states are shorter, and months and labels follow the language.
- Club: points, coupons and abuse protection are easier to read, and every button has a full touch area.
- "Messenger" is now "Messages". The red dot stays until a chat is opened or a request is answered. Search, notifications, plans and settings are tidier on a small phone.
- Communities: opening one no longer joins it. There are Join and Leave buttons, a place to write a new post, and trending topics open at the topic. Fixed: after opening several communities, a reply could be refused or land in another community.

**Fifth correction (2026-12-22): every Donate goes to the right pet**
- Fixed: "Donate" on a pet's card, page, video, live or story now opens that pet's own donation. Before, 8 of the 12 pets opened another pet from the same shelter.
- The wait risk says what it is everywhere: "Wait risk: 68%". "Where the money goes" on Home is now one line, the pet's photo is whole and the chat tab stays off the card.
- Adopt: the shelter sits beside the pet's name, tags take one line, and the card is about 100 px shorter. "Interested" and "Not interested" are now a thumbs-up and an X, with their names kept for screen readers.
- Shelters: the city filter is one selector on one line.
- Fixed: "Settings" in the Profile and More menus opened behind the menu. The menu now closes, and going back returns to where the person was.
- Names of pets, shelters and people are marked so that a phone's translator leaves them alone. "Little" on a chart is now translated.

**Money and donations**
- The parts of a gift always add up to the gift, in RM and in US$, with the same names and the same order on the review, the receipt and the Shelters page.
- RM is in bold on top and US$ smaller below on every amount, including the gift buttons for one item. "US$" never splits from its number.
- Sheets open at the top. The receipt is centred, the shelter goal is a progress bar, and "Turn 100 points into a gift" works.

**Match and AI**
- Pass, Donate and Like show without scrolling, with the same spacing. The wait risk is a small pill with a word (high, medium, low) and the average next to it, and one line explains each number.
- Long-stay pets are sorted from the highest risk to the lowest.
- "Score this pet" and "Score many" scroll to the result. Results are cards, with no side scrolling.
- The photo note is a small "AI" mark in the corner. Tap it to read the full text.

**Feed, videos and courses**
- Back from a video, also the phone's own Back button, returns to where the person was.
- Likes work on posts inside a profile, saved posts show in the Saved tab, and pet owners have a Follow button.
- Course videos start only when the person asks, with Play and Skip.
- Tapping the logo on Home goes back to the top. Hashtags are small pills. The four adopted pets have their own photos.

**Screens**
- The app fits the visible part of the phone, with no outer scrolling. Landscape uses the full width, and the phone frame on a computer uses the full height.
- The chat button no longer covers controls. Notices show at the top and cover nothing. Text at 120% does not break the layout.
- The welcome explains the care fund, has the language choice on its first slide and fits without scrolling.
- Accessibility opens as a full page and Back returns to where the person was. Sign out closes the open sheet.
- Tables are cards on small screens. Notes and running text are aligned to the left and are not cut with an ellipsis.
- The chat guide has 4 fixed topics (donate, breeds, who waits longest, which pet fits me).
- The 4 fictional shelters have their own AI-made logos.
- Better contrast in dark mode, and Portuguese and Malay texts that were still in English.

**Repository and safety**
- jsPDF, qrcode-generator and WebLLM are fixed copies in `vendor/`, checked with integrity hashes. The app loads nothing from a CDN.
- Communities saved on the device are checked before they are shown.
- New: `SECURITY.md`, checks on GitHub on every push, and a browser check at 360 px in 3 languages.
- Files are in folders: `model/`, `docs/`, `data/`, `photos/`, `brand/`, `vendor/`, `tests/`. `index.html` stays at the root.
- New link preview, README with the video and a short part for judges, and `docs/IMAGES.md` with the origin of the 24 AI images.

## 2.6.6 (2026-12-17), code freeze
- Match card: one short note under the card keeps the two numbers apart. Match % = fit with your home (your answers and likes). Wait risk = LightGBM v2.2.0: need for support, never a pet's worth. In English, Portuguese and Malay.
- "How the AI decides", the model card and "Data and privacy" now link to each other with buttons, so each page leads to the other two. No new screen.
- Portuguese and Malay: fixed a few model-card and data-page lines that stayed in English or showed a stray dot after a number (the two-parts note, the shelter-size limit line, the age cap line, the breed codes, the download date and the list of signals).
- This is the final contest build. The app code is frozen at 2.6.6 and the model is frozen at LightGBM v2.2.0.

## 2.6.5 (2026-12-17)
- Quicker entry for judges: the "Skip" button on every onboarding screen is now a clear bordered button that goes straight to Home.
- On the sign-in screen, "Continue as guest" is the first and main button and opens Home directly. The simulated login and email options stay below it.
- The demo starts on the top plan (Guardian, RM 84) so every feature is open without subscribing. A small "Demo: full plan unlocked · no payment" notice shows on Home, Match and Sponsor, next to the plan on the profile and at the top of the plans screen. The plans screen is unchanged and no payment is ever asked.
- Profile plan card: the plan name and the monthly shelter line wrap instead of being cut at larger text sizes.
- The third welcome slide is translated again in Portuguese and Malay.
- New "Quick tour for judges · 2 min" button on the first screen (PT "Tour rápido para jurados", BM "Lawatan pantas juri"), a bordered button under "Continue as guest", which is now the main button on every welcome slide (Next stays as a link), and also on the sign-in screen, with the line "Evaluation demo · No subscription or payment". It skips the welcome, signs in as a guest judge with the full plan (simulated) and opens Home with the For judges panel, which starts with 4 things to try in order: AI match, Why this pet?, model card, Adopt. The normal way in stays the same.
- On the plans screen, judges can switch to the free Visitor plan to see the locks work, then switch back. In the demo, switching shows "Switch plan (demo)" with the price after launch and a note that no subscription is created and nothing is charged, instead of a free trial and a subscription receipt. Outside the demo the trial summary shows "RM 0" with no cents.
- If LightGBM 2.2.0 cannot load, a yellow "Backup model in use" bar shows on Home, Match, Sponsor and the model card. It never falls back silently.
- Model card: says that the match % (rules and your likes) and the long-wait risk (LightGBM) are separate parts. The test split is described as rescuer groups (`RescuerID`, 1,119 in the test), not as verified shelters, in the app and the README.

## 2.6.4 (2026-12-17)
- Text size is back in Settings > Accessibility: A- and A+ buttons set 90%, 100%, 110% or 120%. The choice is saved on the device and applies to the whole app in English, Portuguese and Malay.
- Accessibility row in Settings now says "Text size, motion, contrast", so a search for text or size finds it.
- Pet details line wraps between items instead of cutting a word; the "Why this pet" factor names wrap instead of being cut.
- At 110% and 120%, the buttons on pet cards wrap onto two lines instead of being cut.

## 2.6.3 (2026-12-17)
- Approximate US$ amounts (≈) now come from the RM shown, so RM 27 reads ≈ US$ 6.
- Donation card says the shares are of what is left after card fees (about 7%).
- AI-generated image badge moved to the left on Adopt cards, clear of the chat button.
- Shorter sort labels (Relevant, Newest, Oldest) so nothing is cut at 360 px.
- Pet descriptions show in full, no mid-word cuts.
- Dark mode: onboarding dots and login button borders have more contrast.

## 2.6.2 (2026-12-17)

- Plan prices show RM in bold on top and "US$ X/mo" smaller below, on the onboarding plan step and the plan cards.

## 2.6.1 (2026-12-17)
- Plan cards and the donation split show RM on top and the approximate US$ amount below; the reference-rate line is on both plan screens.

Fixes from the third round of reviews (Antigravity, Gemini, GPT, Muse and Claude) of 2.6.0.

- Money: reference rate for December 2026, US$ 1 = RM 4.20, fixed in this prototype (it was 4.40; the market rate was about 4.18 on 16 December). Plans are now RM 21, 42 and 84. A dollar amount that is not a whole number (the part of a plan that goes to shelters, the parts of a donation, estimates) shows as "≈ US$", so a rounded sum never looks wrong.
- Model card: the last "Pending from the notebook" notes are gone. The data note cites the rules (Section 4), the cost of a wrong flag is a scope note, and the cat breed codes 265 and 266 were checked in the notebook.
- Rescuer size picker: the four bands and their names follow the notebook v2.2 shelter-size groups (1-2, 3-10, 11-30, 31+). The number each band fills in is an example.
- Notebook JSON: the 1,000-user estimate uses the US$ 5, 10 and 20 plans (US$ 500 a month paid in), and the status lines no longer say "calibrated via none" or "senior-calibrated". The trees are unchanged.
- README: the simulated extra money for long-wait pets uses the v2.2 report (33.99% against 27.88%, +21.94% at 120 days).
- Dark mode: the risk label on pet cards, the Match buttons, the sign-in button, tab labels, review labels and error messages now follow the theme.
- The chat guide shows the AutMatch paw instead of an empty circle.
- Reset demo keeps language, accessibility and theme, as its message says.
- Focus goes back to the button that opened a story, video or call when it closes, also with Esc.
- Meet buttons are 44 px tall, and the verified badges use 12 px text.
- Settings no longer marks Profile in the tab bar.
- Removed unused code: the community mode gate and card, and the text size options that had no control.

## 2.6.0 (2026-12-17)
- Data terms now follow the official competition rules, Section 4 (4.a, 4.b): non-commercial use for this competition only, with no redistribution of the data. "Being confirmed" is gone from the app and README in all 3 languages.

New layout, closer to the social apps people already use.

- Five tabs on a phone: Home, Match, Videos, Adopt, Profile. Shelters, Learn, Communities and Club move to a menu inside Profile (on a computer they stay in the side bar).
- The app opens on Home: long-stay pets to sponsor come first, then stories and the demo feed with For you, Following and Near me. See all opens the full Sponsor list.
- Shorter post cards: name, badge and time on one line, the text above the photo, and one row with like, comment, share, save and a small Donate.
- New profile: photo and the four numbers side by side, a short bio, Edit profile and Share profile buttons, and tabs with icons. Saved pets show as a grid.
- New logo: a navy paw whose pad is the infinity symbol of neurodiversity, in a teal to coral gradient, with the AutMatch name. It sits in the middle of the top bar on a phone, on the welcome screen and as the browser tab icon, and turns light in dark mode. Files in `brand/`.
- Slogan "AutMatch: AI that finds the pets who wait longest" under the logo on the welcome screen, at the top of the judges guide and of this README (Portuguese and Bahasa Malaysia too).
- Shorter texts so nothing is cut at 360 px: Profile menu captions, the "listed" date on pet cards, and the post header (the time hides when Follow shows).
- Dark mode: Settings › Display › Theme, with Light, Dark and Automatic (follows the phone). Light is the default. The choice is saved on the device and stays after Reset demo.

## 2.5.13 (2026-12-17)

Fixes from the Antigravity review of 2.5.11.

- The embedded LightGBM 2.2.0 model uses short keys for its trees, so index.html is about 300 KB smaller. The app expands it back to the exact model-lgbm.json, and a test checks every value.
- "Skip to main content" link for keyboard and screen reader users.
- The chat and the judge guide say plainly that the core AI is the LightGBM model and the chat's smart answers are an optional extra.
- README notes that model 2.3 was tested and not adopted.

## 2.5.12 (2026-12-17)

Second AI review and phone fixes.

- Money: no cents on round amounts; plans US$ 5, 10 and 20; the shelter share is always called an example.
- Model text: neutral data-terms line in the app and README, plain risk-band explanation, subgroup names in plain words, listing volume in "How the AI decides".
- Header: logo button goes to the home screen; search, plans, notifications, Messenger and Settings are round icon buttons of the same size.
- Phones (360 px): sort and filters on one line, smaller risk badge, compact comments sheet, compact course cards, profile stats and shortcuts fit, @handle and city on one line, small Donate buttons with a border next to the progress bar, smaller chat button.
- Club: "Level: Pup" title, two-line level cards, badges two per row.
- Fixes: "undefined" before "Upload photo", typed sign-up data kept on Skip, untranslated strings in Portuguese and Malay.
- Accessibility: text at least 12 px, 44 px touch areas, no separate text-size option (earlier text-size choices are reset).
- Community features (feed, videos, stories, lives, Messenger, courses) are always on, with no switch, as a demo saved on this device.

## 2.5.11 (2026-12-17)
- Portuguese and Malay: the sign-in row and the "N on" counts read correctly; small gender fix in Portuguese; exchange-rate note, medium-hair breed, shelter share and ledger note translated.

## 2.5.10 (2026-12-16)

Portuguese and Malay on small phones.

- Bottom bar labels stay on one line in every language ("Apoiar" in Portuguese); smaller label font.
- Top banner is one short line with a small "For judges" button.
- Settings: title "Settings", short subtitles, "Courses", accessibility shows how many options are on, one-line footer.
- Data and privacy and the Model card use smaller text; file names are small monospace and never overflow.

## 2.5.9 (2026-12-16)

Phone fixes, part 4.

- Match filters at the top; compact pet card, Adopt card, shelter cards and videos with the donate button at the bottom.
- Posts take a photo; replies need a few real words (20+ characters, no gibberish) and can be deleted by their author.
- Create a community with a photo, a 30-letter name and a short description; it stays on this device and its owner can delete it.
- Club, Profile, money card, Settings, Notifications, Accessibility, Why this pet and Abuse protection are compact: one line per row, smaller fonts and buttons.
- Profile: plan shown as a round badge; handle, city and login as small pills; Sign out and Accessibility side by side.
- Sheets close with the Android back button or by dragging down; Settings sub-screens have "Back to settings".
- Text size option removed (it had no real use on phones).

## 2.5.8 (2026-12-16)

Phone fixes, part 3.

- All money shows whole numbers, no cents (one formatter for RM and US$).
- Plans cost US$ 5, US$ 10 and US$ 20 a month; RM shows smaller below. The 1,000-user estimate and the honest-economics table use these prices with the notebook's counts and fee rate.
- Verified check next to the shelter name on every pet card (Sponsor, Match, Adopt, pet page); shelter names drop "Home" when shortened.
- "Where your donation goes" card is compact: small donut beside a short legend; details folded under "How is it calculated?".
- Register your shelter: a real demo application form (name, city, contact, pets usually listed, optional logo, simulated document, demo checkbox). It saves on the device only, shows "Under review", and a demo Approve button shows the Verified badge and the shelter tools. The profile shows the shelter and its status.
- For shelters: shorter buttons and tabs ("Shelter login", "Score many", "Panel"), a one-line exchange-rate note, and a compact "Pets that need more attention" list.
- Chat guide: smaller and cleaner (logo in the header, one-line subtitle, smaller messages, chips and input, tag shown once, short footer). It now answers greetings such as "Oi", "Hi" and "Hai".

## 2.5.7 (2026-12-16)

More phone fixes.

- Communities are always on for everyone. The on/off switch left Settings and the "For judges" panel.
- Care funds show whole amounts on both lines ("RM 339 of RM 1,892", "US$ 77 of US$ 430"), "About N days in care (AI estimate)", and a smaller Sponsor button on the same line as "How is it calculated?". Breed and shelter stay on one line.
- Match card: a shorter photo, smaller name, breed and shelter on one line, the AI badge on one line, smaller action buttons shifted left of the chat button, and the active-tab mark inside the bottom bar.
- "Why the AI flagged this pet": a one-line legend, each reason as a name with an arrow and a thin bar, one short line, the rest under "How is it calculated?". The exact numbers show as a compact 3-column list (the table could look empty on phones). Tips for the shelter are compact rows with a green "54% → 42%" tag.
- "About the pet": green "Interested" and red "Not interested" side by side, facts on one line, reasons on one line, smaller description.
- "Your home and lifestyle": the 3 choices in a grid with small labels, and the 4 options as compact toggles, 2 per row.
- Notifications: at most 2 lines each, smaller text, avatars and buttons.

## 2.5.6 (2026-12-16)

Phone fixes from a test on a 360 px Android screen.

- Amounts: RM in bold on the first line ("RM 13,728 of RM 22,000") and US$ smaller and grey below. Round values show no decimals.
- Sponsor: shorter top line, the long explanation folded under "How is it calculated?", the risk badge on one line under the pet's name, the empty grey bar under "estimate" removed, and the Sponsor button clear of the chat button.
- Blue panel: two amounts, the bar and one short line; the rest is folded. Transparency card: one sentence, a smaller donut, a short legend, the exchange-rate note once in the footer.
- "Your donations" empty state with an icon and a button to see pets. "For shelters" card with colour, an icon and "Register your shelter" (explains the 3 verification steps).
- Shelter tools fit the screen: breed is a named list, "Adoption fee (RM)", the spreadsheet option is explained, its format is folded and there is a template to download.
- Shelters tab: smaller title with one line and "Learn more", the city alone on one line, a small "Sample" tag, smaller numbers, Donate below at full width, and a blue check next to every verified shelter (tap it to read "Verified shelter (simulated)").
- Phone bottom bar: Shelters moved into "More"; the page can no longer pan sideways. Every screen has more room at the bottom so the chat button covers nothing.
- Live: a green "$" button replaces the big red one, so the message box is wide; a short "Simulated live" note; the top line stays on one line over a dark fade; the share button opens the friends list.
- Stories: the same small bar as the live (reply, heart, share, green "$"), "Meet" as a small tag, smaller text that no longer covers the AI-image label, and swipe gestures (left: next shelter, right: back, down: close, hold: pause).
- Community mode card removed from the Sponsor screen.

## 2.5.5 (2026-12-16)

- Profile photo: sign-up and Account center have "Upload a photo" (camera or gallery). The photo is cut to a square, shrunk to 256 px and shown in a circle. It stays only on this device and is never uploaded; it can be removed in Account center.

## 2.5.4 (2026-12-16)

- Club: a new item in the side menu, right before Profile (inside "More" on a phone). It gathers kindness points, how to earn them, levels, private badges, partner coupons and recent points. It is not part of Community mode, so it shows in the focused app too.
- The Discount Club moved out of the Profile tabs into the Club. Profile keeps a link to it.
- The "Bot shield" is now called "Abuse protection", with one plain sentence on what it does. It moved from the top bar to Settings > Privacy and safety and to the "For judges" panel, and links to and from the Club.
- Rescuer size picker: each size now uses the median number of listings in the training data (2, 12, 47 and 100; the 100+ median is 231, which the model counts as 100), from the notebook report v2.3. The model stays at v2.2.0.

## 2.5.3 (2026-12-16)

- Search: a magnifier button in the header searches pets, shelters, people, posts and videos, with results grouped by type. It runs on the device and also matches words in the chosen language.
- Hashtags in posts and videos are buttons that open the search with that hashtag. A post result opens the feed at that post.
- Communities has its own item in the side menu, after Learn. On a phone, Learn and Communities sit in a new "More" menu so the bottom bar keeps seven items.

## 2.5.2 (2026-12-16)

- Adopt: each pet card fits its actions in two rows (sponsor and interest, then donate, save and visit), with smaller buttons that keep one line and a 44 px tap target.
- Adopt: a sort menu (most relevant, newest listings, oldest listings) replaces the "Waiting longest" chip. Each card says how long ago the pet was listed (sample data). The line about scores now says they are worked out on your device, with no file name.
- Chat: voice and video calls open above the chat window and return to it when they end. The chat has an emoji button, and the sample reply to a voice note is translated.

## 2.5.1 (2026-12-16)

- Donations: the "where a donation goes" chart keeps only "~70%" inside the ring. The caption "Example share to shelters" now sits under the ring, so it never covers the chart in any language.

## 2.5.0 (2026-12-16)

Fixes from the 16 December review, and clearer explanations. The model and its numbers are the same as in 2.4.0.

- Each "why this pet" panel now has a table of exact numbers for all inputs. The bars come from the model itself (the Saabas method on the 200 trees), and the table shows that the start value plus every push equals the model's score.
- For shelters: the new pet form has a rescuer size picker (independent, small, medium, large), and each pet sheet has "Try a better listing", which scores the pet again with more photos, a video or a fuller description. It says so when the model's trees give the same estimate.
- Videos: the demo, AI image and bot shield badges sit in one stack under the top tabs, so nothing covers them. "Watched: +2 points earned" is translated, and a dark shade at the top and bottom keeps the text readable on light photos.
- Stories: a live account shows a red ring and a round live badge with a broadcast icon, with no word over the name. Unseen stories have a colored ring, which turns grey once watched, and this is remembered.
- Communities are open on every plan, Visitor included: reading, joining and posting. Paid plans can also create a community, and their posts get a plan badge and a highlight.
- Plans: the green example line and check marks on the dark Guardian card are easier to read.
- Donations: the split bar has its labels in a legend under it, so no label is cut off in any language.
- The logo in the header goes back to the home screen.
- New `tests/check_explain.js` and `tests/check_fixes.js`. `tests/check_rpc.js` checks the rescuer size picker.

## 2.4.0 (2026-12-16)

A newer model that also reads how many pets the shelter has listed.

- The app now uses LightGBM 2.2.0: 200 trees on 16 inputs, the 15 listing inputs plus the shelter's listing volume (`RescuerPetCount`, 1 to 100). Test AUC on new shelters 0.768 (was 0.747), and the top 20% of pets hold 43.0% of long waits (was 41.6%). No calibration step: the notebook chose "none" because it had the lowest calibration error in grouped cross-validation.
- All 16 notebook test cases (4 test pets and 12 demo pets) match in the browser to within 5e-7, with the same risk levels.
- Fallbacks: if `model-lgbm.json` cannot load, the app uses LightGBM 2.0.1 (`model-lgbm-v2.0.1.json`), then the logistic regression. The model card says which one is in use.
- Each sample shelter shows how many pets it has listed (sample numbers), and its pets use that count. The Shelters tab and each shelter page explain that pets from shelters with few listings waited longer in past data, so AutMatch shows them first.
- The model card has a "Shelter listing volume" section with the held-out results by shelter size, and the validation table lists the new model.
- For shelters: the new pet form has a "Pets this shelter has listed" field, and the CSV takes an optional `RescuerPetCount` column (empty means the number of pets in the file).
- The data page in Settings lists the new input and says that `RescuerID` is used only to count listings.
- New `tests/check_rpc.js`. `tests/check_model.js` and `tests/check_single_file.js` now check both LightGBM models and the fallback order.

## 2.3.0 (2026-12-16)

A Bahasa Melayu option. The model and its numbers are the same as in 2.0.0.

- Settings > Language now offers English, Português and Bahasa Melayu. The Malay text was translated by AI and has not been checked by a native speaker yet, and the language page says so. Amounts keep the English number format.
- The AutMatch guide chat answers in Malay too: the 17 guide topics have Malay text, and Malay words (kucing, anjing, pangsapuri, kanak-kanak and more) are understood. Smart answers are asked to reply in Malay.
- Phone sign-in step: the empty space under the logo now shows two of the sample pets, and the step sits in the middle of the screen.
- Fixed a Portuguese sentence on the item gift sheet that showed a number where the pet's name should be.
- New `tests/check_ms.js`. `tests/check_chat.js` also runs in Malay.

## 2.2.0 (2026-12-16)

A Shelters tab, and gifts to one item of a pet's care fund. The model and its numbers are the same as in 2.0.0.

- New Shelters tab: the 4 sample partner shelters with a filter by city, and a page for each shelter with its pets, most at risk of a long wait first.
- Each pet's care fund (the model's goal) is now split into items: vet check-up, vaccines, deworming and neutering when the listing says they are not done, and food and daily care. Costs are samples. A gift can go to one item, and the review screen and receipt name it.
- The pet sheet shows what its care fund pays for.
- Harbour Paws Shelter's bio now says Petaling Jaya, the same area the rest of the app uses.
- New `tests/check_shelters.js`.

## 2.1.0 (2026-12-16)

A chat for adopters, and listing tips on the Match screen. The model and its numbers are the same as in 2.0.0.

- New AutMatch guide: a round button at the bottom right opens a chat. Quick answers come from a pet guide written for this app (17 topics, English and Portuguese) and from the model's scores, with pets from the demo shelters.
- Optional smart answers: Qwen2.5-0.5B-Instruct (Apache 2.0) runs in the browser through WebLLM (Apache 2.0), only after the person agrees to the download. It rewords the guide and the pets the app picked, and its text is marked as AI-generated. Without WebGPU the chat keeps the quick answers.
- Once per chat, the app suggests a gift to the shelter of a high-risk pet. The language model never writes this line. Payments are simulated.
- "Why the AI flagged this pet" now also shows what the shelter could change to lower the risk (photos, video, description and more), from the same model.
- The README gives the sample daily cost in ringgit first: RM 22 (about US$ 5).
- New `tests/check_chat.js`.
- Removed a repeated sentence in the judges panel disclaimer.

## 2.0.0 (2026-12-16)

The app now uses the LightGBM model from the Kaggle notebook (model version 2.0.1), tested on shelters it never saw in training. All pets and amounts are still fictional, and no real payment is possible.

- New `model-lgbm.json`: 200 small decision trees on the same 15 inputs. `aiModel.js` reads the trees in the browser and gives the notebook's probabilities for all 16 cases (largest difference 4.99e-7). New `tests/check_trees.js` checks the tree reader on a hand-made model.
- The logistic regression (`model-weights.json`, 1.1.0) stays as a fallback. If the LightGBM file cannot be read, the app uses it and the model card says so. If neither loads, the app stops with an error instead of guessing. `check_model.js` checks both models, and `check_single_file.js` checks the fallback.
- Validation is now split by shelter (`RescuerID`), with no shelter in both training and test. Main numbers: cross-validation AUC 0.740 ± 0.010, held-out AUC 0.747, and the top 20% of pets by risk hold 41.6% of the pets who really waited 100+ days (2.08 times a random pick). The random split is shown only as a reference.
- Risk levels from the new model: high from 45%, some risk from 28%. Biscuit is now high risk (46%).
- Model card, judges panel, "How the AI decides", Data page and README show the split by shelter as the main test, with a table of the three models under both splits.
- The extra money for long-wait pets (+19.2% at 120 days) is labelled as an offline simulation everywhere. It is not a measured result.
- New `data/pets-sample.json`, `data/test_pets.json` and `autmatch_report.json` from the notebook. The logistic regression's numbers moved to `data/logreg/`.
- Portuguese for every new text.

## 1.1.2 (2026-12-16)

Screen fixes from testing the live site on a desktop browser. Model and numbers are unchanged.

- Plan cards: the plan name sits on its own line and the price below it, split into "RM ..." and "(US$ ...)/mo" so a narrow card wraps instead of overlapping. All four cards fit or wrap at 1280, 1440 and 1920 pixels and on a phone.
- Profile: name, @handle and plan sit below the cover, so they stay readable on any cover. New "Change cover" sheet with five ready-made covers or your own picture, kept on this device only (made smaller, never uploaded). "simulated login" is translated.
- Pet photos: large cards show the whole photo (face included) over a blurred copy; small round spots keep the top of the photo.
- "Why the AI flagged this pet": the bars were squeezed to zero height by the chat-bubble style (both used the class `b`). They now have their own class, a visible track and a legend (coral raises the wait risk, green lowers it). The note is in plain words and no longer uses "Sterilized" as an example, which contradicted the bars for some pets.
- Visit request: says where the request will go before it is sent, keeps the Send button in view at the bottom of the sheet, and shows form errors under the field in the app's language instead of the browser's own bubble (this applies to every form).
- Portuguese: translated the match reasons ("Lots of energy, and you have space" and 8 more), the trial line on the plan step, a plan feature, the bot shield tip, the QR label and the sample description in "Test a new pet" (same number of words, so the score does not change).
- New checks in `tests/check_single_file.js` for the plan cards, the cover, the photos, the why bars and the visit form.

## 1.1.1 (2026-12-16)

New model from the Kaggle notebook (model version 1.1.0) and money shown on the net amount.

- New `model-weights.json`, `data/test_pets.json` (now 4 cases), `data/pets-sample.json` and `autmatch_report.json` from the notebook. Age is capped at 48 months, and "mixed or domestic breed" uses `Breed1` in 307, 265, 266.
- `check_model.js` now checks all 16 cases (4 test pets and 12 demo pets) for probability, risk level and wait days. Largest difference 4.73e-7.
- Lychee's age in the app is now 24 months, as in the notebook's demo pets.
- Model card and Data page show download date, file version, data terms, random seed and model version from the weights file, cross-validation with its spread per part, and a comparison with a 0.50 threshold.
- Money: card fees come off first, then the ~70% example share of what is left goes to shelters (about US$ 324.81 of US$ 464.01 for 1,000 users in the notebook's example). Plan amounts, donations and texts follow this.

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
