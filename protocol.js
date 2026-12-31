// Isomorphic state projection & compact delta protocol shared by server and browser.

export function viewFor(s, id) {
  if (!s) return null;
  const out = {};
  for (const [k, v] of Object.entries(s)) {
    if (k === "players" || v === undefined) continue;
    out[k] = v;
  }
  out.players = s.players.map((p) =>
    p.id === id
      ? p
      : {
          id: p.id,
          name: p.name,
          look: p.look,
          cash: p.cash,
          pos: p.pos,
          rolls: p.rolls,
          auto: p.auto,
          dice: p.dice,
          stats: p.stats,
          buffs: p.buffs,
        },
  );
  return out;
}

export function jsonEq(a, b) {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  ) {
    return false;
  }
  return JSON.stringify(a) === JSON.stringify(b);
}

function diffQuestBucket(prevB, nextB, keyField) {
  if (jsonEq(prevB, nextB)) return null;
  if (
    !prevB ||
    !nextB ||
    prevB[keyField] !== nextB[keyField] ||
    !Array.isArray(prevB.quests) ||
    !Array.isArray(nextB.quests) ||
    prevB.quests.length !== nextB.quests.length ||
    !Array.isArray(prevB.combos) ||
    !Array.isArray(nextB.combos) ||
    prevB.combos.length !== nextB.combos.length
  ) {
    return { full: nextB };
  }
  const qDiff = [];
  for (let i = 0; i < nextB.quests.length; i++) {
    const qa = prevB.quests[i];
    const qb = nextB.quests[i];
    if (qa.id !== qb.id) return { full: nextB };
    if (qa.progress !== qb.progress || !!qa.claimed !== !!qb.claimed) {
      qDiff.push([i, qb.progress, qb.claimed ? 1 : 0]);
    }
  }
  const cDiff = [];
  for (let i = 0; i < nextB.combos.length; i++) {
    const ca = prevB.combos[i];
    const cb = nextB.combos[i];
    if (ca.id !== cb.id) return { full: nextB };
    if (!!ca.claimed !== !!cb.claimed) {
      cDiff.push([i, cb.claimed ? 1 : 0]);
    }
  }
  return { q: qDiff, c: cDiff };
}

function applyQuestBucket(baseB, diff) {
  if (!diff) return baseB;
  if (diff.full !== undefined) return diff.full;
  const next = { ...baseB };
  if (diff.q && diff.q.length > 0 && Array.isArray(baseB?.quests)) {
    const quests = baseB.quests.slice();
    for (const [idx, prog, claimed] of diff.q) {
      quests[idx] = { ...quests[idx], progress: prog, claimed: !!claimed };
    }
    next.quests = quests;
  }
  if (diff.c && diff.c.length > 0 && Array.isArray(baseB?.combos)) {
    const combos = baseB.combos.slice();
    for (const [idx, claimed] of diff.c) {
      combos[idx] = { ...combos[idx], claimed: !!claimed };
    }
    next.combos = combos;
  }
  return next;
}

const SPECIAL_KEYS = new Set(["lots", "players", "feed"]);

