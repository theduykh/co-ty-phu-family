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
  musicOn = enabled;
  if (enabled) {
    startMusic();
    playPop();
  } else stopMusic();
  return enabled;
}

// Tổng âm lượng: khuếch đại rồi nén để không vỡ tiếng
let masterNode = null;
const MASTER_GAIN = 2.6;
function master(c) {
  if (!masterNode) {
    const g = c.createGain();
    g.gain.value = MASTER_GAIN;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    g.connect(comp);
    comp.connect(c.destination);
    masterNode = g;
  }
  return masterNode;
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
    gain.connect(master(c));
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

function noise(dur = 0.05, delay = 0, vol = 0.08, freq = 1800, q = 1, type = "bandpass") {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master(c));
    src.start(t0);
  } catch {}
}

// Xúc xắc lăn: tiếng lạch cạch ngẫu nhiên rồi dừng bằng cú gõ trầm
export function playDice() {
  let t = 0;
  for (let i = 0; i < 9; i++) {
    noise(0.03, t, 0.09 - i * 0.006, 1400 + Math.random() * 1800, 2.5);
    tone(260 + Math.random() * 180, 0.035, "triangle", t, 0.04);
    t += 0.045 + i * 0.012;
  }
  tone(150, 0.14, "sine", t, 0.13, 90);
  noise(0.06, t, 0.1, 700, 1);
  haptic(18);
}

export function playStep(idx = 0) {
  tone(440 + (idx % 5) * 35, 0.04, "sine", 0, 0.045, 520 + (idx % 5) * 35);
}

export function playCoin(positive = true) {
  if (positive) {
    // xu kêu leng keng: hai nốt kim loại + tiếng ngân hài âm cao
    tone(988, 0.07, "square", 0, 0.035);
    tone(1319, 0.2, "triangle", 0.06, 0.08);
    tone(2637, 0.14, "sine", 0.06, 0.03);
    noise(0.03, 0, 0.03, 6000, 1, "highpass");
  } else {
    // xu rơi khỏi ví
    tone(420, 0.09, "sine", 0, 0.07, 300);
    tone(310, 0.14, "sine", 0.07, 0.065, 240);
    noise(0.05, 0.02, 0.03, 3000, 1, "highpass");
  }
}

// Trả tiền thuê: nhiều đồng xu đổ xuống rồi tiếng trầm tiếc nuối
export function playRent() {
  [0, 0.05, 0.1, 0.16].forEach((d, i) => {
    tone(1500 - i * 140, 0.05, "triangle", d, 0.05);
    noise(0.025, d, 0.03, 5000, 1, "highpass");
  });
  tone(260, 0.22, "sine", 0.24, 0.07, 170);
  haptic(25);
}

// Nhấn nút giao diện (gọi tự động cho mọi <button>)
export function playClick() {
  tone(720, 0.035, "sine", 0, 0.04, 540);
}

// Thao tác bị từ chối / báo lỗi
export function playError() {
  tone(220, 0.09, "square", 0, 0.05, 180);
  tone(165, 0.16, "square", 0.09, 0.05, 130);
  haptic([30, 40, 30]);
}

// Nhân vật đáp xuống ô: cú chạm nhẹ
export function playLand() {
  tone(180, 0.09, "sine", 0, 0.1, 110);
  noise(0.04, 0, 0.05, 900, 1);
  tone(523, 0.08, "triangle", 0.06, 0.05);
  haptic(12);
}

// Nhận cảm xúc/quà từ người nhà
export function playReaction() {
  tone(784, 0.08, "sine", 0, 0.07);
  tone(988, 0.08, "sine", 0.07, 0.07);
  tone(1318, 0.18, "triangle", 0.14, 0.08);
  tone(1976, 0.14, "sine", 0.18, 0.025);
  haptic(14);
}

// Hoàn thành nhiệm vụ: chuông ngắn vui tai
export function playQuest() {
  [659, 784, 988].forEach((f, i) => tone(f, 0.12, "triangle", i * 0.08, 0.08));
  tone(1568, 0.3, "sine", 0.26, 0.05);
  haptic([15, 25, 15]);
}

// Đếm ngược những giây cuối
export function playTick(urgent = false) {
  tone(urgent ? 1200 : 900, 0.04, "square", 0, 0.03);
}

