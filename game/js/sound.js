// Sound: tiny synthesized WebAudio blips, no audio files. A tile click,
// a rising forge chime that climbs with word length, a low buzz for a
// banned letter, and a short fanfare when a round clears. Muted until
// the first user gesture, as browsers require.

let audioContext = null;
let muted = false;

// Create the context lazily on first use (inside a user gesture).
function ensureContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

// One short tone with a soft envelope.
function tone(frequency, { type = "sine", duration = 0.09, gain = 0.12, delay = 0 } = {}) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(gain, start + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

// A tile joining the word: a bright wooden click.
export function playTileSound() {
  tone(620, { type: "triangle", duration: 0.05, gain: 0.08 });
}

// A tile leaving the word: a lower click.
export function playUntileSound() {
  tone(340, { type: "triangle", duration: 0.05, gain: 0.06 });
}

// A forged word: an arpeggio that climbs with the word's length.
export function playForgeSound(wordLength) {
  const steps = Math.min(wordLength, 8);
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
  for (let i = 0; i < steps; i++) {
    tone(scale[i], { type: "triangle", duration: 0.12, gain: 0.1, delay: i * 0.045 });
  }
}

// A banned letter or an invalid forge: a low, flat buzz.
export function playBannedSound() {
  tone(140, { type: "sawtooth", duration: 0.16, gain: 0.07 });
  tone(147, { type: "sawtooth", duration: 0.16, gain: 0.05, delay: 0.02 });
}

// A round cleared: a short rising fanfare.
export function playRoundClearSound() {
  [392, 523.25, 659.25, 783.99].forEach((freq, i) => {
    tone(freq, { type: "triangle", duration: 0.18, gain: 0.11, delay: i * 0.09 });
  });
}

// The ban ceremony: a deep stamp thud.
export function playBanStampSound() {
  tone(82, { type: "sine", duration: 0.28, gain: 0.22 });
  tone(164, { type: "triangle", duration: 0.2, gain: 0.08, delay: 0.01 });
}

// Game over: three descending tones.
export function playGameOverSound() {
  [392, 329.63, 261.63].forEach((freq, i) => {
    tone(freq, { type: "triangle", duration: 0.22, gain: 0.1, delay: i * 0.14 });
  });
}

// Flip the mute switch; returns the new muted state.
export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}
