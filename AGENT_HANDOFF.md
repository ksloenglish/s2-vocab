# Agent Hand-off: S2 Vocab Revision

This note gives a new agent enough context to resume work safely. It is deliberately concise; the current source code is authoritative, and the companion **`kslo-vocab-exercise`** skill contains the fuller maintenance guidance.

## Current status

- **Repository:** [`ksloenglish/s2-vocab`](https://github.com/ksloenglish/s2-vocab)
- **Published site:** <https://ksloenglish.github.io/s2-vocab/>
- **Branch:** `main`
- **Handoff point:** all previously requested work had been committed and pushed before this note was added. There is **no known unfinished feature request**.
- **Technology:** static vanilla HTML, CSS and JavaScript; no build process, package manager or external JavaScript library.
- **Teaching defaults:** British English; Chinese definitions are selected by default; K S Lo English / S2 Vocab Revision branding.

## First steps for a new agent

1. Clone the repository and run `git pull --ff-only origin main` before editing.
2. Read this hand-off, inspect the current source, then use the `kslo-vocab-exercise` skill if it is available in the environment.
3. Start a local HTTP server for testing, for example:
   ```bash
   python3 -m http.server 8765
   ```
   Do **not** test with `file:///...`; separate JavaScript files may be blocked by browser security rules.
4. Before committing, test the changed behaviour on desktop and a genuinely narrow mobile viewport where relevant.
5. Keep commits on `main`, bump the HKT version/cache-buster in `index.html`, then push. GitHub Pages deploys automatically.

## File map

| File | Responsibility |
|---|---|
| `index.html` | HTML shell, screen structure, script/style references, footer version stamp |
| `style.css` | All visual design and responsive rules |
| `data.js` | `UNITS` vocabulary data and `TERM_UNITS` registration |
| `engine.js` | Question creation, distractors, matching allocation, anagrams and helper functions |
| `ui.js` | DOM rendering, answer handlers, feedback, score/results and flashcards |

The topbar’s rounded-square logo uses `assets/kslo-english-logo.png`. Preserve the image element and its `object-fit: contain` styling inside `.brand-logo`; do not replace it with the former text-only KSLO mark. Centre it with proportional padding, not edge-to-edge: the mobile container is `3rem` square, radius `0.62rem`, padding `0.48rem`. Its background follows the theme (Street Pop lime), not a fixed white plate. The original mark is white on transparency; the light theme uses CSS `brightness(0)` for legible dark ink without changing the image.

### Street Pop display safeguards

- Keep cream surfaces, lime selections, cobalt actions, dark outlines and bold self-hosted fonts; keep question surfaces quiet. Font files and their OFL licences live under `assets/fonts/`; no external JS or build step is needed.
- Keep the large desktop hero wordmark as **S2**, with **VOCAB** on a separate, smaller but full-width line closely spaced directly beneath it. Preserve **Set your challenge!** as the separate `#title-greeting` message below the wordmark (and the compact mobile message); do not replace it with S2 VOCAB or restore random greetings. Distinguish the wordmark from the message for future headline changes. The explosion sticker uses a single centred inner label with generous padding (`24px 22px`) so its words never touch the polygon edges. Keep only copyright and the release version in the footer; do not restore its removed slogan.
- For design-only work, leave `data.js` and `engine.js` unchanged unless a separate functional change is authorised. Retain existing IDs, handlers, defaults and answer-state classes.
- Current unit selection is direct multi-selection, with **no All Units button**. First Term is Units 1/2/3; Second Term is Units 4/5/8. Unit 6 data remains archived outside `TERM_UNITS`.
- Keep `--hint` dark amber on light surfaces. Original engine hint markup retains its gold inline colour; CSS recolours it so answer-replacement matching stays intact. Do not rewrite the engine hint strings for a palette change.
- Render all question blanks as uniform continuous solid lines, never dotted/dashed lines or repeated underscore glyphs; line length must not encode the answer's letter count. Keep first letters attached to their lines, supplied prefixes, split-blank numbers and source wording. Use `solidBlankHTML()` in UI rendering and on stored hints before inline answer replacement; do not mutate engine hints or answer checking. Test single fills, split fills and sentence MCQs plus correct/wrong/empty and mixed split-answer reveals at narrow mobile and desktop sizes.
- Measure the sticky header into `--topbar-height` so the revision toolbar never overlaps it. Recalculate flashcard content height after width/font/content changes, clear stale inline minima first, and ignore height-only resize-observer callbacks to prevent loops. Preserve the actual `rotateY(180deg)` hierarchy.
- Retain accessible selection/answer states and keyboard activation for matching and anagrams. Keep skip links aimed at the active screen and expose only the current flashcard face to assistive technology. Honour reduced motion in both animations and explicit JavaScript scrolling.
- Test over HTTP at 320px as well as phone, tablet, desktop and short landscape sizes. Check long definitions, full single-line anagram answer/reveal rows, stable rack positions (compare document coordinates, not viewport coordinates after auto-scroll), flashcard resizing, and sticky offsets. Keyboard-focus tests must use keyboard modality, not pointer-driven programmatic focus.

## Functional baseline to preserve

### Question types

The exercise supports:

- **1A:** definition → word/phrase multiple choice
- **1B:** sentence → word/phrase multiple choice
- **1C:** word/phrase → definition multiple choice
- **fill:** first-letter guided fill-in-the-blank
- **fill2:** two-part fill-in for a genuine split blank
- **match:** five words/phrases matched to five definitions
- **anagram:** word-only letter-tile spelling task

Part-of-speech labels use italic parentheticals without a full stop: `(n)`, `(v)`, `(adj)`, `(adv)` and `(phr)`. Definition prompts and anagram prompts show the definition plus this label. A 1C prompt shows the item plus its label.

### Anagrams

- Only single words can be anagrams; phrases cannot.
- The **answer field is above** the tile rack.
- Tapping a rack tile creates a matching answer tile but leaves a visible, non-interactive placeholder in that rack position; the remaining rack tiles and the rack itself must not shift. Tapping the answer tile restores its original rack tile.
- The rack may wrap to two rows on a narrow mobile screen; the answer display must stay on one line with responsive tile sizing.
- Submit is disabled until every tile has been placed, preventing accidental submission while selecting letters.
- Correct answers show green tiles. Wrong answers show the attempted red tiles and a second green tile row containing the correct answer.
- There is no separate Give Up button. Submitting with an empty answer field gives up and reveals amber animated tiles.
- Do not repeat the definition in anagram feedback; it is already visible above the tiles.

### Item distribution and matching

- Vocabulary should not repeat while unused items remain.
- Matching uses a **two-pool, no-mixing policy**: form batches entirely from unused items first; only after unused items are exhausted may a batch be built from already-used items. Never create a matching batch that mixes the two pools.
- Deduplicate recycled matching pools so duplicate matching buttons cannot prevent completion.
- Anagram allocation uses a word-only quota. Do not allow phrase items to consume an anagram slot and silently fall back to another question type.
- Results counts show distinct words and phrases practised, including items encountered on wrong attempts or give-up submissions.

### Data rules

- Each item needs accurate `item`, `pos`, `defEn`, `defZh`, `sentence` and `sentenceForm` data.
- Use British spelling and accurate, Oxford-style definitions; `sth`, `sb`, `sb's` and `be` are expected placeholders.
- `sentenceForm` records the form appearing in the sentence. A genuinely split phrase uses ` / ` and the sentence must contain two `{BLANK}` tokens.
- Preserve the textbook sentence. When source context separates two parts of a target phrase, use a source-faithful `fill2` mapping (e.g. `have / control over` around “very little”); never rewrite, shorten, add to, or change the tense of the sentence merely to force a single blank or base-form answer.
- In a normal `fill` question for a `be`-led phrase, show the form of **be** in the prompt — including `be`, `am`, `is`, `are`, `was`, `were`, `been` and `being` — and require students to type only the remaining words. Do not accept the full phrase with that supplied be-form typed again.
- `cefrLevel` is optional and is for confirmed **word** matches only; do not infer a level or add it to phrases.
- `isVerbLed: false` is an optional **phrase-only** field for fixed expressions, noun phrases, connectors and participial phrases that must never be conjugated as 1B distractors. Use it only when the phrase is genuinely not verb-led; existing automatic guards still cover article-, preposition-, modal- and `be`-led phrases.
- Register a new unit in both `UNITS` and `TERM_UNITS`.

### Important safeguards

- Preserve the part-of-speech guard in distractor generation: nouns, adjectives, adverbs, article-led phrases, preposition-led phrases, `be`-led phrases and modal-led forms must not be inappropriately conjugated. This prevents errors such as `woulded rather`.
- Preserve the explicit `isVerbLed: false` safeguard. It prevents fixed phrases such as `no matter` and `special offer` from being malformed as tense-matched 1B distractors.
- Preserve `italicise()` behaviour for `sth`, `sb`, `sb's` and `be`, including after `/`.
- Preserve the mobile tap guard (`-webkit-tap-highlight-color: transparent`) and hover-media-query rules for option buttons.
- Chinese must remain the default definition language on the title screen.
- The current CSS contains deliberate anagram sizing and overflow rules; check narrow screens after touching them.

## Deployment checklist

For **every commit that changes the served app**, update the version in Hong Kong time. The command must replace the footer stamp and every CSS/JS cache-busting query string:

```bash
OLD=$(grep -o 'v[0-9][0-9]*-[0-9]*' index.html | head -1)
NEW="v$(TZ='Asia/Hong_Kong' date +%y%m%d-%H%M%S)"
sed -i "s/$OLD/$NEW/g" index.html
echo "Version bumped to $NEW (HKT)"
```

Then check at least:

- `git diff --check` reports no whitespace errors.
- The version appears consistently in the footer and all asset URLs.
- The app loads through the local HTTP server.
- The specific changed behaviour works on the applicable screen size.
- Question feedback, results and mobile layout have not regressed.

## Handoff convention

When work is complete, commit code, documentation and the HKT version bump together, push `main`, and update this document only if the baseline behaviour or resumption procedure materially changes. Avoid recording secrets, access tokens or personal student data here.
