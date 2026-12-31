import outline from "./outline.json";
import { tiles, colors, houseTier } from "./game.js";

export const rivers = [
  ["M-15 65 Q125 116 219 133 T387 160 Q535 177 590 258 T730 385", 19],
  [
    "M-95 110 Q98 110 187 182 Q223 202 282 207 T396 268 Q439 330 475 365 T640 508",
    29,
  ],
  ["M68 122 Q87 153 158 173 T238 290 Q268 338 322 352 T484 508 L595 611", 10],
  ["M276 205 Q284 250 322 276 T390 398 Q446 423 502 409", 8],
  ["M408 170 Q443 221 516 251 T626 392", 8],
  ["M290 144 Q317 190 292 209", 9],
];

// Coordinates on the map where completed Cooperative Family Projects appear.
export const PROJECT_SITES = {
  bridge: [248, 198, "Cầu Xứ Dừa"],
  park: [338, 226, "Công viên"],
  market: [286, 152, "Chợ Đêm"],
};

const line = (points) =>
  new Path2D("M" + points.map((p) => p.join(",")).join("L") + "Z");
const coast = line(outline[0]),
  route = line(tiles.map((t) => [t.x, t.y]));
const channels = rivers.map(([d, w]) => [new Path2D(d), w]);
const land = new Path2D(coast);
const world = () => {
  const c = document.createElement("canvas");
  c.width = 2520;
  c.height = 1890;
  return c;
};

// Classify Bến Tre coordinates into 4 ecological biomes.
function biomeAt(x, y) {
  // Eastern coastal belt (Bình Đại, Ba Tri, Thạnh Phú coast)
  if (x > 545 || (x > 475 && y > 390) || (x > 445 && y > 505)) return "coast";
  // Cái Mơn - Mỏ Cày flower & fruit orchard belt (west-southwest Cù lao Minh)
  if (x < 310 && y > 215) return "orchard";
  // Giồng Trôm - Ba Tri rice paddies & traditional craft villages
  if (x >= 310 && y >= 205) return "paddy";
  // Châu Thành - TP. Bến Tre coconut heartland & market town
  return "coconut";
}

