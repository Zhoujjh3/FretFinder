import type { FretCell, Marker } from '../types';
import type { ExerciseRun } from './exerciseRun';
import { exerciseById } from './exercises';

/** What the fretboard shows at this point in a run. */
export function markersFor(run: ExerciseRun, showGuide: boolean): Marker[] {
  const step = run.steps[run.index];
  // Once finished, leave the last notes on the fretboard.
  const shown = step ?? run.steps[run.steps.length - 1];
  const previous = run.steps[run.index - 1];

  // Later entries replace earlier ones on the same fret.
  const markers: Marker[] = [];
  const mark = ({ row, col }: FretCell, state: Marker['state'], label?: string) =>
    markers.push({ row, col, state, label });

  // Ear exercises always show their root, since that's the note they play first.
  const showHome = showGuide || exerciseById(run.id).isEar;
  shown.map?.forEach(({ cell, label, isHome }) => {
    if (isHome ? showHome : showGuide) mark(cell, isHome ? 'home' : 'guide', label);
  });

  run.steps.slice(0, run.index).forEach(({ group, foundLabel }, i) => {
    if (group === shown.group) mark(run.foundCells[i], 'correct', foundLabel);
  });
  // On a map that stays the same, also keep the last answer in view.
  if (step?.map && previous && previous.map === step.map && previous.group !== step.group) {
    mark(run.foundCells[run.index - 1], 'correct', previous.foundLabel);
  }

  if (showGuide && step && !step.map) {
    run.steps
      .slice(run.index + 1)
      .filter(({ group }) => group === step.group)
      .forEach(({ cell, label }) => mark(cell, 'guide', label));
  }
  if (step && (run.revealed || (showGuide && !step.map))) mark(step.cell, 'next', step.label);
  if (run.wrongCell) mark(run.wrongCell, 'incorrect');
  return markers;
}
