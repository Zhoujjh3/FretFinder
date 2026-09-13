import { parseNoteInput } from '../data/notes';
import type { FretCell } from '../types';

export interface Mode1CheckResult {
  correct: boolean;
  /** Only relevant for sharp/flat cells */
  sharpCorrect?: boolean;
  flatCorrect?: boolean;
}

/**
 * Checks a Mode 1 answer against a target cell.
 * - Natural fret: `naturalInput` must name that same pitch class.
 * - Sharp/flat fret: both `sharpInput` and `flatInput` must each resolve to
 *   the cell's pitch class (so e.g. typing "Db" into the sharp box doesn't
 *   count - the point is knowing both spellings by name).
 */
export function checkMode1Answer(
  cell: FretCell,
  inputs: { naturalInput?: string; sharpInput?: string; flatInput?: string },
): Mode1CheckResult {
  if (cell.isNatural) {
    const parsed = parseNoteInput(inputs.naturalInput ?? '');
    return { correct: parsed === cell.pitchClass };
  }

  const sharpParsed = parseNoteInput(inputs.sharpInput ?? '');
  const flatParsed = parseNoteInput(inputs.flatInput ?? '');
  const sharpCorrect = sharpParsed === cell.pitchClass;
  const flatCorrect = flatParsed === cell.pitchClass;

  return { correct: sharpCorrect && flatCorrect, sharpCorrect, flatCorrect };
}
