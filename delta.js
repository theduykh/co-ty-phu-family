import { colors, houseTier } from "./game.js";
import {
  WIDTH,
  HEIGHT,
  RESOLUTION,
  coastPoints,
  ponds,
  racks,
  lanes,
  landmarks,
  mainBridge,
  stops,
  plots,
  bridges,
  PROJECT_SITES,
  rivers,
  nearRoad,
  island,
} from "./geography.js";
const line = (points) =>
  new Path2D("M" + points.map((p) => p.join(",")).join("L") + "Z");
const coast = line(coastPoints),
  route = line(stops);
const channels = rivers.map(([d, w]) => [new Path2D(d), w]);
const world = () => {
  const c = document.createElement("canvas");
  c.width = Math.round(WIDTH * RESOLUTION);
  c.height = Math.round(HEIGHT * RESOLUTION);
  return c;
};

// Classify Bến Tre coordinates into 4 ecological biomes.
function biomeAt(x, y) {
  // Eastern coastal belt (Bình Đại, Ba Tri, Thạnh Phú coast)
  if (x > 1740 || (x > 1520 && y > 1050)) return "coast";
  // Cái Mơn - Mỏ Cày flower & fruit orchard belt (west-southwest Cù lao Minh)
  if (x < 1100 && y > 465) return "orchard";
  // Giồng Trôm - Ba Tri rice paddies & traditional craft villages
  if (x >= 1100 && y >= 435) return "paddy";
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
    return island(x, y, pad * 0.5) < 0;
  }
  function nearRiver(x, y) {
    return island(x, y, 0) >= 0 && island(x, y, 7.5) < 0;
  }
  // Generate biome-aware vegetation & cultural props in unscaled coordinates.
  const props = [];
  const projectZones = [
    ...Object.values(PROJECT_SITES),
    ...plots.filter(Boolean),
    ...landmarks,
    ...ponds,
    ...racks,
  ];
  const nearProject = (x, y) => {
    for (let i = 0; i < projectZones.length; i++) {
      const z = projectZones[i];
      if (Math.abs(x - z[0]) < 22 && Math.abs(y - z[1]) < 26) return true;
    }
    return false;
  };

  for (let i = 0; i < 8500; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT;
    if (
      water(x, y, 13) ||
      water(x, y - 16, 8) ||
      nearRoad(x, y, 18) ||
      nearRoad(x, y - 16, 14) ||
      nearProject(x, y)
    )
      continue;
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
        kind = "tree";
      }
    } else if (biome === "coast") {
      // Coastal dwarf palms, windswept palms
      if (k < 0.42) kind = "palm1";
      else if (k < 0.72) kind = "palm2";
      else if (k < 0.86) kind = "mangrove";
      else kind = "tree";
    } else if (biome === "paddy") {
      // Giồng Trôm - Ba Tri coconut rows, banana clusters
      if (k < 0.38) kind = "palm0";
      else if (k < 0.6) kind = "palm1";
      else if (k < 0.76) kind = "banana";
      else kind = "tree";
    } else {
      // Châu Thành - TP. Bến Tre lush coconut capital
      if (k < 0.38) kind = "palm0";
      else if (k < 0.62) kind = "palm2";
      else if (k < 0.78) kind = "tree";
      else if (k < 0.88) kind = "flower" + (i % 2);
      else kind = "tree";
    }
    props.push([x, y, kind, size]);
  }

  c.scale(RESOLUTION, RESOLUTION);
  c.lineJoin = c.lineCap = "round";

  // Rich tropical sea gradient (East Sea) & sandbars
  const sea = c.createLinearGradient(0, 20, WIDTH, HEIGHT);
  sea.addColorStop(0, "#4ed6d6");
  sea.addColorStop(0.55, "#28b5c2");
  sea.addColorStop(1, "#118ca3");
  c.fillStyle = sea;
  c.fillRect(0, 0, WIDTH, HEIGHT);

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
  const orchardWash = c.createRadialGradient(820, 660, 18, 820, 660, 410);
  orchardWash.addColorStop(0, "#8fd14f");
  orchardWash.addColorStop(1, "#a3d65800");
  c.fillStyle = orchardWash;
  c.fillRect(400, 245, 850, 850);

  const coastWash = c.createLinearGradient(1250, 390, 2030, 990);
  coastWash.addColorStop(0, "#fbe39c00");
  coastWash.addColorStop(1, "#fbe296aa");
  c.fillStyle = coastWash;
  c.fillRect(1240, 0, WIDTH, HEIGHT);

  // Textured fields, rice paddies, flower strips & orchards by biome
  const palettes = {
    coconut: ["#b8e15d", "#87c947", "#72b943", "#9dd74d", "#cbe76a"],
    orchard: ["#98d84e", "#7ec444", "#b7e462", "#ffd96855", "#ff9ebb44"],
    paddy: ["#dce75b", "#f1dc58", "#b9df56", "#8cca48", "#e8e365"],
    coast: ["#e8df82", "#c4df6b", "#f4e39a", "#9ed35c", "#dfda7b"],
  };
  const cosF = Math.cos(-0.36) * RESOLUTION,
    sinF = Math.sin(-0.36) * RESOLUTION;
  for (let i = 0; i < 9000; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT,
      r = rand() * 16 + 6;
    if (island(x, y, 0) < 0 || nearProject(x, y) || nearRoad(x, y, 17)) continue;
    const pal = palettes[biomeAt(x, y)];
    c.setTransform(cosF, sinF, -sinF, cosF, x * RESOLUTION, y * RESOLUTION);
    c.fillStyle = pal[i % pal.length];
    c.fillRect(-r, -r * 0.4, r * 2, r);
    c.fillStyle = "#ffffff30";
    c.fillRect(-r, -r * 0.15, r * 2, 0.48);
    c.fillRect(-r, r * 0.25, r * 2, 0.48);
  }
  c.setTransform(RESOLUTION, 0, 0, RESOLUTION, 0, 0);

  // Coastal aquaculture shrimp/salt ponds in Bình Đại, Ba Tri & Thạnh Phú
  for (const [px, py, rot] of ponds) {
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
  for (const [mx, my] of racks) {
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

  // River channels with lush alluvial banks & depth gradients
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
  for (let i = 0; i < 8000; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT;
    if (water(x, y, -3))
      oval(x, y, rand() * 3.2 + 0.6, 0.36, "#e5ffec96", 0.06);
  }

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
              : key === "stall"
                ? "🏪"
                : key === "lighthouse"
                  ? "🗼"
                  : "🏠",
        -7,
        1,
      );
    }
    ctx.restore();
  }

  props.push(...landmarks);
  props
    .sort((a, b) => a[1] - b[1])
    .forEach(([x, y, k, size]) => drawProp(c, k, x, y, size));

  for (const lane of lanes) {
    const path = new Path2D("M" + lane.join("L"));
    stroke(path, 4.3, "#86633391");
    stroke(path, 3.1, "#f3d59d");
  }

  // Scenic country & town road loop
  stroke(route, 6.2, "#7954369c");
  stroke(route, 4.7, "#fff4c4");
  c.setLineDash([1.2, 3.2]);
  stroke(route, 1.05, "#c28d4c");
  c.setLineDash([]);

  plots.forEach((p, i) => {
    if (!p) return;
    const [x, y] = p;
    const path = new Path2D("M" + stops[i] + "L" + p);
    stroke(path, 2.4, "#91673488");
    stroke(path, 1.5, "#fff0bd");
    c.beginPath();
    c.roundRect(x - 12, y - 8, 24, 16, 4);
    c.fillStyle = "#bd9959";
    c.fill();
    c.beginPath();
    c.roundRect(x - 12, y - 9, 24, 16, 4);
    c.fillStyle = "#e7ce88";
    c.fill();
    c.strokeStyle = "#fff9cf";
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = "#b0874a66";
    for (const [dx, dy] of [
      [-8, -4],
      [-5, -3],
      [6, 2],
      [8, 0],
      [-7, 3],
      [6, -5],
    ])
      oval(x + dx, y + dy, 0.95, 0.5, c.fillStyle, -0.32);
  });
  bridges.forEach((b) => bridge(c, b, b.i === 6));

  // Bake soft border vignette once into bg so CSS mask-image is not needed on mobile GPU
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "destination-in";
  const vMask = c.createLinearGradient(0, 0, 0, bg.height);
  vMask.addColorStop(0, "rgba(0,0,0,0)");
  vMask.addColorStop(0.04, "rgba(0,0,0,1)");
  vMask.addColorStop(0.96, "rgba(0,0,0,1)");
  vMask.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = vMask;
  c.fillRect(0, 0, bg.width, bg.height);

  const hMask = c.createLinearGradient(0, 0, bg.width, 0);
  hMask.addColorStop(0, "rgba(0,0,0,0)");
  hMask.addColorStop(0.03, "rgba(0,0,0,1)");
  hMask.addColorStop(0.96, "rgba(0,0,0,1)");
  hMask.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = hMask;
  c.fillRect(0, 0, bg.width, bg.height);
  c.restore();

  return (cached = { sprite, bg, plots, drawProp });
}

