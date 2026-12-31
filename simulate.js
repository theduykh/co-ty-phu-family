import { create, act, advance, H, interval, tiles, total, value } from "./game.js";

// Deterministic PRNG (Mulberry32) so simulation results are reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gini(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + Math.max(0, v), 0);
  if (sum <= 0) return 0;
  let num = 0;
  for (let i = 0; i < n; i++) num += (2 * (i + 1) - n - 1) * Math.max(0, sorted[i]);
  return num / (n * sum);
}

function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function runScenario(seed) {
  const rng = mulberry32(seed);
  const die = () => 1 + Math.floor(rng() * 6);
  const start = 1767150000000;
  const s = create(start);

  // Archetypes (10 players):
  // 0: Active 15m/day (~40 manual rolls/day) + auto when away (balanced)
  // 1: Active 15m/day (~40 manual rolls/day) + auto when away (developer)
  // 2: Active 5m/day (~15 manual rolls/day) + auto when away (balanced)
  // 3: Active 5m/day (~15 manual rolls/day) + auto when away (collector)
  // 4..9: Auto-only with different strategies
  const profiles = [
    { role: "active15_bal", rollsPerDay: 40, strategy: "balanced" },
    { role: "active15_dev", rollsPerDay: 40, strategy: "developer" },
    { role: "active5_bal", rollsPerDay: 15, strategy: "balanced" },
    { role: "active5_col", rollsPerDay: 15, strategy: "collector" },
    { role: "auto_safe", rollsPerDay: 0, strategy: "safe" },
    { role: "auto_balanced", rollsPerDay: 0, strategy: "balanced" },
    { role: "auto_collector", rollsPerDay: 0, strategy: "collector" },
    { role: "auto_developer", rollsPerDay: 0, strategy: "developer" },
    { role: "auto_tycoon", rollsPerDay: 0, strategy: "tycoon" },
    { role: "auto_saver", rollsPerDay: 0, strategy: "saver" },
  ];

  profiles.forEach((pf, id) => {
    act(s, id, { kind: "auto", on: true, autoCfg: { strategy: pf.strategy } }, start);
  });

  const negTicks = new Array(10).fill(0);
  const visits = new Array(96).fill(0);

  // Simulate 72 hours at 5-minute tick resolution (864 ticks)
  for (let tick = 1; tick <= 864; tick++) {
    const now = start + tick * interval;
    advance(s, now, die);

    // Every day, active players do their manual play session around midday (tick % 288 === 144)
    if (tick % 288 === 144) {
      profiles.forEach((pf, id) => {
        if (!pf.rollsPerDay) return;
        const p = s.players[id];
        for (let r = 0; r < pf.rollsPerDay; r++) {
          const t = now + r * 1000;
          if (t >= s.end) break;
          act(s, id, { kind: "roll" }, t, die);
          visits[p.pos]++;
          const d = s.lots[p.pos];
          if (tiles[p.pos].price && !d && p.cash >= 150000 + tiles[p.pos].price) {
            try {
              act(s, id, { kind: "invest", i: p.pos, level: -1 }, t, die);
            } catch {}
          } else if (d && d.id === id && p.cash >= 150000) {
            try {
              act(s, id, { kind: "invest", i: p.pos, level: d.level }, t, die);
            } catch {}
          }
          // Try claiming any completed daily quests
          for (const q of p.daily.quests) {
            if (!q.claimed && q.progress >= q.target) {
              try {
                act(s, id, { kind: "claim_quest", qid: q.id }, t, die);
              } catch {}
            }
          }
        }
        // Turn auto back on after manual session
        act(s, id, { kind: "auto", on: true, autoCfg: { strategy: pf.strategy } }, now + pf.rollsPerDay * 1000, die);
      });
    }

    // Auto players also claim daily quests once per day when they check in briefly
    if (tick % 288 === 200) {
      profiles.forEach((pf, id) => {
        if (pf.rollsPerDay > 0) return;
        const p = s.players[id];
        for (const q of p.daily.quests) {
          if (!q.claimed && q.progress >= q.target) {
            try {
              act(s, id, { kind: "claim_quest", qid: q.id }, now, die);
            } catch {}
          }
        }
      });
    }

    s.players.forEach((p, id) => {
      if (p.cash < 0) negTicks[id]++;
    });
  }

  const baseCash = s.rules.cash;
  const landCount = tiles.filter((t) => t.price > 0).length;
  const ownedLots = s.lots.filter(Boolean);
  const totals = s.players.map((_, id) => total(s, id));
  const gains = totals.map((t) => t - baseCash);

  return {
    profiles: profiles.map((pf, id) => ({
      role: pf.role,
      strategy: pf.strategy,
      rolls: s.players[id].rolls,
      cash: s.players[id].cash,
      lots: s.lots.filter((l) => l?.id === id).length,
      total: totals[id],
      gain: gains[id],
      negPct: +(100 * negTicks[id] / 864).toFixed(1),
    })),
    moneySupply: s.players.reduce((a, p) => a + p.cash, 0),
    totalWealth: totals.reduce((a, v) => a + v, 0),
    vacantPct: +(100 * (landCount - ownedLots.length) / landCount).toFixed(1),
    medianLevel: ownedLots.length ? median(ownedLots.map((l) => l.level)) : 0,
    maxLevel: ownedLots.length ? Math.max(...ownedLots.map((l) => l.level)) : 0,
    gini: +gini(totals).toFixed(3),
  };
}

