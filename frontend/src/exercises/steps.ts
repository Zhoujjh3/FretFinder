import type { Fretboard, FretCell } from '../types';
import {
  chordInKey,
  chordName,
  chordNoteName,
  explainSpelling,
  FIFTH,
  makeChord,
  OCTAVE,
  ROLE_LABELS,
  ROLE_NAMES,
  ROOT,
  THIRD,
  TRIAD_SEMITONES,
} from './chords';
import type { Chord, Quality } from './chords';
import { noteName } from './exercises';
import type { ExerciseId } from './exercises';
import { KEY_NAMES } from './keys';
import { easiestShape, lowRoot, scaleCells } from './voicings';

export interface GuideNote {
  cell: FretCell;
  label?: string;
  /** The key or chord root, drawn so it stands out */
  isHome?: boolean;
}

/** One note to play. */
export interface Step {
  /** Where the guide shows the note */
  cell: FretCell;
  /** Marker text while the note is still to be played */
  label?: string;
  /** Marker text once it has been found */
  foundLabel: string;
  prompt: string;
  rightText: string;
  /** Extra help after a wrong note */
  hintFor: (midi: number) => string;
  /** Every exact pitch that counts as right */
  acceptedMidi: number[];
  /** A click must also be on the right string */
  needsString?: boolean;
  /** Steps with the same number share the fretboard, e.g. the notes of one chord. */
  group: number;
  /**
   * A fixed map of possible notes. Without one, the guide shows the group's
   * own notes and points to the next.
   */
  map?: GuideNote[];
  /** Pitches the app plays before this step can be answered */
  sound?: number[];
}

const RANDOM_CALLS = 5;
const MYSTERY_NOTES = 8;
const CHORD_NOTE_CALLS = 10;
const HAND_POSITION_FRETS = 4;
/** The highest root that still leaves room for its octave. */
const HIGHEST_ROOT_WITH_OCTAVE = 46;
/** The highest root that still leaves room for its 5th. */
const HIGHEST_ROOT = 51;

const UP = [ROOT, THIRD, FIFTH];
const DOWN = [FIFTH, THIRD, ROOT];
const UP_AND_DOWN = [ROOT, THIRD, FIFTH, THIRD, ROOT];
const TOP_DOWN = [OCTAVE, FIFTH, THIRD, FIFTH];

/** Semitones above the root for major scale numbers 1 to 8. */
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11, 12];

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** Random picks from `choices`, never the same one twice in a row. */
function randomRun(choices: number[], length: number, nextAfterRun?: number): number[] {
  const run: number[] = [];
  while (run.length < length) {
    const isLast = run.length === length - 1;
    run.push(
      randomItem(
        choices.filter((choice) => choice !== run.at(-1) && !(isLast && choice === nextAfterRun)),
      ),
    );
  }
  return run;
}

function higherOrLower(target: number) {
  return (midi: number) => (midi < target ? 'Go higher.' : 'Go lower.');
}

/** The exact pitches on the fretboard that share a note name. */
function allOctaves(fretboard: Fretboard, pitchClass: number): number[] {
  return fretboard
    .flat()
    .filter((cell) => cell.pitchClass === pitchClass)
    .map((cell) => cell.midi);
}

interface ChordNote {
  chord: Chord;
  role: number;
  cell: FretCell;
}

/** A step for one note of a chord. `prefix` goes before the chord name, e.g. "2 chord, ". */
function chordStep({ chord, role, cell }: ChordNote, group: number, prefix = ''): Step {
  const name = chordNoteName(chord, role);
  return {
    cell,
    label: ROLE_LABELS[role],
    foundLabel: name,
    prompt: `${prefix}${chordName(chord)}: play the ${ROLE_NAMES[role]}`,
    rightText: `Yes, ${explainSpelling(name)} is the ${ROLE_NAMES[role]} of ${chordName(chord)}.`,
    hintFor: (midi) => {
      const semitones = (midi - chord.rootPitchClass + 120) % 12;
      const other = TRIAD_SEMITONES[chord.quality].indexOf(semitones);
      return other === -1 ? higherOrLower(cell.midi)(midi) : `That's the ${ROLE_NAMES[other]}.`;
    },
    acceptedMidi: [cell.midi],
    group,
  };
}

