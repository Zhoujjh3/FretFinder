import { useReducer } from 'react';
import { MIC_ERROR_MESSAGES } from '../audio/micErrors';
import { DETECTION } from '../audio/noteDetector';
import type { Reading } from '../audio/noteDetector';
import { useNoteInput } from '../audio/useNoteInput';
import type { MicStatus } from '../audio/useNoteInput';
import { midiToLabel } from '../data/notes';
import {
  GUIDED_STEPS,
  guidedCheckReducer,
  INITIAL_GUIDED_CHECK,
  judge,
  PLUCKS_PER_STEP,
} from '../audio/guidedCheck';
import type { Verdict } from '../audio/guidedCheck';
import './Round.css';
import './GameSummary.css';
import './MicCheck.css';

const VERDICT_LABELS: Record<Verdict, string> = {
  right: 'Right',
  'wrong-octave': 'Wrong octave',
  wrong: 'Wrong note',
};

const METER_MIN_DB = -60;

/** Position on the level meter, 0-100. Decibels match how loudness is heard. */
function meterPercent(level: number): number {
  const db = 20 * Math.log10(Math.max(level, 1e-6));
  return Math.min(100, Math.max(0, (1 - db / METER_MIN_DB) * 100));
}

function statusMessage(micStatus: MicStatus, reading: Reading | null): string {
  if (micStatus === 'off') return 'Microphone is off.';
  if (micStatus === 'starting') return 'Waiting for the microphone. Your browser may ask for permission.';
  switch (reading?.status) {
    case undefined:
    case 'quiet':
      return 'Too quiet. Play a note, or move closer to the microphone.';
    case 'unclear':
      return 'Sound is unclear. Play one note at a time and mute the other strings.';
    case 'out-of-range':
      return `Pitch is outside this bass range (${midiToLabel(DETECTION.MIN_MIDI)} to ${midiToLabel(DETECTION.MAX_MIDI)}).`;
    case 'settling':
      return 'Hearing a note…';
    case 'note':
      return 'Note accepted.';
  }
}

