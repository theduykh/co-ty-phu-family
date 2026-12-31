import * as T from "three";
import { colors, DEFAULT_LOOKS, normalizeLook } from "./game.js";

const HAIR_HEX = [
  "#1e1a1a", // Mẹ (đen tự nhiên)
  "#23201e", // Xuân Vũ (đen ngắn)
  "#1e1715", // Bích Thủy (đen thẳng mượt)
  "#2a2320", // Thế Duy (đen nâu gọn)
  "#6e5444", // Ngọc Trân (nâu hạt dẻ sáng)
  "#2d221c", // Thạch Mai (nâu đen đậm)
  "#2b211e", // Cẩm Tú (nâu đen tự nhiên)
  "#231c1a", // Công Tâm (giữ nguyên)
  "#422118", // Thùy Vy (giữ nguyên)
  "#3b2416", // Xíu (giữ nguyên)
  "#1c1a19", // Rin (đen nhánh)
  "#211c19", // Châu (đen nhánh)
  "#221d1a", // Sữa (đen ngắn bé trai)
];

function createToolkit() {
  const shapes = {},
    mats = {};
  function getGeo(type) {
    return (shapes[type] ??=
      type === "box"
        ? new T.BoxGeometry()
        : type === "cone"
          ? new T.ConeGeometry(0.5, 1, 10)
          : type === "ball"
            ? new T.IcosahedronGeometry(0.5, 1)
            : type === "lowball"
              ? new T.DodecahedronGeometry(0.5)
              : type === "roof"
                ? new T.ConeGeometry(0.707, 1, 4).rotateY(Math.PI / 4)
                : type === "ring"
                  ? new T.TorusGeometry(0.42, 0.12, 8, 16)
                  : new T.CylinderGeometry(0.44, 0.5, 1, 9));
  }
  function addMesh(parent, type, c, x, y, z, w, h, d) {
    const m = new T.Mesh(
      getGeo(type),
      (mats[c] ??= new T.MeshLambertMaterial({ color: c, flatShading: true })),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  function dispose() {
    Object.values(shapes).forEach((g) => g.dispose());
    Object.values(mats).forEach((m) => m.dispose());
  }
  return { addMesh, dispose };
}

function buildChibi3D(target, addMesh, id, color, rawLook, pose = "idle") {
  const st = normalizeLook(rawLook, id);
  const hairCol = HAIR_HEX[id % HAIR_HEX.length];
  const skin = "#ffc89b",
    cheek = "#ff8578",
    shoe = "#523526",
    dark = "#261712";
  const hop = pose === "hop";
  const bodyScale =
    st.body === "toddler"
      ? 0.78
      : st.body === "kid"
        ? 0.88
        : st.body === "tall"
          ? 1.07
          : 0.98;

  const rig = new T.Group();
  rig.scale.setScalar(bodyScale);
  rig.rotation.y = hop ? 0.18 : -0.12;
  if (hop) rig.position.y = 2.2;
  target.add(rig);

  const box = (...a) => addMesh(rig, "box", ...a);
  const ball = (...a) => addMesh(rig, "ball", ...a);
  const tube = (...a) => addMesh(rig, "tube", ...a);
  const cone = (...a) => addMesh(rig, "cone", ...a);

  // Legs & shoes
  for (const s of [-1, 1]) {
    const leg = new T.Group();
    leg.position.set(s * 2.2, 2.5, 0);
    if (hop) leg.rotation.x = s * 0.45;
    rig.add(leg);
    addMesh(leg, "tube", "#3b495e", 0, -0.4, 0, 2.4, 2.6, 2.4);
    addMesh(leg, "ball", shoe, 0, -1.6, 0.5, 3.1, 2.1, 3.8);
  }

  // Cape accessory
  if (st.acc === "cape") {
    const cape = box("#ff5548", 0, 4.8, -3.3, 9.2, 6.2, 0.9);
    cape.rotation.x = hop ? 0.36 : 0.18;
  }

  // Torso outfit
  tube(color, 0, 5.2, 0, 8.6, 5.8, 7.2);
  // Collar highlight
  tube("#fff6dc", 0, 7.8, 0.2, 6.2, 0.9, 5.4);

  // Arms & hands
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 4.5, 6.8, 0.2);
    arm.rotation.z = hop ? s * 0.85 : s * 0.28;
    arm.rotation.x = hop ? -0.35 : s > 0 ? -0.15 : 0.1;
    rig.add(arm);
    addMesh(arm, "tube", color, 0, -1.6, 0, 2.3, 3.6, 2.3);
    addMesh(arm, "ball", skin, 0, -3.4, 0.2, 2.3, 2.3, 2.3);
  }

  // Torso Accessories
  if (st.acc === "bib") {
    box("#fffdf2", 0, 6.3, 3.5, 5.2, 3.2, 0.7);
    ball("#ffd45a", 0, 6.3, 3.9, 1.8, 1.8, 0.6);
  } else if (st.acc === "scarf") {
    tube("#ffe066", 0, 7.7, 0.3, 7.6, 1.5, 6.8);
    box("#ffe066", 1.8, 5.6, 3.6, 1.8, 3.6, 0.8);
  } else if (st.acc === "tie") {
    box("#ffd54f", 0, 5.8, 3.6, 1.5, 3.8, 0.6);
  } else if (st.acc === "ribbon") {
    box("#ffb8d9", -1.3, 7.1, 3.7, 2.4, 1.5, 0.8).rotation.z = 0.25;
    box("#ffb8d9", 1.3, 7.1, 3.7, 2.4, 1.5, 0.8).rotation.z = -0.25;
    ball("#fff5cc", 0, 7.1, 3.9, 1.4, 1.4, 1);
  } else if (st.acc === "star") {
    ball("#ffe14d", 2.1, 6.2, 3.7, 2.2, 2.2, 1);
  } else if (st.acc === "flower") {
    ball("#ff8bb3", 2.2, 6.4, 3.7, 2.3, 2.3, 1);
    ball("#fff176", 2.2, 6.4, 4.1, 1, 1, 0.8);
  } else if (st.acc === "bag" || st.acc === "heart") {
    const strap = box("#fff0c4", 0, 5.6, 3.5, 0.8, 5.8, 0.6);
    strap.rotation.z = -0.62;
    ball(
      st.acc === "heart" ? "#ff5c8a" : "#e8a23a",
      3.8,
      3.8,
      2.2,
      3.1,
      2.8,
      2.2,
    );
  } else if (st.acc === "camera") {
    box("#2d3742", 0, 5.5, 3.9, 3.8, 2.6, 1.8);
    tube("#dfe8f0", 0, 5.5, 4.9, 1.8, 0.8, 1.8).rotation.x = Math.PI / 2;
  } else if (st.acc === "fan") {
    ball("#df9b4b", 5.8, 4.2, 1.6, 3.6, 2.8, 2.6);
  } else if (st.acc === "balloon") {
    tube("#fff", 5.8, 7.5, 1.5, 0.45, 7, 0.45);
    ball("#ff5e6c", 6, 12, 1.5, 4.2, 4.8, 4.2);
  }

  // Head group
  const head = new T.Group();
  head.position.set(0, 12.2, 0.3);
  if (hop) head.rotation.z = 0.08;
  rig.add(head);

  const hBox = (...a) => addMesh(head, "box", ...a);
  const hBall = (...a) => addMesh(head, "ball", ...a);
  const hTube = (...a) => addMesh(head, "tube", ...a);
  const hCone = (...a) => addMesh(head, "cone", ...a);

  const headScale = st.body === "toddler" ? 1.1 : 1;
  hBall(skin, 0, 0, 0, 10.6 * headScale, 9.6 * headScale, 9.8 * headScale);
  // Ears
  for (const s of [-1, 1]) hBall(skin, s * 5.2, -0.2, 0, 2.1, 2.4, 1.8);
  // Eyes + sparkle + rosy cheeks + smile
  for (const s of [-1, 1]) {
    hBall(dark, s * 2.2, 0.2, 4.6, 1.35, 1.75, 0.9);
    hBall("#ffffff", s * 2.2 + 0.35, 0.65, 5.0, 0.55, 0.55, 0.5);
    hBall(cheek, s * 3.5, -1.1, 4.2, 1.8, 1.1, 0.8);
  }
  hBox("#9e4332", 0, -2.1, 4.65, 2.2, 0.65, 0.6);

  // Glasses / Sunglasses on head
  if (st.acc === "glasses") {
    for (const s of [-1, 1]) {
      const g = addMesh(head, "ring", "#1b2836", s * 2.25, 0.25, 4.95, 3.3, 3.3, 1.5);
      g.rotation.y = 0;
    }
    hBox("#1b2836", 0, 0.3, 4.95, 1.4, 0.45, 0.5);
  } else if (st.acc === "shades") {
    for (const s of [-1, 1]) {
      hBox("#14191f", s * 2.35, 0.3, 4.95, 3.8, 2.3, 0.9);
      hBox("#3d4a58", s * 2.35 - 0.6, 0.85, 5.42, 1.3, 0.45, 0.15);
    }
    hBox("#14191f", 0, 0.85, 4.98, 2.2, 0.55, 0.7);
  }

  // Hair styles
  hBall(hairCol, 0, 1.6, -0.8, 11.1, 8.6, 10.1);
  if (st.hair === "spiky") {
    for (let k = -2; k <= 2; k++) {
      const sp = hCone(hairCol, k * 1.8, 5.2, 1.2, 2.6, 3.4, 2.6);
      sp.rotation.z = -k * 0.22;
      sp.rotation.x = 0.25;
    }
  } else if (st.hair === "bun") {
    hBall(hairCol, 0, 6.2, -1.5, 4.8, 4.4, 4.8);
  } else if (st.hair === "ponytail") {
    hBall(hairCol, 0, 2.5, -5.8, 3.8, 5.6, 3.8);
  } else if (st.hair === "long" || st.hair === "wavy") {
    hBox(hairCol, 0, -1.8, -3.2, 10.8, 7.6, 4.8);
    for (const s of [-1, 1]) hBall(hairCol, s * 4.8, -2.4, 0.4, 3, 5.8, 3.6);
  } else if (st.hair === "bob") {
    for (const s of [-1, 1]) hBall(hairCol, s * 5.0, -0.8, 0.6, 2.6, 5.2, 4.6);
  } else if (st.hair === "twin" || st.hair === "pigtails") {
    const py = st.hair === "pigtails" ? 3.4 : -1.8;
    for (const s of [-1, 1]) hBall(hairCol, s * 6.2, py, -0.5, 3.6, 3.8, 3.6);
  } else if (st.hair === "curl") {
    hBall(hairCol, 0, 5.2, 1.6, 3.4, 3.2, 3.4);
  }
  // Front bangs
  hBox(hairCol, 0, 3.6, 3.7, 8.6, 2.1, 2.6);

  // Hats & Headwear (tilted slightly back so chibi eyes & smile stay visible!)
  if (st.hat === "nonla") {
    const nl = hCone("#f3c868", 0, 7.2, -1.6, 17.2, 6.0, 16.2);
    nl.rotation.x = -0.26;
    const band = hTube(color, 0, 4.7, -1.1, 16.0, 0.75, 15.0);
    band.rotation.x = -0.26;
  } else if (st.hat === "cap") {
    hBall(color, 0, 4.2, -0.4, 11.1, 5.2, 10.6);
    const visor = hBox("#fff1bd", 0, 4.3, 4.9, 8.2, 0.75, 4.2);
    visor.rotation.x = -0.12;
  } else if (st.hat === "sunhat") {
    const brim = hTube("#f5d27a", 0, 5.0, -1.2, 17.0, 0.85, 16.2);
    brim.rotation.x = -0.24;
    const top = hTube("#fbe094", 0, 6.9, -1.5, 10.2, 3.6, 9.8);
    top.rotation.x = -0.24;
    const rib = hTube(color, 0, 5.7, -1.3, 10.6, 1.05, 10.2);
    rib.rotation.x = -0.24;
  } else if (st.hat === "headband") {
    hTube(color, 0, 2.2, 0.2, 12.2, 1.6, 4.2);
    for (const s of [-1, 1]) hBall(color, s * 5.9, 0, 0.4, 2.4, 3.8, 3.4);
  } else if (st.hat === "bow") {
    hBox(color, 2.2, 5.6, 2.2, 3.8, 2.4, 1.4).rotation.z = 0.3;
    hBox(color, 5.2, 5.0, 2.0, 3.8, 2.4, 1.4).rotation.z = -0.2;
    hBall("#ffe588", 3.7, 5.3, 2.5, 1.9, 1.9, 1.6);
  } else if (st.hat === "beret") {
    const b = hBall(color, 0.8, 5.2, 0, 11.8, 4.2, 11.2);
    b.rotation.z = -0.16;
    hBall("#ffe58f", 1.1, 7.3, 0, 1.6, 1.6, 1.6);
  } else if (st.hat === "crown") {
    hTube("#ffcf40", 0, 5.8, 0.2, 8.6, 2.4, 8.2);
    for (let a = 0; a < 5; a++) {
      const ang = (a / 5) * Math.PI * 2;
      hCone("#ffd740", Math.cos(ang) * 3.2, 7.6, Math.sin(ang) * 3 + 0.2, 2.1, 2.6, 2.1);
    }
  } else if (st.hat === "fedora") {
    const fb = hTube("#593b25", 0, 5.1, -1.0, 14.8, 0.85, 14.0);
    fb.rotation.x = -0.22;
    const ft = hTube("#704b30", 0, 7.0, -1.3, 9.6, 3.6, 9.2);
    ft.rotation.x = -0.22;
    const fr = hTube(color, 0, 5.8, -1.1, 10.0, 1.05, 9.6);
    fr.rotation.x = -0.22;
  } else if (st.hat === "flower_crown") {
    const fc = ["#ff759f", "#ffd747", "#ff8d4f", "#9be352", "#ff759f", "#ffd747"];
    for (let k = 0; k < 6; k++) {
      const ang = -0.4 + (k / 5) * (Math.PI + 0.8);
      hBall(fc[k], Math.cos(ang) * 5.1, 4.1, Math.sin(ang) * 4.8 + 0.4, 2.8, 2.8, 2.8);
    }
  } else if (st.hat === "propeller") {
    hBall(color, 0, 4.0, 0, 10.8, 5.2, 10.4);
    hTube("#d99a26", 0, 7.2, 0, 1.1, 2.6, 1.1);
    hBox("#ffcf48", 0, 8.4, 0, 10.5, 0.6, 1.8).rotation.y = 0.4;
  } else if (st.hat === "dino") {
    hBall("#32a85e", 0, 3.5, -0.3, 11.8, 7.4, 11.4);
    for (let k = 0; k < 3; k++) {
      hCone("#ffd24d", 0, 7.4 - k * 1.1, 1.5 - k * 2.8, 2.4, 3.0, 2.6);
    }
  } else if (st.hat === "bunny") {
    for (const s of [-1, 1]) {
      const ear = hBall("#fff5f8", s * 2.8, 8.8, 0, 2.8, 8.2, 2.0);
      ear.rotation.z = -s * 0.14;
      const inner = hBall("#ff96b8", s * 2.8, 8.6, 0.7, 1.5, 5.6, 1.0);
      inner.rotation.z = -s * 0.14;
    }
  } else if (st.hat === "bear") {
    hBall("#8f5934", 0, 3.8, -0.2, 11.4, 5.8, 11.0);
    for (const s of [-1, 1]) {
      hBall("#8f5934", s * 4.8, 6.8, 0.2, 3.8, 3.8, 2.4);
      hBall("#f2be99", s * 4.8, 6.8, 0.9, 2.1, 2.1, 1.2);
    }
  }
}

