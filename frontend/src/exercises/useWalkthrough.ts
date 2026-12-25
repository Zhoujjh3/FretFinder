import { useEffect, useState } from 'react';
import type { useBassSound } from '../audio/useBassSound';
import type { ExerciseRun } from './exerciseRun';
import type { Step } from './steps';

export const WALKTHROUGH_SPEEDS = [
  { name: 'Slow', bpm: 60 },
  { name: 'Medium', bpm: 90 },
  { name: 'Fast', bpm: 120 },
];

/** One note of the walkthrough. */
interface Beat {
  index: number;
  midi: number;
}

/** The step's note, after any notes the exercise plays to lead up to it. */
function beatsFor(step: Step, index: number): Beat[] {
  // A sound that ends on this step's note is a lead-up, e.g. the root before a
  // mystery note. A whole chord isn't: its notes are steps of their own.
  const leadUp = step.sound?.at(-1) === step.cell.midi ? step.sound.slice(0, -1) : [];
  return [...leadUp, step.cell.midi].map((midi) => ({ index, midi }));
}

/** Plays every note of an exercise in time, one after another. */
export function useWalkthrough(sound: ReturnType<typeof useBassSound>) {
  const [run, setRun] = useState<ExerciseRun | null>(null);
  const [beatNumber, setBeatNumber] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bpm, setBpm] = useState(WALKTHROUGH_SPEEDS[0].bpm);

  const beats = run?.steps.flatMap(beatsFor) ?? [];
  const beat = beats[beatNumber];

  function start(newRun: ExerciseRun) {
    setRun(newRun);
    setBeatNumber(0);
    setPaused(false);
  }

  function stop() {
    sound.stop();
    setRun(null);
  }

  function togglePause() {
    sound.stop();
    setPaused(!paused);
  }

  useEffect(() => {
    if (!beat || paused) return;
    const seconds = 60 / bpm;
    sound.play([{ midi: beat.midi, at: 0, length: seconds }]);
    const timeout = setTimeout(() => {
      if (beatNumber + 1 < beats.length) setBeatNumber(beatNumber + 1);
      else setRun(null);
    }, seconds * 1000);
    return () => clearTimeout(timeout);
    // A new speed applies from the next note.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, beatNumber, paused]);

  /** The exercise as it looks at this note, or null when not playing. */
  const shownRun: ExerciseRun | null = run && {
    ...run,
    index: beat.index,
    foundCells: run.steps.map(({ cell }) => cell),
    awaitingSound: false,
    // Don't point to the answer during its lead-up.
    revealed: beats[beatNumber + 1]?.index !== beat.index,
  };

  return { shownRun, paused, bpm, start, stop, togglePause, setBpm };
}