// Thông báo chung
export function playNotify() {
  tone(880, 0.07, "sine", 0, 0.06);
  tone(1320, 0.14, "sine", 0.08, 0.06);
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
  // hợp âm rền + pháo giấy + pháo nổ Tết
  [523, 659, 784].forEach((f) => tone(f, 0.55, "sine", 0.38, 0.05));
  tone(1568, 0.3, "triangle", 0.42, 0.06);
  for (let i = 0; i < 6; i++) {
    noise(0.04, 0.4 + i * 0.06, 0.05, 3500 + Math.random() * 3000, 1.5);
    tone(2000 + Math.random() * 1500, 0.05, "sine", 0.42 + i * 0.06, 0.02);
  }
  haptic([25, 40, 25, 40]);
}


/* ================= Nhạc nền miền Tây (Bến Tre) =================
   Tổng hợp thuần WebAudio: giọng ngũ cung Nam (Hò-Xự-Xang-Xê-Cống),
   đàn tranh/guitar phím lõm gảy, sáo trúc, tiếng nước sông và dế đêm. */
let musicOn = (() => {
  try {
    return localStorage.getItem("family_music") !== "0";
  } catch {
    return true;
  }
})();
let musicTimer = null;
let musicBus = null;
let musicStep = 0;
let nextTime = 0;
let melodyIdx = 4;
let ambientNodes = null;
const BPM = 76;
const EIGHTH = 60 / BPM / 2;
// Ngũ cung Re: D E F# A B (nam) — thang để gảy; gốc D3
const ROOT = 146.83;
const SCALE = [0, 2, 4, 7, 9];
const noteHz = (deg) => {
  const oct = Math.floor(deg / 5);
  const s = SCALE[((deg % 5) + 5) % 5];
  return ROOT * Math.pow(2, (s + oct * 12) / 12);
};
// Vòng bass 4 ô nhịp (độ bậc trong thang): Re - La - Si(thấp) - La
const BASS = [0, 3, -1, 3];
// Mô-típ giai điệu (bậc, độ dài theo nốt móc đơn), -99 = nghỉ
const MOTIFS = [
  [[4, 2], [5, 1], [4, 1], [3, 2], [2, 2]],
  [[3, 2], [4, 2], [6, 2], [5, 1], [4, 1]],
  [[2, 1], [3, 1], [4, 2], [3, 2], [-99, 2]],
  [[5, 2], [4, 1], [3, 1], [2, 2], [0, 2]],
  [[6, 3], [5, 1], [4, 2], [3, 2]],
];

function musicGain() {
  const c = getCtx();
  if (!c) return null;
  if (!musicBus) {
    musicBus = c.createGain();
    musicBus.gain.value = 0.0001;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    // vang sông nước: delay có feedback nhẹ
    const dly = c.createDelay(1);
    dly.delayTime.value = EIGHTH * 3;
    const fb = c.createGain();
    fb.gain.value = 0.28;
    const wet = c.createGain();
    wet.gain.value = 0.32;
    musicBus.connect(lp);
    lp.connect(master(c));
    lp.connect(dly);
    dly.connect(fb);
    fb.connect(dly);
    dly.connect(wet);
    wet.connect(master(c));
  }
  return c;
}

