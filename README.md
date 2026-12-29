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
- Each visitor's unlocked level is saved in their own browser. Nothing is sent anywhere.
- All questions are free and open. There are no access codes.
