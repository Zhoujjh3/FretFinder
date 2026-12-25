import { STRINGS } from '../data/fretboard';
import { chromaticEntryFor } from '../data/notes';
import type { Fretboard, FretCell } from '../types';

export type ExerciseId = 'every-string' | 'call-number' | 'hear-find';

export interface Exercise {
  id: ExerciseId;
  name: string;
  summary: string;
  howTo: string;
  /** What the note picker chooses */
  pickerLabel: string;
  micNote: string;
  source: { text: string; site: string; url: string };
}

export const EXERCISES: Exercise[] = [
  {
    id: 'every-string',
    name: 'One Note, Every String',
    summary: 'Find the same note on all four strings.',
    howTo:
      'Play the note once on each string, from the E string up to the G string, saying its name each time. Then hide the guide and do it from memory.',
    pickerLabel: 'Note',
    micNote:
      "The mic hears the pitch, not the string. When two strings share a pitch, it can't tell which one you used.",
    source: {
      text: "The first item in Damian Erskine's fretboard checklist for bass players.",
      site: 'No Treble',
      url: 'https://www.notreble.com/?p=46350',
    },
  },
  {
    id: 'call-number',
    name: 'Call the Number',
    summary: 'Key of G, play the 4.',
    howTo:
      'Each number is a step of the major scale, which is how the Nashville number system names chords. Play the note for each number, in any octave. The last three calls are always a 2-5-1.',
    pickerLabel: 'Key',
    micNote: 'Any octave counts, so you can answer anywhere on the neck.',
    source: {
      text: "Adapted from Mark J. Smith's chords by number lesson.",
      site: 'TalkingBass',
      url: 'https://www.talkingbass.net/chords-by-number/',
    },
  },
  {
    id: 'hear-find',
    name: 'Hear It, Find It',
    summary: 'Hear a note, then play it back.',
    howTo:
      "You'll hear the root, then a mystery note from the major scale. Find the second note. The guide shows the scale shape, but not the answer.",
    pickerLabel: 'Key',
    micNote: "The mic stops listening while a sound plays, so it doesn't hear the app.",
    source: {
      text: "Adapted from Adam Nitti's randomized interval practice, where you sing the note first.",
      site: 'Bass Musician Magazine',
      url: 'https://bassmusicianmagazine.com/2008/08/the-importance-of-ear-training-part-2-putting-it-into-practice/amp',
    },
  },
];

/** The usual name of each major key, indexed by pitch class. */
export const KEY_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Semitones above the root for major scale numbers 1 to 8. */
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11, 12];

/** The one-position major scale shape: strings up from the root, frets from the root. */
const SCALE_SHAPE = [
  [0, 0],
  [0, 2],
  [1, -1],
  [1, 0],
  [1, 2],
  [2, -1],
  [2, 1],
  [2, 2],
];

const A_ROW = STRINGS.indexOf('A');
const E_ROW = STRINGS.indexOf('E');
const RANDOM_CALLS = 5;
const MYSTERY_NOTES = 8;

export interface Step {
  /** Where the guide shows the note */
  cell: FretCell;
  /** Scale number, or null in One Note, Every String */
  number: number | null;
  /** Every exact pitch that counts as right */
  acceptedMidi: number[];
}

/** Cells for scale numbers 1 to 8, from the root's lowest spot that fits the shape. */
export function scaleCells(fretboard: Fretboard, key: number): FretCell[] {
  const roots = [fretboard[E_ROW], fretboard[A_ROW]].map((row) =>
    // The shape reaches one fret below the root, so an open string won't do.
    row.find((cell) => cell.fret > 0 && cell.pitchClass === key),
  );
  const root = roots
    .filter((cell) => cell !== undefined)
    .reduce((lowest, cell) => (cell.fret < lowest.fret ? cell : lowest));
  return SCALE_SHAPE.map(([strings, frets]) => fretboard[root.row - strings][root.fret + frets]);
}

/** Random picks from `choices`, never the same one twice in a row. */
function randomRun(choices: number[], length: number, nextAfterRun?: number): number[] {
  const run: number[] = [];
  while (run.length < length) {
    const isLast = run.length === length - 1;
    const options = choices.filter(
      (choice) => choice !== run.at(-1) && !(isLast && choice === nextAfterRun),
    );
    run.push(options[Math.floor(Math.random() * options.length)]);
  }
  return run;
}

export function buildSteps(id: ExerciseId, fretboard: Fretboard, pitchClass: number): Step[] {
  if (id === 'every-string') {
    return [...fretboard].reverse().map((row) => {
      const cells = row.filter((cell) => cell.pitchClass === pitchClass);
      return { cell: cells[0], number: null, acceptedMidi: cells.map((cell) => cell.midi) };
    });
  }

  const scale = scaleCells(fretboard, pitchClass);
  if (id === 'call-number') {
    const numbers = [...randomRun([1, 2, 3, 4, 5, 6, 7], RANDOM_CALLS, 2), 2, 5, 1];
    return numbers.map((number) => {
      const cell = scale[number - 1];
      const acceptedMidi = fretboard
        .flat()
        .filter((other) => other.pitchClass === cell.pitchClass)
        .map((other) => other.midi);
      return { cell, number, acceptedMidi };
    });
  }

  return randomRun([2, 3, 4, 5, 6, 7, 8], MYSTERY_NOTES).map((number) => {
    const cell = scale[number - 1];
    return { cell, number, acceptedMidi: [cell.midi] };
  });
}

/** The scale number (1 to 7) of a pitch in a major key, or null if it's outside it. */
export function numberInKey(midi: number, key: number): number | null {
  const index = MAJOR_SCALE.indexOf((midi - key + 120) % 12);
  return index === -1 ? null : index + 1;
}

/** Note name without an octave, e.g. "C" or "C#/Db" */
export function noteName(midi: number): string {
  return chromaticEntryFor(midi).display.replaceAll(' ', '');
}
