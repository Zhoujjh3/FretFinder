import { useEffect, useMemo, useReducer, useState } from 'react';
import BassInput from './BassInput';
import Fretboard from './Fretboard';
import { useBassSound } from '../audio/useBassSound';
import { CHROMATIC } from '../data/notes';
import { EXERCISES, KEY_NAMES, noteName, scaleCells } from '../exercises/exercises';
import type { ExerciseId } from '../exercises/exercises';
import { runReducer, startRun } from '../exercises/exerciseRun';
import type { ExerciseRun } from '../exercises/exerciseRun';
import type { Fretboard as FretboardData, FretCell, Marker } from '../types';
import './ModeSelect.css';
import './Round.css';
import './GameSummary.css';
import './Exercises.css';

interface ExercisesProps {
  fretboard: FretboardData;
  fretCount: number;
  showStringLabels: boolean;
}

/** Time to read "Yes, the 5 in C is G" before the next mystery note plays. */
const NEXT_SOUND_DELAY_MS = 1300;

function promptFor(run: ExerciseRun): string {
  const step = run.steps[run.index];
  if (!step) return `${run.firstTries} of ${run.steps.length} right first time`;
  if (run.id === 'every-string') {
    return `Play ${noteName(step.cell.midi)} on the ${step.cell.string} string`;
  }
  if (run.id === 'call-number') return `Key of ${KEY_NAMES[run.pitchClass]}: play the ${step.number}`;
  if (!run.awaitingSound) return 'Which note came after the root?';
  return run.index === 0 ? 'Press "Hear it" to start' : 'Listen for the next note…';
}

function markersFor(run: ExerciseRun, scale: FretCell[], showGuide: boolean): Marker[] {
  const step = run.steps[run.index];
  // Later entries replace earlier ones on the same fret.
  const markers: Marker[] = [];
  const mark = ({ row, col }: FretCell, state: Marker['state'], label?: string) =>
    markers.push({ row, col, state, label });

  if (run.id === 'every-string') {
    if (showGuide) run.steps.slice(run.index + 1).forEach(({ cell }) => mark(cell, 'guide'));
    run.steps.slice(0, run.index).forEach(({ cell }) => mark(cell, 'correct'));
  } else {
    if (showGuide) scale.forEach((cell, i) => mark(cell, i === 0 ? 'home' : 'guide', `${i + 1}`));
    // The ear exercise always shows its root, since that's the note it plays first.
    else if (run.id === 'hear-find') mark(scale[0], 'home', '1');
    const found = run.steps[run.index - 1];
    if (found) run.foundCells.forEach((cell) => mark(cell, 'correct', `${found.number}`));
  }

  if (step && (run.revealed || (showGuide && run.id === 'every-string'))) {
    mark(step.cell, 'next', step.number === null ? undefined : `${step.number}`);
  }
  if (run.wrongCell) mark(run.wrongCell, 'incorrect');
  return markers;
}

