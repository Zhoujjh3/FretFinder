// The 12-semitone chromatic scale. Index = "pitch class" (0-11), using the
// common convention C = 0. Every note on the fretboard is just one of these
// 12 pitches, wrapped around as you move up in frets.
//
// Natural notes have a single name. Sharp/flat notes are enharmonic - two
// names for the exact same pitch - so both spellings live on the same entry.
export interface ChromaticEntry {
  pitchClass: number;
  isNatural: boolean;
  /** Set when isNatural is true, e.g. "C" */
  natural?: string;
  /** Set when isNatural is false, e.g. "C#" */
  sharp?: string;
  /** Set when isNatural is false, e.g. "Db" */
  flat?: string;
  /** Human-friendly label for prompts, e.g. "C" or "C# / Db" */
  display: string;
}

export const CHROMATIC: ChromaticEntry[] = [
  { pitchClass: 0, isNatural: true, natural: 'C', display: 'C' },
  { pitchClass: 1, isNatural: false, sharp: 'C#', flat: 'Db', display: 'C# / Db' },
  { pitchClass: 2, isNatural: true, natural: 'D', display: 'D' },
  { pitchClass: 3, isNatural: false, sharp: 'D#', flat: 'Eb', display: 'D# / Eb' },
  { pitchClass: 4, isNatural: true, natural: 'E', display: 'E' },
  { pitchClass: 5, isNatural: true, natural: 'F', display: 'F' },
  { pitchClass: 6, isNatural: false, sharp: 'F#', flat: 'Gb', display: 'F# / Gb' },
  { pitchClass: 7, isNatural: true, natural: 'G', display: 'G' },
  { pitchClass: 8, isNatural: false, sharp: 'G#', flat: 'Ab', display: 'G# / Ab' },
  { pitchClass: 9, isNatural: true, natural: 'A', display: 'A' },
  { pitchClass: 10, isNatural: false, sharp: 'A#', flat: 'Bb', display: 'A# / Bb' },
  { pitchClass: 11, isNatural: true, natural: 'B', display: 'B' },
];

const NATURAL_LETTER_TO_PITCH_CLASS: Record<string, number> = {
  C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11,
};

/**
 * Parses free-typed user input like "c", "C#", "Db", "d flat", "f sharp"
 * into a pitch class (0-11), or null if it can't be understood.
 */
export function parseNoteInput(raw: string): number | null {
  const text = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!text) return null;

  const letterMatch = text.match(/^([a-g])/);
  if (!letterMatch) return null;
  const letter = letterMatch[0].toUpperCase();
  let pitchClass = NATURAL_LETTER_TO_PITCH_CLASS[letter];
  if (pitchClass === undefined) return null;

  const rest = text.slice(1);
  const isSharp = rest === '#' || rest === 's' || rest === 'sharp';
  const isFlat = rest === 'b' || rest === 'flat';

  if (isSharp) pitchClass = (pitchClass + 1 + 12) % 12;
  else if (isFlat) pitchClass = (pitchClass - 1 + 12) % 12;
  else if (rest !== '') return null; // unrecognized suffix

  return pitchClass;
}

export function chromaticEntryFor(pitchClass: number): ChromaticEntry {
  return CHROMATIC[((pitchClass % 12) + 12) % 12];
}

/** Names a MIDI note number with its octave, e.g. 28 -> "E1", 34 -> "A#1 / Bb1" */
export function midiToLabel(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return chromaticEntryFor(midi)
    .display.split(' / ')
    .map((name) => `${name}${octave}`)
    .join(' / ');
}
