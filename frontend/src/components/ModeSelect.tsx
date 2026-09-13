import type { GameMode } from '../types';
import './ModeSelect.css';

interface ModeSelectProps {
  onSelect: (mode: GameMode) => void;
}

export default function ModeSelect({ onSelect }: ModeSelectProps) {
  return (
    <div className="mode-select">
      <h1>Bass Fret Finder</h1>
      <p className="mode-select__subtitle">
        Learn the notes on a 4-string bass fretboard, flash-card style.
      </p>

      <div className="mode-select__cards">
        <button type="button" className="mode-card" onClick={() => onSelect('mode1')}>
          <h2>Name the Fret</h2>
          <p>A fret is highlighted on the board. Type the note that plays there.</p>
        </button>

        <button type="button" className="mode-card" onClick={() => onSelect('mode2')}>
          <h2>Find the Note</h2>
          <p>A note is named. Click every fret on the board where that note lives.</p>
        </button>
      </div>
    </div>
  );
}
