import * as T from "three";
import { colors } from "./game.js";

// One orthographic render of the complete model library, shared by every district.
export function models() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-128, 128, 128, -128, 1, 1000);
  camera.position.set(0, 320, 240);
  camera.lookAt(0, 0, 0);
  const sun = new T.DirectionalLight(0xfff0d1, 2.35);
  sun.position.set(-5, 8, 3);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xf6dfce, 1.65));
  const shapes = {},
    mats = {},
    sprites = {};
  let root;
  function model(key, rotation = 0) {
    const n = Object.keys(sprites).length,
      x = (n % 8) * 32,
      y = Math.floor(n / 8) * 32;
    sprites[key] = [x * 4, y * 4, 128, 128];
    root = new T.Group();
    root.position.set(x + 16 - 128, 0, (y + 22 - 128) / 0.8);
    root.rotation.y = rotation;
    scene.add(root);
  }
  function mesh(type, c, x, y, z, w, h, d) {
    const g = (shapes[type] ??=
      type === "box"
        ? new T.BoxGeometry()
        : type === "cone"
          ? new T.ConeGeometry(0.5, 1, 8)
          : type === "ball"
            ? new T.DodecahedronGeometry(0.5)
            : type === "roof"
              ? new T.ConeGeometry(0.707, 1, 4).rotateY(Math.PI / 4)
              : new T.CylinderGeometry(0.42, 0.5, 1, 7));
    const m = new T.Mesh(
      g,
      (mats[c] ??= new T.MeshLambertMaterial({ color: c, flatShading: true })),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    root.add(m);
    return m;
  }
  const box = (...a) => mesh("box", ...a),
    ball = (...a) => mesh("ball", ...a);
  const wood = "#8c4925",
    ivory = "#fff0ba",
    ink = "#16435a";
  for (let k = 0; k < 2; k++) {
    model("palm" + k, k * 0.5);
    for (let i = 0; i < 6; i++)
      mesh(
        "tube",
        i % 2 ? wood : "#be7635",
        0.05 * i * i,
        1 + i * 2,
        0,
        1.9 - i * 0.13,
        2.3,
        1.8 - i * 0.13,
      ).rotation.z = -0.05 * i;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      for (let j = 0; j < 3; j++) {
        const r = 1.8 + j * 3;
        const leaf = ball(
          ["#087444", "#37a630", "#81c72c"][i % 3],
          1.6 + r * Math.cos(a),
          12 + (i % 2) * 2 + (j === 1 ? 1.6 : 0),
          -r * Math.sin(a),
          5,
          1.45,
          3.5 - j * 0.55,
        );
        leaf.rotation.order = "YXZ";
        leaf.rotation.y = a;
        leaf.rotation.z = 0.65 - j * 0.71;
      }
    }
    for (let i = -1; i <= 1; i++)
      ball("#e7b628", 1.5 + i * 1.3, 11.5 - Math.abs(i) * 0.6, 1.2, 2, 2.5, 2);
  }
  model("tree");
  mesh("tube", wood, 0, 3, 0, 2, 6, 2);
  for (let i = 0; i < 6; i++)
    ball(
      ["#31863b", "#68af28", "#9bca32"][i % 3],
      Math.cos(i * 2) * 3,
      6 + i * 0.8,
      Math.sin(i * 2) * 3,
      8,
      8,
      8,
    );
  for (let i = 0; i < 6; i++)
    ball("#ff9616", Math.cos(i * 2) * 4, 6 + i, 4, 1.6, 1.6, 1.6);
  function house(key, color, floors, rot) {
    model(key, rot);
    for (const x of [-5, 5])
      for (const z of [-3, 3]) box(wood, x, 1, z, 1, 3, 1);
    box("#be7034", 0, 2, 1, 15, 1, 11);
    for (let i = 0; i < floors; i++) {
      const y = 5 + i * 4;
      box(ivory, 0, y, 0, 12, 5, 8);
      for (const x of [-4, 0, 4])
        box(ink, x, y - 0.2, 4.1, 2.3, x ? 2.4 : 4, 0.3);
      for (const x of [-6, 6]) box("#1a7979", x, y, 0, 0.3, 2.6, 5);
      box(color, 0, y + 2, 0, 13, 0.6, 9);
    }
    const h = 3 + 4 * floors;
    mesh("roof", color, 0, h + 2, 0, 16, 5, 12);
    box(color, 0, h + 3, 0, 9, 2, 6);
    box("#ffdb70", 0, h + 4, 0, 9, 0.65, 0.8);
    for (let j = -3; j <= 3; j++)
      box(j % 2 ? ivory : "#ff6639", j * 1.9, 6, 5, 1.9, 0.6, 3.4).rotation.x =
        0.29;
  }
  house("hut", "#e25322", 1, 0.52);
  house("blue", "#15869b", 1, -0.4);
  for (const [i, c] of colors.entries()) {
    for (let j = 0; j < 3; j++) house(i + "-" + j, c, 1 + j * 2, 0.46);
    model("pawn" + i);
    for (const x of [-2, 2]) ball(wood, x, 1, 0, 3.5, 2.5, 4);
    mesh("tube", c, 0, 4, 0, 8, 6, 7);
    ball("#ffba7c", 0, 9, 0, 11, 10, 10);
    for (const x of [-2, 2]) ball("#39241d", x, 10, 4.3, 1.2, 2, 1);
    mesh("cone", "#ffce63", 0, 17, -3, 16, 6, 15);
    mesh("tube", c, 0, 14, -3, 16, 0.7, 15);
  }
  model("boat", 0.32);
  for (let i = -5; i <= 5; i++) {
    const w = 6.6 - 0.205 * i * i;
    box("#753717", i * 2, 1 + 0.06 * i * i, 0, 2.1, 2, w);
    box("#eb9641", i * 2, 2 + 0.06 * i * i, 0, 2.1, 0.45, w);
  }
  for (let i = -2; i <= 2; i++)
    box(i % 2 ? "#ffcc5a" : "#e04c27", i * 1.9 + 1, 4, 0, 1.9, 1, 7);
  for (let i = -1; i <= 1; i++) ball("#9bb725", -6, 3, i * 1.5, 2, 2, 2);
  ball(ink, 7, 3, 0, 2.7, 3, 2.7);
  mesh("cone", "#ffe088", 7, 5, 0, 4, 2, 4);
  renderer.setSize(1024, 1024);
  renderer.render(scene, camera);
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 1024;
  atlas.getContext("2d").drawImage(renderer.domElement, 0, 0);
  Object.values(shapes).forEach((g) => g.dispose());
  Object.values(mats).forEach((m) => m.dispose());
  renderer.dispose();
  renderer.forceContextLoss();
  return (ctx, key, x, y, size) =>
    ctx.drawImage(
      atlas,
      ...sprites[key],
      x - size / 2,
      y - (size * 22) / 32,
      size,
      size,
    );
}
