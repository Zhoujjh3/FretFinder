import type { Fretboard, FretCell } from '../types';
import {
  chordInKey,
  chordName,
  chordNoteName,
  CHORD_SEMITONES,
  explainSpelling,
  FIFTH,
  intervalLabel,
  makeChord,
  OCTAVE,
  ROLE_LABELS,
  ROLE_NAMES,
  ROOT,
  SEVENTH,
  THIRD,
} from './chords';
import type { Chord, Quality } from './chords';
import { noteName } from './exercises';
import type { ExerciseId } from './exercises';
import { KEY_NAMES } from './keys';
import { cellsAt, easiestShape, lowRoot, nearbyCell, scaleCells } from './voicings';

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
  /** What the right note is, worded to follow "Yes, " */
  fact: string;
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
/** The highest root that still leaves room for its 7th. */
const HIGHEST_ROOT_WITH_SEVENTH = 47;

const UP = [ROOT, THIRD, FIFTH];
const DOWN = [FIFTH, THIRD, ROOT];
const UP_AND_DOWN = [ROOT, THIRD, FIFTH, THIRD, ROOT];
const UP_TO_OCTAVE = [ROOT, THIRD, FIFTH, OCTAVE];
const TOP_DOWN = [OCTAVE, FIFTH, THIRD, FIFTH];
const SEVENTH_UP = [ROOT, THIRD, FIFTH, SEVENTH];
const SEVENTH_DOWN = [SEVENTH, FIFTH, THIRD, ROOT];
const SEVENTH_UP_AND_DOWN = [ROOT, THIRD, FIFTH, SEVENTH, FIFTH, THIRD, ROOT];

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
    fact: `${explainSpelling(name)} is the ${ROLE_NAMES[role]} of ${chordName(chord)}.`,
    hintFor: (midi) => {
      const semitones = (midi - chord.rootPitchClass + 120) % 12;
      const other = CHORD_SEMITONES[chord.quality].indexOf(semitones);
      return other === -1 ? higherOrLower(cell.midi)(midi) : `That's the ${ROLE_NAMES[other]}.`;
    },
    acceptedMidi: [cell.midi],
    group,
  };
}

/** Steps for one chord, playing `roles` in order from a shape made by chordShape. */
function chordSteps(
  chord: Chord,
  shape: FretCell[],
  roles: number[],
  group: number,
  prefix?: string,
): Step[] {
  return roles.map((role) => chordStep({ chord, role, cell: shape[role] }, group, prefix));
}

/**
 * The easiest shape among `roots`, which are exact pitches. `roles` must rise
 * in pitch, and each one is an index into the returned cells.
 */
function chordShape(
  fretboard: Fretboard,
  chord: Chord,
  roots: number[],
  near?: FretCell,
  roles = UP,
): FretCell[] {
  const options = roots.map((root) =>
    roles.map((role) => root + CHORD_SEMITONES[chord.quality][role]),
  );
  const shape = easiestShape(fretboard, options, near);
  if (!shape) throw new Error(`No shape fits ${chordName(chord)}`);
  const byRole: FretCell[] = [];
  roles.forEach((role, i) => (byRole[role] = shape[i]));
  return byRole;
}

/** Moves through chords one after another, keeping each close to the last. */
function connectedShapes(
  fretboard: Fretboard,
  chords: Chord[],
  start: FretCell,
  canUseRoot: (midi: number) => boolean = () => true,
): FretCell[][] {
  let near = start;
  return chords.map((chord) => {
    const shape = chordShape(
      fretboard,
      chord,
      allOctaves(fretboard, chord.rootPitchClass).filter(canUseRoot),
      near,
    );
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
      fact: `that's ${name} on the ${cells[0].string} string.`,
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
      fact: `the ${number} in ${KEY_NAMES[key]} is ${chordInKey(key, number).root}.`,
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
      fact: `the ${number} in ${KEY_NAMES[key]} is ${name}.`,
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
      fact: role === FIFTH ? `that was ${chordName(chord)}.` : `that's ${step.foundLabel}.`,
      hintFor: higherOrLower(step.cell.midi),
      map,
      sound: role === ROOT ? shape.map((cell) => cell.midi) : undefined,
    })),
  );
}

