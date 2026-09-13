import { useMemo } from 'react';
import type { Fretboard as FretboardData, FretCell, Marker, MarkerState } from '../types';
import './Fretboard.css';

const SINGLE_INLAY_FRETS = new Set([3, 5, 7, 9, 15]);
const DOUBLE_INLAY_FRETS = new Set([12]);

interface FretboardProps {
  fretboard: FretboardData;
  fretCount: number;
  markers: Marker[];
  interactive?: boolean;
  onCellClick?: (cell: FretCell) => void;
}

function markerKey(row: number, col: number) {
  return `${row}-${col}`;
}

function shortLabel(cell: FretCell): string {
  if (cell.isNatural) return cell.natural ?? '';
  return `${cell.sharp}/${cell.flat}`;
}

export default function Fretboard({
  fretboard,
  fretCount,
  markers,
  interactive = false,
  onCellClick,
}: FretboardProps) {
  const markerLookup = useMemo(() => {
    const map = new Map<string, MarkerState>();
    for (const marker of markers) {
      map.set(markerKey(marker.row, marker.col), marker.state);
    }
    return map;
  }, [markers]);

  const frets = useMemo(
    () => Array.from({ length: fretCount + 1 }, (_, fret) => fret),
    [fretCount],
  );

  return (
    <div
      className="fretboard"
      style={{ gridTemplateColumns: `56px 64px repeat(${fretCount}, minmax(44px, 1fr))` }}
    >
      {/* header row */}
      <div className="fretboard__corner" />
      <div className="fretboard__fret-label fretboard__fret-label--open">open</div>
      {frets.slice(1).map((fret) => (
        <div key={`h-${fret}`} className="fretboard__fret-label">
          {fret}
          {SINGLE_INLAY_FRETS.has(fret) && <span className="fretboard__inlay" />}
          {DOUBLE_INLAY_FRETS.has(fret) && (
            <span className="fretboard__inlay fretboard__inlay--double" />
          )}
        </div>
      ))}

      {/* string rows */}
      {fretboard.map((row, rowIndex) => (
        <div className="fretboard__row" key={`row-${rowIndex}`}>
          <div className="fretboard__string-label">{row[0].string}</div>
          {row.map((cell) => {
            const state = markerLookup.get(markerKey(cell.row, cell.col)) ?? 'hidden';
            const isOpen = cell.fret === 0;
            const classNames = [
              'fretboard__cell',
              isOpen ? 'fretboard__cell--open' : 'fretboard__cell--fret',
              interactive ? 'fretboard__cell--interactive' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={`cell-${cell.row}-${cell.col}`}
                type="button"
                className={classNames}
                disabled={!interactive}
                onClick={() => onCellClick?.(cell)}
                aria-label={`${cell.string} string, ${isOpen ? 'open' : `fret ${cell.fret}`}`}
              >
                {state !== 'hidden' && (
                  <span className={`marker marker--${state}`}>
                    {state === 'correct' ? shortLabel(cell) : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
