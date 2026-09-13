import { useMemo, useState } from 'react';
import Fretboard from './Fretboard';
import { buildMode1RoundQueue } from '../game/gameEngine';
import { checkMode1Answer } from '../game/answerCheck';
import type { Fretboard as FretboardData, Marker } from '../types';
import './Round.css';

interface Mode1RoundProps {
  fretboard: FretboardData;
  fretCount: number;
  roundCount: number;
  /** Restricts targeted frets (e.g. to MARKED_FRETS). Omit for all frets. */
  fretFilter?: number[];
  showStringLabels: boolean;
  onGameComplete: (score: number, total: number) => void;
}

type Feedback = 'idle' | 'correct' | 'incorrect';

export default function Mode1Round({
  fretboard,
  fretCount,
  roundCount,
  fretFilter,
  showStringLabels,
  onGameComplete,
}: Mode1RoundProps) {
  const queue = useMemo(
    () => buildMode1RoundQueue(fretboard, roundCount, fretFilter),
    [fretboard, roundCount, fretFilter],
  );

  const [roundIndex, setRoundIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>('idle');
  const [naturalInput, setNaturalInput] = useState('');
  const [sharpInput, setSharpInput] = useState('');
  const [flatInput, setFlatInput] = useState('');

  const cell = queue[roundIndex];

  const markers: Marker[] = [
    {
      row: cell.row,
      col: cell.col,
      state: feedback === 'idle' ? 'target' : feedback,
    },
  ];

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (feedback !== 'idle') return;

    const result = checkMode1Answer(cell, { naturalInput, sharpInput, flatInput });
    if (result.correct) setScore((s) => s + 1);
    setFeedback(result.correct ? 'correct' : 'incorrect');
  }

  function handleNext() {
    const isLastRound = roundIndex + 1 >= queue.length;
    if (isLastRound) {
      onGameComplete(score, queue.length);
      return;
    }
    setRoundIndex((i) => i + 1);
    setFeedback('idle');
    setNaturalInput('');
    setSharpInput('');
    setFlatInput('');
  }

  const answerLabel = cell.isNatural
    ? cell.natural
    : `${cell.sharp} / ${cell.flat}`;

  return (
    <div className="round">
      <div className="round__header">
        <span>
          Round {roundIndex + 1} / {queue.length}
        </span>
        <span>Score: {score}</span>
      </div>

      <p className="round__prompt">
        What note is marked on the <strong>{cell.string}</strong> string?
      </p>

      <Fretboard
        fretboard={fretboard}
        fretCount={fretCount}
        markers={markers}
        showStringLabels={showStringLabels}
      />

      <form className="round__form" onSubmit={handleSubmit}>
        {cell.isNatural ? (
          <input
            className="round__input"
            type="text"
            placeholder="Note name (e.g. C)"
            value={naturalInput}
            onChange={(e) => setNaturalInput(e.target.value)}
            disabled={feedback !== 'idle'}
            autoFocus
          />
        ) : (
          <div className="round__input-pair">
            <input
              className="round__input"
              type="text"
              placeholder="Sharp name (e.g. C#)"
              value={sharpInput}
              onChange={(e) => setSharpInput(e.target.value)}
              disabled={feedback !== 'idle'}
              autoFocus
            />
            <input
              className="round__input"
              type="text"
              placeholder="Flat name (e.g. Db)"
              value={flatInput}
              onChange={(e) => setFlatInput(e.target.value)}
              disabled={feedback !== 'idle'}
            />
          </div>
        )}

        {feedback === 'idle' && (
          <button type="submit" className="round__button">
            Submit
          </button>
        )}
      </form>

      {feedback === 'correct' && (
        <p className="round__feedback round__feedback--correct">Correct! It's {answerLabel}.</p>
      )}
      {feedback === 'incorrect' && (
        <p className="round__feedback round__feedback--incorrect">
          Not quite — that fret is {answerLabel}.
        </p>
      )}

      {feedback !== 'idle' && (
        <button type="button" className="round__button" onClick={handleNext}>
          {roundIndex + 1 >= queue.length ? 'See results' : 'Next'}
        </button>
      )}
    </div>
  );
}