/** Steps for one chord, playing `roles` in order from a shape listed root, 3rd, 5th, octave. */
function chordSteps(
  chord: Chord,
  shape: FretCell[],
  roles: number[],
  group: number,
  prefix?: string,
): Step[] {
  return roles.map((role) => chordStep({ chord, role, cell: shape[role] }, group, prefix));
}

function pitchesFrom(root: number, quality: Quality, withOctave = false): number[] {
  const pitches = TRIAD_SEMITONES[quality].map((semitones) => root + semitones);
  return withOctave ? pitches : pitches.slice(ROOT, OCTAVE);
}

/** The easiest shape among `roots`, which are exact pitches. */
function chordShape(
  fretboard: Fretboard,
  chord: Chord,
  roots: number[],
  near?: FretCell,
  withOctave = false,
): FretCell[] {
  const options = roots.map((root) => pitchesFrom(root, chord.quality, withOctave));
  const shape = easiestShape(fretboard, options, near);
  if (!shape) throw new Error(`No shape fits ${chordName(chord)}`);
  return shape;
}

/** Moves through chords one after another, keeping each close to the last. */
function connectedShapes(fretboard: Fretboard, chords: Chord[], start: FretCell): FretCell[][] {
  let near = start;
  return chords.map((chord) => {
    const shape = chordShape(fretboard, chord, allOctaves(fretboard, chord.rootPitchClass), near);
    near = shape[ROOT];
    return shape;
  });
}

function everyString(fretboard: Fretboard, pitchClass: number): Step[] {
  return [...fretboard].reverse().map((row) => {
    const cells = row.filter((cell) => cell.pitchClass === pitchClass);
    const name = noteName(pitchClass);
    return {
      cell: cells[0],
      foundLabel: name,
      prompt: `Play ${name} on the ${cells[0].string} string`,
      rightText: `Yes, that's ${name} on the ${cells[0].string} string.`,
      hintFor: () => '',
      acceptedMidi: cells.map((cell) => cell.midi),
      needsString: true,
      group: 0,
    };
  });
}

function scaleMap(scale: FretCell[]): GuideNote[] {
  return scale.map((cell, i) => ({ cell, label: `${i + 1}`, isHome: i === 0 }));
}

function callNumber(fretboard: Fretboard, key: number): Step[] {
  const scale = scaleCells(fretboard, key);
  const map = scaleMap(scale);
  const numbers = [...randomRun([1, 2, 3, 4, 5, 6, 7], RANDOM_CALLS, 2), 2, 5, 1];
  return numbers.map((number, group) => {
    const cell = scale[number - 1];
    return {
      cell,
      label: `${number}`,
      foundLabel: `${number}`,
      prompt: `Key of ${KEY_NAMES[key]}: play the ${number}`,
      rightText: `Yes, the ${number} in ${KEY_NAMES[key]} is ${chordInKey(key, number).root}.`,
      hintFor: (midi) => {
        const heard = MAJOR_SCALE.indexOf((midi - key + 120) % 12);
        return heard === -1
          ? `It isn't in the key of ${KEY_NAMES[key]}.`
          : `That's the ${heard + 1}.`;
      },
      acceptedMidi: allOctaves(fretboard, cell.pitchClass),
      group,
      map,
    };
  });
}

function hearFind(fretboard: Fretboard, key: number): Step[] {
  const scale = scaleCells(fretboard, key);
  const map = scaleMap(scale);
  return randomRun([2, 3, 4, 5, 6, 7, 8], MYSTERY_NOTES).map((number, group) => {
    const cell = scale[number - 1];
    const name = number === 8 ? KEY_NAMES[key] : chordInKey(key, number).root;
    return {
      cell,
      label: `${number}`,
      foundLabel: `${number}`,
      prompt: 'Which note came after the root?',
      rightText: `Yes, the ${number} in ${KEY_NAMES[key]} is ${name}.`,
      hintFor: higherOrLower(cell.midi),
      acceptedMidi: [cell.midi],
      group,
      map,
      sound: [scale[0].midi, cell.midi],
    };
  });
}

