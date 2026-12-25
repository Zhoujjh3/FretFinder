import { useMemo, useState } from 'react';
import { buildFretboard, DEFAULT_FRET_COUNT, MARKED_FRETS } from './data/fretboard';
import { DEFAULT_ROUND_COUNT } from './game/gameEngine';
import AppTabs from './components/AppTabs';
import BackingTrack from './components/BackingTrack';
import Exercises from './components/Exercises';
import ModeSelect from './components/ModeSelect';
import Mode1Round from './components/Mode1Round';
import Mode2Round from './components/Mode2Round';
import GameSummary from './components/GameSummary';
import type { GameMode, Mode1Variant, Screen } from './types';

interface GameResult {
  mode: GameMode;
  variant: Mode1Variant;
  score: number;
  total: number;
}

export default function App() {
  const fretboard = useMemo(() => buildFretboard(DEFAULT_FRET_COUNT), []);
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('mode1');
  const [mode1Variant, setMode1Variant] = useState<Mode1Variant>('all');
  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [showStringLabels, setShowStringLabels] = useState(true);

  function startMode1(variant: Mode1Variant) {
    setMode('mode1');
    setMode1Variant(variant);
    setScreen('mode1');
  }

  function startMode2() {
    setMode('mode2');
    setScreen('mode2');
  }

  function handleGameComplete(score: number, total: number) {
    setLastResult({ mode, variant: mode1Variant, score, total });
    setScreen('summary');
  }

  function playAgain() {
    if (!lastResult) return;
    if (lastResult.mode === 'mode1') startMode1(lastResult.variant);
    else startMode2();
  }

  return (
    <main>
      {(screen === 'menu' || screen === 'exercises') && (
        <AppTabs current={screen} onSelect={setScreen} />
      )}

      {screen === 'menu' && (
        <ModeSelect
          onSelectMode1={startMode1}
          onSelectMode2={startMode2}
          showStringLabels={showStringLabels}
          onToggleStringLabels={setShowStringLabels}
        />
      )}

      {screen === 'exercises' && (
        <Exercises
          fretboard={fretboard}
          fretCount={DEFAULT_FRET_COUNT}
          showStringLabels={showStringLabels}
        />
      )}

      {screen === 'mode1' && (
        <Mode1Round
          fretboard={fretboard}
          fretCount={DEFAULT_FRET_COUNT}
          roundCount={DEFAULT_ROUND_COUNT}
          fretFilter={mode1Variant === 'markers' ? MARKED_FRETS : undefined}
          showStringLabels={showStringLabels}
          onGameComplete={handleGameComplete}
        />
      )}

      {screen === 'mode2' && (
        <Mode2Round
          fretboard={fretboard}
          fretCount={DEFAULT_FRET_COUNT}
          roundCount={DEFAULT_ROUND_COUNT}
          showStringLabels={showStringLabels}
          onGameComplete={handleGameComplete}
        />
      )}

      {screen === 'summary' && lastResult && (
        <GameSummary
          score={lastResult.score}
          total={lastResult.total}
          onPlayAgain={playAgain}
          onMenu={() => setScreen('menu')}
        />
      )}

      <BackingTrack />
    </main>
  );
}
