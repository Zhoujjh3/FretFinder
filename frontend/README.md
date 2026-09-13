# Bass Fret Finder

A flash-card style game for learning where notes live on a 4-string bass fretboard.

## Running locally

```bash
npm install
npm run dev
```

Then open the printed `http://localhost:5173` URL. No backend or network access is required — everything runs in the browser.

## How it works

- **Data model** (`src/data/notes.ts`, `src/data/fretboard.ts`): the 12-note chromatic scale
  is a fixed table (pitch classes 0–11, C=0). Each open string's pitch class is looked up once,
  and every fret's note is computed as `(openStringPitchClass + fret) % 12`, then resolved back
  into a note name via the chromatic table. The resulting 4×16 grid (`Fretboard`) is the single
  source of truth used everywhere else.
- **Game engine** (`src/game/gameEngine.ts`): builds the randomized, non-repeating round order
  for each mode. Mode 1 shuffles all 64 board cells and takes the first N. Mode 2 shuffles the
  12 possible notes as a "bag", reshuffling once exhausted (guarding against an immediate repeat)
  so a 15–20 round game never runs out of unique prompts.
- **Modes** (`src/components/Mode1Round.tsx`, `Mode2Round.tsx`):
  - *Name the Fret*: a green marker highlights a fret; natural notes take one text answer,
    sharp/flat frets require both the sharp and flat spelling to be typed correctly.
  - *Find the Note*: a note is named; click every fret on the board where it occurs. Correct
    clicks turn green, wrong clicks flash red briefly.

## Future ideas

- **Mic input for Mode 2**: instead of clicking, let the user play the target note on their bass
  and detect pitch from the microphone. This is achievable entirely client-side via the Web Audio
  API (`getUserMedia` → `AnalyserNode` → an autocorrelation/YIN pitch-detection pass) — no backend
  needed. Would need a permission prompt, a tolerance window around the target pitch class, and a
  fallback to the click-based flow for users without a mic.
- A configurable round count / fret-count selector on the menu screen.
- Persisting scores (would be the first real reason to add a backend or `localStorage`).
