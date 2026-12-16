// Tiny synthesized chimes — WebAudio only, no audio files, no network.

let ctx = null;

function tone(freq, start, dur, gain) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur + 0.05);
}

export function chime(kind) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    if (kind === "found") { tone(880, 0, 0.35, 0.16); tone(1318, 0.09, 0.45, 0.14); }
    else if (kind === "miss") { tone(196, 0, 0.3, 0.12); }
    else if (kind === "hint") { tone(1568, 0, 0.5, 0.08); }
    else if (kind === "clear") {
      [659, 880, 1108, 1318].forEach((f, i) => tone(f, i * 0.13, 0.6, 0.15));
    }
  } catch (e) { /* sound is decoration; never break the hunt */ }
}
