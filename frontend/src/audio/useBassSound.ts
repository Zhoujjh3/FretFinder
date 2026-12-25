import { useEffect, useRef, useState } from 'react';
import { scheduleNotes } from './bassSound';
import type { SoundNote } from './bassSound';

/** Extra time for the speakers and the room to go quiet. */
const TAIL_MS = 400;

/**
 * Plays notes through the speakers. `playing` stays true until they have died
 * away, so the microphone can ignore them. Starting a sound cuts off the last.
 */
export function useBassSound() {
  const [playing, setPlaying] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const cutOffRef = useRef<(() => void) | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      void contextRef.current?.close();
      contextRef.current = null;
    },
    [],
  );

  function stop() {
    clearTimeout(timerRef.current);
    cutOffRef.current?.();
    cutOffRef.current = null;
    setPlaying(false);
  }

  function play(notes: SoundNote[]) {
    if (!window.AudioContext) return;
    stop();
    const context = (contextRef.current ??= new AudioContext());
    void context.resume();
    cutOffRef.current = scheduleNotes(context, notes);
    setPlaying(true);

    const lengthMs = Math.max(...notes.map((note) => note.at + note.length)) * 1000;
    const latencyMs = (context.outputLatency || 0) * 1000;
    timerRef.current = setTimeout(() => setPlaying(false), lengthMs + latencyMs + TAIL_MS);
  }

  return { playing, play, stop };
}
