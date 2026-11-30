// Emberfall Vale — sound, synthesized live with WebAudio. No audio files,
// no network: every effect is a few oscillators shaped in code.
let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, low) {
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start();
}

export const sfx = {
  chop() { noise(0.09, 0.5, 900); tone(140, 0.08, 'triangle', 0.25, 70); },
  pickup() { tone(660, 0.09, 'sine', 0.22, 990); },
  craft() { tone(523, 0.1, 'sine', 0.2); setTimeout(() => tone(784, 0.14, 'sine', 0.2), 90); },
  build() { noise(0.16, 0.35, 700); tone(220, 0.12, 'triangle', 0.2, 160); },
  hurt() { tone(220, 0.18, 'sawtooth', 0.25, 90); },
  wolfDie() { tone(320, 0.3, 'sawtooth', 0.2, 60); },
  growl() { tone(70, 0.5, 'sawtooth', 0.16, 48); },
  eat() { tone(440, 0.07, 'sine', 0.18, 520); setTimeout(() => tone(520, 0.07, 'sine', 0.16, 620), 80); },
  dawn() { tone(392, 0.25, 'sine', 0.16); setTimeout(() => tone(523, 0.25, 'sine', 0.16), 160); setTimeout(() => tone(659, 0.4, 'sine', 0.16), 320); },
  night() { tone(196, 0.4, 'sine', 0.14, 130); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.18), i * 140)); },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.18), i * 180)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
