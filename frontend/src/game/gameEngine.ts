import { CHROMATIC } from '../data/notes';
import type { Fretboard, FretCell, Mode2RoundData } from '../types';

export const DEFAULT_ROUND_COUNT = 15;

/** Fisher-Yates shuffle - returns a new array, doesn't mutate the input. */
export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Mode 1 round order: every cell on the board is unique, and there are far
 * more cells (4 x 16 = 64, or 4 x 6 = 24 restricted to marker frets) than
 * rounds in a game, so a single shuffle of all eligible cells - truncated
 * to roundCount - is already a "seen list" that can never repeat within
 * one game. `fretFilter`, if given, restricts eligible cells to those
 * fret numbers (e.g. MARKED_FRETS for the "marker frets only" variant).
 */
export function buildMode1RoundQueue(
  fretboard: Fretboard,
  roundCount: number = DEFAULT_ROUND_COUNT,
  fretFilter?: number[],
): FretCell[] {
  const allCells = fretboard.flat();
  const eligibleCells = fretFilter
    ? allCells.filter((cell) => fretFilter.includes(cell.fret))
    : allCells;
  return shuffle(eligibleCells).slice(0, Math.min(roundCount, eligibleCells.length));
}

/**
 * Mode 2 round order: there are only 12 possible target notes (pitch
 * classes), fewer than a 15-20 round game. We shuffle the 12-note "bag",
 * and once it's exhausted, reshuffle a fresh bag and keep appending -
 * reshuffling again if the new bag would start with the same note the
 * previous bag just ended on, so no two consecutive rounds repeat.
 */
export function buildMode2PitchClassQueue(
  roundCount: number = DEFAULT_ROUND_COUNT,
): number[] {
  const allPitchClasses = CHROMATIC.map((entry) => entry.pitchClass);
  const queue: number[] = [];

  while (queue.length < roundCount) {
    let bag = shuffle(allPitchClasses);
    const previous = queue[queue.length - 1];
    if (previous !== undefined && bag[0] === previous) {
      bag = shuffle(allPitchClasses);
    }
    queue.push(...bag);
  }

  return queue.slice(0, roundCount);
}

export function buildMode2Round(fretboard: Fretboard, pitchClass: number): Mode2RoundData {
  const entry = CHROMATIC[pitchClass];
  const matchingCells = fretboard.flat().filter((cell) => cell.pitchClass === pitchClass);
  return {
    pitchClass,
    label: entry.display,
    matchingCells,
  };
}
