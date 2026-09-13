import { useEffect, useMemo, useRef, useState } from 'react';
import Fretboard from './Fretboard';
import { buildMode2PitchClassQueue, buildMode2Round } from '../game/gameEngine';
import type { Fretboard as FretboardData, Marker } from '../types';
import './Round.css';

interface Mode2RoundProps {
  fretboard: FretboardData;
  fretCount: number;
  roundCount: number;
  showStringLabels: boolean;
  onGameComplete: (score: number, total: number) => void;
}

const ADVANCE_DELAY_MS = 500;
const INCORRECT_FLASH_MS = 450;

function cellKey(row: number, col: number) {
  return `${row}-${col}`;
}

export default function Mode2Round({
  fretboard,
  fretCount,
  roundCount,
  showStringLabels,
  onGameComplete,
}: Mode2RoundProps) {
  const pitchClassQueue = useMemo(
    () => buildMode2PitchClassQueue(roundCount),
    [roundCount],
  );

  const [roundIndex, setRoundIndex] = useState(0);
  const [foundKeys, setFoundKeys] = useState<Set<string>>(new Set());
  const [incorrectKey, setIncorrectKey] = useState<string | null>(null);

  // Running totals across the whole game. Refs avoid stale-closure issues
  // inside the setTimeout callbacks below.
  const scoreRef = useRef(0);
  const totalRef = useRef(0);

  const roundData = useMemo(
    () => buildMode2Round(fretboard, pitchClassQueue[roundIndex]),
    [fretboard, pitchClassQueue, roundIndex],
  );

  // Each round's required-cell count is added to the game total exactly once.
  useEffect(() => {
    totalRef.current += roundData.matchingCells.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIndex]);

  // Clear the transient red "incorrect" flash.
  useEffect(() => {
    if (!incorrectKey) return;
    const timeout = setTimeout(() => setIncorrectKey(null), INCORRECT_FLASH_MS);
    return () => clearTimeout(timeout);
  }, [incorrectKey]);

  // Once every matching cell for this round is found, advance automatically.
  useEffect(() => {
    if (foundKeys.size === 0 || foundKeys.size < roundData.matchingCells.length) return;

    const timeout = setTimeout(() => {
      const isLastRound = roundIndex + 1 >= pitchClassQueue.length;
      if (isLastRound) {
        onGameComplete(scoreRef.current, totalRef.current);
        return;
      }
      setRoundIndex((i) => i + 1);
      setFoundKeys(new Set());
    }, ADVANCE_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [foundKeys, roundData.matchingCells.length, roundIndex, pitchClassQueue.length, onGameComplete]);

  function handleCellClick(row: number, col: number) {
    const key = cellKey(row, col);
    if (foundKeys.has(key)) return;

    const isMatch = roundData.matchingCells.some((c) => c.row === row && c.col === col);
    if (isMatch) {
      scoreRef.current += 1;
      setFoundKeys((prev) => new Set(prev).add(key));
    } else {
      setIncorrectKey(key);
    }
  }

  const markers: Marker[] = roundData.matchingCells.map((c) => {
    const key = cellKey(c.row, c.col);
    if (foundKeys.has(key)) return { row: c.row, col: c.col, state: 'correct' };
    return { row: c.row, col: c.col, state: 'hidden' };
  });
  if (incorrectKey) {
    const [row, col] = incorrectKey.split('-').map(Number);
    markers.push({ row, col, state: 'incorrect' });
  }

  return (
    <div className="round">
      <div className="round__header">
        <span>
          Round {roundIndex + 1} / {pitchClassQueue.length}
        </span>
        <span>
          Found: {foundKeys.size} / {roundData.matchingCells.length}
        </span>
      </div>

      <p className="round__prompt">
        Click every fret that plays <strong>{roundData.label}</strong>
      </p>

      <Fretboard
        fretboard={fretboard}
        fretCount={fretCount}
        markers={markers}
        interactive
        onCellClick={(cell) => handleCellClick(cell.row, cell.col)}
        showStringLabels={showStringLabels}
      />
    </div>
  );
}
