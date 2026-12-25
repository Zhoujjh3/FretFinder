import { STRINGS } from '../data/fretboard';
import type { Fretboard, FretCell } from '../types';

const E_ROW = STRINGS.indexOf('E');
const A_ROW = STRINGS.indexOf('A');

/** Frets one hand position can reach, counted from its lowest fret. */
const MAX_SPAN = 4;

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

export function cellsAt(fretboard: Fretboard, midi: number): FretCell[] {
  return fretboard.flat().filter((cell) => cell.midi === midi);
}

/** The closest fret to `from` that sounds `semitones` away, if there is one. */
export function nearbyCell(
  fretboard: Fretboard,
  from: FretCell,
  semitones: number,
): FretCell | undefined {
  const distance = (cell: FretCell) =>
    Math.abs(cell.fret - from.fret) + Math.abs(cell.row - from.row);
  return cellsAt(fretboard, from.midi + semitones).sort((a, b) => distance(a) - distance(b))[0];
}

/** The lowest root on the E or A string that is at least `minFret`. */
export function lowRoot(fretboard: Fretboard, pitchClass: number, minFret = 1): FretCell {
  return [fretboard[E_ROW], fretboard[A_ROW]]
    .map((row) => row.find((cell) => cell.fret >= minFret && cell.pitchClass === pitchClass))
    .filter((cell) => cell !== undefined)
    .reduce((lowest, cell) => (cell.fret < lowest.fret ? cell : lowest));
}

/** Cells for scale numbers 1 to 8, from the root's lowest spot that fits the shape. */
export function scaleCells(fretboard: Fretboard, key: number): FretCell[] {
  // The shape reaches one fret below the root, so an open string won't do.
  const root = lowRoot(fretboard, key);
  return SCALE_SHAPE.map(([strings, frets]) => fretboard[root.row - strings][root.fret + frets]);
}

function spread(values: number[]): number {
  return Math.max(...values) - Math.min(...values);
}

/** How awkward a shape is: wide stretches and string crossings cost more. */
function effort(cells: FretCell[]): number {
  return spread(cells.map((cell) => cell.fret)) + spread(cells.map((cell) => cell.row));
}

/** Every way to play these pitches in one hand position, rising from low strings to high. */
function shapesFor(fretboard: Fretboard, pitches: number[]): FretCell[][] {
  let shapes: FretCell[][] = [[]];
  for (const midi of pitches) {
    const cells = cellsAt(fretboard, midi);
    shapes = shapes.flatMap((shape) =>
      cells
        .filter((cell) => shape.length === 0 || cell.row <= shape.at(-1)!.row)
        .map((cell) => [...shape, cell]),
    );
  }
  return shapes.filter((shape) => spread(shape.map((cell) => cell.fret)) <= MAX_SPAN);
}

/**
 * The easiest shape for `options`, each a list of rising pitches. `near` is
 * where the hand is now. Returns null if nothing fits the fretboard.
 */
export function easiestShape(
  fretboard: Fretboard,
  options: number[][],
  near?: FretCell,
): FretCell[] | null {
  let best: FretCell[] | null = null;
  let bestCost = Infinity;
  for (const pitches of options) {
    for (const shape of shapesFor(fretboard, pitches)) {
      const [first] = shape;
      const travel = near ? Math.abs(first.fret - near.fret) + Math.abs(first.row - near.row) : 0;
      // On a tie, start on the lower string.
      const cost = effort(shape) + travel / 2 - first.row / 100;
      if (cost < bestCost) {
        best = shape;
        bestCost = cost;
      }
    }
  }
  return best;
}