let cached;
export function landscape(sprite) {
  if (cached?.sprite === sprite) return cached;
  const bg = world(),
    c = bg.getContext("2d");
  let seed = 57;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function oval(x, y, w, h, color, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, r, 0, Math.PI * 2);
    c.fill();
  }
  function stroke(p, w, color) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke(p);
  }
  function water(x, y, pad = 0) {
    return (
      !c.isPointInPath(land, x, y) ||
      channels.some(([p, w]) => {
        c.lineWidth = w + pad;
        return c.isPointInStroke(p, x, y);
      })
    );
  }
  function nearRiver(x, y) {
    return (
      c.isPointInPath(land, x, y) &&
      channels.some(([p, w]) => {
        c.lineWidth = w + 15;
        return c.isPointInStroke(p, x, y);
      })
    );
  }
  function nearRoad(x, y, w = 22) {
    c.lineWidth = w;
    return c.isPointInStroke(route, x, y);
  }

  // Generate biome-aware vegetation & cultural props in unscaled coordinates.
  const props = [];
  const projectZones = Object.values(PROJECT_SITES);
  const nearProject = (x, y) =>
    projectZones.some(([px, py]) => Math.hypot(x - px, y - py) < 22);

  for (let i = 0; i < 2350; i++) {
    const x = rand() * 760 - 65,
      y = rand() * 510 + 75;
    if (water(x, y, 4.5) || nearRoad(x, y, 25) || nearProject(x, y)) continue;
    const biome = biomeAt(x, y);
    const bank = nearRiver(x, y);
    const k = rand();
    let kind,
      size = 17 + rand() * 20;

    if (bank && k < 0.34) {
      kind = "mangrove";
      size = 18 + rand() * 14;
    } else if (biome === "orchard") {
      // Cái Mơn flowers, banana clusters, fruit orchards & dwarf coconuts
      if (k < 0.27) {
        kind = "flower" + Math.floor(rand() * 3);
        size = 16 + rand() * 10;
      } else if (k < 0.46) {
        kind = "tree";
      } else if (k < 0.64) {
        kind = "banana";
        size = 18 + rand() * 14;
      } else if (k < 0.88) {
        kind = k < 0.76 ? "palm2" : "palm0";
      } else {
        kind = k < 0.94 ? "hut" : "stall";
      }
    } else if (biome === "coast") {
      // Coastal dwarf palms, windswept palms, fishing huts
      if (k < 0.42) kind = "palm1";
      else if (k < 0.72) kind = "palm2";
      else if (k < 0.86) kind = "mangrove";
      else kind = k < 0.94 ? "blue" : "hut";
    } else if (biome === "paddy") {
      // Giồng Trôm - Ba Tri coconut rows, banana clusters, village huts
      if (k < 0.38) kind = "palm0";
      else if (k < 0.6) kind = "palm1";
      else if (k < 0.76) kind = "banana";
      else if (k < 0.89) kind = "tree";
      else kind = k < 0.95 ? "hut" : "stall";
    } else {
      // Châu Thành - TP. Bến Tre lush coconut capital
      if (k < 0.38) kind = "palm0";
      else if (k < 0.62) kind = "palm2";
      else if (k < 0.78) kind = "tree";
      else if (k < 0.88) kind = "flower" + (i % 2);
      else kind = k < 0.94 ? "blue" : "stall";
    }
    props.push([x, y, kind, size]);
  }

  const plots = tiles.map((t) => {
    let best = -Infinity,
      site;
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        x = t.x + Math.cos(a) * 17,
        y = t.y + Math.sin(a) * 17 + 5;
      const score =
        (water(x, y) ? 0 : 10) +
        (nearRoad(x, y - 6, 22) ? 0 : 15) -
        Math.abs(Math.cos(a)) -
        (Math.sin(a) > 0 ? 1 : 0);
      if (score > best) {
        site = [x, y];
        best = score;
      }
    }
    return site;
  });

  c.scale(3, 3);
  c.translate(100, 0);
  c.lineJoin = c.lineCap = "round";

  // Rich tropical sea gradient (East Sea) & sandbars
  const sea = c.createLinearGradient(-60, 20, 660, 590);
  sea.addColorStop(0, "#4ed6d6");
  sea.addColorStop(0.55, "#28b5c2");
  sea.addColorStop(1, "#118ca3");
  c.fillStyle = sea;
  c.fillRect(-100, 0, 840, 630);

  // Shallow coral/sand shoals around the island coastline
  stroke(coast, 28, "#59dcd288");
  stroke(coast, 18, "#7ae6d2");
  stroke(coast, 10, "#cbf5d9");
  c.save();
  c.translate(0, 3.2);
  stroke(coast, 4.5, "#9e6637");
  c.restore();
  stroke(coast, 6.5, "#ffe79d");
  c.fillStyle = "#a3d658";
  c.fill(coast);

  c.save();
  c.clip(coast);

  // Regional base ground washes
  const orchardWash = c.createRadialGradient(225, 285, 15, 225, 285, 145);
  orchardWash.addColorStop(0, "#8fd14f");
  orchardWash.addColorStop(1, "#a3d65800");
  c.fillStyle = orchardWash;
  c.fillRect(60, 140, 320, 300);

  const coastWash = c.createLinearGradient(470, 200, 660, 480);
  coastWash.addColorStop(0, "#fbe39c00");
  coastWash.addColorStop(1, "#fbe296aa");
  c.fillStyle = coastWash;
  c.fillRect(430, 140, 260, 450);

  // Textured fields, rice paddies, flower strips & orchards by biome
  const palettes = {
    coconut: ["#b8e15d", "#87c947", "#72b943", "#9dd74d", "#cbe76a"],
    orchard: ["#98d84e", "#7ec444", "#b7e462", "#ffd96855", "#ff9ebb44"],
    paddy: ["#dce75b", "#f1dc58", "#b9df56", "#8cca48", "#e8e365"],
    coast: ["#e8df82", "#c4df6b", "#f4e39a", "#9ed35c", "#dfda7b"],
  };
  for (let i = 0; i < 3400; i++) {
    const x = rand() * 760 - 60,
      y = rand() * 540 + 70,
      r = rand() * 15 + 5;
    const pal = palettes[biomeAt(x, y)];
    c.save();
    c.translate(x, y);
    c.rotate(-0.36);
    c.fillStyle = pal[i % pal.length];
    c.fillRect(-r, -r * 0.4, r * 2, r);
    c.fillStyle = "#ffffff33";
    for (let j = 0; j < 4; j++)
      c.fillRect(-r, j * r * 0.25 - r * 0.4, r * 2, 0.42);
    c.restore();
  }

  // Coastal aquaculture shrimp/salt ponds in Bình Đại, Ba Tri & Thạnh Phú
  for (const [px, py, rot] of [
    [592, 246, 0.22],
    [606, 294, -0.15],
    [526, 386, 0.3],
    [484, 515, -0.25],
  ]) {
    c.save();
    c.translate(px, py);
    c.rotate(rot);
    for (let gx = -1; gx <= 1; gx++) {
      for (let gy = -1; gy <= 0; gy++) {
        c.fillStyle = "#8d7348";
        c.fillRect(gx * 11 - 5.2, gy * 8 - 3.8, 10.4, 7.6);
        c.fillStyle = (gx + gy) % 2 ? "#7be3e8" : "#a8f0f0";
        c.fillRect(gx * 11 - 4.4, gy * 8 - 3.0, 8.8, 6.0);
        c.fillStyle = "#ffffff66";
        c.fillRect(gx * 11 - 3.2, gy * 8 - 1.8, 4.5, 0.7);
      }
    }
    c.restore();
  }

  // Mỹ Lồng traditional rice-paper drying racks (sân phơi bánh tráng Mỹ Lồng)
  for (const [mx, my] of [
    [378, 255],
    [392, 265],
  ]) {
    c.save();
    c.translate(mx, my);
    c.rotate(-0.25);
    c.fillStyle = "#b87d44";
    c.fillRect(-10, -5, 20, 10);
    c.fillStyle = "#fff8dc";
    for (let rx = -7.5; rx <= 7.5; rx += 3.8) {
      for (let ry = -2.6; ry <= 2.6; ry += 5.2) {
        c.beginPath();
        c.arc(rx, ry, 1.45, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  // Warm brick plazas around major town markets (Chợ Bến Tre, Mỏ Cày, Ba Tri)
  for (const [tx, ty, rad] of [
    [270, 165, 20],
    [515, 336, 15],
    [272, 364, 15],
  ]) {
    oval(tx, ty, rad, rad * 0.68, "#f2cf9288", -0.2);
  }

  // 4 Mekong River branches with lush alluvial banks & depth gradients
  for (const [extra, color] of [
    [7.5, "#609a3c"],
    [5.2, "#ffe088"],
    [2.2, "#9e7239"],
    [0, "#87ead2"],
    [-2.2, "#3bc9c1"],
    [-5.2, "#19a5af"],
  ]) {
    for (const [p, w] of channels) stroke(p, w + extra, color);
  }
  c.restore();

  // Crisp water highlights stopping cleanly at the riverbanks
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const waves = [];
  for (let i = 0; i < 11000; i++) {
    const x = rand() * 840 - 100,
      y = rand() * 630;
    if (water(x, y, -3)) waves.push([x, y, rand() * 3.2 + 0.6]);
  }
  c.restore();
  for (const [x, y, w] of waves) oval(x, y, w, 0.36, "#e5ffec96", 0.06);

  // Planked crossings and Rạch Miễu / Hàm Luông cable-stayed spans
  function bridge(x, y, a, length, tower) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const l = length / 2;
    c.fillStyle = "#114e5560";
    c.fillRect(-l + 2, -2, length, 10);
    for (let i = -l; i < l; i += 2) {
      c.fillStyle = i % 4 ? "#df9346" : "#efb465";
      c.fillRect(i, -4, 1.92, 8);
    }
    for (const side of [-1, 1]) {
      c.fillStyle = "#94502c";
      c.fillRect(-l, 4 * side, length, 1);
      for (let i = -l; i <= l; i += 6) c.fillRect(i, 4 * side - 1, 1.5, 2.5);
    }
    c.restore();
    if (tower) {
      for (const side of [-1, 1]) {
        const u = x + side * length * 0.23 * Math.cos(a),
          v = y + side * length * 0.23 * Math.sin(a);
        for (let j = -3; j <= 3; j++)
          stroke(
            new Path2D(
              "M" +
                u +
                " " +
                (v - 19) +
                "L" +
                (u + j * 5 * Math.cos(a)) +
                " " +
                (v + j * 5 * Math.sin(a)),
            ),
            0.48,
            "#fffbd8",
          );
        c.fillStyle = "#ac5533";
        c.fillRect(u - 1.8, v - 21, 3.6, 22);
        c.fillStyle = "#ffebbc";
        c.fillRect(u - 1.8, v - 21, 2.3, 22);
      }
    }
  }
  bridge(307, 177, -0.43, 53, true);
  bridge(383, 253, -0.7, 43);
  bridge(496, 195, 1.95, 36);
  bridge(202, 244, -0.45, 26);

  // Wooden river piers & boat docks
  for (const [x, y] of [
    [263, 153],
    [247, 150],
    [327, 193],
    [449, 314],
    [565, 255],
    [392, 146],
  ]) {
    c.fillStyle = "#804627";
    c.fillRect(x - 4, y - 10, 8, 18);
    for (let j = 0; j < 9; j++) {
      c.fillStyle = "#ecac64";
      c.fillRect(x - 4, y - 10 + j * 2, 8, 1.7);
    }
  }

  // Signature coastal lighthouses, market stalls & Cái Mơn floral landmarks
  props.push(
    [265, 153, "stall", 34],
    [245, 151, "blue", 30],
    [328, 198, "hut", 36],
    [222, 159, "palm1", 44],
    [264, 193, "palm0", 39],
    [357, 219, "tree", 38],
    [650, 304, "lighthouse", 44],
    [542, 412, "lighthouse", 40],
    [507, 553, "lighthouse", 42],
    [182, 224, "flower0", 30],
    [198, 242, "flower1", 28],
    [174, 252, "flower2", 28],
    [514, 352, "stall", 32],
    [282, 376, "stall", 32],
  );

  function drawProp(ctx, key, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 32, size / 32);
    ctx.fillStyle = "#17463842";
    ctx.beginPath();
    ctx.ellipse(2, 1, 8, 3.7, 0.24, 0, Math.PI * 2);
    ctx.fill();
    if (sprite) sprite(ctx, key, 0, 0, 32);
    else {
      ctx.font = "14px sans-serif";
      ctx.fillText(
        key.startsWith("palm")
          ? "🌴"
          : key.startsWith("flower")
            ? "🌺"
            : key === "banana" || key === "tree" || key === "mangrove"
              ? "🌳"
              : key === "lighthouse"
                ? "🗼"
                : "🏠",
        -7,
        1,
      );
    }
    ctx.restore();
  }

  props
    .filter(([x, y]) => Math.abs(x - 307) > 28 || Math.abs(y - 176) > 21)
    .sort((a, b) => a[1] - b[1])
    .forEach(([x, y, k, size]) => drawProp(c, k, x, y, size));

  // Scenic country & town road loop
  stroke(route, 6.2, "#7954369c");
  stroke(route, 4.7, "#fff4c4");
  c.setLineDash([1.2, 3.2]);
  stroke(route, 1.05, "#c28d4c");
  c.setLineDash([]);

  return (cached = { sprite, bg, plots, drawProp });
}

export function paint(canvas, lots, sprite, project) {
  const { bg, plots, drawProp } = landscape(sprite);
  canvas.width = bg.width;
  canvas.height = bg.height;
  const c = canvas.getContext("2d");
  c.drawImage(bg, 0, 0);
  c.scale(3, 3);
  c.translate(100, 0);

  // Render completed (and active under-construction) Cooperative Family Projects!
  const doneIds = new Set((project?.completed || []).map((p) => p.id));
  for (const [pid, [px, py]] of Object.entries(PROJECT_SITES)) {
    if (doneIds.has(pid)) {
      c.save();
      c.fillStyle = "#ffe57f88";
      c.beginPath();
      c.ellipse(px, py, 16, 10, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      drawProp(c, "proj_" + pid, px, py, 48);
    } else if (project?.id === pid && project?.current > 0) {
      c.save();
      c.strokeStyle = "#fff3b0";
      c.lineWidth = 1.1;
      c.setLineDash([2, 2]);
      c.beginPath();
      c.ellipse(px, py, 13, 8, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  // Sort owned lots by y so taller high-tier towers layer naturally in depth!
  const activeLots = [];
  lots.forEach((lot, i) => {
    if (lot) activeLots.push({ lot, i, pos: plots[i] });
  });
  activeLots.sort((a, b) => a.pos[1] - b.pos[1]);

  for (const { lot, pos: [x, y] } of activeLots) {
    const tier = houseTier(lot.level);
    const col = colors[lot.id];
    // Upgraded foundation pad by tier
    if (tier >= 7) {
      c.fillStyle = "#ffe066cc";
      c.beginPath();
      c.ellipse(x, y - 1, 12.5, 7.8, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = tier >= 5 ? "#e6eef2" : tier >= 3 ? "#f5ebd2" : col;
    c.fillRect(x - 8.5, y - 6.2, 17, 9.5);
    c.strokeStyle = col;
    c.lineWidth = tier >= 3 ? 1.4 : 0.8;
    c.strokeRect(x - 8.5, y - 6.2, 17, 9.5);
    const propSize =
      tier >= 7 ? 48 : tier >= 5 ? 45 : tier >= 3 ? 41 : 38;
    drawProp(c, lot.id + "-" + tier, x, y, propSize);
  }
}
