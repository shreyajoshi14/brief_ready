# BriefReady

Paste a vague project request and get a draft brief that only says what the client actually said.

BriefReady labels every point **Confirmed**, **Unclear** or **Missing**, quotes the client's own words, and produces an editable brief, a deliverables checklist and a short list of questions to send the client. Anything the request does not settle is written as "To be confirmed", never guessed.

## Try it
Open `index.html` in a browser (or the live link), then press **Try an example** or paste any project request and press **Review request**.

## What it does
1. **Paste** one request (email or chat text).
2. **Review**: the original wording is shown with highlights beside a list of findings. Click a highlight to jump to its finding. Filter by Confirmed / Unclear / Missing.
3. **Copy**: the draft brief, checklist and client questions are shown in styled panels (tabs) with a **Copy** button that copies plain text.

## How it works
`engine.js` is a rule-based pipeline (regular expressions and word lists), with no server and no network calls:

- **Detectors** find pages, features, deadlines and durations, budget, responsibilities, platform, design references, goal, audience, vague terms ("modern", "ASAP", "etc.") and hedges ("maybe like...").
- Each detection becomes a **finding**: `{label, text, quote, start, end, question, priority}`.
- A finding is **Confirmed** only if the client's exact words can be quoted. Vague or hedged wording is **Unclear**. A checklist of standard project decisions (page count, content owner, deadline, definition of done, revisions, hosting, support) creates a **Missing** finding for each decision the request never settles.
- The **brief and checklist are generated from Confirmed findings only**, so unconfirmed wording cannot appear as a fact. Questions are ordered by how much they block the work and capped at 8.

## Project structure
| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `style.css` | Layout, colours, light and dark themes |
| `engine.js` | Analysis engine and brief, checklist and question generators (works in browser and Node) |
| `app.js` | Interface: highlighting, filters, editing, copy, reset |
| `tests/engine.test.js` | 16 automated tests |

## Run the tests
Requires Node 18 or newer. No packages to install.
```
npm test
```
The tests include two invariants: every Confirmed or Unclear quote is a verbatim slice of the input at its stated position, and Missing items never carry a quote.

## Deploy (GitHub Pages)
Repository Settings, then Pages, then Deploy from branch `main` and folder `/ (root)`. The site is plain static files.

## Known limits
Rules miss unusual phrasing and do not understand meaning, so users should check each item against the original wording. Only English is supported. Briefs are not saved between sessions.

## Round 3 improvements
1. Client reply reconciliation: paste the client's answers and turn Unclear and Missing items into Confirmed, with quotes from the reply.
2. Optional language-model suggestions that must pass the same verbatim-quote check.
3. Saved briefs with version history and PDF/Word export.
