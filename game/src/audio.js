// Tiny synthesized sound effects; no audio files, nothing fetched.
let ctx = null;
export function playTone(freq, seconds, kind = 'sine', gain = 0.05) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = kind;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch { /* sound is decoration; silence is fine */ }
}
export const sfx = {
  select: () => playTone(660, 0.07, 'triangle'),
  move: () => playTone(330, 0.09, 'sine'),
  hit: () => playTone(150, 0.16, 'sawtooth', 0.06),
  miss: () => playTone(900, 0.1, 'sine', 0.03),
  heal: () => { playTone(523, 0.14, 'sine'); setTimeout(() => playTone(784, 0.18, 'sine'), 90); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.25, 'triangle'), i * 130)),
};