export default function Exercises({ fretboard, fretCount, showStringLabels }: ExercisesProps) {
  const [run, dispatch] = useReducer(runReducer, null, () => startRun('every-string', fretboard, 0));
  const [showGuide, setShowGuide] = useState(true);
  const sound = useBassSound();

  const exercise = EXERCISES.find(({ id }) => id === run.id)!;
  const scale = useMemo(() => scaleCells(fretboard, run.pitchClass), [fretboard, run.pitchClass]);
  const step = run.steps[run.index];
  const isDone = !step;
  const isEar = run.id === 'hear-find';

  function restart(id: ExerciseId, pitchClass: number) {
    sound.stop();
    dispatch({ type: 'restart', run: startRun(id, fretboard, pitchClass) });
  }

  function restartWithRandomNote() {
    // 1 to 11 semitones away, so it's never the same note again.
    restart(run.id, (run.pitchClass + 1 + Math.floor(Math.random() * 11)) % 12);
  }

  function playMysteryNote() {
    if (!step) return;
    dispatch({ type: 'sound-played' });
    sound.play([
      { midi: scale[0].midi, at: 0, length: 0.8 },
      { midi: step.cell.midi, at: 0.8, length: 1.1 },
    ]);
  }

  // After a right answer, the next mystery note plays by itself.
  useEffect(() => {
    if (!run.awaitingSound || run.index === 0 || isDone) return;
    const timeout = setTimeout(playMysteryNote, NEXT_SOUND_DELAY_MS);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.awaitingSound, run.index, run.steps]);

  function handleCellClick(cell: FretCell) {
    if (run.awaitingSound) return;
    sound.play([{ midi: cell.midi, at: 0, length: 0.7 }]);
    dispatch({ type: 'answer', midi: cell.midi, cell });
  }

  function revealAnswer() {
    if (!step) return;
    sound.play([{ midi: step.cell.midi, at: 0, length: 0.9 }]);
    dispatch({ type: 'reveal' });
  }

  return (
    <div className="round">
      <div className="exercises__cards">
        {EXERCISES.map(({ id, name, summary }) => (
          <button
            key={id}
            type="button"
            className="mode-card exercises__card"
            aria-pressed={id === run.id}
            onClick={() => restart(id, run.pitchClass)}
          >
            <h2>{name}</h2>
            <p>{summary}</p>
          </button>
        ))}
      </div>

      <div className="exercises__intro">
        <p>{exercise.howTo}</p>
        <div className="exercises__picker">
          <label>
            {exercise.pickerLabel}
            <select
              value={run.pitchClass}
              onChange={(e) => restart(run.id, Number(e.target.value))}
            >
              {CHROMATIC.map(({ pitchClass, display }) => (
                <option key={pitchClass} value={pitchClass}>
                  {run.id === 'every-string' ? display : KEY_NAMES[pitchClass]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="round__button round__button--ghost"
            onClick={restartWithRandomNote}
          >
            Random
          </button>
        </div>
      </div>

      <div className="round__header">
        <span>
          {isDone ? 'Finished' : `Note ${run.index + 1} / ${run.steps.length}`}
        </span>
        <span>Right first time: {run.firstTries}</span>
      </div>

      <p className="round__prompt exercises__prompt">{promptFor(run)}</p>
      <p
        className={`round__feedback exercises__feedback round__feedback--${
          run.feedback?.correct ? 'correct' : 'incorrect'
        }`}
        role="status"
      >
        {run.feedback?.text}
      </p>

      <Fretboard
        fretboard={fretboard}
        fretCount={fretCount}
        markers={markersFor(run, scale, showGuide)}
        interactive={!isDone}
        onCellClick={handleCellClick}
        showStringLabels={showStringLabels}
      />

      <div className="exercises__actions">
        {isDone ? (
          <>
            <button
              type="button"
              className="round__button"
              onClick={() => restart(run.id, run.pitchClass)}
            >
              Go again
            </button>
            <button
              type="button"
              className="round__button round__button--ghost"
              onClick={restartWithRandomNote}
            >
              {run.id === 'every-string' ? 'New note' : 'New key'}
            </button>
          </>
        ) : (
          <>
            {isEar && (
              <button type="button" className="round__button" onClick={playMysteryNote}>
                {run.index === 0 && run.awaitingSound ? 'Hear it' : 'Hear it again'}
              </button>
            )}
            <button
              type="button"
              className="round__button round__button--ghost"
              onClick={revealAnswer}
              disabled={run.awaitingSound}
            >
              Show me this one
            </button>
          </>
        )}
        <label className="bass-input__toggle">
          <input
            type="checkbox"
            checked={showGuide}
            onChange={(e) => setShowGuide(e.target.checked)}
          />
          Show the guide
        </label>
      </div>

      <BassInput
        roundKey={run.steps}
        paused={sound.playing}
        onNotePlayed={(midi) => dispatch({ type: 'answer', midi })}
      />

      <p className="exercises__notes">
        {exercise.micNote}
        <br />
        {exercise.source.text}{' '}
        <a href={exercise.source.url} target="_blank" rel="noreferrer">
          {exercise.source.site}
        </a>
      </p>
    </div>
  );
}
