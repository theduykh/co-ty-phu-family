import { DEFAULT_LOOKS, normalizeLook } from "./game.js";

let modPromise;
let worldPromise;
const charCache = new Map();
const charInflight = new Map();
let boatUrlsPromise;

const getMod = () => (modPromise ??= import("./models.js").catch(() => null));

function revokeCharEntry(entry) {
  if (!entry || typeof URL?.revokeObjectURL !== "function") return;
  for (const list of [entry.idle, entry.hop, entry.bust]) {
    if (!Array.isArray(list)) continue;
    for (const u of list) {
      if (typeof u === "string" && u.startsWith("blob:")) {
        URL.revokeObjectURL(u);
      }
    }
  }
}

export function looksSignature(looks) {
  return DEFAULT_LOOKS.map((_, i) => {
    const l = normalizeLook(looks?.[i], i);
    return `${l.body}:${l.hair}:${l.hat}:${l.acc}`;
  }).join("|");
}

export async function loadCharacters(looks) {
  const key = looksSignature(looks);
  if (charCache.has(key)) return charCache.get(key);
  if (charInflight.has(key)) return charInflight.get(key);
  const job = (async () => {
    const m = await getMod();
    if (!m) return null;
    try {
      const rendered = await m.renderCharacters(looks);
      if (charCache.size > 6) {
        const oldestKey = charCache.keys().next().value;
        revokeCharEntry(charCache.get(oldestKey));
        charCache.delete(oldestKey);
      }
      charCache.set(key, rendered);
      return rendered;
    } catch {
      return null;
    } finally {
      charInflight.delete(key);
    }
  })();
  charInflight.set(key, job);
  return job;
}

export async function loadModels(id = 0, looks = DEFAULT_LOOKS) {
  const m = await getMod();
  if (!m) return { sprite: null, chars: null };
  worldPromise ??= Promise.resolve()
    .then(() => m.models())
    .catch(() => null);
  const sprite = await worldPromise;
  const chars = await loadCharacters(looks);
  if (!sprite) return { sprite: null, chars: null };
  boatUrlsPromise ??= Promise.all(
    ["boat", "boat1", "boat2"].map((key) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      sprite(c.getContext("2d"), key, 64, 88, 128);
      return m.canvasToUrl ? m.canvasToUrl(c) : Promise.resolve(c.toDataURL());
    }),
  );
  const boats = await boatUrlsPromise;
  return {
    sprite,
    chars,
    pawn: chars?.idle?.[id] ?? null,
    boat: boats[0],
    boats,
  };
}
