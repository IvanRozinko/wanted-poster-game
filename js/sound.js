/**
 * Tiny Web Audio synth, so the demo needs no audio files.
 * Browsers only allow audio after a user gesture, so the context is created lazily
 * on the first scratch or click.
 */

const SCRATCH_THROTTLE_MS = 70;

let audioContext = null;
let muted = false;
let lastScratchAt = 0;

function getContext() {
  if (muted) return null;
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function playTone(frequency, { duration = 0.15, type = 'triangle', volume = 0.15, delay = 0 } = {}) {
  const context = getContext();
  if (!context) return;

  const startAt = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(volume, startAt);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

  oscillator.connect(gain).connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration);
}

/** Short burst of band-passed noise: sounds like sand under a fingernail. */
function playScratchNoise() {
  const context = getContext();
  if (!context) return;

  const buffer = context.createBuffer(1, context.sampleRate * 0.06, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.5;

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 2400 + Math.random() * 1200;
  gain.gain.value = 0.12;

  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
}

export const sound = {
  get muted() {
    return muted;
  },
  setMuted(value) {
    muted = value;
  },
  unlock() {
    getContext();
  },

  scratch() {
    const now = performance.now();
    if (now - lastScratchAt < SCRATCH_THROTTLE_MS) return;
    lastScratchAt = now;
    playScratchNoise();
  },

  /** Each reveal rings a little higher, building tension towards the third badge. */
  reveal(revealedCount) {
    playTone(520 + revealedCount * 140, { duration: 0.18 });
  },

  win() {
    [523, 659, 784, 1046].forEach((frequency, i) =>
      playTone(frequency, { duration: 0.25, type: 'square', volume: 0.08, delay: i * 0.09 }),
    );
  },

  miss() {
    playTone(330, { duration: 0.25, type: 'sawtooth', volume: 0.06 });
    playTone(247, { duration: 0.4, type: 'sawtooth', volume: 0.06, delay: 0.18 });
  },

  coin(index) {
    playTone(1200 + index * 30, { duration: 0.06, type: 'square', volume: 0.04 });
  },
};

/** Haptic tick on phones that allow it; silently ignored elsewhere. */
export function vibrate(pattern) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported or blocked by the frame */
  }
}
