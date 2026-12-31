import outline from "./outline.json" with { type: "json" };

// Preserve every vertex of the original Bến Tre polygon in a larger world.
// Buildings, roads and pawns keep their own sizes in world units.
const units = 2.7;
export const WIDTH = 840 * units,
  HEIGHT = 576 * units,
  RESOLUTION = 10 / 9;
export const point = (x, y) => [(x + 100) * units, (y - 44) * units];
export const coastPoints = outline[0].map(([x, y]) => point(x, y));

// Original quadratic river centerlines. Sample once for both rendering and
// collision tests. Reflected controls expand the old SVG "T" segments.
function channel(width, start, ...segments) {
  const points = [point(...start)];
  let [x, y] = start;
  for (const [cx, cy, u, v] of segments) {
    for (let i = 1; i <= 20; i++) {
      const t = i / 20,
        s = 1 - t;
      points.push(
        point(
          s * s * x + 2 * t * s * cx + t * t * u,
          s * s * y + 2 * t * s * cy + t * t * v,
        ),
      );
    }
    x = u;
    y = v;
  }
  return { width, points };
}
export const channels = [
  channel(
    29,
    [-15, 65],
    [125, 116, 219, 133],
    [313, 150, 387, 160],
    [535, 177, 590, 258],
    [645, 339, 730, 385],
  ),
  channel(
    42,
    [-95, 110],
    [98, 110, 187, 182],
    [223, 202, 282, 207],
    [341, 212, 396, 268],
    [439, 330, 475, 365],
    [511, 400, 640, 508],
  ),
  channel(
    15,
    [68, 122],
    [87, 153, 158, 173],
    [229, 193, 238, 290],
    [268, 338, 322, 352],
    [376, 366, 484, 508],
    [539.5, 559.5, 595, 611],
  ),
  channel(
    13,
    [276, 205],
    [284, 250, 322, 276],
    [360, 302, 390, 398],
    [446, 423, 502, 409],
  ),
  channel(13, [408, 170], [443, 221, 516, 251], [589, 281, 626, 392]),
  channel(14, [290, 144], [317, 190, 292, 209]),
];
export const rivers = channels.map(({ points, width }) => [
  "M" + points.join("L"),
  width,
]);
export function distance(x, y, [a, b], [u, v]) {
  const dx = u - a,
    dy = v - b;
  const t = Math.max(
    0,
    Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)),
  );
  return Math.hypot(x - a - t * dx, y - b - t * dy);
}
export const edges = (points) =>
  points.map((p, i) => [p, points[(i + 1) % points.length]]);
const banks = edges(coastPoints);
const riverEdges = channels.flatMap(({ points, width }, k) =>
  points.slice(1).map((b, i) => {
    const a = points[i];
    return {
      a,
      b,
      r: width / 2,
      k,
      left: Math.min(a[0], b[0]),
      right: Math.max(a[0], b[0]),
      top: Math.min(a[1], b[1]),
      bottom: Math.max(a[1], b[1]),
    };
  }),
);
export function island(x, y, pad = 0) {
  let inside = false;
  for (const [a, b] of banks) {
    if (
      a[1] > y !== b[1] > y &&
      x < a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])
    )
      inside = !inside;
    if (
      pad &&
      x >= Math.min(a[0], b[0]) - pad &&
      x <= Math.max(a[0], b[0]) + pad &&
      distance(x, y, a, b) < pad
    )
      return -1;
  }
  if (!inside) return -1;
  let band = 0;
  for (const e of riverEdges) {
    const r = e.r + pad;
    if (x < e.left - r || x > e.right + r) continue;
    if (y >= e.top - r && y <= e.bottom + r && distance(x, y, e.a, e.b) <= r)
      return -1;
    if (
      e.k < 2 &&
      x >= e.left &&
      x < e.right &&
      y > e.a[1] + ((x - e.left) * (e.b[1] - e.a[1])) / (e.right - e.left)
    )
      band++;
  }
  return band;
}

