import { useEffect, useMemo, useRef } from 'react';
import { SINGLE_INLAY_FRETS, DOUBLE_INLAY_FRETS } from '../data/fretboard';
import type { Fretboard as FretboardData, FretCell, Marker } from '../types';
import './Fretboard.css';

const SINGLE_INLAY_FRET_SET = new Set(SINGLE_INLAY_FRETS);
const DOUBLE_INLAY_FRET_SET = new Set(DOUBLE_INLAY_FRETS);

interface FretboardProps {
  fretboard: FretboardData;
  fretCount: number;
  markers: Marker[];
  interactive?: boolean;
  onCellClick?: (cell: FretCell) => void;
  /** Whether to show the G/D/A/E labels next to each string. Default true. */
  showStringLabels?: boolean;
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
  showStringLabels = true,
}: FretboardProps) {
  const markerLookup = useMemo(() => {
    const map = new Map<string, Marker>();
    for (const marker of markers) {
      map.set(markerKey(marker.row, marker.col), marker);
    }
    return map;
  }, [markers]);

  const frets = useMemo(
    () => Array.from({ length: fretCount + 1 }, (_, fret) => fret),
    [fretCount],
  );

  // On a narrow screen, scroll sideways to keep the next note in view.
  const boardRef = useRef<HTMLDivElement>(null);
  const nextCol = markers.find(({ state }) => state === 'next')?.col;
  useEffect(() => {
    const board = boardRef.current;
    const cell = board?.querySelector('.marker--next')?.closest('button');
    if (!board || !cell) return;
    const offset = cell.getBoundingClientRect().left - board.getBoundingClientRect().left;
    board.scrollLeft += offset - (board.clientWidth - cell.clientWidth) / 2;
  }, [nextCol]);

  return (
    <div
      ref={boardRef}
      className="fretboard"
      style={{ gridTemplateColumns: `56px 64px repeat(${fretCount}, minmax(44px, 1fr))` }}
    >
      {/* header row */}
      <div className="fretboard__corner" />
      <div className="fretboard__fret-label fretboard__fret-label--open">open</div>
      {frets.slice(1).map((fret) => (
        <div key={`h-${fret}`} className="fretboard__fret-label">
          {fret}
          {SINGLE_INLAY_FRET_SET.has(fret) && <span className="fretboard__inlay" />}
          {DOUBLE_INLAY_FRET_SET.has(fret) && (
            <span className="fretboard__inlay fretboard__inlay--double" />
          )}
        </div>
      ))}

      {/* string rows */}
      {fretboard.map((row, rowIndex) => (
        <div className="fretboard__row" key={`row-${rowIndex}`}>
          <div className="fretboard__string-label">{showStringLabels ? row[0].string : ''}</div>
          {row.map((cell) => {
            const marker = markerLookup.get(markerKey(cell.row, cell.col));
            const state = marker?.state ?? 'hidden';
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
                aria-label={`${cell.string} string, ${isOpen ? 'open' : `fret ${cell.fret}`}${
                  marker?.label ? `, marked ${marker.label}` : ''
                }`}
              >
                {state !== 'hidden' && (
                  <span className={`marker marker--${state}`}>
                    {marker?.label ?? (state === 'correct' ? shortLabel(cell) : '')}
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
