# Where the images come from

AutMatch uses 24 images made by AI: 16 pets and 8 logos (an avatar and a full logo for each of the 4 shelters). Every pet and every shelter is fictional. No photo of a real pet and no logo of a real shelter was used. The images are not training data, and the model does not read them.

In the app, every pet photo carries an "AI" mark. Tap it to read "AI-generated image". Screen readers read the same text.

| File | Who | What it shows | Tool | Made | Prompt |
| --- | --- | --- | --- | --- | --- |
| `photos/pet-01.jpg` | Bramble | dog, tan & white | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-02.jpg` | Saffron | dog, brown | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-03.jpg` | Kopi | dog, black & tan | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-04.jpg` | Mochi | cat, grey tabby | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-05.jpg` | Taro | cat, black | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-06.jpg` | Nutmeg | cat, calico | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-07.jpg` | Biscuit | dog, golden | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-08.jpg` | Pebble | dog, white & cream | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-09.jpg` | Sunny | dog, golden | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-10.jpg` | Lychee | cat, ginger & white | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-11.jpg` | Milo | cat, cream | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-12.jpg` | Clover | cat, tuxedo black & white | Google Nano Banana | Dec 2026 | Not recorded |
| `photos/pet-13.jpg` | Kiki (already adopted) | dog, caramel with dark brown ears | Google Nano Banana | 19 Dec 2026 | A, below |
| `photos/pet-14.jpg` | Bao (already adopted) | cat, medium grey | Google Nano Banana | 19 Dec 2026 | B, below |
| `photos/pet-15.jpg` | Rocky (already adopted) | senior beagle mix, caramel, grey muzzle | Google Nano Banana | 19 Dec 2026 | C, below |
| `photos/pet-16.jpg` | Luna (already adopted) | husky mix, greyish white, grey ears | Google Nano Banana | 19 Dec 2026 | D, below |
| `photos/shelters/harbour-paws.jpg` | Harbour Paws Shelter, avatar | cat and dog in a small boat, blue | Muse | 19 Dec 2026 | Not recorded |
| Not in the app | Harbour Paws Shelter, full logo with the name | same drawing, with the name | Muse | 19 Dec 2026 | Not recorded |
| `photos/shelters/little-whiskers.jpg` | Little Whiskers Home, avatar | cat and dog inside the outline of a house, mustard | Muse | 19 Dec 2026 | Not recorded |
| Not in the app | Little Whiskers Home, full logo with the name | same drawing, with the name | Muse | 19 Dec 2026 | Not recorded |
| `photos/shelters/sunny-tails.jpg` | Sunny Tails Rescue, avatar | big sun with a paw print, coral | Muse | 19 Dec 2026 | E, below |
| Not in the app | Sunny Tails Rescue, full logo with the name | same drawing, with the name | Muse | 19 Dec 2026 | F, below |
| `photos/shelters/kampung-cats.jpg` | Kampung Cats Rescue, avatar | stilt house with a cat, green | Muse | 19 Dec 2026 | G, below |
| Not in the app | Kampung Cats Rescue, full logo with the name | same drawing, with the name | Muse | 19 Dec 2026 | H, below |

"Not recorded" means that the exact prompt was not kept, so it is not repeated here from memory. The pets are JPEG files of 360 x 480 px on a very light background (#F8FAFC). The avatars in the app are 144 x 144 px copies of the 256 px originals. The Muse images used the style of the Little Whiskers drawing (soft watercolour) as a reference.

The AutMatch logo, the icon and the link preview (`brand/`) are the project's own artwork and are not in this list.

## Prompts

**A.** Clean vertical 3:4 studio portrait photograph of a fictional 3-year-old female medium-sized mixed-breed rescue dog sitting neatly and facing the camera with a cheerful, warm expression, short warm caramel coat (#c98a4b) with dark brown ears, soft even studio lighting, seamless light off-white background (#F8FAFC), subtle natural shadow beneath paws, realistic shelter adoption photography, no collar, no props, no text, no watermark.

**B.** Clean vertical 3:4 studio portrait photograph of a fictional 2.5-year-old male domestic short-hair cat sitting calmly and looking gently toward the camera, smooth solid medium-grey coat (#9aa0a6), soft even studio lighting, seamless light off-white background (#F8FAFC), subtle natural shadow beneath paws, realistic shelter adoption photography, no collar, no props, no text, no watermark.

**C.** Clean vertical 3:4 studio portrait photograph of a fictional 10-year-old senior male beagle-mix dog sitting peacefully and looking calmly at the camera, warm caramel coat (#c68642) with dark brown floppy ears and a gently graying senior muzzle, soft even studio lighting, seamless light off-white background (#F8FAFC), subtle natural shadow beneath paws, realistic shelter adoption photography, no collar, no props, no text, no watermark.

**D.** Clean vertical 3:4 studio portrait photograph of a fictional 1-year-8-month-old female large husky-mix dog sitting upright and facing the camera with a bright, lively, happy expression, soft grayish-white fluffy coat with upright grey ears, soft even studio lighting, seamless light off-white background (#F8FAFC), subtle natural shadow beneath paws, realistic shelter adoption photography, no collar, no props, no text, no watermark.

**E.** Use the first image only as style reference (soft watercolor, warm friendly animal-shelter logo illustration). Create a very simple square 1:1 avatar emblem for a fictional animal shelter, NO text, NO letters, NO words anywhere. Motif only: one big round sun with short simple rays, and one large paw print centered in front of the sun. No animals, no dog, no cat, no backs of animals, no leaves, no house. Solid flat coral-orange background filling the whole square, sun in warm yellow, paw in deep teal or cream with strong contrast. Big bold simple shapes, centered with generous margin so it stays readable cropped in a circle at 48 pixels. Watercolor texture, clean edges, no frame, no circle outline, no border.

**F.** Use the first image only as style reference (soft watercolor, warm friendly animal-shelter logo, hand-lettered script name below the drawing). Create a square 1:1 complete logo for a fictional animal shelter named exactly "Sunny Tails Rescue" — spell the name exactly like that, letter by letter, in friendly coral-orange and teal script below the drawing. Drawing motif, simple: one big round sun with short simple rays and one large paw print centered in front of the sun. No animals, no dog, no cat, no backs of animals, no dense leaves. NO slogan, NO tagline, NO extra words besides the shelter name. Clean off-white background, logo centered with generous margin so it fits a circular crop, watercolor texture, no frame, no circle outline, no border.

**G.** Use the first image only as style reference (soft watercolor, warm friendly animal-shelter logo illustration). Create a very simple square 1:1 avatar emblem for a fictional animal shelter, NO text, NO letters, NO words anywhere. Motif only: one small simple wooden kampung house on short stilts with a green pitched roof, and ONE cute cat sitting in front of it. Minimal foliage: at most two or three small leaves, no dense jungle, no palm fronds filling the scene. Solid flat soft green background filling the whole square. Big bold simple shapes, centered with generous margin so it stays readable cropped in a circle at 48 pixels. Watercolor texture, clean edges, no frame, no circle outline, no border.

**H.** Use the first image only as style reference (soft watercolor, warm friendly animal-shelter logo, hand-lettered script name below the drawing). Create a square 1:1 complete logo for a fictional animal shelter named exactly "Kampung Cats Rescue" — spell the name exactly like that, letter by letter, in friendly green script below the drawing. Drawing motif, simple: one small wooden kampung house on short stilts with a green pitched roof, and ONE cute cat sitting in front of it. Minimal foliage: at most two or three small leaves, no dense jungle, no palm fronds filling the scene. NO slogan, NO tagline, NO extra words besides the shelter name. Clean off-white background, logo centered with generous margin so it fits a circular crop, watercolor texture, no frame, no circle outline, no border.