// The original 16 landmarks remain in order, six stops per landmark.
export const stops = [
  [275, 167],
  [256, 159],
  [232, 149],
  [210, 148],
  [190, 143],
  [163, 144],
  [135, 136],
  [140, 102],
  [161, 98],
  [190, 113],
  [210, 117],
  [230, 120],
  [249, 119],
  [265, 120],
  [280, 125],
  [295, 128],
  [308, 116],
  [324, 126],
  [337, 137],
  [351, 142],
  [367, 145],
  [384, 148],
  [400, 151],
  [418, 153],
  [435, 155],
  [462, 157],
  [481, 166],
  [508, 163],
  [524, 174],
  [539, 184],
  [555, 195],
  [578, 204],
  [602, 214],
  [625, 223],
  [632, 239],
  [639, 256],
  [652, 272],
  [657, 290],
  [647, 310],
  [619, 344],
  [606, 327],
  [594, 308],
  [580, 327],
  [563, 312],
  [545, 297],
  [528, 282],
  [507, 268],
  [487, 254],
  [466, 240],
  [449, 228],
  [432, 217],
  [415, 205],
  [393, 199],
  [371, 192],
  [349, 186],
  [342, 205],
  [328, 233],
  [337, 250],
  [363, 263],
  [383, 280],
  [404, 301],
  [435, 286],
  [462, 301],
  [489, 320],
  [515, 335],
  [539, 355],
  [561, 379],
  [547, 390],
  [527, 395],
  [499, 365],
  [468, 387],
  [448, 381],
  [431, 387],
  [449, 434],
  [503, 467],
  [542, 496],
  [549, 534],
  [526, 536],
  [490, 553],
  [461, 527],
  [422, 494],
  [387, 464],
  [362, 438],
  [336, 423],
  [307, 406],
  [279, 385],
  [249, 370],
  [220, 349],
  [201, 324],
  [201, 300],
  [219, 278],
  [192, 247],
  [130, 236],
  [150, 214],
  [248, 248],
  [249, 183],
].map((p) => point(...p));
// Village lanes branch from the numbered circuit. They have no playable stops.
export const lanes = [
  [93, [112, 190], [75, 171], [28, 150], [-8, 143], [-51, 132]],
  [92, [166, 282], [177, 309]],
  [94, [270, 256], [290, 279], [314, 302], [345, 327], [357, 338]],
  [89, [223, 317], [255, 348], [292, 371], [317, 395]],
  [72, [401, 366], [378, 339], [364, 305]],
  [51, [441, 192], [475, 201], [508, 220], [546, 243], [571, 270]],
  [34, [660, 246], [673, 266], [676, 284]],
  [30, [565, 174], [590, 187], [607, 203]],
  [54, [321, 181], [282, 186]],
  [80, [422, 471], [391, 438], [365, 411]],
  [42, [595, 356], [589, 373]],
].map(([i, ...points]) => [stops[i], ...points.map((p) => point(...p))]);
export const routes = [
  ...edges(stops),
  ...lanes.flatMap((line) => line.slice(1).map((b, i) => [line[i], b])),
];

const routeBoxes = routes.map(([a, b]) => ({
  a,
  b,
  left: Math.min(a[0], b[0]),
  right: Math.max(a[0], b[0]),
  top: Math.min(a[1], b[1]),
  bottom: Math.max(a[1], b[1]),
}));

export const nearRoad = (x, y, r) => {
  for (let i = 0; i < routeBoxes.length; i++) {
    const seg = routeBoxes[i];
    if (
      x >= seg.left - r &&
      x <= seg.right + r &&
      y >= seg.top - r &&
      y <= seg.bottom + r &&
      distance(x, y, seg.a, seg.b) < r
    )
      return true;
  }
  return false;
};

