let ctx = null;
let enabled = (() => {
  try {
    return localStorage.getItem("family_sound") !== "0";
  } catch {
    return true;
  }
})();

export function isSoundOn() {
  return enabled;
}

export function toggleSound() {
  enabled = !enabled;
  try {
    localStorage.setItem("family_sound", enabled ? "1" : "0");
  } catch {}
  if (enabled) playPop();
  return enabled;
}

function getCtx() {
  if (!enabled) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur = 0.09, type = "triangle", delay = 0, vol = 0.09, slideTo = null) {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.015);
  } catch {}
}

export function haptic(pattern = 15) {
  try {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    navigator.vibrate?.(pattern);
  } catch {}
}

export function playPop() {
  tone(580, 0.06, "sine", 0, 0.07, 760);
}

export function playDice() {
  [0, 0.06, 0.12, 0.19].forEach((d, i) => {
    tone(320 + i * 75, 0.045, "triangle", d, 0.08, 480 + i * 60);
  });
  haptic(18);
}

export function playStep(idx = 0) {
  tone(440 + (idx % 5) * 35, 0.04, "sine", 0, 0.045, 520 + (idx % 5) * 35);
}

export function playCoin(positive = true) {
  if (positive) {
    tone(880, 0.08, "triangle", 0, 0.08);
    tone(1175, 0.12, "triangle", 0.065, 0.085);
  } else {
    tone(420, 0.09, "sine", 0, 0.07, 300);
    tone(310, 0.12, "sine", 0.07, 0.065, 240);
  }
}

export function playBuild(milestone = false) {
  tone(240, 0.06, "square", 0, 0.05, 320);
  tone(523, 0.09, "triangle", 0.06, 0.085);
  tone(659, 0.11, "triangle", 0.13, 0.085);
  if (milestone) {
    tone(784, 0.12, "triangle", 0.2, 0.095);
    tone(1046, 0.22, "triangle", 0.28, 0.1);
    haptic([20, 35, 30]);
  } else {
    haptic(16);
  }
}

export function playCard(kind = "chance") {
  if (kind === "chance") {
    tone(660, 0.08, "sine", 0, 0.08);
    tone(880, 0.09, "sine", 0.07, 0.085);
    tone(1108, 0.16, "triangle", 0.14, 0.09);
  } else {
    tone(392, 0.1, "triangle", 0, 0.075);
    tone(330, 0.16, "triangle", 0.09, 0.075, 262);
  }
}

export function playItem() {
  [523, 659, 784, 988].forEach((f, i) =>
    tone(f, 0.08, "sine", i * 0.045, 0.075),
  );
  haptic(15);
}

export function playCelebrate() {
  [523, 659, 784, 1046, 1318].forEach((f, i) =>
    tone(f, i === 4 ? 0.26 : 0.1, "triangle", i * 0.07, 0.095),
  );
  haptic([25, 40, 25, 40]);
}
