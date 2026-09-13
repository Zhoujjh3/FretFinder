import { useMemo, useState } from 'react';
import { buildFretboard, DEFAULT_FRET_COUNT } from './data/fretboard';
import { DEFAULT_ROUND_COUNT } from './game/gameEngine';
import ModeSelect from './components/ModeSelect';
import Mode1Round from './components/Mode1Round';
import Mode2Round from './components/Mode2Round';
import GameSummary from './components/GameSummary';
import type { GameMode, Screen } from './types';

interface GameResult {
  mode: GameMode;
  score: number;
  total: number;
}

export default function App() {
  const fretboard = useMemo(() => buildFretboard(DEFAULT_FRET_COUNT), []);
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('mode1');
  const [lastResult, setLastResult] = useState<GameResult | null>(null);

  function startGame(selectedMode: GameMode) {
    setMode(selectedMode);
    setScreen(selectedMode);
  }

  function handleGameComplete(score: number, total: number) {
    setLastResult({ mode, score, total });
    setScreen('summary');
  }

  return (
    <main>
      {screen === 'menu' && <ModeSelect onSelect={startGame} />}

      {screen === 'mode1' && (
        <Mode1Round
          fretboard={fretboard}
          fretCount={DEFAULT_FRET_COUNT}
          roundCount={DEFAULT_ROUND_COUNT}
          onGameComplete={handleGameComplete}
        />
      )}

      {screen === 'mode2' && (
        <Mode2Round
          fretboard={fretboard}
          fretCount={DEFAULT_FRET_COUNT}
          roundCount={DEFAULT_ROUND_COUNT}
          onGameComplete={handleGameComplete}
        />
      )}

      {screen === 'summary' && lastResult && (
        <GameSummary
          score={lastResult.score}
          total={lastResult.total}
          onPlayAgain={() => startGame(lastResult.mode)}
          onMenu={() => setScreen('menu')}
        />
      )}
    </main>
  );
}
