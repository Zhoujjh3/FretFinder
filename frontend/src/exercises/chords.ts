import { KEY_NAMES } from './keys';

export type Quality =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'major 7'
  | 'dominant 7'
  | 'minor 7'
  | 'minor 7 flat 5';

export interface Chord {
  root: string;
  rootPitchClass: number;
  quality: Quality;
}

/** Semitones from the root to the root, 3rd, 5th, octave and, if there is one, the 7th. */
export const CHORD_SEMITONES: Record<Quality, number[]> = {
  major: [0, 4, 7, 12],
  minor: [0, 3, 7, 12],
  diminished: [0, 3, 6, 12],
  'major 7': [0, 4, 7, 12, 11],
  'dominant 7': [0, 4, 7, 12, 10],
  'minor 7': [0, 3, 7, 12, 10],
  'minor 7 flat 5': [0, 3, 6, 12, 10],
};

/** Index of each chord note in CHORD_SEMITONES. */
export const ROOT = 0;
export const THIRD = 1;
export const FIFTH = 2;
export const OCTAVE = 3;
export const SEVENTH = 4;

export const ROLE_NAMES = ['root', '3rd', '5th', 'octave', '7th'];
export const ROLE_LABELS = ['R', '3', '5', '8', '7'];
/** Letters up from the root, e.g. a 3rd above C is some kind of E. */
const ROLE_LETTER_STEPS = [0, 2, 4, 0, 6];

/** The usual name of each minor chord's root, indexed by pitch class. */
const MINOR_ROOT_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

const LETTERS = 'CDEFGAB';
const LETTER_PITCH_CLASSES = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_SCALE_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_KEY_QUALITIES: Quality[] = [
  'major',
  'minor',
  'minor',
  'major',
  'major',
  'minor',
  'diminished',
];
const MAJOR_KEY_SEVENTHS: Quality[] = [
  'major 7',
  'minor 7',
  'minor 7',
  'major 7',
  'dominant 7',
  'minor 7',
  'minor 7 flat 5',
];

function pitchClassOf(name: string): number {
  const natural = LETTER_PITCH_CLASSES[LETTERS.indexOf(name[0])];
  const sharps = name.split('#').length - name.slice(1).split('b').length;
  return (natural + sharps + 12) % 12;
}

/** Spells a note by counting letters, so the 3rd of Eb minor is Gb, not F#. */
function spellAbove(root: string, letterSteps: number, semitones: number): string {
  const letterIndex = (LETTERS.indexOf(root[0]) + letterSteps) % 7;
  const target = pitchClassOf(root) + semitones;
  const offset = ((target - LETTER_PITCH_CLASSES[letterIndex] + 18) % 12) - 6;
  return LETTERS[letterIndex] + (offset < 0 ? 'b' : '#').repeat(Math.abs(offset));
}

export function makeChord(rootPitchClass: number, quality: Quality): Chord {
  const names = CHORD_SEMITONES[quality][THIRD] === 4 ? KEY_NAMES : MINOR_ROOT_NAMES;
  return { root: names[rootPitchClass], rootPitchClass, quality };
}

/** The triad or 7th chord built on scale number 1 to 7 of a major key. */
export function chordInKey(key: number, number: number, withSeventh = false): Chord {
  const semitones = MAJOR_SCALE_SEMITONES[number - 1];
  return {
    root: spellAbove(KEY_NAMES[key], number - 1, semitones),
    rootPitchClass: (key + semitones) % 12,
    quality: (withSeventh ? MAJOR_KEY_SEVENTHS : MAJOR_KEY_QUALITIES)[number - 1],
  };
}

export function chordName({ root, quality }: Chord): string {
  return quality === 'dominant 7' ? `${root}7` : `${root} ${quality}`;
}

/** The name of one of a chord's notes, e.g. "Gb". */
export function chordNoteName(chord: Chord, role: number): string {
  return spellAbove(chord.root, ROLE_LETTER_STEPS[role], CHORD_SEMITONES[chord.quality][role] % 12);
}

/** A chord note's label with its flat, e.g. "b3" in a minor chord. */
export function intervalLabel(quality: Quality, role: number): string {
  const isFlat = CHORD_SEMITONES[quality][role] === [0, 3, 6, 12, 10][role] && role % 3 !== ROOT;
  return `${isFlat ? 'b' : ''}${ROLE_LABELS[role]}`;
}

/** Adds the everyday name to an unusual spelling, e.g. "Cb (same as B)". */
export function explainSpelling(name: string): string {
  const pitchClass = pitchClassOf(name);
  const everyday = [KEY_NAMES[pitchClass], MINOR_ROOT_NAMES[pitchClass], 'D#', 'A#'];
  return everyday.includes(name) ? name : `${name} (same as ${KEY_NAMES[pitchClass]})`;
}