const runs = Array.from({ length: 20 }, (_, i) => runScenario(1000 + i));
const agg = (fn) => +(runs.reduce((a, r) => a + fn(r), 0) / runs.length).toFixed(2);
const roleAvg = (role, key) =>
  Math.round(runs.reduce((a, r) => a + r.profiles.find((p) => p.role === role)[key], 0) / runs.length);

const activeAvgGain =
  (roleAvg("active15_bal", "gain") +
    roleAvg("active15_dev", "gain") +
    roleAvg("active5_bal", "gain") +
    roleAvg("active5_col", "gain")) /
  4;
const autoBalancedGain = roleAvg("auto_balanced", "gain");
const ratio = activeAvgGain > 0 ? +((autoBalancedGain / activeAvgGain) * 100).toFixed(1) : 0;

console.log("=== MÔ PHỎNG CÂN BẰNG 72 GIỜ (20 hạt giống) ===");
console.log(`Tỷ lệ đất trống cuối mùa: ${agg((r) => r.vacantPct)}%`);
console.log(`Cấp công trình trung vị: ${agg((r) => r.medianLevel)} | cao nhất: ${agg((r) => r.maxLevel)}`);
console.log(`Hệ số bất bình đẳng Gini: ${agg((r) => r.gini)}`);
console.log(`Tỷ lệ tăng tài sản (Auto cân bằng / Chủ động TB): ${ratio}% (mục tiêu: 70–85%)`);
console.log("");
console.log("Vai trò          | Lượt TB | Số lô TB | Tiền mặt TB | Tài sản ròng TB | Tăng trưởng TB | % thời gian âm");
console.log("-----------------|---------|----------|-------------|-----------------|----------------|---------------");
for (const pf of runs[0].profiles) {
  const r = pf.role;
  console.log(
    `${r.padEnd(16)} | ${String(roleAvg(r, "rolls")).padStart(7)} | ${String(roleAvg(r, "lots")).padStart(8)} | ${roleAvg(r, "cash").toLocaleString("vi-VN").padStart(11)} | ${roleAvg(r, "total").toLocaleString("vi-VN").padStart(15)} | ${roleAvg(r, "gain").toLocaleString("vi-VN").padStart(14)} | ${String(agg((x) => x.profiles.find((p) => p.role === r).negPct)).padStart(13)}%`,
  );
}
