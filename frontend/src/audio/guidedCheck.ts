import type { PluckEvent } from './noteDetector';

export const PLUCKS_PER_STEP = 3;

export interface GuidedStep {
  label: string;
  expectedMidi: number;
}

export const GUIDED_STEPS: GuidedStep[] = [
  { label: 'Open E string', expectedMidi: 28 },
  { label: 'Open A string', expectedMidi: 33 },
  { label: 'Open D string', expectedMidi: 38 },
  { label: 'Open G string', expectedMidi: 43 },
  { label: 'E string, fret 1', expectedMidi: 29 },
  { label: 'E string, fret 3', expectedMidi: 31 },
  { label: 'E string, fret 5', expectedMidi: 33 },
];

export type Verdict = 'right' | 'wrong-octave' | 'wrong';

export function judge(heardMidi: number, expectedMidi: number): Verdict {
  if (heardMidi === expectedMidi) return 'right';
  return (heardMidi - expectedMidi) % 12 === 0 ? 'wrong-octave' : 'wrong';
}

export interface StepResult {
  /** MIDI number heard for each counted pluck */
  heard: number[];
  /** Plucks that never settled on a note. They don't use up an attempt. */
  unclearCount: number;
  skipped: boolean;
}

export interface GuidedCheckState {
  phase: 'idle' | 'running' | 'done';
  stepIndex: number;
  results: StepResult[];
}

export type GuidedCheckAction = { type: 'start' } | { type: 'skip' } | { type: 'pluck'; pluck: PluckEvent };

function emptyResults(): StepResult[] {
  return GUIDED_STEPS.map(() => ({ heard: [], unclearCount: 0, skipped: false }));
}

export const INITIAL_GUIDED_CHECK: GuidedCheckState = {
  phase: 'idle',
  stepIndex: 0,
  results: emptyResults(),
};

export function guidedCheckReducer(
  state: GuidedCheckState,
  action: GuidedCheckAction,
): GuidedCheckState {
  if (action.type === 'start') {
    return { phase: 'running', stepIndex: 0, results: emptyResults() };
  }
  if (state.phase !== 'running') return state;

  const current = { ...state.results[state.stepIndex] };
  if (action.type === 'skip') current.skipped = true;
  else if (action.pluck.type === 'unclear') current.unclearCount += 1;
  else current.heard = [...current.heard, action.pluck.midi];

  const results = state.results.map((result, i) => (i === state.stepIndex ? current : result));
  const stepFinished = current.skipped || current.heard.length >= PLUCKS_PER_STEP;
  if (!stepFinished) return { ...state, results };
  if (state.stepIndex + 1 >= GUIDED_STEPS.length) return { ...state, phase: 'done', results };
  return { ...state, stepIndex: state.stepIndex + 1, results };
}
