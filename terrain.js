let library;
export async function loadModels(id) {
  library ??= import("./models.js").then((m) => m.models()).catch(() => null);
  const sprite = await library;
  if (!sprite) return { sprite: null };
  function icon(key) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    sprite(c.getContext("2d"), key, 64, 88, 128);
    return c.toDataURL();
  }
  return { sprite, pawn: icon("pawn" + id), boat: icon("boat") };
}
