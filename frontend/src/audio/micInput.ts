import { audioActivity } from './audioActivity';
import { MicError } from './micErrors';
import { DETECTION } from './noteDetector';

/** Slightly above the detector's minimum gap, so timer jitter rarely drops one. */
const POLL_INTERVAL_MS = 35;

/** Bass notes keep plenty of sound below this. Clicks, hats and snares don't. */
const BEAT_FILTER_HZ = 500;
/** Each stage makes the cut-off steeper. */
const BEAT_FILTER_STAGES = 4;

interface MicOptions {
  /** `samples` is reused between calls - read it, don't keep it. */
  onSamples: (samples: Float32Array, sampleRate: number, nowMs: number) => void;
  /** The microphone went away on its own, e.g. it was unplugged. */
  onEnded: () => void;
  /** Aborting turns the microphone off, even while permission is pending. */
  signal: AbortSignal;
}

function toMicError(error: unknown): MicError {
  if (error instanceof MicError) return error;
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return new MicError('denied');
  if (name === 'NotFoundError' || name === 'OverconstrainedError') {
    return new MicError('no-microphone');
  }
  return new MicError('failed');
}

/**
 * Turns the microphone on and hands over raw samples until `signal` aborts.
 * Samples are only analysed in memory - never recorded, stored or sent.
 */
export async function startMic({ onSamples, onEnded, signal }: MicOptions): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
    throw new MicError('unsupported');
  }

  let context: AudioContext | undefined;
  let stream: MediaStream | undefined;
  let timer: ReturnType<typeof setInterval> | undefined;

  function release() {
    clearInterval(timer);
    stream?.getTracks().forEach((track) => track.stop());
    audioActivity.micListening = false;
    if (context && context.state !== 'closed') void context.close();
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // Voice processing distorts or removes low, sustained bass notes.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (signal.aborted) {
      release();
      return;
    }

    context = new AudioContext();
    signal.addEventListener('abort', release, { once: true });
    stream.getAudioTracks()[0].addEventListener('ended', onEnded);

    const analyser = context.createAnalyser();
    analyser.fftSize = DETECTION.WINDOW_SIZE;
    // Not connected to the speakers, so there's no feedback.
    const source = context.createMediaStreamSource(stream);
    source.connect(analyser);

    // A second listener with most of the drums filtered out, used while the
    // backing track plays. Without it, a drum hit makes a ringing note look
    // like it was plucked again.
    const beatAnalyser = context.createAnalyser();
    beatAnalyser.fftSize = DETECTION.WINDOW_SIZE;
    let filtered: AudioNode = source;
    for (let stage = 0; stage < BEAT_FILTER_STAGES; stage++) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = BEAT_FILTER_HZ;
      filtered = filtered.connect(filter);
    }
    filtered.connect(beatAnalyser);

    await context.resume();
    if (signal.aborted) return;

    audioActivity.micListening = true;
    const { sampleRate } = context;
    const audioContext = context;
    const samples = new Float32Array(analyser.fftSize);
    timer = setInterval(() => {
      const listener = audioActivity.beatPlaying ? beatAnalyser : analyser;
      listener.getFloatTimeDomainData(samples);
      onSamples(samples, sampleRate, audioContext.currentTime * 1000);
    }, POLL_INTERVAL_MS);
  } catch (error) {
    release();
    throw toMicError(error);
  }
}
