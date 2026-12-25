export type StringName = 'G' | 'D' | 'A' | 'E';

export interface FretCell {
  /** Row index into the fretboard grid, 0 = G string ... 3 = E string */
  row: number;
  /** Column index = fret number, 0 = open string */
  col: number;
  string: StringName;
  fret: number;
  pitchClass: number;
  /** Exact pitch including octave, e.g. 28 = E1 (open E string) */
  midi: number;
  isNatural: boolean;
  natural?: string;
  sharp?: string;
  flat?: string;
  display: string;
}

export type Fretboard = FretCell[][];

export type GameMode = 'mode1' | 'mode2';

/** 'all' targets every fret; 'markers' restricts to the marker-inlay frets. */
export type Mode1Variant = 'all' | 'markers';

export type MarkerState = 'hidden' | 'target' | 'correct' | 'incorrect' | 'guide' | 'home' | 'next';

export interface Marker {
  row: number;
  col: number;
  state: MarkerState;
  /** Text on the marker. Without it, only correct markers show their note name. */
  label?: string;
}

export interface Mode2RoundData {
  pitchClass: number;
  label: string;
  matchingCells: FretCell[];
}

export type Screen = 'menu' | 'mode1' | 'mode2' | 'summary' | 'exercises';

export interface RoundOutcome {
  correct: boolean;
}
