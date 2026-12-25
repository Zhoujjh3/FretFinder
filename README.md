# Bass Fret Finder

A flash-card game for learning the fretboard on a 4-string bass. Two modes:

- **Name the Fret** — a fret lights up, you type the note (sharp/flat frets need both spellings). There's also a variant that only quizzes the marked frets (3, 5, 7, 9, 12, 15).
- **Find the Note** — a note is named, you click every fret it shows up on.

15 rounds per game, no repeats. Live at https://frets.moostin.com.

The **Exercises** tab has guided practice, with the fretboard as the visual guide:

- **One Note, Every String** — play the same note on all four strings.
- **Call the Number** — "Key of G: play the 4". Practises the Nashville number system.
- **Hear It, Find It** — hear a root and a mystery note, then play the mystery note back.

Click the frets, or turn on "Use my bass" to answer through the mic.

The **backing track** bar at the bottom of every screen is a metronome with optional drum grooves. Set the BPM (the speed of each count) and the time signature. Grooves are written as text patterns in `frontend/src/audio/grooves.ts`. While the mic is on, the drums lose their low tones, so they aren't mistaken for bass notes.

## Running it locally

```
cd frontend
npm install
npm run dev
```

Everything's client-side (React + TypeScript + Vite) — no backend, no database. `backend/` is just an empty placeholder for now.

## How the notes work

Every fret's note is `(open string pitch class + fret number) % 12`, looked up in a 12-note chromatic table. The full 4×16 grid gets computed once from the four open-string pitches instead of being typed out by hand — see `frontend/src/data/fretboard.ts`.

## Maybe later

Mic input for Mode 2, where you play the note instead of clicking it. Doable client-side with the Web Audio API, no backend needed there either.
