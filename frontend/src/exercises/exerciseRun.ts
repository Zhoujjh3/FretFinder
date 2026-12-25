import type { Fretboard, FretCell } from '../types';
import { buildSteps, KEY_NAMES, noteName, numberInKey } from './exercises';
import type { ExerciseId, Step } from './exercises';

export interface Feedback {
  correct: boolean;
  text: string;
}

/** One run through an exercise, from the first note to the last. */
export interface ExerciseRun {
  id: ExerciseId;
  /** The note to find, or the key's root */
  pitchClass: number;
  steps: Step[];
  index: number;
  /** Steps answered right first time, without being shown the answer */
  firstTries: number;
  /** The current step had a wrong note or was shown */
  spoiled: boolean;
  /** The current step's answer is showing on the fretboard */
  revealed: boolean;
  /** Hear It, Find It: the current note hasn't been played to the player yet */
  awaitingSound: boolean;
  feedback: Feedback | null;
  /** Frets of the last right answer */
  foundCells: FretCell[];
  wrongCell: FretCell | null;
}

export type RunAction =
  | { type: 'restart'; run: ExerciseRun }
  /** `cell` is set for a click and missing for a note heard by the mic. */
  | { type: 'answer'; midi: number; cell?: FretCell }
  | { type: 'sound-played' }
  | { type: 'reveal' };

export function startRun(id: ExerciseId, fretboard: Fretboard, pitchClass: number): ExerciseRun {
  return {
    id,
    pitchClass,
    steps: buildSteps(id, fretboard, pitchClass),
    index: 0,
    firstTries: 0,
    spoiled: false,
    revealed: false,
    awaitingSound: id === 'hear-find',
    feedback: null,
    foundCells: [],
    wrongCell: null,
  };
}

function describeRight(run: ExerciseRun, step: Step): string {
  const name = noteName(step.cell.midi);
  if (step.number === null) return `Yes, that's ${name} on the ${step.cell.string} string.`;
  return `Yes, the ${step.number} in ${KEY_NAMES[run.pitchClass]} is ${name}.`;
}

function describeWrong(run: ExerciseRun, step: Step, midi: number, cell?: FretCell): string {
  const heard = `${cell ? 'That was' : 'Heard'} ${noteName(midi)}.`;
  const direction = midi < step.cell.midi ? 'Go higher.' : 'Go lower.';

  if (midi % 12 === step.cell.pitchClass) {
    const mistake = step.number === null && cell ? 'wrong string' : 'wrong octave';
    return `${heard} Right note, ${mistake}.${mistake === 'wrong octave' ? ` ${direction}` : ''}`;
  }
  if (run.id === 'call-number') {
    const number = numberInKey(midi, run.pitchClass);
    const key = KEY_NAMES[run.pitchClass];
    return `${heard} ${number === null ? `It isn't in the key of ${key}.` : `That's the ${number}.`}`;
  }
  return run.id === 'hear-find' ? `${heard} ${direction}` : heard;
}

export function runReducer(run: ExerciseRun, action: RunAction): ExerciseRun {
  if (action.type === 'restart') return action.run;

  const step = run.steps[run.index];
  if (!step) return run;

  if (action.type === 'sound-played') {
    return { ...run, awaitingSound: false, feedback: null, foundCells: [], wrongCell: null };
  }
  if (run.awaitingSound) return run;
  if (action.type === 'reveal') {
    return { ...run, spoiled: true, revealed: true, feedback: null, wrongCell: null };
  }

  const { midi, cell } = action;
  // A click shows which string was used. The mic can't.
  const isRightString = step.number !== null || !cell || cell.row === step.cell.row;
  if (!step.acceptedMidi.includes(midi) || !isRightString) {
    return {
      ...run,
      spoiled: true,
      feedback: { correct: false, text: describeWrong(run, step, midi, cell) },
      wrongCell: cell ?? null,
    };
  }

  return {
    ...run,
    index: run.index + 1,
    firstTries: run.firstTries + (run.spoiled ? 0 : 1),
    spoiled: false,
    revealed: false,
    awaitingSound: run.id === 'hear-find',
    feedback: { correct: true, text: describeRight(run, step) },
    foundCells: [cell ?? step.cell],
    wrongCell: null,
  };
}
