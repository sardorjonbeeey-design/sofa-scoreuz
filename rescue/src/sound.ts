let ctx: AudioContext | null = null;
let loop: ReturnType<typeof setInterval> | null = null;
const TUNES = { draw: [440, 660], gem: [988, 1319], win: [523, 659, 784, 1047, 1319], lose: [330, 220, 165] };
// An original two-bar tune in C, one note per beat; 0 is a rest.
const MELODY = [523, 0, 659, 784, 0, 659, 587, 0, 440, 0, 523, 659, 0, 587, 523, 0];
const BASS = [131, 175, 147, 196];

function note(freq: number, at: number, length: number, volume: number, type: OscillatorType = 'triangle'): void {
  const osc = ctx!.createOscillator();
  const gain = ctx!.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(ctx!.destination);
  osc.start(at);
  osc.stop(at + length + 0.01);
}

function audio(): AudioContext {
  ctx ??= new AudioContext();
  void ctx.resume();
  return ctx;
}

export function sound(kind: keyof typeof TUNES, on: boolean): void {
  if (!on) return;
  try {
    const now = audio().currentTime;
    TUNES[kind].forEach((f, i) => note(f, now + i * 0.08, 0.16, 0.14));
  } catch { /* no audio */ }
}

export function music(on: boolean): void {
  if (!on) {
    if (loop) clearInterval(loop);
    loop = null;
    return;
  }
  if (loop) return;
  try {
    audio();
    let beat = 0;
    loop = setInterval(() => {
      const now = ctx!.currentTime;
      const f = MELODY[beat % MELODY.length]!;
      if (f) note(f, now, 0.28, 0.035);
      if (beat % 4 === 0) note(BASS[(beat / 4) % BASS.length]!, now, 0.9, 0.06, 'sine');
      beat++;
    }, 260);
  } catch { /* no audio */ }
}
