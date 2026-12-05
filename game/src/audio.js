// Tiny WebAudio chimes, created lazily on the first player gesture; no audio files.
let context = null;

export function ensureAudio(state) {
  if (state.muted) return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

export function playTone(state, frequency, seconds = 0.14, type = "sine", gainValue = 0.05, delay = 0) {
  const audio = ensureAudio(state);
  if (!audio) return;
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

export function soundForAction(state, action) {
  if (action === "travel") {
    playTone(state, 196, 0.35, "sawtooth", 0.035);
    playTone(state, 392, 0.3, "sine", 0.045, 0.08);
  } else if (action === "scan") {
    playTone(state, 880, 0.16, "sine", 0.05);
    playTone(state, 1320, 0.22, "sine", 0.04, 0.12);
  } else if (action === "land" || action === "orbit") {
    playTone(state, 330, 0.2, "triangle", 0.06);
    playTone(state, 495, 0.24, "triangle", 0.05, 0.1);
  } else if (action.startsWith("refit") || action === "fuel" || action === "repair") {
    playTone(state, 659, 0.14, "triangle", 0.05);
    playTone(state, 988, 0.2, "triangle", 0.05, 0.09);
  } else {
    playTone(state, 523, 0.1, "sine", 0.035);
  }
}

export function soundForDiscovery(state) {
  playTone(state, 784, 0.18, "triangle", 0.055);
  playTone(state, 1047, 0.24, "triangle", 0.055, 0.11);
  playTone(state, 1568, 0.3, "sine", 0.04, 0.22);
}