export default function MicCheck() {
  const [check, dispatch] = useReducer(guidedCheckReducer, INITIAL_GUIDED_CHECK);
  const {
    status: micStatus,
    error,
    reading,
    start,
    stop,
    discardPendingPluck,
  } = useNoteInput((pluck) => dispatch({ type: 'pluck', pluck }));

  function startCheck() {
    discardPendingPluck();
    dispatch({ type: 'start' });
  }

  function skipStep() {
    discardPendingPluck();
    dispatch({ type: 'skip' });
  }

  const listening = micStatus === 'listening';
  const level = reading?.level ?? 0;
  const step = GUIDED_STEPS[check.stepIndex];

  const verdicts = check.results.flatMap((result, i) =>
    result.heard.map((midi) => judge(midi, GUIDED_STEPS[i].expectedMidi)),
  );
  const countOf = (verdict: Verdict) => verdicts.filter((v) => v === verdict).length;
  const unclearTotal = check.results.reduce((sum, result) => sum + result.unclearCount, 0);
  const skippedTotal = check.results.filter((result) => result.skipped).length;

  return (
    <main className="round">
      <h1>Mic Check</h1>
      <p className="mic-check__intro">
        See whether your microphone hears your bass correctly. Sound is only analysed in this tab.
        It is never recorded, saved or sent anywhere.
      </p>

      {micStatus === 'off' ? (
        <button type="button" className="round__button" onClick={start}>
          Start
        </button>
      ) : (
        <button type="button" className="round__button round__button--ghost" onClick={stop}>
          Stop
        </button>
      )}
      {error && (
        <p className="round__feedback round__feedback--incorrect" role="alert">
          {MIC_ERROR_MESSAGES[error]}
        </p>
      )}

      <section className="mic-check__panel" aria-label="Live reading">
        <p className="mic-check__note">
          {reading?.midi != null ? midiToLabel(reading.midi) : '–'}
        </p>
        <p className="mic-check__status">{statusMessage(micStatus, reading)}</p>

        <dl className="mic-check__stats">
          <div>
            <dt>Frequency</dt>
            <dd>{reading?.frequency != null ? `${reading.frequency.toFixed(1)} Hz` : '–'}</dd>
          </div>
          <div>
            <dt>Cents off</dt>
            <dd>
              {reading?.cents != null
                ? `${reading.cents >= 0 ? '+' : ''}${reading.cents.toFixed(0)}`
                : '–'}
            </dd>
          </div>
          <div>
            <dt>Clarity</dt>
            <dd>{reading?.frequency != null ? `${Math.round(reading.clarity * 100)}%` : '–'}</dd>
          </div>
        </dl>

        <div
          className="mic-check__meter"
          role="meter"
          aria-label="Input level"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(meterPercent(level))}
        >
          <div className="mic-check__meter-fill" style={{ width: `${meterPercent(level)}%` }} />
          <div
            className="mic-check__meter-threshold"
            style={{ left: `${meterPercent(DETECTION.MIN_RMS)}%` }}
          />
        </div>
        <p className="mic-check__hint">Input level. The line marks the quietest sound that counts.</p>
      </section>

      <section className="mic-check__panel" aria-label="Guided check">
        <h2>Guided check</h2>

        {check.phase === 'idle' && (
          <p className="mic-check__status">
            Tune your bass first. You'll play {GUIDED_STEPS.length} notes, {PLUCKS_PER_STEP} plucks
            each. Mute the string with your hand between plucks.{' '}
            {!listening && 'Press Start above to turn on the microphone.'}
          </p>
        )}

        {check.phase === 'running' && (
          <>
            <p className="round__prompt">
              Play <strong>{step.label}</strong> ({midiToLabel(step.expectedMidi)}), pluck{' '}
              {check.results[check.stepIndex].heard.length + 1} of {PLUCKS_PER_STEP}
            </p>
            {!listening && (
              <p className="mic-check__status">Paused. Press Start above to continue.</p>
            )}
          </>
        )}

        {check.phase === 'done' && (
          <div role="status">
            <p className="summary__score">
              {countOf('right')} / {verdicts.length}
            </p>
            <p className="mic-check__status">
              plucks heard correctly. Wrong octave: {countOf('wrong-octave')}. Wrong note:{' '}
              {countOf('wrong')}. Unclear sounds: {unclearTotal}. Notes skipped: {skippedTotal}.
            </p>
          </div>
        )}

        <div className="summary__actions">
          {check.phase === 'running' && (
            <button
              type="button"
              className="round__button round__button--ghost"
              onClick={skipStep}
            >
              Skip this note
            </button>
          )}
          <button
            type="button"
            className="round__button"
            onClick={startCheck}
            disabled={!listening}
          >
            {check.phase === 'idle' ? 'Start guided check' : 'Restart check'}
          </button>
        </div>

        {check.phase !== 'idle' && (
          <table className="mic-check__results">
            <thead>
              <tr>
                <th scope="col">Play</th>
                <th scope="col">Expected</th>
                <th scope="col">Heard</th>
              </tr>
            </thead>
            <tbody>
              {GUIDED_STEPS.map(({ label, expectedMidi }, i) => {
                const { heard, unclearCount, skipped } = check.results[i];
                const isCurrent = check.phase === 'running' && i === check.stepIndex;
                return (
                  <tr key={label} className={isCurrent ? 'mic-check__row--current' : undefined}>
                    <th scope="row">{label}</th>
                    <td>{midiToLabel(expectedMidi)}</td>
                    <td>
                      {heard.map((midi, attempt) => {
                        const verdict = judge(midi, expectedMidi);
                        return (
                          <div key={attempt} className={`mic-check__verdict--${verdict}`}>
                            {midiToLabel(midi)}: {VERDICT_LABELS[verdict]}
                          </div>
                        );
                      })}
                      {unclearCount > 0 && <div>Unclear sounds: {unclearCount}</div>}
                      {skipped && <div>Skipped</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
