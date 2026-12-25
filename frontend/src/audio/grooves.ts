export type MeterId = '2/4' | '3/4' | '4/4' | '5/4' | '6/8' | '7/8' | '12/8';
export type GrooveId = 'click' | 'basic' | 'shuffle' | 'gospel';
export type Voice = 'click' | 'hat' | 'snare' | 'kick';

export interface Meter {
  id: MeterId;
  /** Counts in a bar. The BPM is the speed of these counts. */
  counts: number;
  /** How the counts group together. Each group starts with a stronger count. */
  groups: number[];
}

export interface Pattern {
  stepsPerCount: number;
  /**
   * One character per step: X loud, x normal, o soft, - silent. Spaces only
   * separate the counts.
   */
  lanes: Partial<Record<Voice, string>>;
}

export const METERS: Meter[] = [
  { id: '2/4', counts: 2, groups: [2] },
  { id: '3/4', counts: 3, groups: [3] },
  { id: '4/4', counts: 4, groups: [4] },
  { id: '5/4', counts: 5, groups: [3, 2] },
  { id: '6/8', counts: 6, groups: [3, 3] },
  { id: '7/8', counts: 7, groups: [2, 2, 3] },
  { id: '12/8', counts: 12, groups: [3, 3, 3, 3] },
];

export const GROOVE_NAMES: Record<GrooveId, string> = {
  click: 'Click only',
  basic: 'Basic beat',
  shuffle: 'Shuffle',
  gospel: 'Gospel',
};

/** Every meter has a basic beat. The other drum grooves only fit some meters. */
const PATTERNS: Record<MeterId, { basic: Pattern; shuffle?: Pattern; gospel?: Pattern }> = {
  '2/4': {
    basic: {
      stepsPerCount: 2,
      lanes: { hat: 'xo xo', snare: '-- X-', kick: 'X- --' },
    },
  },
  '3/4': {
    basic: {
      stepsPerCount: 2,
      lanes: { hat: 'xo xo xo', snare: '-- x- x-', kick: 'X- -- --' },
    },
    shuffle: {
      stepsPerCount: 3,
      lanes: { hat: 'x-o x-o x-o', snare: '--- x-- x--', kick: 'X-- --- ---' },
    },
    gospel: {
      stepsPerCount: 3,
      lanes: { hat: 'x-- x-o x-o', snare: '--- --o X--', kick: 'X-- --x ---' },
    },
  },
  '4/4': {
    basic: {
      stepsPerCount: 2,
      lanes: { hat: 'xo xo xo xo', snare: '-- X- -- X-', kick: 'X- -- X- --' },
    },
    shuffle: {
      stepsPerCount: 3,
      lanes: { hat: 'x-o x-o x-o x-o', snare: '--- X-- --- X--', kick: 'X-- --- X-x ---' },
    },
    gospel: {
      stepsPerCount: 4,
      lanes: {
        hat: 'xoxo xoxo xoxo xoxo',
        snare: '---- X--o -o-- X---',
        kick: 'X--x ---- --X- ---x',
      },
    },
  },
  '5/4': {
    basic: {
      stepsPerCount: 2,
      lanes: { hat: 'xo xo xo xo xo', snare: '-- -- X- -- X-', kick: 'X- -- -- X- --' },
    },
  },
  '6/8': {
    basic: {
      stepsPerCount: 1,
      lanes: { hat: 'x o o x o o', snare: '- - - X - -', kick: 'X - - - - -' },
    },
    gospel: {
      stepsPerCount: 2,
      lanes: {
        hat: 'x- o- oo x- o- oo',
        snare: '-- -- -- X- -- -o',
        kick: 'X- -- -x -- x- --',
      },
    },
  },
  '7/8': {
    basic: {
      stepsPerCount: 1,
      lanes: { hat: 'x o x o x o o', snare: '- - X - - - X', kick: 'X - - - X - -' },
    },
  },
  '12/8': {
    basic: {
      stepsPerCount: 1,
      lanes: {
        hat: 'x o o x o o x o o x o o',
        snare: '- - - X - - - - - X - -',
        kick: 'X - - - - - X - - - - -',
      },
    },
    gospel: {
      stepsPerCount: 2,
      lanes: {
        hat: 'x- o- oo x- o- o- x- o- oo x- o- oo',
        snare: '-- -- -- X- -- -o -- -- -- X- -- o-',
        kick: 'X- -- -- -- -- x- X- -- -x -- -- --',
      },
    },
  },
};

export function getMeter(id: MeterId): Meter {
  return METERS.find((meter) => meter.id === id)!;
}

/** The first count of each group, counting from 0. */
export function strongCounts({ groups }: Meter): number[] {
  return groups.map((_, i) => groups.slice(0, i).reduce((sum, size) => sum + size, 0));
}

export function groovesFor(meterId: MeterId): GrooveId[] {
  const { shuffle, gospel } = PATTERNS[meterId];
  return ['click', 'basic', ...(shuffle ? ['shuffle' as const] : []), ...(gospel ? ['gospel' as const] : [])];
}

function clickPattern(meter: Meter): Pattern {
  const strong = strongCounts(meter);
  const counts = Array.from({ length: meter.counts }, (_, count) => {
    if (count === 0) return 'X';
    return strong.includes(count) ? 'x' : 'o';
  });
  return { stepsPerCount: 1, lanes: { click: counts.join(' ') } };
}

/** Grooves that don't fit the meter fall back to its basic beat. */
export function getPattern(meterId: MeterId, grooveId: GrooveId): Pattern {
  if (grooveId === 'click') return clickPattern(getMeter(meterId));
  return PATTERNS[meterId][grooveId] ?? PATTERNS[meterId].basic;
}

const LEVELS: Record<string, number> = { X: 1, x: 0.65, o: 0.3 };

/** The sounds on one step of the bar, with their loudness from 0 to 1. */
export function hitsAt({ lanes }: Pattern, step: number): { voice: Voice; level: number }[] {
  return (Object.entries(lanes) as [Voice, string][]).flatMap(([voice, lane]) => {
    const level = LEVELS[lane.replaceAll(' ', '')[step]];
    return level ? [{ voice, level }] : [];
  });
}
