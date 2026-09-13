import { chromaticEntryFor } from './notes';
import type { Fretboard, StringName } from '../types';

// Top-to-bottom order matches both reference images (G, D, A, E).
export const STRINGS: StringName[] = ['G', 'D', 'A', 'E'];

// Standard 4-string bass tuning, expressed as each open string's pitch class
// (0 = C). This is the only tuning-specific input the whole model needs -
// everything else (all 4 x 16 note names) is derived from it.
const OPEN_STRING_PITCH_CLASS: Record<StringName, number> = {
  G: 7,
  D: 2,
  A: 9,
  E: 4,
};

export const DEFAULT_FRET_COUNT = 15;

/**
 * Builds the full string x fret grid of notes. Frets run 0 (open string)
 * through fretCount inclusive. Every cell is computed as
 * (openStringPitchClass + fret) % 12 looked up in the chromatic table, so
 * the array is always internally consistent - no hand-typed note names.
 */
export function buildFretboard(fretCount: number = DEFAULT_FRET_COUNT): Fretboard {
  return STRINGS.map((string, row) => {
    const openPitchClass = OPEN_STRING_PITCH_CLASS[string];
    const cells = [];
    for (let fret = 0; fret <= fretCount; fret++) {
      const pitchClass = (openPitchClass + fret) % 12;
      const entry = chromaticEntryFor(pitchClass);
      cells.push({
        row,
        col: fret,
        string,
        fret,
        pitchClass,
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
