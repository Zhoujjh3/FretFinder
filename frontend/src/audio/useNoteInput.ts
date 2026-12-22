import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MicError } from './micErrors';
import type { MicErrorKind } from './micErrors';
import type { NoteDetector, PluckEvent, Reading } from './noteDetector';

export type MicStatus = 'off' | 'starting' | 'listening';

/**
 * Microphone note input for a component. The microphone is released on
 * stop() and on unmount. The audio code only loads on the first start().
 */
export function useNoteInput(onPluck: (pluck: PluckEvent) => void) {
  const [status, setStatus] = useState<MicStatus>('off');
  const [error, setError] = useState<MicErrorKind | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);

  const sessionRef = useRef<AbortController | null>(null);
  const detectorRef = useRef<NoteDetector | null>(null);

  // Microphone callbacks outlive renders, so always call the latest handler.
  const onPluckRef = useRef(onPluck);
  useLayoutEffect(() => {
    onPluckRef.current = onPluck;
  }, [onPluck]);

  useEffect(() => () => sessionRef.current?.abort(), []);

  function stop() {
    sessionRef.current?.abort();
    sessionRef.current = null;
    detectorRef.current = null;
    setStatus('off');
    setReading(null);
  }

  async function start() {
    sessionRef.current?.abort();
    const session = new AbortController();
    sessionRef.current = session;
    setError(null);
    setStatus('starting');

    try {
      const [{ NoteDetector }, { startMic }] = await Promise.all([
        import('./noteDetector'),
        import('./micInput'),
      ]);
      if (session.signal.aborted) return;

      const detector = new NoteDetector();
      detectorRef.current = detector;
      await startMic({
        signal: session.signal,
        onSamples: (samples, sampleRate, nowMs) => {
          const next = detector.process(samples, sampleRate, nowMs);
          if (!next) return;
          setReading(next);
          if (next.pluck) onPluckRef.current(next.pluck);
        },
        onEnded: () => {
          stop();
          setError('disconnected');
        },
      });
      if (!session.signal.aborted) setStatus('listening');
    } catch (caught) {
      if (session.signal.aborted) return;
      stop();
      setError(caught instanceof MicError ? caught.kind : 'failed');
    }
  }

  /** Forget a pluck that was heard but not named yet. */
  function discardPendingPluck() {
    detectorRef.current?.discardPendingPluck();
  }

  return { status, error, reading, start, stop, discardPendingPluck };
}