let sharedRenderer = null;
let rendererRefCount = 0;
let releaseTimer = null;

function acquireRenderer() {
  if (releaseTimer) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }
  if (!sharedRenderer) {
    sharedRenderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  }
  rendererRefCount++;
  return sharedRenderer;
}

function releaseRenderer() {
  rendererRefCount = Math.max(0, rendererRefCount - 1);
  if (rendererRefCount === 0 && sharedRenderer) {
    releaseTimer = setTimeout(() => {
      if (rendererRefCount === 0 && sharedRenderer) {
        sharedRenderer.dispose();
        sharedRenderer.forceContextLoss();
        sharedRenderer = null;
      }
      releaseTimer = null;
    }, 120);
  }
}

export function canvasToUrl(canvas) {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== "function") {
      resolve(canvas.toDataURL());
      return;
    }
    canvas.toBlob((blob) => {
      resolve(blob ? URL.createObjectURL(blob) : canvas.toDataURL());
    });
  });
}

// One orthographic render of the complete world model library (2048x2048, 256 slots).
export function models() {
  const renderer = acquireRenderer();
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-256, 256, 256, -256, 1, 1200);
  camera.position.set(0, 320, 240);
  camera.lookAt(0, 0, 0);
  const sun = new T.DirectionalLight(0xfff1d4, 2.35);
  sun.position.set(-5, 8, 3);
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xf6dfce, 1.65));

  const { addMesh, dispose } = createToolkit();
  const sprites = {};
  let root;
  function model(key, rotation = 0) {
    const n = Object.keys(sprites).length,
      x = (n % 16) * 32,
      y = Math.floor(n / 16) * 32;
    sprites[key] = [x * 4, y * 4, 128, 128];
    root = new T.Group();
    root.position.set(x + 16 - 256, 0, (y + 22 - 256) / 0.8);
    root.rotation.y = rotation;
    scene.add(root);
  }
  const mesh = (type, ...a) => addMesh(root, type, ...a);
  const box = (...a) => mesh("box", ...a),
    ball = (...a) => mesh("lowball", ...a);
  const wood = "#8c4925",
    ivory = "#fff0ba",
    ink = "#16435a";

  // Tall & curved coconut palms
  for (let k = 0; k < 2; k++) {
    model("palm" + k, k * 0.55);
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
      ball("#e7b628", 1.5 + i * 1.3, 11.5 - Math.abs(i) * 0.6, 1.2, 2.2, 2.6, 2.2);
  }

  // Dwarf golden coconut palm (Dừa xiêm lùn)
  model("palm2", -0.35);
  for (let i = 0; i < 4; i++)
    mesh("tube", i % 2 ? "#9a572c" : "#c7833e", 0, 1 + i * 1.7, 0, 2.1 - i * 0.15, 2, 2.1 - i * 0.15);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = ball("#43b334", Math.cos(a) * 4.4, 8.6 + (i % 2), Math.sin(a) * 4.4, 5.2, 1.4, 3.2);
    leaf.rotation.y = -a;
    leaf.rotation.z = -0.35;
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ball("#ffad29", Math.cos(a) * 1.6, 7.2, Math.sin(a) * 1.6, 2.3, 2.6, 2.3);
  }

  // Orchard fruit tree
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
    ball("#ff9616", Math.cos(i * 2) * 4, 6 + i, 4, 1.8, 1.8, 1.8);

  // Banana cluster (Khóm chuối)
  model("banana", 0.25);
  for (const [ox, sc] of [[-2, 1], [2.2, 0.78]]) {
    mesh("tube", "#5da135", ox, 2.5 * sc, 0, 1.6 * sc, 5 * sc, 1.6 * sc);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + ox;
      const lf = box("#76c938", ox + Math.cos(a) * 3.8 * sc, 5.8 * sc, Math.sin(a) * 3.8 * sc, 5.6 * sc, 0.5, 2.4 * sc);
      lf.rotation.y = -a;
      lf.rotation.z = -0.35;
    }
  }
  ball("#ffd43b", -0.8, 4.4, 1.5, 2.2, 2.8, 2.2);

  // Riverbank mangrove (Cây bần ven sông)
  model("mangrove", 0.1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    mesh("tube", "#6e472b", Math.cos(a) * 1.6, 1.5, Math.sin(a) * 1.6, 0.8, 3.4, 0.8).rotation.z = Math.cos(a) * 0.35;
  }
  mesh("tube", "#784c2c", 0, 3.8, 0, 1.8, 4, 1.8);
  for (let i = 0; i < 5; i++)
    ball(["#287d4d", "#3fa163"][i % 2], Math.cos(i * 1.5) * 3.2, 7.2 + (i % 2) * 1.4, Math.sin(i * 1.5) * 3.2, 7.5, 6.2, 7.5);

  // Cái Mơn flower beds & bougainvillea
  const flowerPalettes = [
    ["#ff5c93", "#ff8ab5", "#358f43"],
    ["#ffcc29", "#ffe36e", "#3d9942"],
    ["#a855f7", "#ff7c43", "#368f48"],
  ];
  flowerPalettes.forEach(([c1, c2, leafCol], idx) => {
    model("flower" + idx, idx * 0.6);
    box("#9c6037", 0, 1, 0, 11, 2, 8);
    ball(leafCol, 0, 3, 0, 11.5, 4.2, 8.5);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = i < 6 ? 3.4 : 1.2;
      ball(i % 2 ? c1 : c2, Math.cos(a) * r, 4.6 + (i % 2) * 0.8, Math.sin(a) * r * 0.75, 3.1, 2.8, 3.1);
    }
  });

  // Decor huts, market stall, coastal lighthouse
  function decorHouse(key, color, rot) {
    model(key, rot);
    for (const x of [-5, 5])
      for (const z of [-3, 3]) box(wood, x, 1, z, 1, 3, 1);
    box("#be7034", 0, 2, 1, 15, 1, 11);
    box(ivory, 0, 5, 0, 12, 5, 8);
    for (const x of [-4, 0, 4]) box(ink, x, 4.8, 4.1, 2.3, x ? 2.4 : 4, 0.3);
    mesh("roof", color, 0, 9, 0, 16, 5, 12);
  }
  decorHouse("hut", "#e25322", 0.52);
  decorHouse("blue", "#15869b", -0.4);

  model("stall", 0.35);
  for (const x of [-5, 5])
    for (const z of [-3.5, 3.5]) box(wood, x, 3.5, z, 0.9, 7, 0.9);
  box("#c97e3e", 0, 2.2, 0, 11, 2.6, 7.5);
  for (let j = -3; j <= 3; j++)
    box(j % 2 ? "#fff4cc" : "#e84c30", j * 1.7, 7.4, 0, 1.8, 1.2, 9.2);
  ball("#ff9800", -2.8, 4.1, 1, 2.6, 2, 2.6);
  ball("#7cb342", 0.4, 4.1, 1.2, 2.8, 2.2, 2.8);
  ball("#ffd54f", 3.2, 4.1, 0.8, 2.4, 2, 2.4);

  model("lighthouse", 0.2);
  mesh("LowRock", "#8c969e", 0, 1, 0, 12, 2.2, 12);
  for (let i = 0; i < 5; i++)
    mesh("tube", i % 2 ? "#e64833" : "#fff9eb", 0, 3 + i * 3, 0, 6.2 - i * 0.55, 3.1, 6.2 - i * 0.55);
  mesh("tube", "#ffdf5d", 0, 18.8, 0, 4.4, 2.6, 4.4);
  mesh("cone", "#c93824", 0, 21.5, 0, 6.2, 3.4, 6.2);

  // 3 Cooperative Family Project Monuments
  model("proj_bridge", -0.35);
  box("#d99b52", 0, 2.2, 0, 24, 1.6, 9);
  for (const x of [-7, 7]) {
    box("#c84b31", x, 9, 0, 2.6, 16, 2.6);
    box("#ffd966", x, 17.5, 0, 3.4, 2, 3.4);
    for (const s of [-1, 1]) {
      const cable = box("#fff8dc", x + s * 3.2, 9, 0, 0.45, 13, 0.45);
      cable.rotation.z = s * 0.38;
    }
  }

  model("proj_park", 0.3);
  mesh("tube", "#7bcf68", 0, 0.8, 0, 24, 1.6, 22);
  mesh("tube", "#e6eef2", 0, 2.2, 0, 12, 2.2, 12);
  mesh("tube", "#52d1dc", 0, 3.1, 0, 9.6, 1, 9.6);
  mesh("tube", "#fff8e7", 0, 5.2, 0, 2.4, 4.4, 2.4);
  ball("#9bf6ff", 0, 8.4, 0, 4.8, 3.6, 4.8);
  for (const s of [-1, 1]) {
    ball("#ff6b9d", s * 8, 3.2, 4, 4.2, 3.4, 4.2);
    ball("#ffd166", s * 8, 3.2, -4, 4.2, 3.4, 4.2);
  }

  model("proj_market", 0.4);
  box("#b86b35", 0, 1.2, 0, 23, 1.8, 17);
  mesh("roof", "#d93829", 0, 10.5, 0, 24, 6.5, 18);
  mesh("roof", "#ffbe3b", 0, 15, 0, 15, 4.8, 11);
  for (const x of [-8, 8])
    for (const z of [-6, 6]) box("#7a391d", x, 5, z, 1.5, 7.5, 1.5);
  for (const x of [-6, -2, 2, 6]) ball("#ffeb75", x, 7.2, 7.5, 2.4, 2.8, 2.4);

  // 8 Building Tiers (0..7) for each of the 13 family members
  function buildLotTier(key, color, tier, rot = 0.46) {
    model(key, rot);
    if (tier === 0) {
      // Tier 0: Fenced land plot + owner sign + young sprout
      box("#a4d45d", 0, 0.8, 0, 16, 1.2, 13);
      for (const x of [-7, -2.3, 2.3, 7]) {
        box("#fff6dc", x, 2.4, 5.8, 1.1, 3, 1.1);
        box("#fff6dc", x, 2.4, -5.8, 1.1, 3, 1.1);
      }
      box("#fff6dc", 0, 2.7, 5.8, 15, 0.7, 0.6);
      box("#fff6dc", 0, 2.7, -5.8, 15, 0.7, 0.6);
      box(wood, -2, 4, 0, 1.2, 6.5, 1.2);
      box(color, -2, 6.8, 0.4, 8.2, 4.2, 1.2);
      box("#fff8e1", -2, 6.8, 1.1, 6.4, 2.4, 0.3);
      ball("#4cb538", 4.2, 2.8, 1.2, 4, 3.6, 4);
      return;
    }
    if (tier === 1) {
      // Tier 1 (Lv 1-4): Cozy Mekong garden cottage
      box("#c78246", 0, 1.4, 0.6, 15, 1.6, 12);
      box(ivory, 0, 4.8, 0, 12, 5.2, 8.6);
      box(ink, 0, 4.3, 4.4, 2.8, 4.2, 0.4);
      for (const x of [-4, 4]) box("#258989", x, 5.1, 4.4, 2.1, 2.2, 0.4);
      mesh("roof", color, 0, 9.4, 0, 16, 4.8, 12);
      ball("#4fb83b", 6.2, 3.2, 3.8, 3.8, 3.8, 3.8);
      return;
    }
    if (tier === 2) {
      // Tier 2 (Lv 5-14): 2-story shophouse with striped awning
      box("#be7034", 0, 1.4, 0.8, 15.5, 1.4, 12);
      for (let f = 0; f < 2; f++) {
        const y = 4.6 + f * 4.6;
        box(ivory, 0, y, 0, 12.6, 4.6, 8.8);
        for (const x of [-3.8, 0, 3.8]) box(ink, x, y - 0.2, 4.5, 2.2, f === 0 && !x ? 3.8 : 2.3, 0.35);
        box(color, 0, y + 2.2, 0, 13.6, 0.65, 9.6);
      }
      for (let j = -3; j <= 3; j++)
        box(j % 2 ? ivory : color, j * 1.9, 6.2, 5.3, 1.9, 0.65, 3.2).rotation.x = 0.3;
      mesh("roof", color, 0, 14.2, 0, 16, 4.6, 11.8);
      return;
    }
    if (tier === 3) {
      // Tier 3 (Lv 15-29): Twin-gable Garden Villa
      box("#8ecf58", 0, 1.0, 0.5, 18.5, 1.3, 14.5);
      box("#fff6da", -1.6, 5.6, 0, 13.5, 8.2, 9.8);
      box("#fffdf0", 3.6, 4.8, 2.2, 7.6, 6.6, 7.6);
      mesh("roof", color, -1.6, 12.0, 0, 16.5, 5.2, 12.4);
      mesh("roof", color, 3.6, 10.2, 2.2, 10.2, 4.2, 10.2);
      for (const x of [-5, -1.5])
        for (const y of [4.2, 7.6]) box("#3698b0", x, y, 5.0, 2.4, 2.3, 0.4);
      box(ink, 3.6, 3.8, 6.1, 2.8, 4.2, 0.4);
      ball("#3ca638", -6.8, 3.4, 5.2, 3.8, 4.2, 3.8);
      ball("#ff7aa2", 6.5, 2.8, 5.4, 3.2, 2.6, 3.2);
      return;
    }
    if (tier === 4) {
      // Tier 4 (Lv 30-49): 4-story Hotel with golden marquee
      box("#d9cbb8", 0, 1.4, 0.5, 17.5, 1.6, 13.5);
      for (let f = 0; f < 4; f++) {
        const y = 4.2 + f * 3.8;
        box("#fff7e2", 0, y, 0, 14.4, 3.6, 10.2);
        for (const x of [-4.4, 0, 4.4]) box("#226f8a", x, y, 5.2, 2.6, 2.2, 0.35);
        box(color, 0, y + 1.75, 0, 15.2, 0.55, 10.8);
      }
      box(color, 0, 19.2, 0, 11.5, 2.6, 8.2);
      box("#ffdf6b", 0, 19.4, 4.3, 9.5, 1.6, 0.6);
      box(color, 0, 4.4, 6.2, 7.5, 0.8, 2.8);
      return;
    }
    if (tier === 5) {
      // Tier 5 (Lv 50-74): Modern Glass High-rise Tower
      box("#cfd8dc", 0, 1.4, 0, 18, 1.8, 14);
      box(color, 0, 4.2, 0, 16, 4.2, 12);
      box("#e6f4f8", 0, 14.5, 0, 12.6, 17.5, 10.2);
      for (let f = 0; f < 5; f++) {
        const y = 7.8 + f * 3.2;
        box("#2986a8", 0, y, 5.2, 10.8, 1.9, 0.35);
        box("#2986a8", 6.4, y, 0, 0.35, 1.9, 8.2);
      }
      box(color, 0, 23.6, 0, 13.6, 1.4, 11.2);
      mesh("tube", "#fff8e1", 0, 25.0, 0, 6.8, 1.4, 6.8);
      mesh("tube", "#ffd54f", 0, 27.6, 0, 0.9, 4.2, 0.9);
      return;
    }
    if (tier === 6) {
      // Tier 6 (Lv 75-99): Twin Skybridge Complex
      box("#cfd8dc", 0, 1.5, 0, 20, 2, 15);
      box(color, 0, 4.2, 0, 18.4, 3.8, 13);
      for (const s of [-1, 1]) {
        const tx = s * 5.2;
        box("#f2f9fb", tx, 15.2, 0, 7.2, 19, 9.4);
        for (let f = 0; f < 5; f++) {
          box("#1e7898", tx, 8.2 + f * 3.3, 4.8, 5.6, 1.9, 0.35);
        }
        mesh("roof", color, tx, 26.5, 0, 8.4, 3.8, 10.4);
      }
      // Skybridge
      box(color, 0, 17.5, 0.6, 5.6, 2.4, 5.4);
      box("#ffe074", 0, 17.5, 3.4, 4.8, 1.2, 0.4);
      return;
    }
    // Tier 7 (Lv 100): Family Wonder Palace (Kỳ quan cấp 100)
    mesh("tube", "#ffe699", 0, 1.4, 0, 22, 2.2, 18);
    box(color, 0, 4.8, 0, 18, 5.2, 14);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        mesh("tube", "#fff8e7", sx * 7.5, 8.5, sz * 5.5, 3.8, 11, 3.8);
        mesh("cone", "#ffca28", sx * 7.5, 15.8, sz * 5.5, 5.2, 4.2, 5.2);
      }
    box("#fffaf0", 0, 14.2, 0, 12.2, 14.5, 10.2);
    for (let f = 0; f < 4; f++) {
      box("#2892b5", 0, 9 + f * 3.2, 5.2, 9.6, 2.0, 0.4);
    }
    box(color, 0, 22.0, 0, 13.6, 2.0, 11.4);
    mesh("cone", "#ffd038", 0, 27.2, 0, 11.2, 8.6, 10.2);
    ball("#fff59d", 0, 32.2, 0, 3.4, 3.4, 3.4);
  }

  for (const [i, c] of colors.entries()) {
    for (let tier = 0; tier <= 7; tier++) {
      buildLotTier(i + "-" + tier, c, tier, 0.46);
    }
  }

  // Boats: boat (coconut ghe), boat1 (thatched sampan), boat2 (tour cruiser)
  model("boat", 0.32);
  for (let i = -5; i <= 5; i++) {
    const w = 6.6 - 0.205 * i * i;
    box("#753717", i * 2, 1 + 0.06 * i * i, 0, 2.1, 2, w);
    box("#eb9641", i * 2, 2 + 0.06 * i * i, 0, 2.1, 0.45, w);
  }
  for (let i = -2; i <= 2; i++)
    box(i % 2 ? "#ffcc5a" : "#e04c27", i * 1.9 + 1, 4, 0, 1.9, 1, 7);
  for (let i = -1; i <= 1; i++) ball("#9bb725", -6, 3, i * 1.5, 2.2, 2.2, 2.2);
  ball(ink, 7, 3, 0, 2.7, 3, 2.7);
  mesh("cone", "#ffe088", 7, 5, 0, 4, 2, 4);

  model("boat1", 0.32);
  for (let i = -4; i <= 4; i++) {
    const w = 5.4 - 0.22 * i * i;
    box("#8a4b22", i * 2, 1 + 0.07 * i * i, 0, 2.1, 1.7, w);
  }
  mesh("tube", "#e4b869", 0, 3.4, 0, 5.2, 7.5, 4.8).rotation.z = Math.PI / 2;
  ball("#d33c78", 5.5, 2.8, 0, 2.4, 2.6, 2.4);
  mesh("cone", "#ffe088", 5.5, 4.6, 0, 3.8, 1.8, 3.8);

  model("boat2", 0.32);
  for (let i = -5; i <= 5; i++) {
    const w = 7.4 - 0.18 * i * i;
    box("#eef7fa", i * 2.1, 1.4, 0, 2.2, 2.4, w);
  }
  box("#15869b", 0, 3.0, 0, 16, 1.1, 6.8);
  box("#ffffff", -1, 5.0, 0, 11.5, 3.0, 6.0);
  box("#2596be", -1, 6.8, 0, 12.5, 0.8, 6.6);

  renderer.setSize(2048, 2048);
  renderer.render(scene, camera);
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 2048;
  atlas.getContext("2d").drawImage(renderer.domElement, 0, 0);
  dispose();
  releaseRenderer();

  const draw = (ctx, key, x, y, size) => {
    const sp = sprites[key];
    if (!sp) return;
    ctx.drawImage(
      atlas,
      ...sp,
      x - size / 2,
      y - (size * 22) / 32,
      size,
      size,
    );
  };
  draw.has = (key) => Boolean(sprites[key]);
  return draw;
}

