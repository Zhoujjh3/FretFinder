import { useEffect } from 'react';
import { MIC_ERROR_MESSAGES } from '../audio/micErrors';
import { useNoteInput } from '../audio/useNoteInput';
import { midiToLabel } from '../data/notes';
import './Round.css';
import './BassInput.css';

export interface PlayedNote {
  midi: number;
  correct: boolean;
}

interface BassInputProps {
  /** Changes when a new round starts */
  roundKey: unknown;
  /** Distinct pitches still to be found this round. Leave out to hide the count. */
  octavesLeft?: number;
  /** The last played note that found a fret or was wrong, shown briefly */
  playedNote?: PlayedNote | null;
  /** Ignore the mic, e.g. while the app itself is making sound */
  paused?: boolean;
  onNotePlayed: (midi: number) => void;
}

/**
 * The "Use my bass" toggle and live readout. Holds the fast-changing mic
 * readings itself, so the fretboard doesn't re-render with each one.
 */
export default function BassInput({
  roundKey,
  octavesLeft,
  playedNote,
  paused = false,
  onNotePlayed,
}: BassInputProps) {
  const { status, error, reading, start, stop, discardPendingPluck } = useNoteInput((pluck) => {
    if (pluck.type === 'note' && !paused) onNotePlayed(pluck.midi);
  });

  // A pluck from the last round, or from the app's own sound, mustn't count.
  useEffect(() => {
    discardPendingPluck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey, paused]);

  const heardMidi = reading?.midi ?? null;

  return (
    <div className="bass-input">
      <label className="bass-input__toggle">
        <input
          type="checkbox"
          checked={status !== 'off'}
          onChange={(e) => (e.target.checked ? void start() : stop())}
        />
        Use my bass
      </label>

      {error && (
        <p className="round__feedback round__feedback--incorrect bass-input__error" role="alert">
          {MIC_ERROR_MESSAGES[error]} You can still click the frets.
        </p>
      )}

      {status !== 'off' && (
        <>
          {/* Changes many times a second, so it isn't a live region. */}
          <p className="bass-input__readout">
            {status === 'starting' ? (
              'Waiting for the microphone…'
            ) : paused ? (
              'Not listening while the sound plays'
            ) : (
              <>
                <span>
                  Hearing:{' '}
                  <strong>{heardMidi === null ? '–' : midiToLabel(heardMidi)}</strong>
                </span>
                {octavesLeft !== undefined && <span>Octaves left: {octavesLeft}</span>}
              </>
            )}
          </p>
          {playedNote !== undefined && (
            <p
              className={`round__feedback bass-input__feedback round__feedback--${
                playedNote?.correct ? 'correct' : 'incorrect'
              }`}
              role="status"
            >
              {playedNote &&
                (playedNote.correct
                  ? `Found ${midiToLabel(playedNote.midi)}`
                  : `Heard ${midiToLabel(playedNote.midi)}`)}
            </p>
          )}
        </>
      )}
    </div>
  );
}