function bridge(c, { x, y, angle: a, span: length }, tower) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  const l = length / 2;
  c.fillStyle = "#114e5560";
  c.fillRect(-l + 2, -2, length, 10);
  for (let i = -l; i < l; i += 2) {
    c.fillStyle = Math.floor((i + l) / 2) % 2 ? "#df9346" : "#efb465";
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
      for (let j = -3; j <= 3; j++) {
        c.strokeStyle = "#fffbd8";
        c.lineWidth = 0.55;
        c.stroke(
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
        );
      }
      c.fillStyle = "#ac5533";
      c.fillRect(u - 1.8, v - 21, 3.6, 22);
      c.fillStyle = "#ffebbc";
      c.fillRect(u - 1.8, v - 21, 2.3, 22);
    }
  }
}

export function paint(canvas, lots, sprite, project) {
  if (!canvas) return;
  const { bg, plots, drawProp } = landscape(sprite);
  if (canvas.width !== bg.width) canvas.width = bg.width;
  if (canvas.height !== bg.height) canvas.height = bg.height;
  const c = canvas.getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, bg.width, bg.height);
  c.drawImage(bg, 0, 0);
  c.scale(RESOLUTION, RESOLUTION);

  const doneIds = new Set((project?.completed || []).map((p) => p.id));
  for (const [pid, [px, py]] of Object.entries(PROJECT_SITES)) {
    if (doneIds.has(pid)) {
      if (pid === "bridge") {
        bridge(c, mainBridge, true);
        continue;
      }
      c.save();
      c.fillStyle = "#ffe57f88";
      c.beginPath();
      c.ellipse(px, py, 16, 10, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
      drawProp(c, "proj_" + pid, px, py, 48);
    }
  }

  // Sort owned lots by y so taller high-tier towers layer naturally in depth!
  const activeLots = [];
  lots.forEach((lot, i) => {
    if (!lot || !plots[i]) return;
    if (lot.level > 0) activeLots.push({ lot, i, pos: plots[i] });
    else {
      const [x, y] = plots[i];
      c.beginPath();
      c.roundRect(x - 12, y - 8, 24, 16, 4);
      c.strokeStyle = colors[lot.id];
      c.lineWidth = 2;
      c.stroke();
    }
  });
  activeLots.sort((a, b) => a.pos[1] - b.pos[1]);

  for (const {
    lot,
    pos: [x, y],
  } of activeLots) {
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
    const propSize = tier >= 7 ? 48 : tier >= 5 ? 45 : tier >= 3 ? 41 : 38;
    drawProp(c, lot.id + "-" + tier, x, y, propSize);
  }
}