export function computePatch(prev, next) {
  if (!prev || !next) return null;
  const patch = {};
  let changed = false;

  // 1. Scalar & general top-level fields
  const set = {};
  let hasSet = false;
  for (const k of Object.keys(next)) {
    if (SPECIAL_KEYS.has(k) || next[k] === undefined) continue;
    if (!jsonEq(prev[k], next[k])) {
      set[k] = next[k];
      hasSet = true;
    }
  }
  if (hasSet) {
    patch.set = set;
    changed = true;
  }

  const del = [];
  for (const k of Object.keys(prev)) {
    if (SPECIAL_KEYS.has(k)) continue;
    if (prev[k] !== undefined && next[k] === undefined) {
      del.push(k);
    }
  }
  if (del.length > 0) {
    patch.del = del;
    changed = true;
  }

  // 2. Sparse lot diffs: [[lotIdx, newLotOrNull], ...]
  if (Array.isArray(prev.lots) && Array.isArray(next.lots)) {
    const lotDiffs = [];
    const len = Math.max(prev.lots.length, next.lots.length);
    for (let i = 0; i < len; i++) {
      const a = prev.lots[i] ?? null;
      const b = next.lots[i] ?? null;
      if (a === b) continue;
      if (!a || !b || a.id !== b.id || a.level !== b.level) {
        lotDiffs.push([i, b]);
      }
    }
    if (lotDiffs.length > 0) {
      patch.lots = lotDiffs;
      changed = true;
    }
  }

  // 3. Per-player property diffs (with compact quest-progress & log-prepend encoding)
  if (Array.isArray(prev.players) && Array.isArray(next.players)) {
    const pDiffs = {};
    let hasPDiff = false;
    for (let i = 0; i < next.players.length; i++) {
      const a = prev.players[i] || {};
      const b = next.players[i] || {};
      const pSet = {};
      let pHasSet = false;
      const entry = {};

      for (const k of Object.keys(b)) {
        if (b[k] === undefined) continue;
        if (k === "daily") {
          const dDiff = diffQuestBucket(a.daily, b.daily, "day");
          if (dDiff) {
            if (dDiff.full !== undefined) {
              pSet.daily = dDiff.full;
              pHasSet = true;
            } else {
              entry.daily = dDiff;
            }
          }
          continue;
        }
        if (k === "flash") {
          const fDiff = diffQuestBucket(a.flash, b.flash, "hour");
          if (fDiff) {
            if (fDiff.full !== undefined) {
              pSet.flash = fDiff.full;
              pHasSet = true;
            } else {
              entry.flash = fDiff;
            }
          }
          continue;
        }
        if (k === "log" && Array.isArray(a.log) && Array.isArray(b.log)) {
          if (jsonEq(a.log, b.log)) continue;
          if (a.log.length > 0 && b.log.length > 0) {
            const kIdx = b.log.indexOf(a.log[0]);
            if (
              kIdx > 0 &&
              kIdx <= 4 &&
              jsonEq(b.log.slice(kIdx), a.log.slice(0, b.log.length - kIdx))
            ) {
              entry.logPre = [b.log.slice(0, kIdx), b.log.length];
              continue;
            }
          }
          pSet.log = b.log;
          pHasSet = true;
          continue;
        }
        if (!jsonEq(a[k], b[k])) {
          pSet[k] = b[k];
          pHasSet = true;
        }
      }
      const pDel = [];
      for (const k of Object.keys(a)) {
        if (a[k] !== undefined && b[k] === undefined) pDel.push(k);
      }
      if (pHasSet) entry.set = pSet;
      if (pDel.length > 0) entry.del = pDel;
      if (Object.keys(entry).length > 0) {
        pDiffs[i] = entry;
        hasPDiff = true;
      }
    }
    if (hasPDiff) {
      patch.players = pDiffs;
      changed = true;
    }
  }

  // 4. Smart feed diff (reaction-only update vs prepend vs full replace)
  const pf = prev.feed || [];
  const nf = next.feed || [];
  if (!jsonEq(pf, nf)) {
    changed = true;
    const sameOrder =
      pf.length === nf.length &&
      pf.length > 0 &&
      pf.every((item, idx) => {
        const other = nf[idx];
        return (
          item.fid === other.fid &&
          item.text === other.text &&
          item.kind === other.kind
        );
      });

    if (sameOrder) {
      const reactDiffs = [];
      let onlyReacts = true;
      for (let i = 0; i < nf.length; i++) {
        const a = pf[i];
        const b = nf[i];
        const aR = a.reactions !== undefined ? a.reactions : null;
        const bR = b.reactions !== undefined ? b.reactions : null;
        if (!jsonEq(aR, bR)) {
          reactDiffs.push([b.fid, bR]);
        }
        // Check if anything other than reactions changed
        const aRest = { ...a, reactions: undefined };
        const bRest = { ...b, reactions: undefined };
        if (!jsonEq(aRest, bRest)) {
          onlyReacts = false;
          break;
        }
      }
      if (onlyReacts && reactDiffs.length > 0) {
        patch.feedReact = reactDiffs;
      } else {
        patch.feed = nf;
      }
    } else if (pf.length > 0 && nf.length > 0) {
      const firstOldFid = pf[0].fid;
      const k = nf.findIndex((item) => item.fid === firstOldFid);
      if (
        k > 0 &&
        k <= 6 &&
        jsonEq(nf.slice(k), pf.slice(0, nf.length - k))
      ) {
        patch.feedPrepend = [nf.slice(0, k), nf.length];
      } else {
        patch.feed = nf;
      }
    } else {
      patch.feed = nf;
    }
  }

  return changed ? patch : null;
}

export function applyPatch(base, patch) {
  if (!base || !patch) return base;
  const next = { ...base };

  if (patch.del) {
    for (const k of patch.del) delete next[k];
  }
  if (patch.set) {
    Object.assign(next, patch.set);
  }
  if (patch.lots) {
    const lots = Array.isArray(base.lots) ? base.lots.slice() : [];
    for (const [idx, val] of patch.lots) {
      lots[idx] = val;
    }
    next.lots = lots;
  }
  if (patch.players) {
    const players = Array.isArray(base.players) ? base.players.slice() : [];
    for (const [idxStr, pPatch] of Object.entries(patch.players)) {
      const idx = Number(idxStr);
      const prevP = players[idx] || {};
      const p = { ...prevP, ...(pPatch.set || {}) };
      if (pPatch.daily) {
        p.daily = applyQuestBucket(prevP.daily, pPatch.daily);
      }
      if (pPatch.flash) {
        p.flash = applyQuestBucket(prevP.flash, pPatch.flash);
      }
      if (pPatch.logPre) {
        const [added, totalLen] = pPatch.logPre;
        p.log = [...added, ...(prevP.log || [])].slice(0, totalLen);
      }
      if (pPatch.del) {
        for (const k of pPatch.del) delete p[k];
      }
      players[idx] = p;
    }
    next.players = players;
  }
  if (patch.feed !== undefined) {
    next.feed = patch.feed;
  } else if (patch.feedPrepend) {
    const [added, totalLen] = patch.feedPrepend;
    next.feed = [...added, ...(base.feed || [])].slice(0, totalLen);
  } else if (patch.feedReact) {
    const reactMap = new Map(patch.feedReact);
    next.feed = (base.feed || []).map((item) => {
      if (!reactMap.has(item.fid)) return item;
      const r = reactMap.get(item.fid);
      const copy = { ...item };
      if (r !== null) copy.reactions = r;
      else delete copy.reactions;
      return copy;
    });
  }

  return next;
}
