/** Plays a short synthesized cat meow (the default VIBER UG notification sound). */
let ctx: AudioContext | null = null;
export function playMeow() {
  if (typeof window === "undefined") return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.18);
    osc.frequency.exponentialRampToValueAtTime(820, t + 0.35);
    osc.frequency.exponentialRampToValueAtTime(430, t + 0.7);
    filter.type = "bandpass";
    filter.Q.value = 4;
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.linearRampToValueAtTime(1800, t + 0.2);
    filter.frequency.linearRampToValueAtTime(700, t + 0.7);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.06);
    gain.gain.setValueAtTime(0.3, t + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.8);
  } catch {
    /* audio unavailable */
  }
}
