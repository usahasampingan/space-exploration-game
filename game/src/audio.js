// Pelagic Drift: tiny synthesized sounds. No audio files are loaded;
// every blip is one oscillator, and nothing breaks when sound is off.
let context = null;
let muted = false;

function ensure() {
  if (muted) return null;
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(freq, seconds, type, gain) {
  const ac = ensure();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.06, ac.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + seconds);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds);
  } catch {
    // Sound is garnish; a silent game is still a game.
  }
}

export function soundScan() {
  blip(660, 0.25, 'sine', 0.05);
}

export function soundDiscovered() {
  blip(523, 0.14, 'triangle', 0.07);
  setTimeout(() => blip(784, 0.22, 'triangle', 0.07), 120);
}

export function soundHit() {
  blip(110, 0.3, 'sawtooth', 0.08);
}

export function soundDocked() {
  blip(440, 0.12, 'sine', 0.05);
  setTimeout(() => blip(587, 0.18, 'sine', 0.05), 110);
}
