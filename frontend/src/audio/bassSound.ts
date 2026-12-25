export interface SoundNote {
  midi: number;
  /** Seconds after the sound starts */
  at: number;
  /** Seconds */
  length: number;
}

const START_DELAY_S = 0.02;
const NOTE_GAIN = 0.3;

/** Schedules plucked, bass-like notes. Returns a function that cuts them off. */
export function scheduleNotes(context: AudioContext, notes: SoundNote[]): () => void {
  const output = context.createGain();
  output.connect(context.destination);

  for (const { midi, at, length } of notes) {
    const start = context.currentTime + START_DELAY_S + at;
    const end = start + length;

    const oscillator = context.createOscillator();
    // A sawtooth's overtones keep low notes audible on small laptop speakers.
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, start);
    filter.frequency.exponentialRampToValueAtTime(350, end);

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(NOTE_GAIN, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);

    oscillator.connect(filter).connect(envelope).connect(output);
    oscillator.start(start);
    oscillator.stop(end);
  }

  return () => output.disconnect();
}
