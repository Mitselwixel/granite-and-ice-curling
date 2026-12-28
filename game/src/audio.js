// All sound is synthesized with WebAudio: the rumble of granite on
// pebbled ice, the clack of a take-out, brush strokes and a small crowd.
let ctx = null, rumbleGain = null, master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5;
    master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 420;
    rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
    src.connect(filter).connect(rumbleGain).connect(master);
    src.start();
  } catch { ctx = null; }
}

export function setRumble(level, sweeping) {
  if (!ctx || !rumbleGain) return;
  const target = Math.min(0.55, level) * (sweeping ? 1.35 : 1);
  rumbleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
}

export function clack(strength) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1900 + strength * 900, t);
  osc.frequency.exponentialRampToValueAtTime(640, t + 0.09);
  gain.gain.setValueAtTime(0.12 + strength * 0.3, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  osc.connect(gain).connect(master);
  osc.start(t); osc.stop(t + 0.16);
}

export function brushStroke() {
  if (!ctx) return;
  const t = ctx.currentTime, len = ctx.sampleRate * 0.16;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass"; filter.frequency.value = 2600;
  const gain = ctx.createGain(); gain.gain.value = 0.16;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export function crowdCheer(big) {
  if (!ctx) return;
  const t = ctx.currentTime;
  [523, 659, 784].forEach((freq, i) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "sine"; osc.frequency.value = freq;
    const start = t + i * 0.11;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(big ? 0.16 : 0.09, start + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
    osc.connect(gain).connect(master);
    osc.start(start); osc.stop(start + 0.7);
  });
}
