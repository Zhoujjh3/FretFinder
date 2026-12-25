import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { audioActivity } from './audioActivity';
import { playHit } from './drumSounds';
import { getMeter, getPattern, hitsAt } from './grooves';
import type { GrooveId, MeterId } from './grooves';

export const MIN_BPM = 30;
export const MAX_BPM = 300;

export interface BackingTrackSettings {
  bpm: number;
  meterId: MeterId;
  grooveId: GrooveId;
  /** 0 to 1 */
  volume: number;
}

const TICK_MS = 25;
/** How far ahead sounds are scheduled, so a busy page can't make the beat stumble. */
const LOOKAHEAD_S = 0.15;
/** Browsers slow timers to about one a second while the tab is hidden. */
const HIDDEN_LOOKAHEAD_S = 1.5;
const START_DELAY_S = 0.08;

/**
 * Loops a groove until stopped. Tempo changes apply from the next step, and
 * time signature and groove changes from the next count.
 */
export function useBackingTrack(settings: BackingTrackSettings) {
  const [playing, setPlaying] = useState(false);
  /** The count sounding now, from 0. Null when stopped. */
  const [currentCount, setCurrentCount] = useState<number | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const outputRef = useRef<GainNode | null>(null);

  // The scheduler outlives renders, so it always reads the latest settings.
  const settingsRef = useRef(settings);
  useLayoutEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    const output = outputRef.current;
    output?.gain.setTargetAtTime(settings.volume, output.context.currentTime, 0.02);
  }, [settings.volume]);

  useEffect(() => () => stopRef.current?.(), []);

  function stop() {
    stopRef.current?.();
    stopRef.current = null;
    outputRef.current = null;
    setPlaying(false);
    setCurrentCount(null);
  }

  function start() {
    if (!window.AudioContext) return;
    stopRef.current?.();

    const context = new AudioContext();
    void context.resume();
    const output = context.createGain();
    output.gain.value = settingsRef.current.volume;
    output.connect(context.destination);
    outputRef.current = output;

    let { meterId, grooveId } = settingsRef.current;
    let count = 0;
    let stepInCount = 0;
    let nextStepAt = context.currentTime + START_DELAY_S;
    const upcomingCounts: { count: number; at: number }[] = [];

    function scheduleStep() {
      if (stepInCount === 0) {
        const latest = settingsRef.current;
        if (latest.meterId !== meterId) count = 0;
        ({ meterId, grooveId } = latest);
        upcomingCounts.push({ count, at: nextStepAt });
      }
      const pattern = getPattern(meterId, grooveId);
      for (const { voice, level } of hitsAt(pattern, count * pattern.stepsPerCount + stepInCount)) {
        playHit(context, output, voice, level, nextStepAt, audioActivity.micListening);
      }

      nextStepAt += 60 / settingsRef.current.bpm / pattern.stepsPerCount;
      stepInCount += 1;
      if (stepInCount === pattern.stepsPerCount) {
        stepInCount = 0;
        count = (count + 1) % getMeter(meterId).counts;
      }
    }

    function tick() {
      // After a stall, such as the computer sleeping, carry on from now.
      if (nextStepAt < context.currentTime) nextStepAt = context.currentTime;
      const lookahead = document.hidden ? HIDDEN_LOOKAHEAD_S : LOOKAHEAD_S;
      while (nextStepAt < context.currentTime + lookahead) scheduleStep();
    }

    let frame = 0;
    function showCount() {
      const heardAt = context.currentTime - (context.outputLatency || 0);
      let latest: number | null = null;
      while (upcomingCounts.length > 0 && upcomingCounts[0].at <= heardAt) {
        latest = upcomingCounts.shift()!.count;
      }
      if (latest !== null) setCurrentCount(latest);
      frame = requestAnimationFrame(showCount);
    }

    tick();
    showCount();
    const timer = setInterval(tick, TICK_MS);
    document.addEventListener('visibilitychange', tick);
    audioActivity.beatPlaying = true;
    setPlaying(true);

    stopRef.current = () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', tick);
      audioActivity.beatPlaying = false;
      void context.close();
    };
  }

  return { playing, currentCount, start, stop };
}
