let ctx: AudioContext | null = null;
const TUNES = { draw: [440, 660], win: [523, 659, 784, 1047], lose: [330, 220, 165] };

export function sound(kind: keyof typeof TUNES, on: boolean): void {
  if (!on) return;
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    TUNES[kind].forEach((f, i) => {
      const at = ctx!.currentTime + i * 0.09;
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.14, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(at);
      osc.stop(at + 0.17);
    });
  } catch { /* no audio */ }
}
