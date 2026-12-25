import { useState } from 'react';
import { getMeter, GROOVE_NAMES, groovesFor, METERS, strongCounts } from '../audio/grooves';
import type { GrooveId, MeterId } from '../audio/grooves';
import { MAX_BPM, MIN_BPM, useBackingTrack } from '../audio/useBackingTrack';
import './Round.css';
import './BackingTrack.css';

/** Metronome and drum grooves, in a bar that stays put on every screen. */
export default function BackingTrack() {
  const [bpm, setBpm] = useState(80);
  /** What's in the BPM box, which can be half typed */
  const [bpmText, setBpmText] = useState('80');
  const [meterId, setMeterId] = useState<MeterId>('4/4');
  const [chosenGroove, setChosenGroove] = useState<GrooveId>('basic');
  const [volume, setVolume] = useState(0.7);

  const meter = getMeter(meterId);
  const strong = strongCounts(meter);
  const grooves = groovesFor(meterId);
  const grooveId = grooves.includes(chosenGroove) ? chosenGroove : 'basic';
  const { playing, currentCount, start, stop } = useBackingTrack({ bpm, meterId, grooveId, volume });

  function changeBpm(next: number) {
    setBpm(next);
    setBpmText(`${next}`);
  }

  function typeBpm(text: string) {
    setBpmText(text);
    const typed = Math.round(Number(text));
    if (typed >= MIN_BPM && typed <= MAX_BPM) setBpm(typed);
  }

  function finishTypingBpm() {
    const typed = Math.round(Number(bpmText));
    changeBpm(typed ? Math.min(MAX_BPM, Math.max(MIN_BPM, typed)) : bpm);
  }

  return (
    <section className="backing-track" aria-label="Backing track">
      <button
        type="button"
        className="round__button backing-track__play"
        onClick={playing ? stop : start}
      >
        {playing ? 'Stop' : 'Play beat'}
      </button>

      <ol className="backing-track__counts" aria-hidden="true">
        {Array.from({ length: meter.counts }, (_, count) => (
          <li
            key={count}
            className={[
              'backing-track__count',
              strong.includes(count) && 'backing-track__count--strong',
              count === currentCount && 'backing-track__count--now',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {count + 1}
          </li>
        ))}
      </ol>

      <div className="backing-track__controls">
        <label title="The speed of each count">
          BPM
          <input
            type="number"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpmText}
            onChange={(e) => typeBpm(e.target.value)}
            onBlur={finishTypingBpm}
            onKeyDown={(e) => e.key === 'Enter' && finishTypingBpm()}
          />
        </label>
        <input
          type="range"
          aria-label="BPM slider"
          min={MIN_BPM}
          max={MAX_BPM}
          value={bpm}
          onChange={(e) => changeBpm(Number(e.target.value))}
        />
        <label>
          Time
          <select value={meterId} onChange={(e) => setMeterId(e.target.value as MeterId)}>
            {METERS.map(({ id }) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sound
          <select value={grooveId} onChange={(e) => setChosenGroove(e.target.value as GrooveId)}>
            {grooves.map((id) => (
              <option key={id} value={id}>
                {GROOVE_NAMES[id]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Volume
          <input
            type="range"
            className="backing-track__volume"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
      </div>
    </section>
  );
}