function wholeNeck(fretboard: Fretboard, chord: Chord): Step[] {
  const [, third, fifth] = CHORD_SEMITONES[chord.quality];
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

interface ClimbOptions {
  /** Scale numbers to climb. 8 is the 1 chord again, an octave up. */
  numbers: number[];
  withSevenths?: boolean;
  /** The chord notes each shape needs, from low to high */
  shapeRoles: number[];
  /** Roots above this drop an octave to stay on the fretboard. */
  highestRoot: number;
  /** The chord notes to play, in order */
  rolesFor: (position: number, isGoingUp: boolean) => number[];
}

/** Plays the chord on each step of a key, going up and then back down. */
function climb(fretboard: Fretboard, key: number, options: ClimbOptions): Step[] {
  const lowest = lowRoot(fretboard, key);
  let near = lowest;
  const chords = options.numbers.map((position) => {
    const number = ((position - 1) % 7) + 1;
    const chord = chordInKey(key, number, options.withSevenths);
    const highRoot = lowest.midi + MAJOR_SCALE[position - 1];
    const root = highRoot > options.highestRoot ? highRoot - 12 : highRoot;
    const shape = chordShape(fretboard, chord, [root], near, options.shapeRoles);
    near = shape[ROOT];
    return { number, chord, shape };
  });
  const path = [...chords, ...chords.slice(0, -1).reverse()];
  return path.flatMap(({ number, chord, shape }, i) =>
    chordSteps(chord, shape, options.rolesFor(i, i < chords.length), i, `${number} chord, `),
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
      const role = CHORD_SEMITONES[chord.quality].indexOf(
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
    fact: `the ${numbers[i]} chord is ${chordName(chord)}.`,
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
    const shape = chordShape(fretboard, chord, [lowRoot(fretboard, root).midi], undefined, UP_TO_OCTAVE);
    return chordSteps(chord, shape, [ROOT, THIRD, FIFTH, OCTAVE, FIFTH, THIRD, ROOT], group);
  });
}

function changeOneNote(fretboard: Fretboard, root: number): Step[] {
  const { midi } = lowRoot(fretboard, root);
  const path: Quality[] = ['major', 'minor', 'diminished', 'minor', 'major'];
  return path.flatMap((quality, group) => {
    // The root keeps one name throughout, since it's the note that never changes.
    const chord = { root: KEY_NAMES[root], rootPitchClass: root, quality };
    return chordSteps(chord, chordShape(fretboard, chord, [midi]), UP, group).map((step, role) => ({
      ...step,
      label: intervalLabel(quality, role),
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
  const [, third, fifth] = CHORD_SEMITONES[chord.quality];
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

/** One root through four 7th chords, each a single note away from the last. */
function walkSeventh(fretboard: Fretboard, root: number): Step[] {
  const { midi } = lowRoot(fretboard, root);
  const path: Quality[] = ['major 7', 'dominant 7', 'minor 7', 'minor 7 flat 5'];
  return path.flatMap((quality, group) => {
    const chord = { root: KEY_NAMES[root], rootPitchClass: root, quality };
    const shape = chordShape(fretboard, chord, [midi], undefined, SEVENTH_UP);
    return chordSteps(chord, shape, SEVENTH_UP_AND_DOWN, group).map((step, i) => ({
      ...step,
      label: intervalLabel(quality, SEVENTH_UP_AND_DOWN[i]),
    }));
  });
}

/** A step for a note just outside the chord that leads into `target`. */
function approachStep(
  fretboard: Fretboard,
  target: FretCell,
  /** Semitones from the target, negative for below */
  offset: number,
  targetName: string,
  group: number,
  prefix: string,
): Step {
  const cell = nearbyCell(fretboard, target, offset);
  if (!cell) throw new Error(`No fret ${offset} from ${targetName}`);
  const distance = Math.abs(offset) === 1 ? 'one fret' : 'two frets';
  const where = `${distance} ${offset < 0 ? 'below' : 'above'}`;
  return {
    cell,
    label: '→',
    foundLabel: noteName(cell.midi).split('/')[0],
    prompt: `${prefix}play the note ${where} ${targetName}`,
    fact: `${noteName(cell.midi)} is ${where} ${targetName}.`,
    hintFor: higherOrLower(cell.midi),
    acceptedMidi: [cell.midi],
    group,
  };
}

/** Semitones to each dominant 7 chord note from the scale note above it. */
const SCALE_NOTE_ABOVE: Record<number, number> = { [ROOT]: 2, [THIRD]: 1, [FIFTH]: 2, [SEVENTH]: 2 };

function approachChord(fretboard: Fretboard, root: number, variant: number): Step[] {
  const chord = makeChord(root, 'dominant 7');
  // The root needs a fret below it.
  const { midi } = lowRoot(fretboard, root);
  const shape = chordShape(fretboard, chord, [midi], undefined, SEVENTH_UP);
  const prefix = `${chordName(chord)}: `;
  return [...SEVENTH_UP, ...SEVENTH_DOWN.slice(1)].flatMap((role, group) => {
    const offsets = [[-1], [SCALE_NOTE_ABOVE[role]], [SCALE_NOTE_ABOVE[role], -1]][variant];
    const target = `the ${ROLE_NAMES[role]}`;
    return [
      ...offsets.map((offset) =>
        approachStep(fretboard, shape[role], offset, target, group, prefix),
      ),
      chordStep({ chord, role, cell: shape[role] }, group),
    ];
  });
}

function approachRoots(fretboard: Fretboard, key: number, offset: number): Step[] {
  const numbers = [1, 6, 2, 5, 1];
  const chords = numbers.map((number) => chordInKey(key, number));
  const shapes = connectedShapes(
    fretboard,
    chords,
    lowRoot(fretboard, key),
    (midi) => cellsAt(fretboard, midi + offset).length > 0,
  );
  return chords.flatMap((chord, group) => {
    const prefix = `${numbers[group]} chord, `;
    const lead = `${prefix}${chordName(chord)}: `;
    return [
      approachStep(fretboard, shapes[group][ROOT], offset, 'the root', group, lead),
      ...chordSteps(chord, shapes[group], UP, group, prefix),
    ];
  });
}

/** The middle notes of a bar that climbs, and of one that comes down from the root. */
const CLIMBING_BAR = { roles: [ROOT, THIRD, FIFTH], octaves: [0, 0, 0] };
const FALLING_BAR = { roles: [ROOT, SEVENTH, FIFTH], octaves: [0, -12, -12] };

/** Chooses each bar's octave so the line moves in the smallest steps overall. */
function smoothestBars(fretboard: Fretboard, chords: Chord[]): number[][] {
  const lowestRoot = lowRoot(fretboard, chords[0].rootPitchClass);
  let lines: { bars: number[][]; cost: number }[] = [{ bars: [], cost: 0 }];
  chords.forEach((chord, i) => {
    const { roles, octaves } = i % 2 === 0 ? CLIMBING_BAR : FALLING_BAR;
    const bars = [...new Set(allOctaves(fretboard, chord.rootPitchClass))]
      .map((root) => roles.map((role, j) => root + CHORD_SEMITONES[chord.quality][role] + octaves[j]))
      .filter((bar) => bar.every((midi) => cellsAt(fretboard, midi).length > 0));
    lines = bars.map((bar) =>
      lines
        .map((line) => {
          const last = line.bars.at(-1)?.at(-1);
          // Starting low is only a mild preference.
          const step =
            last === undefined ? (bar[0] - lowestRoot.midi) / 4 : Math.abs(bar[0] - last);
          return { bars: [...line.bars, bar], cost: line.cost + Math.abs(step) };
        })
        .reduce((best, line) => (line.cost < best.cost ? line : best)),
    );
  });
  return lines.reduce((best, line) => (line.cost < best.cost ? line : best)).bars;
}

/**
 * Four notes a bar: the root, two more chord notes, then a note a fret away
 * from the next root. Bars take turns to climb and to come back down.
 */
function walkingLine(fretboard: Fretboard, key: number, progression: number[]): Step[] {
  const numbers = [...progression, ...progression];
  // End on the 1 chord, which 2-5-1 already does.
  if (numbers.at(-1) !== 1) numbers.push(1);
  const chords = numbers.map((number) => chordInKey(key, number, true));

  let near: FretCell | undefined;
  const bars = smoothestBars(fretboard, chords).map((pitches) => {
    const rising = [...pitches].sort((a, b) => a - b);
    const shape = easiestShape(fretboard, [rising], near);
    if (!shape) throw new Error(`No shape fits ${rising.join(', ')}`);
    const cells = pitches.map((midi) => shape[rising.indexOf(midi)]);
    near = cells[0];
    return cells;
  });

  return chords.flatMap((chord, i) => {
    const { roles, octaves } = i % 2 === 0 ? CLIMBING_BAR : FALLING_BAR;
    const steps = bars[i].map((cell, j) => {
      const step = chordStep({ chord, role: roles[j], cell }, i, `${numbers[i]} chord, `);
      return octaves[j] === 0 ? step : { ...step, prompt: `${step.prompt} below` };
    });
    if (i === chords.length - 1) return steps.slice(0, 1);

    const last = bars[i][2].midi;
    const nextRoot = bars[i + 1][0];
    const distance = (offset: number) => Math.abs(nextRoot.midi + offset - last);
    const [offset] = [-1, 1]
      .filter(
        (option) => distance(option) > 0 && cellsAt(fretboard, nextRoot.midi + option).length > 0,
      )
      .sort((a, b) => distance(a) - distance(b));
    const nextName = `${chords[i + 1].root}, the next root`;
    return [...steps, approachStep(fretboard, nextRoot, offset, nextName, i, 'Beat 4: ')];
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
  /** For the climbs: up all the way then down, or alternate chord by chord. */
  const playsUp = (position: number, isGoingUp: boolean) =>
    variant === 1 ? position % 2 === 0 : isGoingUp;
  switch (id) {
    case 'every-string':
      return everyString(fretboard, pitchClass);
    case 'whole-neck':
      return wholeNeck(fretboard, makeChord(pitchClass, quality));
    case 'call-number':
      return callNumber(fretboard, pitchClass);
    case 'climb-key':
      return climb(fretboard, pitchClass, {
        numbers: [1, 2, 3, 4, 5, 6, 7, 8],
        shapeRoles: UP,
        highestRoot: HIGHEST_ROOT,
        rolesFor: (...position) => (playsUp(...position) ? UP : DOWN),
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
      return climb(fretboard, pitchClass, {
        numbers: [1, 2, 3, 4, 5, 6, 7, 8],
        shapeRoles: UP_TO_OCTAVE,
        highestRoot: HIGHEST_ROOT_WITH_OCTAVE,
        rolesFor: () => TOP_DOWN,
      });
    case 'cycle':
      return cycle(fretboard, pitchClass, quality);
    case 'name-chord-note':
      return nameChordNote(fretboard);
    case 'walk-seventh':
      return walkSeventh(fretboard, pitchClass);
    case 'climb-sevenths':
      return climb(fretboard, pitchClass, {
        numbers: [1, 2, 3, 4, 5, 6, 7],
        withSevenths: true,
        shapeRoles: SEVENTH_UP,
        highestRoot: HIGHEST_ROOT_WITH_SEVENTH,
        rolesFor: (...position) => (playsUp(...position) ? SEVENTH_UP : SEVENTH_DOWN),
      });
    case 'approach-chord':
      return approachChord(fretboard, pitchClass, variant);
    case 'approach-roots':
      return approachRoots(fretboard, pitchClass, variant === 1 ? 1 : -1);
    case 'walking-line':
      return walkingLine(fretboard, pitchClass, variant === 1 ? [1, 6, 2, 5] : [2, 5, 1]);
    case 'hear-find':
      return hearFind(fretboard, pitchClass);
    case 'hear-triad':
      return hearTriad(fretboard, pitchClass);
  }
}
