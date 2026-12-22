import { chromaticEntryFor } from './notes';
import type { Fretboard, StringName } from '../types';

// Top-to-bottom order matches both reference images (G, D, A, E).
export const STRINGS: StringName[] = ['G', 'D', 'A', 'E'];

// Standard 4-string bass tuning, expressed as each open string's MIDI note
// number (G2, D2, A1, E1). This is the only tuning-specific input the whole
// model needs - everything else (all 4 x 16 note names) is derived from it.
const OPEN_STRING_MIDI: Record<StringName, number> = {
  G: 43,
  D: 38,
  A: 33,
  E: 28,
};

export const DEFAULT_FRET_COUNT = 15;

// The frets that carry position-marker inlays on a real bass neck.
export const SINGLE_INLAY_FRETS = [3, 5, 7, 9, 15];
export const DOUBLE_INLAY_FRETS = [12];
export const MARKED_FRETS = [...SINGLE_INLAY_FRETS, ...DOUBLE_INLAY_FRETS].sort((a, b) => a - b);

/**
 * Builds the full string x fret grid of notes. Frets run 0 (open string)
 * through fretCount inclusive. Every cell is computed as
 * (openStringMidi + fret) % 12 looked up in the chromatic table, so
 * the array is always internally consistent - no hand-typed note names.
 */
export function buildFretboard(fretCount: number = DEFAULT_FRET_COUNT): Fretboard {
  return STRINGS.map((string, row) => {
    const openMidi = OPEN_STRING_MIDI[string];
    const cells = [];
    for (let fret = 0; fret <= fretCount; fret++) {
      const midi = openMidi + fret;
      const pitchClass = midi % 12;
      const entry = chromaticEntryFor(pitchClass);
      cells.push({
        row,
        col: fret,
        string,
        fret,
        pitchClass,
        midi,
        isNatural: entry.isNatural,
        natural: entry.natural,
        sharp: entry.sharp,
        flat: entry.flat,
        display: entry.display,
      });
    }
    return cells;
  });
}
