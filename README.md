# CPHQ Exam Preparation

Free, static practice site for the CPHQ exam: 125 original questions across the 7 NAHQ content-outline domains, study mode with explanations, a timed mock exam, and a progress page. No server, no sign-up; everything is saved in the visitor's own browser.

## Files
- `index.html` – page and styles
- `app.js` – study, exam and progress logic
- `questions.js` – the question bank (`QB.push({...})`; d = domain code, q = question, o = options, a = correct index, e = explanation, w = why each option is wrong, tip = optional memory tip)

## Publish on GitHub Pages (free)
1. Create a public repo, e.g. `cphq-prep`, and upload these files to the root.
2. Settings → Pages → Source: Deploy from a branch → `main` / root → Save.
3. Site appears at `https://<your-user>.github.io/cphq-prep/`.

Questions are original practice items, not taken from the real exam. Not affiliated with NAHQ.

## Free / locked questions
- Questions 1–25 are open. Each further set of 25 (26–50, 51–75, 76–100, 101–125) needs its own access code, which students get from Dr. Farooq.
- Settings are at the top of `app.js`: `FREE`, `BLOCK`, `CONTACT`, `CONTACT_URL` (e.g. your LinkedIn link) and `CODES`.
- Codes are stored as fingerprints, not plain text. To change one: open the site, press F12 → Console, type `cphqHash("NEWCODE")`, and paste the 8-character result into `CODES` in the right position.
- Each visitor's unlocked level is saved in their own browser. Nothing is sent anywhere.
