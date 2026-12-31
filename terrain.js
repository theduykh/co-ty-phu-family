import { DEFAULT_LOOKS, normalizeLook } from "./game.js";

let modPromise;
let worldPromise;
const charCache = new Map();

const getMod = () => (modPromise ??= import("./models.js").catch(() => null));

export function looksSignature(looks) {
  return DEFAULT_LOOKS.map((_, i) => {
    const l = normalizeLook(looks?.[i], i);
    return `${l.body}:${l.hair}:${l.hat}:${l.acc}`;
  }).join("|");
}

export async function loadCharacters(looks) {
  const key = looksSignature(looks);
  if (charCache.has(key)) return charCache.get(key);
  const m = await getMod();
  if (!m) return null;
  try {
    const rendered = m.renderCharacters(looks);
    if (charCache.size > 6) {
      const oldest = charCache.keys().next().value;
      charCache.delete(oldest);
    }
    charCache.set(key, rendered);
    return rendered;
  } catch {
    return null;
  }
}

export async function loadModels(id = 0, looks = DEFAULT_LOOKS) {
  const m = await getMod();
  if (!m) return { sprite: null, chars: null };
  worldPromise ??= Promise.resolve()
    .then(() => m.models())
    .catch(() => null);
  const [sprite, chars] = await Promise.all([
    worldPromise,
    loadCharacters(looks),
  ]);
  if (!sprite) return { sprite: null, chars: null };
  function icon(key) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    sprite(c.getContext("2d"), key, 64, 88, 128);
    return c.toDataURL();
  }
  return {
    sprite,
    chars,
    pawn: chars?.idle?.[id] ?? null,
    boat: icon("boat"),
    boats: [icon("boat"), icon("boat1"), icon("boat2")],
  };
}
