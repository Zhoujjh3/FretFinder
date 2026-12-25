# Bass Fret Finder

Games, guided exercises and a backing track for learning the fretboard on a 4-string bass. You can click the frets, or play your own bass and let the app listen through the mic.

Live at https://frets.moostin.com.

## Games

- **Name the Fret** — a fret lights up, you type the note (sharp/flat frets need both spellings). There's also a variant that only quizzes the marked frets (3, 5, 7, 9, 12, 15).
- **Find the Note** — a note is named, you click every fret it shows up on, or play it on your bass in every octave.

15 rounds per game, no repeats.

## Exercises

The Exercises tab has 20 guided drills. The fretboard shows where to play next, and you can hide the guide to work it out yourself. "Walk me through it" plays the whole exercise while the fretboard follows along. Most run in any key.

- **Know the neck**
  - One Note, Every String: play the same note on all four strings.
  - One Triad, Whole Neck: find every root, 3rd and 5th, one hand position at a time.
- **Train your ear**
  - Hear It, Find It: hear a root and a mystery note, then play the mystery note back.
  - Major or Minor?: hear a triad, then play it back.
- **Work with numbers** (the Nashville number system)
  - Call the Number: "Key of G: play the 4".
  - Climb the Key: play the triad on each step of the major scale.
  - Change Chords, Stay Put: follow 1-4-5-1 or 1-6-2-5-1 without moving your hand along the neck.
  - 6-2-5-1 in Every Key: play the roots, then the full triads.
- **Drill triads**
  - Walk the Triad: root, 3rd, 5th, octave and back, in major and minor.
  - Change One Note: go from major to minor to diminished, and back.
  - Three Ways From One Root: start with your index, middle or little finger.
  - Start on Any Note: play inversions, from the root, 3rd or 5th.
  - Top-Down Triads: play each triad in the key from its octave down.
  - Around the Cycle: play the same type of triad from all twelve roots, in 4ths.
  - Name That Chord Note: "Eb minor: play the 3rd".
- **7th chords and bass lines**
  - Walk the 7th Chord: four types of 7th chord from one root.
  - 7th Chords in the Key: play the 7th chord on each step of the major scale.
  - Approach Every Chord Note: lead into each note from just below, just above or both.
  - Lead Into the Root: follow 1-6-2-5-1, starting each chord one fret away from its root.
  - Walk Through the Changes: a four-notes-a-bar walking line over 2-5-1 or 1-6-2-5.

Exercises based on someone else's lesson link to it on the page. The definitions are in `frontend/src/exercises/`.

## Playing your bass

Turn on "Use my bass" in Find the Note or any exercise. The mic hears one note at a time, so pluck each note and let it ring. It can tell the exact pitch, but not which string or finger you used. Audio is only analysed in the browser. It's never recorded or sent anywhere.

`?mic-check` on the end of the address opens a page for testing the mic.

## Backing track

The bar at the bottom of every screen is a metronome with optional drum grooves. Set the BPM (the speed of each count) and the time signature. Grooves are written as text patterns in `frontend/src/audio/grooves.ts`. While the mic is on, the drums lose their low tones, so they aren't mistaken for bass notes.

## Running it locally

```
cd frontend
npm install
npm run dev
```

Everything's client-side (React + TypeScript + Vite) — no backend, no database. `backend/` is just an empty placeholder for now.

## How the notes work

Every fret's note is `(open string pitch class + fret number) % 12`, looked up in a 12-note chromatic table. The full 4×16 grid gets computed once from the four open-string pitches instead of being typed out by hand — see `frontend/src/data/fretboard.ts`.
