import type { Fretboard, FretCell } from '../types';
import { noteName } from './exercises';
import type { ExerciseId } from './exercises';
import { buildSteps } from './steps';
import type { Step } from './steps';

export interface Feedback {
  correct: boolean;
  text: string;
}

/** One run through an exercise, from the first note to the last. */
export interface ExerciseRun {
  id: ExerciseId;
  /** The note to find, or the root of the key or chord */
  pitchClass: number;
  /** Index into the exercise's variants */
  variant: number;
  steps: Step[];
  index: number;
  /** Steps answered right first time, without being shown the answer */
  firstTries: number;
  /** The current step had a wrong note or was shown */
  spoiled: boolean;
  /** The current step's answer is showing on the fretboard */
  revealed: boolean;
  /** The current step's sound hasn't been played to the player yet */
  awaitingSound: boolean;
  feedback: Feedback | null;
  /** The fret found for each finished step */
  foundCells: FretCell[];
  wrongCell: FretCell | null;
}

export type RunAction =
  | { type: 'restart'; run: ExerciseRun }
  /** `cell` is set for a click and missing for a note heard by the mic. */
  | { type: 'answer'; midi: number; cell?: FretCell }
  | { type: 'sound-played' }
  | { type: 'reveal' };

export function startRun(
  id: ExerciseId,
  fretboard: Fretboard,
  pitchClass: number,
  variant = 0,
): ExerciseRun {
  const steps = buildSteps(id, fretboard, pitchClass, variant);
  return {
    id,
    pitchClass,
    variant,
    steps,
    index: 0,
    firstTries: 0,
    spoiled: false,
    revealed: false,
    awaitingSound: steps[0].sound !== undefined,
    feedback: null,
    foundCells: [],
    wrongCell: null,
  };
}

function describeWrong(step: Step, midi: number, cell?: FretCell): string {
  const heard = `${cell ? 'That was' : 'Heard'} ${noteName(midi)}.`;
  if (midi % 12 !== step.cell.pitchClass) return `${heard} ${step.hintFor(midi)}`.trim();
  if (step.needsString && cell) return `${heard} Right note, wrong string.`;
  const direction = midi < step.cell.midi ? 'Go higher.' : 'Go lower.';
  return `${heard} Right note, wrong octave. ${direction}`;
}

export function runReducer(run: ExerciseRun, action: RunAction): ExerciseRun {
  if (action.type === 'restart') return action.run;

  const step = run.steps[run.index];
  if (!step) return run;

  if (action.type === 'sound-played') {
    return { ...run, awaitingSound: false, feedback: null, wrongCell: null };
  }
  if (run.awaitingSound) return run;
  if (action.type === 'reveal') {
    return { ...run, spoiled: true, revealed: true, feedback: null, wrongCell: null };
  }

  const { midi, cell } = action;
  // A click shows which string was used. The mic can't.
  const isRightString = !step.needsString || !cell || cell.row === step.cell.row;
  if (!step.acceptedMidi.includes(midi) || !isRightString) {
    return {
      ...run,
      spoiled: true,
      feedback: { correct: false, text: describeWrong(step, midi, cell) },
      wrongCell: cell ?? null,
    };
  }

  return {
    ...run,
    index: run.index + 1,
    firstTries: run.firstTries + (run.spoiled ? 0 : 1),
    spoiled: false,
    revealed: false,
    awaitingSound: run.steps[run.index + 1]?.sound !== undefined,
    feedback: { correct: true, text: `Yes, ${step.fact}` },
    foundCells: [...run.foundCells, cell ?? step.cell],
    wrongCell: null,
  };
}
