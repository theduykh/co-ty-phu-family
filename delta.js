import outline from "./outline.json";
import { tiles, colors } from "./game.js";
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
  function nearRoad(x, y, w = 22) {
    c.lineWidth = w;
    return c.isPointInStroke(route, x, y);
  }
  // Generate positions in unscaled projected coordinates, before painting at 3x.
  const props = [];
  for (let i = 0; i < 2000; i++) {
    const x = rand() * 760 - 65,
      y = rand() * 510 + 75;
    if (water(x, y, 5) || nearRoad(x, y, 26)) continue;
    const size = 17 + rand() * 21;
    const k = rand();
    props.push([
      x,
      y,
      k < 0.45
        ? "palm0"
        : k < 0.65
          ? "palm1"
          : k < 0.87
            ? "tree"
            : k < 0.94
              ? "hut"
              : "blue",
      size,
    ]);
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
  const sea = c.createLinearGradient(0, 0, 160, 560);
  sea.addColorStop(0, "#44cdd0");
  sea.addColorStop(1, "#179dad");
  c.fillStyle = sea;
  c.fillRect(-100, 0, 840, 630);
  stroke(coast, 18, "#68dfcd");
  stroke(coast, 9, "#b9f1cf");
  c.save();
  c.translate(0, 3);
  stroke(coast, 4, "#a66b39");
  c.restore();
  stroke(coast, 5, "#ffe69b");
  c.fillStyle = "#a8d75b";
  c.fill(coast);
  c.save();
  c.clip(coast);
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 760 - 60,
      y = rand() * 540 + 70,
      r = rand() * 16 + 5;
    c.save();
    c.translate(x, y);
    c.rotate(-0.36);
    c.fillStyle = ["#cce763", "#f0db58", "#74bd46", "#91d841", "#aedf68"][
      i % 5
    ];
    c.fillRect(-r, -r * 0.4, r * 2, r);
    c.fillStyle = "#ffffff36";
    for (let j = 0; j < 5; j++)
      c.fillRect(-r, j * r * 0.2 - r * 0.4, r * 2, 0.45);
    c.restore();
  }
  for (const [extra, color] of [
    [7, "#669d3e"],
    [5, "#ffdc83"],
    [2, "#9e733a"],
    [0, "#83e7cf"],
    [-2, "#39c7be"],
    [-5, "#1aa6ae"],
  ]) {
    for (const [p, w] of channels) stroke(p, w + extra, color);
  }
  c.restore();
  // The water highlights stop at the banks.
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const waves = [];
  for (let i = 0; i < 11000; i++) {
    const x = rand() * 840 - 100,
      y = rand() * 630;
    if (water(x, y, -3)) waves.push([x, y, rand() * 3 + 0.6]);
  }
  c.restore();
  for (const [x, y, w] of waves) oval(x, y, w, 0.35, "#e2ffea96", 0.06);
  // Planked crossings and a cable-stayed span.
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
  for (const [x, y] of [
    [263, 153],
    [247, 150],
    [327, 193],
    [449, 314],
    [565, 255],
  ]) {
    c.fillStyle = "#804627";
    c.fillRect(x - 4, y - 10, 8, 18);
    for (let j = 0; j < 9; j++) {
      c.fillStyle = "#ecac64";
      c.fillRect(x - 4, y - 10 + j * 2, 8, 1.7);
    }
  }
  props.push(
    [265, 153, "hut", 34],
    [245, 151, "blue", 30],
    [328, 198, "hut", 38],
    [222, 159, "palm1", 44],
    [264, 193, "palm0", 39],
    [357, 219, "tree", 38],
  );
  function drawProp(ctx, key, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 32, size / 32);
    ctx.fillStyle = "#17463845";
    ctx.beginPath();
    ctx.ellipse(2, 1, 8, 3.7, 0.24, 0, Math.PI * 2);
    ctx.fill();
    if (sprite) sprite(ctx, key, 0, 0, 32);
    else {
      ctx.font = "14px sans-serif";
      ctx.fillText(
        key.startsWith("palm") ? "🌴" : key === "tree" ? "🌳" : "🏠",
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
  stroke(route, 5.6, "#7954369c");
  stroke(route, 4.3, "#fff2bd");
  c.setLineDash([1, 3]);
  stroke(route, 1, "#c28d4c");
  return (cached = { sprite, bg, plots, drawProp });
}
export function paint(canvas, lots, sprite) {
  const { bg, plots, drawProp } = landscape(sprite);
  canvas.width = bg.width;
  canvas.height = bg.height;
  const c = canvas.getContext("2d");
  c.drawImage(bg, 0, 0);
  c.scale(3, 3);
  c.translate(100, 0);
  lots.forEach((lot, i) => {
    if (!lot) return;
    const [x, y] = plots[i];
    c.fillStyle = colors[lot.id];
    c.fillRect(x - 8, y - 6, 16, 9);
    drawProp(
      c,
      lot.id + "-" + Math.min(2, Math.floor(lot.level / 25)),
      x,
      y,
      38,
    );
  });
}