function hearTriad(fretboard: Fretboard, root: number): Step[] {
  const { midi } = lowRoot(fretboard, root);
  const shapes = (['major', 'minor', 'diminished'] as const).map((quality) => {
    const chord = { root: KEY_NAMES[root], rootPitchClass: root, quality };
    return { chord, shape: chordShape(fretboard, chord, [midi]) };
  });
  const [major, minor, diminished] = shapes;
  const map: GuideNote[] = [
    { cell: major.shape[ROOT], label: 'R', isHome: true },
    { cell: minor.shape[THIRD], label: 'b3' },
    { cell: major.shape[THIRD], label: '3' },
    { cell: diminished.shape[FIFTH], label: 'b5' },
    { cell: major.shape[FIFTH], label: '5' },
  ];

  const rounds = [
    ...Array.from({ length: 4 }, () => randomItem([major, minor])),
    ...Array.from({ length: 4 }, () => randomItem(shapes)),
  ];
  return rounds.flatMap(({ chord, shape }, group) =>
    chordSteps(chord, shape, UP, group).map((step, role) => ({
      ...step,
      prompt: ['Play the root', 'Now play the 3rd you heard', 'Now play the 5th you heard'][role],
      // Naming the chord before the last note would give the rest away.
      rightText:
        role === FIFTH ? `Yes, that was ${chordName(chord)}.` : `Yes, ${step.foundLabel}.`,
      hintFor: higherOrLower(step.cell.midi),
      map,
      sound: role === ROOT ? shape.map((cell) => cell.midi) : undefined,
    })),
  );
}

function wholeNeck(fretboard: Fretboard, chord: Chord): Step[] {
  const [, third, fifth] = TRIAD_SEMITONES[chord.quality];
  const steps: Step[] = [];
  for (let low = 0; low < fretboard[0].length; low += HAND_POSITION_FRETS) {
    const high = low + HAND_POSITION_FRETS - 1;
    const cells = [...fretboard]
      .reverse()
      .flatMap((row) => row.filter((cell) => cell.fret >= low && cell.fret <= high));
    for (const cell of cells) {
      const role = [0, third, fifth].indexOf((cell.midi - chord.rootPitchClass + 120) % 12);
      if (role === -1) continue;
      const where = low === 0 ? `Open to fret ${high}, ` : `Frets ${low} to ${high}, `;
      steps.push(chordStep({ chord, role, cell }, low, where));
    }
  }
  return steps;
}

/**
 * Roots of the seven chords and the closing 1, starting from the key's lowest
 * root. Any above `highest` drop an octave to stay on the fretboard.
 */
function keyRoots(fretboard: Fretboard, key: number, highest: number): number[] {
  const low = lowRoot(fretboard, key).midi;
  return MAJOR_SCALE.map((semitones) => {
    const root = low + semitones;
    return root > highest ? root - 12 : root;
  });
}

function climb(
  fretboard: Fretboard,
  key: number,
  withOctave: boolean,
  rolesFor: (position: number, isGoingUp: boolean) => number[],
): Step[] {
  const roots = keyRoots(fretboard, key, withOctave ? HIGHEST_ROOT_WITH_OCTAVE : HIGHEST_ROOT);
  let near = lowRoot(fretboard, key);
  const chords = roots.map((root, i) => {
    const number = (i % 7) + 1;
    const chord = chordInKey(key, number);
    const shape = chordShape(fretboard, chord, [root], near, withOctave);
    near = shape[ROOT];
    return { number, chord, shape };
  });
  const path = [...chords, ...chords.slice(0, -1).reverse()];
  return path.flatMap(({ number, chord, shape }, i) =>
    chordSteps(chord, shape, rolesFor(i, i < chords.length), i, `${number} chord, `),
  );
}

/** Triads that all fit around one hand position, as semitones from the key's root. */
const NEARBY_TRIADS: Record<number, number[]> = {
  1: [0, 4, 7],
  2: [2, 5, 9],
  4: [0, 5, 9],
  5: [-1, 2, 7],
  6: [0, 4, 9],
};

