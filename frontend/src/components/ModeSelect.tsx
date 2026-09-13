import type { Mode1Variant } from '../types';
import './ModeSelect.css';

interface ModeSelectProps {
  onSelectMode1: (variant: Mode1Variant) => void;
  onSelectMode2: () => void;
  showStringLabels: boolean;
  onToggleStringLabels: (value: boolean) => void;
}

export default function ModeSelect({
  onSelectMode1,
  onSelectMode2,
  showStringLabels,
  onToggleStringLabels,
}: ModeSelectProps) {
  return (
    <div className="mode-select">
      <h1>Bass Fret Finder</h1>
      <p className="mode-select__subtitle">
        Learn the notes on a 4-string bass fretboard, flash-card style.
      </p>

      <label className="mode-select__toggle">
        <input
          type="checkbox"
          checked={showStringLabels}
          onChange={(e) => onToggleStringLabels(e.target.checked)}
        />
        Show string labels (G/D/A/E)
      </label>

      <div className="mode-select__cards">
        <button type="button" className="mode-card" onClick={() => onSelectMode1('all')}>
          <h2>Name the Fret</h2>
          <p>A fret is highlighted on the board. Type the note that plays there.</p>
        </button>

        <button type="button" className="mode-card" onClick={() => onSelectMode1('markers')}>
          <h2>Name the Fret — Marker Frets</h2>
          <p>Same as above, but only targets the marked frets (3, 5, 7, 9, 12, 15).</p>
        </button>

        <button type="button" className="mode-card" onClick={onSelectMode2}>
          <h2>Find the Note</h2>
          <p>A note is named. Click every fret on the board where that note lives.</p>
        </button>
      </div>
    </div>
  );
}
