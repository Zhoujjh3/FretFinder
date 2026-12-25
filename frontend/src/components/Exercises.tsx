import { useEffect, useReducer, useRef, useState } from 'react';
import BassInput from './BassInput';
import Fretboard from './Fretboard';
import { useBassSound } from '../audio/useBassSound';
import { CHROMATIC } from '../data/notes';
import { EXERCISE_GROUPS, exerciseById } from '../exercises/exercises';
import type { ExerciseId } from '../exercises/exercises';
import { runReducer, startRun } from '../exercises/exerciseRun';
import type { ExerciseRun } from '../exercises/exerciseRun';
import { GLOSSARY } from '../exercises/glossary';
import { KEY_NAMES } from '../exercises/keys';
import { markersFor } from '../exercises/markers';
import { useWalkthrough, WALKTHROUGH_SPEEDS } from '../exercises/useWalkthrough';
import type { Fretboard as FretboardData, FretCell } from '../types';
import './Round.css';
import './GameSummary.css';
import './Exercises.css';

interface ExercisesProps {
  fretboard: FretboardData;
  fretCount: number;
  showStringLabels: boolean;
}

/** Time to read "Yes, the 5 in C is G" before the next sound plays. */
const NEXT_SOUND_DELAY_MS = 1300;
const SOUND_NOTE_GAP_S = 0.7;
const SOUND_LAST_NOTE_S = 1.1;
/** A 4th up, the usual way to move through the keys. */
const CYCLE_SEMITONES = 5;

function promptFor(run: ExerciseRun): string {
  const step = run.steps[run.index];
  if (!step) return `${run.firstTries} of ${run.steps.length} right first time`;
  if (!run.awaitingSound) return step.prompt;
  return run.index === 0 ? 'Press "Hear it" to start' : 'Listen for the next one…';
}

/** Names the note being played, e.g. "E is the 3rd of C major." */
function walkthroughText({ steps, index, revealed }: ExerciseRun): string {
  const { fact } = steps[index];
  return revealed ? fact[0].toUpperCase() + fact.slice(1) : '';
}