function stayPut(fretboard: Fretboard, key: number, numbers: number[]): Step[] {
  const scale = scaleCells(fretboard, key);
  const [root] = scale;
  const cells = [...scale, fretboard[root.row][root.fret - 1]];
  return numbers.flatMap((number, group) => {
    const chord = chordInKey(key, number);
    return NEARBY_TRIADS[number].map((semitones) => {
      const cell = cells.find(({ midi }) => midi === root.midi + semitones)!;
      const role = TRIAD_SEMITONES[chord.quality].indexOf(
        (cell.midi - chord.rootPitchClass + 120) % 12,
      );
      return chordStep({ chord, role, cell }, group, `${number} chord, `);
    });
  });
}

function sixTwoFiveOne(fretboard: Fretboard, key: number): Step[] {
  const numbers = [6, 2, 5, 1];
  const chords = numbers.map((number) => chordInKey(key, number));
  const start = lowRoot(fretboard, chords[0].rootPitchClass);
  const shapes = connectedShapes(fretboard, chords, start);
  const inKey = `Key of ${KEY_NAMES[key]}, `;
  const roots = chords.map((chord, i) => ({
    ...chordStep({ chord, role: ROOT, cell: shapes[i][ROOT] }, 0),
    label: `${numbers[i]}`,
    prompt: `${inKey}${numbers[i]} chord: play the root`,
    rightText: `Yes, the ${numbers[i]} chord is ${chordName(chord)}.`,
    acceptedMidi: allOctaves(fretboard, chord.rootPitchClass),
  }));
  const triads = chords.flatMap((chord, i) =>
    chordSteps(chord, shapes[i], UP, i + 1, `${numbers[i]} chord, `),
  );
  return [...roots, ...triads];
}

function walkTriad(fretboard: Fretboard, root: number): Step[] {
  return (['major', 'minor'] as const).flatMap((quality, group) => {
    const chord = makeChord(root, quality);
    const shape = chordShape(fretboard, chord, [lowRoot(fretboard, root).midi], undefined, true);
    return chordSteps(chord, shape, [ROOT, THIRD, FIFTH, OCTAVE, FIFTH, THIRD, ROOT], group);
  });
}

function changeOneNote(fretboard: Fretboard, root: number): Step[] {
  const { midi } = lowRoot(fretboard, root);
  const path: Quality[] = ['major', 'minor', 'diminished', 'minor', 'major'];
  return path.flatMap((quality, group) => {
    // The root keeps one name throughout, since it's the note that never changes.
    const chord = { root: KEY_NAMES[root], rootPitchClass: root, quality };
    const [, third, fifth] = TRIAD_SEMITONES[quality];
    const labels = ['R', third === 3 ? 'b3' : '3', fifth === 6 ? 'b5' : '5'];
    return chordSteps(chord, chordShape(fretboard, chord, [midi]), UP, group).map((step, role) => ({
      ...step,
      label: labels[role],
    }));
  });
}

/** Strings up and frets from the root for the 3rd and 5th, by starting finger. */
const FINGERINGS: { finger: string; quality: Quality; third: number[]; fifth: number[] }[] = [
  { finger: 'Index', quality: 'major', third: [0, 4], fifth: [1, 2] },
  { finger: 'Middle', quality: 'major', third: [1, -1], fifth: [1, 2] },
  { finger: 'Little', quality: 'major', third: [1, -1], fifth: [2, -3] },
  { finger: 'Index', quality: 'minor', third: [0, 3], fifth: [1, 2] },
  { finger: 'Little', quality: 'minor', third: [1, -2], fifth: [2, -3] },
];

function threeWays(fretboard: Fretboard, rootPitchClass: number): Step[] {
  // The little finger shape reaches three frets below the root.
  const root = lowRoot(fretboard, rootPitchClass, 3);
  return FINGERINGS.flatMap(({ finger, quality, third, fifth }, group) => {
    const shape = [[0, 0], third, fifth].map(
      ([strings, frets]) => fretboard[root.row - strings][root.fret + frets],
    );
    const chord = makeChord(rootPitchClass, quality);
    return chordSteps(chord, shape, UP_AND_DOWN, group, `${finger} finger, `);
  });
}

