// Tiny synthesized sounds: no audio files, no network. A short blip for a tile,
// a rising arpeggio for a scored word, a low buzz for a rejected one.
let context = null;

function audio() {
  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function tone(freq, start, length, type, gain) {
  const ctx = audio();
  if (ctx === null) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.05);
}

export const sound = {
  enabled: true,
  tile() {
    if (this.enabled) tone(520, 0, 0.07, 'sine', 0.12);
  },
  word(chain) {
    if (!this.enabled) return;
    tone(523, 0, 0.09, 'triangle', 0.14);
    tone(659, 0.07, 0.09, 'triangle', 0.14);
    tone(784, 0.14, 0.14, 'triangle', 0.16);
    if (chain >= 3) tone(1047, 0.21, 0.18, 'triangle', 0.16);
  },
  reject() {
    if (this.enabled) tone(160, 0, 0.16, 'sawtooth', 0.08);
  },
  round() {
    if (!this.enabled) return;
    tone(392, 0, 0.1, 'triangle', 0.14);
    tone(523, 0.1, 0.16, 'triangle', 0.14);
  },
  over() {
    if (!this.enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.2, 'triangle', 0.15));
  },
};