export default function Exercises({ fretboard, fretCount, showStringLabels }: ExercisesProps) {
  const [run, dispatch] = useReducer(runReducer, null, () => startRun('every-string', fretboard, 0));
  const [showGuide, setShowGuide] = useState(true);
  const sound = useBassSound();
  const walkthrough = useWalkthrough(sound);
  const introRef = useRef<HTMLDivElement>(null);

  const exercise = exerciseById(run.id);
  const step = run.steps[run.index];
  const isDone = !step;
  // The walkthrough leaves the player's own run as it was.
  const shownRun = walkthrough.shownRun ?? run;
  const isWalkthrough = walkthrough.shownRun !== null;
  const nextInCycle = (run.pitchClass + CYCLE_SEMITONES) % 12;

  function restart(id: ExerciseId, pitchClass: number, variant = 0) {
    walkthrough.stop();
    dispatch({ type: 'restart', run: startRun(id, fretboard, pitchClass, variant) });
  }

  function restartWithRandomNote() {
    // 1 to 11 semitones away, so it's never the same note again.
    restart(run.id, (run.pitchClass + 1 + Math.floor(Math.random() * 11)) % 12, run.variant);
  }

  function chooseExercise(id: ExerciseId) {
    restart(id, run.pitchClass);
    // The list is tall, so bring the fretboard into view.
    introRef.current?.scrollIntoView({ block: 'start' });
  }

  function startWalkthrough() {
    // Built afresh, so exercises with random notes don't give away the answers.
    walkthrough.start(startRun(run.id, fretboard, run.pitchClass, run.variant));
  }

  /** Plays the notes to find: this step's, or the ones it follows on from. */
  function playPrompt() {
    const pitches = run.steps.slice(0, run.index + 1).findLast(({ sound }) => sound)?.sound;
    if (!pitches) return;
    dispatch({ type: 'sound-played' });
    sound.play(
      pitches.map((midi, i) => ({
        midi,
        at: i * SOUND_NOTE_GAP_S,
        length: i === pitches.length - 1 ? SOUND_LAST_NOTE_S : SOUND_NOTE_GAP_S,
      })),
    );
  }

  // After a right answer, the next sound plays by itself.
  useEffect(() => {
    if (!run.awaitingSound || run.index === 0 || isDone || isWalkthrough) return;
    const timeout = setTimeout(playPrompt, NEXT_SOUND_DELAY_MS);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.awaitingSound, run.index, run.steps, isWalkthrough]);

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
      <div className="exercises__groups">
        {EXERCISE_GROUPS.map(({ name, ids }) => (
          <section key={name} className="exercises__group">
            <h2>{name}</h2>
            <div className="exercises__choices">
              {ids.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="exercises__choice"
                  aria-pressed={id === run.id}
                  onClick={() => chooseExercise(id)}
                >
                  {exerciseById(id).name}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="exercises__intro" ref={introRef}>
        <div className="exercises__how-to">
          <h2>{exercise.name}</h2>
          <p>{exercise.point}</p>
          <p>{exercise.howTo}</p>
        </div>
        <div className="exercises__picker">
          {exercise.variants && (
            <select
              aria-label="Version"
              value={run.variant}
              onChange={(e) => restart(run.id, run.pitchClass, Number(e.target.value))}
            >
              {exercise.variants.map((label, i) => (
                <option key={label} value={i}>
                  {label}
                </option>
              ))}
            </select>
          )}
          {exercise.pickerLabel && (
            <>
              <label>
                {exercise.pickerLabel}
                <select
                  value={run.pitchClass}
                  onChange={(e) => restart(run.id, Number(e.target.value), run.variant)}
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
            </>
          )}
        </div>
        <details className="exercises__terms">
          <summary>What the words mean</summary>
          <dl>
            {exercise.terms.map((id) => (
              <div key={id}>
                <dt>{GLOSSARY[id].term}</dt>
                <dd>{GLOSSARY[id].meaning}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>

      <div className="round__header">
        <span>
          {isDone && !isWalkthrough
            ? 'Finished'
            : `Note ${shownRun.index + 1} / ${shownRun.steps.length}`}
        </span>
        <span>{isWalkthrough ? 'Walkthrough' : `Right first time: ${run.firstTries}`}</span>
      </div>

      <p className="round__prompt exercises__prompt">{promptFor(shownRun)}</p>
      <p
        className={`round__feedback exercises__feedback round__feedback--${
          isWalkthrough || run.feedback?.correct ? 'correct' : 'incorrect'
        }`}
        role="status"
      >
        {isWalkthrough ? walkthroughText(shownRun) : run.feedback?.text}
      </p>

      <Fretboard
        fretboard={fretboard}
        fretCount={fretCount}
        markers={markersFor(shownRun, showGuide || isWalkthrough)}
        interactive={!isDone && !isWalkthrough}
        onCellClick={handleCellClick}
        showStringLabels={showStringLabels}
      />

      <div className="exercises__actions">
        {isWalkthrough ? (
          <>
            <button type="button" className="round__button" onClick={walkthrough.togglePause}>
              {walkthrough.paused ? 'Resume' : 'Pause'}
            </button>
            <button
              type="button"
              className="round__button round__button--ghost"
              onClick={walkthrough.stop}
            >
              Stop
            </button>
            <label className="exercises__speed">
              Speed
              <select
                value={walkthrough.bpm}
                onChange={(e) => walkthrough.setBpm(Number(e.target.value))}
              >
                {WALKTHROUGH_SPEEDS.map(({ name, bpm }) => (
                  <option key={bpm} value={bpm}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : isDone ? (
          <>
            <button
              type="button"
              className="round__button"
              onClick={() => restart(run.id, run.pitchClass, run.variant)}
            >
              Go again
            </button>
            {exercise.pickerLabel && (
              <button
                type="button"
                className="round__button round__button--ghost"
                onClick={() => restart(run.id, nextInCycle, run.variant)}
              >
                {`Next: ${KEY_NAMES[nextInCycle]}`}
              </button>
            )}
          </>
        ) : (
          <>
            {exercise.isEar && (
              <button type="button" className="round__button" onClick={playPrompt}>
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
        {!isWalkthrough && (
          <>
            <button
              type="button"
              className="round__button round__button--ghost"
              onClick={startWalkthrough}
            >
              Walk me through it
            </button>
            <label className="bass-input__toggle">
              <input
                type="checkbox"
                checked={showGuide}
                onChange={(e) => setShowGuide(e.target.checked)}
              />
              Show the guide
            </label>
          </>
        )}
      </div>

      <BassInput
        roundKey={run.steps}
        paused={sound.playing || isWalkthrough}
        onNotePlayed={(midi) => dispatch({ type: 'answer', midi })}
      />

      <p className="exercises__notes">
        {exercise.micNote}
        {exercise.source && (
          <>
            <br />
            {exercise.source.text}{' '}
            <a href={exercise.source.url} target="_blank" rel="noreferrer">
              {exercise.source.site}
            </a>
          </>
        )}
      </p>
    </div>
  );
}
