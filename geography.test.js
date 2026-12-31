import outline from "./outline.json" with { type: "json" };
import test from "node:test";
import assert from "node:assert/strict";
import { tiles } from "./game.js";
import {
  WIDTH,
  HEIGHT,
  stops,
  plots,
  island,
  bridges,
  nearRoad,
  routes,
  point,
  coastPoints,
  landmarks,
  ponds,
  racks,
  distance,
  PROJECT_SITES,
} from "./geography.js";

test("Đường bao Bến Tre nguyên bản và công trình ngoài lô", () => {
  assert.deepEqual(
    coastPoints,
    outline[0].map(([x, y]) => point(x, y)),
  );
  for (const kind of ["blue", "hut", "stall", "lighthouse"])
    assert.ok(landmarks.some((p) => p[2] === kind));
  for (const [x, y] of [...landmarks, ...ponds, ...racks]) {
    assert.ok(island(x, y, 18) >= 0 && !nearRoad(x, y, 17));
    assert.ok(
      !plots.some(
        (p) => p && Math.abs(x - p[0]) < 41 && Math.abs(y - p[1]) < 45,
      ),
    );
  }
});

test("96 điểm dừng và 80 nền nhà tách biệt trên đất liền", () => {
  assert.equal(stops.length, 96);
  assert.equal(plots.length, 96);
  const nearest = [];
  for (const { i, x, y, price } of tiles) {
    assert.ok(island(x, y, 11) >= 0, "Ô " + i);
    assert.equal(!!plots[i], !!price);
    if (!price) continue;
    const [u, v] = plots[i];
    assert.equal(island(u, v, 18), island(x, y), "Nền " + i);
    assert.ok(!nearRoad(u, v, 17), "Đường qua nền " + i);
    for (const [j, p] of plots.entries()) {
      if (!p || j === i) continue;
      assert.ok(
        Math.abs(p[0] - u) >= 42 || Math.abs(p[1] - v) >= 42,
        "Hai nhà " + i + " và " + j,
      );
    }
    for (const [a, b] of stops)
      assert.ok(
        Math.abs(a - u) >= 28 || v - b >= 41 || v - b <= -48,
        "Nhà che ô " + i,
      );
    nearest.push(
      Math.min(
        ...tiles
          .filter((t) => t.price && t.i !== i)
          .map((t) => Math.hypot(t.x - x, t.y - y)),
      ),
    );
  }
  nearest.sort((a, b) => a - b);
  assert.equal(nearest.length, 80);
  assert.ok(nearest[0] >= 32 && (nearest[39] + nearest[40]) / 2 >= 40);
  for (const id of ["market", "park"]) {
    const [x, y] = PROJECT_SITES[id];
    assert.ok(island(x, y, 18) >= 0 && !nearRoad(x, y, 17));
  }
  console.log(
    "Khoảng cách nhỏ nhất và trung vị",
    nearest[0],
    (nearest[39] + nearest[40]) / 2,
  );
});

test("Chỉ có cầu trên đoạn vượt sông và hai đầu nằm trên bờ", () => {
  assert.equal(bridges.length, 12);
  for (const [i, [a, b]] of routes.entries()) {
    const spans = bridges.filter((s) => s.i === i);
    assert.ok(spans.length <= 1);
    for (const { x, y, corners } of spans) {
      assert.equal(island(x, y), -1);
      for (const p of corners) assert.ok(island(...p, 3) >= 0);
    }
    for (let t = 0; t <= 160; t++) {
      const x = a[0] + ((b[0] - a[0]) * t) / 160,
        y = a[1] + ((b[1] - a[1]) * t) / 160;
      if (island(x, y, 3) < 0)
        assert.ok(
          spans.some((s) => Math.hypot(x - s.x, y - s.y) < s.span / 2),
          "Thiếu cầu sau ô " + i,
        );
    }
  }
});

test("Độ phủ đường theo từng cù lao trên lưới 5 đơn vị", () => {
  const total = [0, 0, 0],
    covered = [0, 0, 0];
  const paths = routes.map(([a, b]) => [a, b, island(...a), island(...b)]);
  for (let x = 0; x < WIDTH; x += 5)
    for (let y = 0; y < HEIGHT; y += 5) {
      const k = island(x, y);
      if (k < 0) continue;
      total[k]++;
      if (
        paths.some(
          ([a, b, i, j]) => (k === i || k === j) && distance(x, y, a, b) <= 80,
        )
      )
        covered[k]++;
    }
  const sum = (a) => a.reduce((x, y) => x + y);
  assert.ok(sum(total) * 25 > 2 * 192318);
  assert.ok(sum(covered) / sum(total) >= 0.9);
  total.forEach((n, i) => assert.ok(covered[i] / n >= 0.8));
  console.log(
    "Diện tích khô ước tính",
    sum(total) * 25,
    "Độ phủ",
    covered.map((n, i) => n / total[i]),
  );
});
