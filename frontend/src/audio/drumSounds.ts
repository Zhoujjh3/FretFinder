import type { Voice } from './grooves';

const NOISE_LENGTH_S = 0.5;
const SILENT = 0.0001;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(context: BaseAudioContext): AudioBuffer {
  const existing = noiseBuffers.get(context);
  if (existing) return existing;
  const buffer = context.createBuffer(1, context.sampleRate * NOISE_LENGTH_S, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  noiseBuffers.set(context, buffer);
  return buffer;
}

function fadeOut(context: BaseAudioContext, output: AudioNode, at: number, peak: number, length: number) {
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(peak, at);
  envelope.gain.exponentialRampToValueAtTime(SILENT, at + length);
  envelope.connect(output);
  return envelope;
}

function playNoise(
  context: BaseAudioContext,
  output: AudioNode,
  at: number,
  { peak, length, highpass }: { peak: number; length: number; highpass: number },
) {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(context);
  const filter = context.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = highpass;
  source.connect(filter).connect(fadeOut(context, output, at, peak, length));
  source.start(at);
  source.stop(at + length);
}

function playTone(
  context: BaseAudioContext,
  output: AudioNode,
  at: number,
  { peak, length, from, to = from }: { peak: number; length: number; from: number; to?: number },
) {
  const oscillator = context.createOscillator();
  oscillator.frequency.setValueAtTime(from, at);
  oscillator.frequency.exponentialRampToValueAtTime(to, at + length / 2);
  oscillator.connect(fadeOut(context, output, at, peak, length));
  oscillator.start(at);
  oscillator.stop(at + length);
}

/**
 * Schedules one drum or click sound. `at` is in the context's time, `level` is
 * 0 to 1. While the mic listens, drums lose their low tones, which sit in the
 * same range as bass notes.
 */
export function playHit(
  context: BaseAudioContext,
  output: AudioNode,
  voice: Voice,
  level: number,
  at: number,
  micListening = false,
) {
  switch (voice) {
    case 'click': {
      // Stronger counts are higher as well as louder.
      const frequency = level === 1 ? 2000 : level > 0.5 ? 1500 : 1200;
      // A sudden start also makes a faint low thud, in the range of bass notes.
      const filter = context.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 1000;
      filter.connect(output);
      playTone(context, filter, at, { peak: 0.3 + 0.4 * level, length: 0.05, from: frequency });
      break;
    }
    case 'hat':
      playNoise(context, output, at, { peak: 0.25 * level, length: 0.05, highpass: 7000 });
      break;
    case 'snare':
      playNoise(context, output, at, { peak: 0.4 * level, length: 0.14, highpass: 1500 });
      if (micListening) break;
      playTone(context, output, at, { peak: 0.25 * level, length: 0.08, from: 240, to: 180 });
      break;
    case 'kick':
      if (micListening) {
        playNoise(context, output, at, { peak: 0.5 * level, length: 0.05, highpass: 900 });
        break;
      }
      playTone(context, output, at, { peak: 0.8 * level, length: 0.16, from: 170, to: 55 });
      // A little snap, so the kick is still heard on small speakers.
      playNoise(context, output, at, { peak: 0.15 * level, length: 0.015, highpass: 1500 });
      break;
  }
}