// Fast offscreen render of all 13 members' 3D idle, hop, and eye-level bust portraits.
export async function renderCharacters(looks = DEFAULT_LOOKS) {
  const renderer = acquireRenderer();
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-256, 256, 32, -32, 1, 1200);
  camera.position.set(0, 320, 240);
  camera.lookAt(0, 0, 0);
  const sun = new T.DirectionalLight(0xfff3d9, 2.3);
  sun.position.set(-4, 9, 5);
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xf5dec9, 1.7));

  const { addMesh, dispose } = createToolkit();
  for (let i = 0; i < colors.length; i++) {
    const x = i * 32 + 16 - 256;
    const look = normalizeLook(looks?.[i], i);

    // Row 0: Idle full-body (isometric map angle)
    const gIdle = new T.Group();
    gIdle.position.set(x, 0, (0 + 22 - 32) / 0.8);
    scene.add(gIdle);
    buildChibi3D(gIdle, addMesh, i, colors[i], look, "idle");

    // Row 1: Hop / walking full-body (isometric map angle)
    const gHop = new T.Group();
    gHop.position.set(x, 0, (32 + 22 - 32) / 0.8);
    scene.add(gHop);
    buildChibi3D(gHop, addMesh, i, colors[i], look, "hop");
  }

  renderer.setSize(2048, 256);
  renderer.render(scene, camera);
  const bodySheet = document.createElement("canvas");
  bodySheet.width = 2048;
  bodySheet.height = 256;
  bodySheet.getContext("2d").drawImage(renderer.domElement, 0, 0);

  // Pass 2: Warm front-3/4 eye-level portrait camera for Bust Avatars!
  const bustScene = new T.Scene();
  const bustSun = new T.DirectionalLight(0xfff5e0, 2.2);
  bustSun.position.set(-3, 5, 8);
  bustScene.add(bustSun, new T.HemisphereLight(0xffffff, 0xf7e1ce, 1.75));
  const bustCam = new T.OrthographicCamera(-256, 256, 16, -16, 1, 1000);
  bustCam.position.set(0, 56, 340);
  bustCam.lookAt(0, 12, 0);
  for (let i = 0; i < colors.length; i++) {
    const x = i * 32 + 16 - 256;
    const look = normalizeLook(looks?.[i], i);
    const gBust = new T.Group();
    const yOff =
      look.body === "toddler" ? -0.2 : look.body === "kid" ? -1.4 : -2.8;
    gBust.position.set(x, yOff, 0);
    gBust.scale.setScalar(1.36);
    gBust.rotation.y = 0.16;
    bustScene.add(gBust);
    buildChibi3D(gBust, addMesh, i, colors[i], look, "idle");
  }
  renderer.setSize(2048, 128);
  renderer.render(bustScene, bustCam);
  const bustSheet = document.createElement("canvas");
  bustSheet.width = 2048;
  bustSheet.height = 128;
  bustSheet.getContext("2d").drawImage(renderer.domElement, 0, 0);

  dispose();
  releaseRenderer();

  const sliceCell = (src, sx, sy) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    c.getContext("2d").drawImage(src, sx, sy, 128, 128, 0, 0, 128, 128);
    return canvasToUrl(c);
  };

  const [idle, hop, bust] = await Promise.all([
    Promise.all(colors.map((_, i) => sliceCell(bodySheet, i * 128, 0))),
    Promise.all(colors.map((_, i) => sliceCell(bodySheet, i * 128, 128))),
    Promise.all(colors.map((_, i) => sliceCell(bustSheet, i * 128, 0))),
  ]);

  return { idle, hop, bust };
}