// Find entry and exit on the actual stroked channel, including oblique spans.
export const bridges = [];
routes.forEach(([[x, y], [u, v]], i) => {
  const length = Math.hypot(u - x, v - y),
    dx = (u - x) / length,
    dy = (v - y) / length;
  let start = null;
  for (let t = 0; t <= length; t += 0.5) {
    if (island(x + t * dx, y + t * dy) < 0) start ??= t;
    else if (start !== null) {
      const mid = (start + t) / 2;
      const cx = x + mid * dx,
        cy = y + mid * dy,
        span = t - start + 24;
      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => [
        cx + ((a * span) / 2) * dx - b * 6 * dy,
        cy + ((a * span) / 2) * dy + b * 6 * dx,
      ]);
      bridges.push({
        i,
        x: cx,
        y: cy,
        angle: Math.atan2(dy, dx),
        span,
        corners,
      });
      start = null;
    }
  }
});
// Construction sites indexed by stop. Landmarks and background houses never occupy them.
export const plots = [
  null,
  [923, 325],
  [881, 326],
  [837, 322],
  [783, 310],
  [739, 299],
  null,
  [611, 139],
  [746, 146],
  [792, 138],
  [837, 148],
  [891, 156],
  null,
  [981, 156],
  [1026, 170],
  [1102, 247],
  [1073, 165],
  [1174, 192],
  null,
  [1218, 216],
  [1261, 224],
  [1307, 232],
  [1350, 240],
  [1399, 245],
  null,
  [1546, 276],
  [1606, 347],
  [1613, 292],
  [1648, 364],
  [1754, 349],
  null,
  [1831, 473],
  [1895, 502],
  [1946, 525],
  [1965, 568],
  [1995, 615],
  null,
  [2072, 697],
  [2050, 742],
  [1970, 839],
  [1935, 735],
  [1874, 664],
  null,
  [1790, 765],
  [1742, 726],
  [1696, 684],
  [1639, 646],
  [1585, 608],
  null,
  [1482, 538],
  [1436, 510],
  [1391, 476],
  [1331, 460],
  [1272, 441],
  null,
  [1225, 461],
  [1148, 553],
  [1180, 599],
  [1250, 634],
  [1304, 680],
  null,
  [1456, 695],
  [1517, 735],
  [1590, 788],
  [1661, 827],
  [1725, 881],
  null,
  [1775, 967],
  [1733, 976],
  [1656, 881],
  [1534, 969],
  [1480, 951],
  null,
  [1486, 1094],
  [1628, 1185],
  [1722, 1262],
  [1781, 1352],
  [1724, 1352],
  null,
  [1515, 1347],
  [1428, 1256],
  [1315, 1175],
  [1247, 1105],
  [1177, 1066],
  null,
  [1023, 962],
  [942, 923],
  [864, 865],
  [813, 797],
  [784, 720],
  null,
  [788, 591],
  [621, 561],
  [675, 502],
  [940, 592],
  [979, 393],
];
export const mainBridge = bridges.find((b) => b.i === 94);
export const PROJECT_SITES = {
  bridge: [mainBridge.x, mainBridge.y, "Cầu Xứ Dừa"],
  park: [1120, 504, "Công viên"],
  market: [1047, 315, "Chợ Đêm"],
};
export const ponds = [
  [...point(599, 247), 0.22],
  [...point(623, 280), -0.15],
  [...point(547, 351), 0.3],
  [...point(492, 501), -0.25],
];
export const racks = [point(389, 240), point(403, 253)];
export const landmarks = [
  [...point(184, 217), "flower0", 30],
  [...point(193, 238), "flower1", 28],
  [...point(173, 252), "flower2", 28],
  [2003, 669, "lighthouse", 44],
  [1685, 1042, "lighthouse", 44],
  [1646, 1379, "lighthouse", 44],
  [1048, 357, "stall", 36],
  [1108, 325, "stall", 30],
  [1703, 786, "stall", 36],
  [1736, 789, "stall", 30],
  [987, 878, "stall", 36],
  [1067, 924, "stall", 30],
  [1426, 364, "stall", 36],
  [1459, 372, "stall", 30],
  [1538, 580, "stall", 36],
  [1574, 488, "stall", 30],
  [1577, 948, "stall", 36],
  [1547, 1025, "stall", 30],
  [280, 253, "stall", 36],
  [312, 307, "stall", 30],
  [1117, 728, "stall", 36],
  [1145, 752, "stall", 30],
  [896, 374, "hut", 32],
  [1156, 416, "hut", 32],
  [1123, 417, "blue", 30],
  [1163, 351, "hut", 26],
  [160, 224, "hut", 32],
  [118, 257, "blue", 30],
  [191, 230, "hut", 26],
  [334, 262, "hut", 32],
  [279, 302, "blue", 30],
  [362, 324, "hut", 26],
  [518, 324, "hut", 32],
  [484, 326, "blue", 30],
  [543, 346, "hut", 26],
  [676, 411, "hut", 32],
  [631, 465, "blue", 30],
  [709, 445, "hut", 26],
  [821, 636, "hut", 32],
  [791, 636, "blue", 30],
  [854, 680, "hut", 26],
  [1020, 809, "hut", 32],
  [990, 810, "blue", 30],
  [1053, 827, "hut", 26],
  [1108, 659, "hut", 32],
  [1067, 686, "blue", 30],
  [1129, 679, "hut", 26],
  [1325, 883, "hut", 32],
  [1268, 873, "blue", 30],
  [1335, 913, "hut", 26],
  [1527, 1110, "hut", 32],
  [1451, 1139, "blue", 30],
  [1540, 1135, "hut", 26],
  [1674, 1278, "hut", 32],
  [1680, 1390, "blue", 30],
  [1710, 1414, "hut", 26],
  [1821, 902, "hut", 32],
  [1769, 856, "blue", 30],
  [1819, 931, "hut", 26],
  [2011, 512, "hut", 32],
  [1997, 476, "blue", 30],
  [2040, 518, "hut", 26],
  [1723, 497, "hut", 32],
  [1686, 534, "blue", 30],
  [1751, 518, "hut", 26],
  [1316, 370, "hut", 32],
  [1291, 351, "blue", 30],
  [1366, 382, "hut", 26],
  [1887, 381, "hut", 32],
  [1859, 361, "blue", 30],
  [1911, 403, "hut", 26],
  [1413, 772, "hut", 32],
  [1387, 756, "blue", 30],
  [1435, 797, "hut", 26],
  [669, 233, "hut", 32],
  [599, 226, "blue", 30],
  [1256, 338, "hut", 32],
  [1213, 335, "blue", 30],
  [1339, 351, "hut", 26],
  [974, 474, "hut", 32],
  [910, 464, "blue", 30],
  [997, 491, "hut", 26],
  [1094, 551, "hut", 32],
  [1054, 582, "blue", 30],
  [1094, 623, "hut", 26],
  [1204, 738, "hut", 32],
  [1175, 774, "blue", 30],
  [1210, 807, "hut", 26],
  [934, 153, "hut", 32],
  [932, 120, "blue", 30],
  [1363, 1074, "hut", 32],
  [1312, 1085, "blue", 30],
  [1394, 1107, "hut", 26],
  [838, 492, "hut", 32],
  [829, 542, "blue", 30],
  [903, 501, "hut", 26],
  [1593, 653, "hut", 32],
  [1544, 629, "blue", 30],
  [1594, 682, "hut", 26],
  [1150, 323, "hut", 32],
  [1676, 301, "hut", 32],
  [1614, 422, "blue", 30],
  [1709, 300, "hut", 26],
  [1814, 813, "hut", 32],
  [1782, 811, "blue", 30],
  [1839, 827, "hut", 26],
  [1587, 1020, "hut", 32],
  [1517, 1025, "blue", 30],
  [1616, 1016, "hut", 26],
  [1146, 948, "hut", 32],
  [1135, 975, "blue", 30],
  [1162, 971, "hut", 26],
  [1802, 570, "hut", 32],
  [1747, 576, "blue", 30],
  [1823, 591, "hut", 26],
  [1582, 412, "hut", 32],
  [1553, 403, "blue", 30],
  [1637, 438, "hut", 26],
  [772, 767, "hut", 32],
  [742, 751, "blue", 30],
  [855, 772, "hut", 26],
  [693, 375, "hut", 32],
  [664, 369, "blue", 30],
  [720, 385, "hut", 26],
  [1549, 1259, "hut", 32],
  [1518, 1256, "blue", 30],
  [1575, 1287, "hut", 26],
];
