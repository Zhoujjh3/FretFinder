import { PitchDetector } from 'pitchy';

/** Every tunable threshold for note detection lives here. */
export const DETECTION = {
  /** Samples per reading. Must match the AnalyserNode's fftSize. */
  WINDOW_SIZE: 4096,
  /** The newest samples in the window, used for volume and pluck detection. */
  LEVEL_WINDOW_SIZE: 2048,
  /** Quietest RMS level (0-1) that counts as playing. */
  MIN_RMS: 0.005,
  /** pitchy's 0-1 confidence that the sound has one clear pitch. */
  MIN_CLARITY: 0.9,
  /** E1 (open E) to A#3 (G string, fret 15). */
  MIN_MIDI: 28,
  MAX_MIDI: 58,
  RANGE_MARGIN_SEMITONES: 0.5,
  /** Matching readings in a row needed to accept a note. */
  STABLE_READINGS: 3,
  MIN_READING_GAP_MS: 30,
  /** After sound first arrives, a note already ringing isn't a new pluck. */
  WARM_UP_MS: 500,
  /** A pluck is a jump in level to this multiple of the recent minimum. */
  PLUCK_RISE_RATIO: 1.8,
  PLUCK_LOOKBACK_MS: 250,
  /** After a pluck, ignore further jumps for this long (it's still the attack). */
  PLUCK_REFRACTORY_MS: 250,
  /** Give up on naming a pluck after this long. */
  PLUCK_TIMEOUT_MS: 1500,
} as const;

export type ReadingStatus = 'quiet' | 'unclear' | 'out-of-range' | 'settling' | 'note';

/** Fires at most once per pluck, so a note left ringing never fires twice. */
export type PluckEvent = { type: 'note'; midi: number } | { type: 'unclear' };

export interface Reading {
  status: ReadingStatus;
  /** RMS level, 0-1 */
  level: number;
  clarity: number;
  /** Null when too quiet or no pitch was found */
  frequency: number | null;
  /** Accepted note. Only set when status is 'note'. */
  midi: number | null;
  /** Distance from the accepted note, -50 to 50 */
  cents: number | null;
  pluck: PluckEvent | null;
}

export function frequencyToMidi(frequency: number): number {
  return 69 + 12 * Math.log2(frequency / 440);
}

function rms(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}

/**
 * Turns a stream of overlapping sample windows into stable notes. Knows
 * nothing about microphones or React: feed it samples and a clock.
 */
export class NoteDetector {
  private readonly pitchDetector = PitchDetector.forFloat32Array(DETECTION.WINDOW_SIZE);
  private lastReadingAt = -Infinity;
  private candidateMidi: number | null = null;
  private candidateCount = 0;
  private recentLevels: { at: number; level: number }[] = [];
  private warmUpEndsAt = Infinity;
  private lastPluckAt = -Infinity;
  /** True from a pluck until it has been reported as a note or unclear. */
  private pluckPending = false;

  /** Returns null if called again before MIN_READING_GAP_MS has passed. */
  process(samples: Float32Array, sampleRate: number, nowMs: number): Reading | null {
    if (nowMs - this.lastReadingAt < DETECTION.MIN_READING_GAP_MS) return null;
    this.lastReadingAt = nowMs;

    const level = rms(samples.subarray(-DETECTION.LEVEL_WINDOW_SIZE));
    // Microphones often start with pure silence, so wait for real sound.
    if (level > 0 && this.warmUpEndsAt === Infinity) {
      this.warmUpEndsAt = nowMs + DETECTION.WARM_UP_MS;
    }
    if (this.isNewPluck(level, nowMs)) {
      this.lastPluckAt = nowMs;
      this.pluckPending = true;
      this.clearCandidate();
    }

    const reading = this.read(samples, sampleRate, level, nowMs);
    reading.pluck = this.resolvePluck(reading, nowMs);
    return reading;
  }

  /** Forget a pluck that hasn't been reported yet. */
  discardPendingPluck() {
    this.pluckPending = false;
  }

  private read(
    samples: Float32Array,
    sampleRate: number,
    level: number,
    nowMs: number,
  ): Reading {
    const reading: Reading = {
      status: 'quiet',
      level,
      clarity: 0,
      frequency: null,
      midi: null,
      cents: null,
      pluck: null,
    };
    if (level < DETECTION.MIN_RMS) {
      this.clearCandidate();
      return reading;
    }

    const [frequency, clarity] = this.pitchDetector.findPitch(samples, sampleRate);
    reading.clarity = clarity;
    if (frequency > 0) reading.frequency = frequency;

    if (clarity < DETECTION.MIN_CLARITY || frequency <= 0) {
      this.clearCandidate();
      reading.status = 'unclear';
      return reading;
    }

    const exactMidi = frequencyToMidi(frequency);
    const midi = Math.round(exactMidi);
    if (
      exactMidi < DETECTION.MIN_MIDI - DETECTION.RANGE_MARGIN_SEMITONES ||
      exactMidi > DETECTION.MAX_MIDI + DETECTION.RANGE_MARGIN_SEMITONES ||
      midi < DETECTION.MIN_MIDI ||
      midi > DETECTION.MAX_MIDI
    ) {
      this.clearCandidate();
      reading.status = 'out-of-range';
      return reading;
    }

    reading.status = 'settling';
    // Until a full window has passed, the samples still hold sound from
    // before the pluck, which could be the previous note.
    const windowMs = (samples.length / sampleRate) * 1000;
    if (nowMs - this.lastPluckAt < windowMs) return reading;

    this.candidateCount = midi === this.candidateMidi ? this.candidateCount + 1 : 1;
    this.candidateMidi = midi;
    if (this.candidateCount >= DETECTION.STABLE_READINGS) {
      reading.status = 'note';
      reading.midi = midi;
      reading.cents = (exactMidi - midi) * 100;
    }
    return reading;
  }

  private clearCandidate() {
    this.candidateMidi = null;
    this.candidateCount = 0;
  }

  private isNewPluck(level: number, nowMs: number): boolean {
    // Restart the history while warming up and during the attack, so that
    // neither rise counts as a new pluck.
    if (
      nowMs < this.warmUpEndsAt ||
      nowMs - this.lastPluckAt < DETECTION.PLUCK_REFRACTORY_MS
    ) {
      this.recentLevels = [{ at: nowMs, level }];
      return false;
    }

    this.recentLevels = this.recentLevels.filter(
      (entry) => nowMs - entry.at <= DETECTION.PLUCK_LOOKBACK_MS,
    );
    const isPluck =
      this.recentLevels.length > 0 &&
      level >= DETECTION.MIN_RMS &&
      level >=
        DETECTION.PLUCK_RISE_RATIO * Math.min(...this.recentLevels.map((entry) => entry.level));
    this.recentLevels.push({ at: nowMs, level });
    return isPluck;
  }

  private resolvePluck(reading: Reading, nowMs: number): PluckEvent | null {
    if (!this.pluckPending) return null;
    if (reading.midi !== null) {
      this.pluckPending = false;
      return { type: 'note', midi: reading.midi };
    }
    const timedOut = nowMs - this.lastPluckAt > DETECTION.PLUCK_TIMEOUT_MS;
    if (reading.status === 'quiet' || timedOut) {
      this.pluckPending = false;
      return { type: 'unclear' };
    }
    return null;
  }
}