function pluck(freq, t, dur = 1.1, vol = 0.09) {
  const c = musicGain();
  if (!c) return;
  const g = c.createGain();
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(freq * 3.5, t);
  f.frequency.exponentialRampToValueAtTime(freq * 1.3, t + dur * 0.6);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  [["triangle", 0], ["sine", 3]].forEach(([type, detune], i) => {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.detune.value = detune;
    const og = c.createGain();
    og.gain.value = i ? 0.25 : 1;
    o.connect(og);
    og.connect(f);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
  f.connect(g);
  g.connect(musicBus);
}

// Luyến láy kiểu đờn ca tài tử: nốt bắt đầu hơi thấp rồi vuốt lên
function flute(freq, t, dur, vol = 0.05) {
  const c = musicGain();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const lfo = c.createOscillator();
  const lfoG = c.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(freq * 0.955, t);
  o.frequency.exponentialRampToValueAtTime(freq, t + 0.09);
  lfo.frequency.value = 5.2;
  lfoG.gain.setValueAtTime(0, t);
  lfoG.gain.linearRampToValueAtTime(freq * 0.012, t + dur * 0.7);
  lfo.connect(lfoG);
  lfoG.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.08);
  g.gain.setValueAtTime(vol, t + Math.max(0.09, dur - 0.18));
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  const o2 = c.createOscillator();
  const g2 = c.createGain();
  o2.type = "sine";
  o2.frequency.setValueAtTime(freq * 2, t);
  g2.gain.value = 0.04;
  o2.connect(g2);
  g2.connect(g);
  o.connect(g);
  g.connect(musicBus);
  [o, o2, lfo].forEach((n) => {
    n.start(t);
    n.stop(t + dur + 0.05);
  });
}

function startAmbient(c) {
  if (ambientNodes) return;
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // nhiễu nâu
    d[i] = last * 3.5;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 520;
  bp.Q.value = 0.6;
  const lfo = c.createOscillator();
  const lg = c.createGain();
  lfo.frequency.value = 0.13; // sóng vỗ chậm
  lg.gain.value = 0.012;
  const g = c.createGain();
  g.gain.value = 0.02;
  lfo.connect(lg);
  lg.connect(g.gain);
  src.connect(bp);
  bp.connect(g);
  g.connect(master(c));
  [src, lfo].forEach((n) => n.start());
  ambientNodes = { src, lfo, g };
}

function stopAmbient() {
  if (!ambientNodes) return;
  try {
    Object.values(ambientNodes).forEach((n) => n.stop?.());
    Object.values(ambientNodes).forEach((n) => n.disconnect?.());
  } catch {}
  ambientNodes = null;
}

let currentMotif = MOTIFS[0];
let motifPos = 0;
let motifWait = 0;
let motifStart = 0;

function scheduleStep(step, t) {
  const bar = Math.floor(step / 8) % 4;
  const inBar = step % 8;
  const bassDeg = BASS[bar];
  // bass gảy trầm trên phách 1 & 5
  if (inBar === 0) pluck(noteHz(bassDeg - 5), t, 1.6, 0.11);
  if (inBar === 4) pluck(noteHz(bassDeg - 5) * 1.5, t, 1.2, 0.07);
  // arpeggio đàn (phím lõm) rải đệm
  if (inBar % 2 === 1) {
    const arp = [bassDeg, bassDeg + 2, bassDeg + 3, bassDeg + 2][(inBar >> 1) % 4];
    pluck(noteHz(arp), t, 0.9, 0.04);
  }
  // giai điệu sáo / đàn tranh theo mô-típ, đổi mô-típ mỗi 2 ô nhịp
  if (step % 16 === 0) {
    currentMotif = MOTIFS[Math.floor(Math.random() * MOTIFS.length)];
    motifPos = 0;
    motifWait = Math.random() < 0.3 ? 2 : 0;
    melodyIdx = 3 + Math.floor(Math.random() * 3);
  }
  if (motifWait > 0) {
    motifWait--;
    return;
  }
  if (motifPos < currentMotif.length) {
    if (motifStart <= 0) {
      const [deg, len] = currentMotif[motifPos];
      if (deg !== -99) {
        const hz = noteHz(deg + bassDeg * 0);
        const dur = len * EIGHTH * 1.05;
        flute(hz, t, dur, 0.05);
        if (len >= 2) pluck(hz, t, 1.0, 0.03);
      }
      motifStart = len - 1;
      motifPos++;
    } else {
      motifStart--;
    }
  }
}

function pump() {
  const c = getCtx();
  if (!c || !musicOn) return;
  if (nextTime < c.currentTime) nextTime = c.currentTime + 0.05;
  while (nextTime < c.currentTime + 0.4) {
    scheduleStep(musicStep++, nextTime);
    nextTime += EIGHTH;
  }
}

export function isMusicOn() {
  return musicOn;
}

export function startMusic() {
  if (!musicOn || musicTimer) return;
  const c = musicGain();
  if (!c) return;
  musicBus.gain.cancelScheduledValues(c.currentTime);
  musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
  musicBus.gain.linearRampToValueAtTime(0.7, c.currentTime + 2.5);
  startAmbient(c);
  nextTime = c.currentTime + 0.1;
  musicTimer = setInterval(pump, 120);
  pump();
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  stopAmbient();
  if (ctx && musicBus) {
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
    musicBus.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
  }
}

export function toggleMusic() {
  musicOn = !musicOn;
  try {
    localStorage.setItem("family_music", musicOn ? "1" : "0");
  } catch {}
  if (musicOn) startMusic();
  else stopMusic();
  return musicOn;
}

// Trình duyệt chặn autoplay: bắt đầu ở lần chạm đầu tiên
if (typeof window !== "undefined") {
  const kick = () => {
    window.removeEventListener("pointerdown", kick);
    window.removeEventListener("keydown", kick);
    startMusic();
  };
  window.addEventListener("pointerdown", kick);
  window.addEventListener("keydown", kick);
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (enabled || musicOn) ctx.resume().catch(() => {});
  });
}

// Âm thanh bấm nút toàn cục: không phải sửa từng handler
if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    (e) => {
      const b = e.target?.closest?.("button, [role='button'], .tile");
      if (!b || b.disabled || b.classList.contains("soundBtn")) return;
      playClick();
    },
    true,
  );
}