function anyNote(fretboard: Fretboard, chord: Chord): Step[] {
  const root = lowRoot(fretboard, chord.rootPitchClass);
  const [, third, fifth] = TRIAD_SEMITONES[chord.quality];
  const canGoBelowRoot = root.midi + fifth - 12 >= fretboard[fretboard.length - 1][0].midi;
  const orders = [
    { roles: [ROOT, THIRD, FIFTH], semitones: [0, third, fifth] },
    { roles: [THIRD, FIFTH, ROOT], semitones: [third, fifth, 12] },
    {
      roles: [FIFTH, ROOT, THIRD],
      semitones: [fifth, 12, third + 12].map((n) => (canGoBelowRoot ? n - 12 : n)),
    },
  ];
  return orders.flatMap(({ roles, semitones }, group) => {
    const pitches = semitones.map((n) => root.midi + n);
    const shape = easiestShape(fretboard, [pitches], root);
    if (!shape) throw new Error(`No shape fits ${chordName(chord)}`);
    return [0, 1, 2, 1, 0].map((i) =>
      chordStep(
        { chord, role: roles[i], cell: shape[i] },
        group,
        `From the ${ROLE_NAMES[roles[0]]}, `,
      ),
    );
  });
}

function cycle(fretboard: Fretboard, start: number, quality: Quality): Step[] {
  const chords = Array.from({ length: 12 }, (_, i) => makeChord((start + i * 5) % 12, quality));
  const shapes = connectedShapes(fretboard, chords, lowRoot(fretboard, start));
  return chords.flatMap((chord, group) => chordSteps(chord, shapes[group], UP, group));
}

function nameChordNote(fretboard: Fretboard): Step[] {
  const roots = randomRun([...KEY_NAMES.keys()], CHORD_NOTE_CALLS);
  return roots.map((root, group) => {
    const chord = makeChord(root, randomItem<Quality>(['major', 'minor', 'diminished']));
    const shape = chordShape(fretboard, chord, [lowRoot(fretboard, root).midi]);
    const role = randomItem([THIRD, THIRD, FIFTH, FIFTH, ROOT]);
    return {
      ...chordStep({ chord, role, cell: shape[role] }, group),
      acceptedMidi: allOctaves(fretboard, shape[role].pitchClass),
      map: shape.map((cell, i) => ({ cell, label: ROLE_LABELS[i], isHome: i === ROOT })),
    };
  });
}

/** `variant` is an index into the exercise's `variants`. */
export function buildSteps(
  id: ExerciseId,
  fretboard: Fretboard,
  pitchClass: number,
  variant: number,
): Step[] {
  const quality: Quality = variant === 1 ? 'minor' : 'major';
  switch (id) {
    case 'every-string':
      return everyString(fretboard, pitchClass);
    case 'whole-neck':
      return wholeNeck(fretboard, makeChord(pitchClass, quality));
    case 'call-number':
      return callNumber(fretboard, pitchClass);
    case 'climb-key':
      return climb(fretboard, pitchClass, false, (position, isGoingUp) => {
        const playsUp = variant === 1 ? position % 2 === 0 : isGoingUp;
        return playsUp ? UP : DOWN;
      });
    case 'stay-put':
      return stayPut(fretboard, pitchClass, variant === 1 ? [1, 6, 2, 5, 1] : [1, 4, 5, 1]);
    case 'six-two-five-one':
      return sixTwoFiveOne(fretboard, pitchClass);
    case 'walk-triad':
      return walkTriad(fretboard, pitchClass);
    case 'change-one-note':
      return changeOneNote(fretboard, pitchClass);
    case 'three-ways':
      return threeWays(fretboard, pitchClass);
    case 'any-note':
      return anyNote(fretboard, makeChord(pitchClass, quality));
    case 'top-down':
      return climb(fretboard, pitchClass, true, () => TOP_DOWN);
    case 'cycle':
      return cycle(fretboard, pitchClass, quality);
    case 'name-chord-note':
      return nameChordNote(fretboard);
    case 'hear-find':
      return hearFind(fretboard, pitchClass);
    case 'hear-triad':
      return hearTriad(fretboard, pitchClass);
  }
}
