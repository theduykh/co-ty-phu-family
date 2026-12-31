export const names = [
  "Mẹ",
  "Xuân Vũ",
  "Bích Thủy",
  "Thế Duy",
  "Ngọc Trân",
  "Thạch Mai",
  "Cẩm Tú",
  "Công Tâm",
  "Thùy Vy",
  "Xíu",
  "Rin",
  "Châu",
  "Sữa",
];
export const colors = [
  "#d33c78",
  "#1167aa",
  "#157886",
  "#e75a2d",
  "#743699",
  "#147952",
  "#ce7900",
  "#4961cb",
  "#a43030",
  "#9a572a",
  "#2f8f5b",
  "#b84b8a",
  "#5d6d7e",
];
export const LOOK_OPTIONS = {
  body: [
    ["adult", "Người lớn"],
    ["tall", "Dáng cao"],
    ["kid", "Thiếu nhi"],
    ["toddler", "Em bé"],
  ],
  hair: [
    ["bun", "Tóc búi"],
    ["short", "Tóc ngắn"],
    ["wavy", "Tóc xoăn"],
    ["spiky", "Tóc dựng"],
    ["long", "Tóc dài"],
    ["bob", "Tóc ngang vai"],
    ["ponytail", "Đuôi ngựa"],
    ["parted", "Rẽ ngôi"],
    ["twin", "Tóc bím đôi"],
    ["pigtails", "Buộc hai chùm"],
    ["curl", "Chỏm xoăn"],
  ],
  hat: [
    ["nonla", "Nón lá"],
    ["cap", "Mũ lưỡi trai"],
    ["sunhat", "Nón vành rộng"],
    ["headband", "Tai nghe"],
    ["bow", "Nơ lụa"],
    ["beret", "Mũ nồi"],
    ["crown", "Vương miện"],
    ["fedora", "Mũ phớt"],
    ["flower_crown", "Vòng hoa"],
    ["propeller", "Chong chóng"],
    ["dino", "Mũ khủng long"],
    ["bunny", "Mũ tai thỏ"],
    ["bear", "Mũ tai gấu"],
    ["none", "Không đội mũ"],
  ],
  acc: [
    ["fan", "Giỏ mây"],
    ["glasses", "Mắt kính"],
    ["shades", "Kính râm"],
    ["bag", "Túi đeo"],
    ["camera", "Máy ảnh"],
    ["flower", "Hoa cài áo"],
    ["scarf", "Khăn quàng"],
    ["star", "Huy hiệu sao"],
    ["tie", "Cà vạt"],
    ["heart", "Túi tim"],
    ["balloon", "Kẹo que"],
    ["cape", "Áo choàng"],
    ["ribbon", "Nơ cổ"],
    ["bib", "Yếm xinh"],
    ["none", "Không phụ kiện"],
  ],
};
export const DEFAULT_LOOKS = [
  { body: "adult", hair: "wavy", hat: "none", acc: "flower" }, // Mẹ
  { body: "tall", hair: "short", hat: "cap", acc: "none" }, // Xuân Vũ
  { body: "adult", hair: "long", hat: "none", acc: "none" }, // Bích Thủy
  { body: "tall", hair: "parted", hat: "none", acc: "shades" }, // Thế Duy
  { body: "adult", hair: "wavy", hat: "none", acc: "none" }, // Ngọc Trân
  { body: "adult", hair: "bob", hat: "none", acc: "bag" }, // Thạch Mai
  { body: "adult", hair: "long", hat: "none", acc: "flower" }, // Cẩm Tú
  { body: "tall", hair: "parted", hat: "fedora", acc: "tie" }, // Công Tâm (chưa có ảnh gốc - giữ nguyên)
  { body: "adult", hair: "twin", hat: "flower_crown", acc: "heart" }, // Thùy Vy (chưa có ảnh gốc - giữ nguyên)
  { body: "kid", hair: "spiky", hat: "propeller", acc: "balloon" }, // Xíu (chưa có ảnh gốc - giữ nguyên)
  { body: "kid", hair: "short", hat: "none", acc: "glasses" }, // Rin
  { body: "kid", hair: "bob", hat: "none", acc: "ribbon" }, // Châu
  { body: "toddler", hair: "short", hat: "none", acc: "none" }, // Sữa
];
const validLookKeys = Object.fromEntries(
  Object.entries(LOOK_OPTIONS).map(([k, arr]) => [k, new Set(arr.map((x) => x[0]))]),
);
export function normalizeLook(input, id = 0) {
  const base = DEFAULT_LOOKS[id % DEFAULT_LOOKS.length] ?? DEFAULT_LOOKS[0];
  if (!input || typeof input !== "object") return { ...base };
  return {
    body: validLookKeys.body.has(input.body) ? input.body : base.body,
    hair: validLookKeys.hair.has(input.hair) ? input.hair : base.hair,
    hat: validLookKeys.hat.has(input.hat) ? input.hat : base.hat,
    acc: validLookKeys.acc.has(input.acc) ? input.acc : base.acc,
  };
}
export function houseTier(level = 0) {
  if (level <= 0) return 0;
  if (level < 5) return 1;
  if (level < 15) return 2;
  if (level < 30) return 3;
  if (level < 50) return 4;
  if (level < 75) return 5;
  if (level < 100) return 6;
  return 7;
}
export const regions = [
  "Bến Tre · Châu Thành",
  "Bình Đại",
  "Giồng Trôm · Ba Tri",
  "Cù lao Minh",
];
// Six stops per landmark, four legs per district. Map units are 0.001 degrees.
const legs = [
  ["Chợ Bến Tre", [275, 167], [205, 158], [145, 121]],
  ["Vườn dừa Nhơn Thạnh", [145, 121], [193, 100], [248, 119]],
  ["Cầu Rạch Miễu", [248, 119], [292, 96], [330, 137]],
  ["Cồn Phụng", [330, 137], [385, 138], [428, 173]],
  ["Chợ Châu Hưng", [428, 173], [508, 163], [555, 195]],
  ["Vườn Thới Lai", [555, 195], [625, 223], [646, 272]],
  ["Biển Thừa Đức", [646, 272], [632, 318], [580, 327]],
  ["Cống Ba Lai", [580, 327], [528, 282], [466, 240]],
  ["Chợ Giồng Trôm", [466, 240], [415, 205], [349, 186]],
  ["Làng nghề Mỹ Lồng", [349, 186], [362, 242], [432, 295]],
  ["Chợ Ba Tri", [432, 295], [515, 336], [561, 379]],
  ["Biển Tân Thủy", [561, 379], [519, 413], [459, 395]],
  ["Chợ Thạnh Phú", [459, 395], [533, 504], [490, 553]],
  ["Biển Cồn Bửng", [490, 553], [404, 475], [341, 407]],
  ["Chợ Mỏ Cày", [341, 407], [272, 364], [219, 278]],
  ["Vườn hoa Cái Mơn", [219, 278], [160, 201], [275, 167]],
];
const sites = ["Bến", "Quán", "Vườn", "Chợ", "Nhà", "Phố"];
export const tiles = legs.flatMap(([place, a, b, c], k) =>
  sites.map((site, j) => {
    const i = k * 6 + j,
      t = (j % 3) / 3,
      [u, v] = j < 3 ? [a, b] : [b, c];
    const type =
      j === 0
        ? k % 4 === 0
          ? "Nhận lương"
          : k % 2
            ? "Cơ hội"
            : "Biến cố"
        : "Đất";
    return {
      i,
      place,
      name: type === "Đất" ? site + " " + (k + 1) : type,
      type,
      region: regions[k >> 2],
      price: type === "Đất" ? 40000 + (k % 4) * 12000 + j * 6000 : 0,
      x: u[0] * (1 - t) + v[0] * t,
      y: u[1] * (1 - t) + v[1] * t,
    };
  }),
);
export const H = 3600000,
  interval = H / 12,
  stagger = 20000;
export const defaults = {
  cash: 1000000,
  land: 100,
  rent: 3,
  income: 5000,
  salary: 12000,
};
export const strategies = {
  safe: {
    label: "An toàn",
    desc: "Giữ tối thiểu 400.000 xu, chỉ mua lô rẻ và nâng đến cấp 10.",
    roll: true,
    buy: true,
    build: true,
    reserve: 400000,
    minPrice: 0,
    maxPrice: 70000,
    maxLevel: 10,
  },
  balanced: {
    label: "Cân bằng",
    desc: "Giữ tối thiểu 200.000 xu, mua và xây tại ô dừng chân.",
    roll: true,
    buy: true,
    build: true,
    reserve: 200000,
    minPrice: 0,
    maxPrice: 500000,
    maxLevel: 100,
  },
  collector: {
    label: "Thu gom đất",
    desc: "Giữ 120.000 xu, ưu tiên mua đất trống, nâng tối đa cấp 3.",
    roll: true,
    buy: true,
    build: true,
    reserve: 120000,
    minPrice: 0,
    maxPrice: 500000,
    maxLevel: 3,
  },
  developer: {
    label: "Nhà phát triển",
    desc: "Giữ 150.000 xu, ưu tiên nâng cấp lô đang có kể cả từ xa.",
    roll: true,
    buy: false,
    build: true,
    reserve: 150000,
    minPrice: 0,
    maxPrice: 500000,
    maxLevel: 100,
  },
  tycoon: {
    label: "Đại gia",
    desc: "Giữ 150.000 xu, chỉ tập trung lô cao cấp từ 76.000 xu.",
    roll: true,
    buy: true,
    build: true,
    reserve: 150000,
    minPrice: 76000,
    maxPrice: 500000,
    maxLevel: 100,
  },
  saver: {
    label: "Tích lũy",
    desc: "Giữ 600.000 xu, hạn chế chi tiêu để gom tiền mặt.",
    roll: true,
    buy: false,
    build: false,
    reserve: 600000,
    minPrice: 0,
    maxPrice: 500000,
    maxLevel: 100,
  },
  custom: {
    label: "Tùy chỉnh",
    desc: "Tự chọn hành động, mức dự phòng, giá trần và cấp trần.",
    roll: true,
    buy: true,
    build: true,
    reserve: 200000,
    minPrice: 0,
    maxPrice: 150000,
    maxLevel: 30,
  },
};
export const defaultAutoCfg = () => ({
  strategy: "balanced",
  roll: true,
  buy: true,
  build: true,
  reserve: 200000,
  minPrice: 0,
  maxPrice: 500000,
  maxLevel: 100,
});
export function normalizeAutoCfg(input, fallback = defaultAutoCfg()) {
  if (!input || typeof input !== "object") return { ...fallback };
  const strategy = Object.hasOwn(strategies, input.strategy)
    ? input.strategy
    : fallback.strategy;
  if (strategy !== "custom") {
    const preset = strategies[strategy];
    return {
      strategy,
      roll: preset.roll,
      buy: preset.buy,
      build: preset.build,
      reserve: preset.reserve,
      minPrice: preset.minPrice,
      maxPrice: preset.maxPrice,
      maxLevel: preset.maxLevel,
    };
  }
  const int = (v, min, max, dflt) =>
    Number.isInteger(v) && v >= min && v <= max ? v : dflt;
  const bool = (v, dflt) => (typeof v === "boolean" ? v : dflt);
  return {
    strategy: "custom",
    roll: bool(input.roll, fallback.roll),
    buy: bool(input.buy, fallback.buy),
    build: bool(input.build, fallback.build),
    reserve: int(input.reserve, 0, 50000000, 200000),
    minPrice: int(input.minPrice, 0, 10000000, 0),
    maxPrice: int(input.maxPrice, 0, 10000000, 150000),
    maxLevel: int(input.maxLevel, 0, 100, 30),
  };
}
export const MAX_STAMINA = 100;
export const FEED_REACTIONS = ["👍", "❤️", "😂", "🎉"];
export const PROJECT_TEMPLATES = [
  {
    id: "bridge",
    name: "Cầu Xứ Dừa",
    desc: "Nối đôi bờ sông, cả nhà cùng đi lại thuận tiện hơn.",
    target: 2000000,
    rewardCash: 150000,
    rewardItem: "discount",
  },
  {
    id: "park",
    name: "Công viên Ven Sông",
    desc: "Không gian xanh mát cho cuối tuần sum họp.",
    target: 3000000,
    rewardCash: 200000,
    rewardItem: "energy",
  },
  {
    id: "market",
    name: "Chợ Đêm Bến Tre",
    desc: "Trung tâm ẩm thực kẹo dừa và đặc sản quê nhà.",
    target: 4000000,
    rewardCash: 250000,
    rewardItem: "lucky",
  },
];
const defaultStats = () => ({
  steps: 0,
  rentPaid: 0,
  bonusEarned: 0,
  autoEarned: 0,
  gifted: 0,
  contributed: 0,
});
const makeProject = (idx = 0) => {
  const tpl = PROJECT_TEMPLATES[idx % PROJECT_TEMPLATES.length];
  return {
    idx,
    ...tpl,
    current: 0,
    contributions: {},
  };
};
export const ensureWorld = (s) => {
  if (!Number.isInteger(s.seq)) s.seq = 0;
  if (!Array.isArray(s.feed)) s.feed = [];
  if (!Array.isArray(s.market)) s.market = [];
  if (!s.project || typeof s.project !== "object") {
    s.project = { ...makeProject(0), completed: [] };
  }
  if (!Array.isArray(s.project.completed)) s.project.completed = [];
  if (!s.project.contributions) s.project.contributions = {};
};
export const staminaRate = (stamina = MAX_STAMINA) =>
  stamina >= 80
    ? 1.2
    : stamina >= 50
      ? 1.0
      : stamina >= 30
        ? 0.8
        : stamina >= 10
          ? 0.5
          : 0.2;
export const ITEM_DEFS = {
  shield: {
    id: "shield",
    name: "Khiên miễn thuê",
    icon: "🛡️",
    desc: "Miễn 1 lần trả tiền thuê tiếp theo.",
  },
  energy: {
    id: "energy",
    name: "Nước tăng lực",
    icon: "⚡",
    desc: "Hồi ngay +30 thể lực (tối đa 100).",
  },
  discount: {
    id: "discount",
    name: "Phiếu giảm phí",
    icon: "🎟️",
    desc: "Giảm 20% chi phí lần mua hoặc xây tiếp theo.",
  },
  lucky: {
    id: "lucky",
    name: "Cỏ bốn lá",
    icon: "🍀",
    desc: "5 lượt tới nhận thêm thưởng khi gặp ô Cơ hội.",
  },
};
const CHANCE_CARDS = [
  { title: "Bán kẹo dừa", desc: "Đặc sản Bến Tre đắt khách!", cash: 18000 },
  { title: "Lì xì đầu mùa", desc: "Cả nhà gửi lì xì lấy hên.", cash: 50000 },
  { title: "Bà cho tiền quà", desc: "Bà dúi tay bảo mua bánh ăn.", cash: 20000 },
  { title: "Trúng thưởng nhỏ", desc: "Vé số kiến thiết trúng giải!", cash: 45000 },
  { title: "Sinh nhật nhận quà", desc: "Người thân mừng tuổi.", cash: 30000 },
  {
    title: "Dọn nhà sạch sẽ",
    desc: "Nhà cửa gọn gàng, khỏe khoắn hơn.",
    cash: 12000,
    stamina: 25,
  },
  {
    title: "Tìm thấy chó lạc",
    desc: "Hàng xóm cảm ơn bằng vật phẩm.",
    cash: 15000,
    item: "shield",
  },
  {
    title: "Hái dừa trúng mùa",
    desc: "Vườn dừa sai trái, thương lái thu mua.",
    cash: 28000,
    item: "energy",
  },
  {
    title: "Ưu đãi vật liệu",
    desc: "Cửa hàng quen tặng phiếu giảm phí.",
    cash: 10000,
    item: "discount",
  },
  {
    title: "Gặp vận may",
    desc: "Nhặt được cỏ bốn lá ven sông.",
    cash: 15000,
    item: "lucky",
  },
];
const RISK_CARDS = [
  { title: "Sửa ghe", desc: "Ghe chở dừa cần vá nhẹ.", cash: -8000 },
  { title: "Hỏng xe máy", desc: "Thay ruột xe giữa đường.", cash: -15000 },
  { title: "Ăn cưới họ hàng", desc: "Gửi phong bì chúc mừng đôi trẻ.", cash: -30000 },
  { title: "Sửa mái nhà", desc: "Mùa mưa nên dặm lại mái tôn.", cash: -20000 },
  { title: "Mua trái cây biếu", desc: "Ghé chợ mua sầu riêng về nhà.", cash: -12000 },
  { title: "Đóng quỹ xóm", desc: "Chung tay làm đèn đường.", cash: -10000 },
];
const defaultItems = () => ({ shield: 1, energy: 1, discount: 0, lucky: 0 });
const defaultBuffs = () => ({ shield: false, discount: false, lucky: 0 });
const QUEST_TEMPLATES = [
  {
    id: "roll",
    title: "Gieo xúc xắc",
    desc: "Gieo xúc xắc 5 lần trong ngày",
    target: 5,
    reward: 15000,
  },
  {
    id: "steps",
    title: "Dạo bước Xứ Dừa",
    desc: "Di chuyển tổng cộng 30 bước",
    target: 30,
    reward: 20000,
    item: "energy",
  },
  {
    id: "invest",
    title: "Nhà đầu tư chăm chỉ",
    desc: "Mua đất hoặc xây nhà 2 lần",
    target: 2,
    reward: 25000,
    item: "discount",
  },
  {
    id: "earn",
    title: "Thu hoạch đầu ngày",
    desc: "Nhận lương qua trạm hoặc thu tiền thuê 1 lần",
    target: 1,
    reward: 18000,
  },
];
export const dayKey = (now = Date.now()) =>
  Math.floor((now + 7 * H) / (24 * H));
export const makeDaily = (now = Date.now()) => ({
  day: dayKey(now),
  quests: QUEST_TEMPLATES.map((q) => ({ ...q, progress: 0, claimed: false })),
});
export const priceOf = (i, s) =>
  Math.round((tiles[i].price * (s?.rules ?? defaults).land) / 100);
export const cost = (i, l, s) =>
  Math.round((priceOf(i, s) * (100 + 3 * l)) / 1000);
export const rent = (i, l, s) =>
  Math.round(
    ((priceOf(i, s) * (s?.rules ?? defaults).rent) / 100) * (1 + 0.15 * l),
  );
export const value = (i, l, s) =>
  priceOf(i, s) + Math.round(priceOf(i, s) * (0.1 * l + 0.0015 * l * (l - 1)));
export const assetValue = (s, id) =>
  s.lots.reduce((n, d, i) => (d?.id === id ? n + value(i, d.level, s) : n), 0);
export const total = (s, id) => s.players[id].cash + assetValue(s, id);
export const rankOf = (s, id) => {
  const mine = total(s, id);
  return 1 + s.players.filter((q) => total(s, q.id) > mine).length;
};
export function computeTitles(s) {
  const pick = (fn, requirePos = false) => {
    let bestId = null;
    let bestVal = -Infinity;
    for (const p of s.players) {
      const v = fn(p);
      if (v > bestVal) {
        bestVal = v;
        bestId = p.id;
      }
    }
    if (requirePos && bestVal <= 0) return { winnerId: null, value: 0 };
    return { winnerId: bestId, value: bestVal };
  };
  const st = (p, k) => p.stats?.[k] || 0;
  const lotCount = (id) => s.lots.reduce((n, l) => (l?.id === id ? n + 1 : n), 0);
  const levelSum = (id) =>
    s.lots.reduce((n, l) => (l?.id === id ? n + l.level : n), 0);
  return [
    {
      id: "tycoon",
      icon: "👑",
      title: "Đại gia số một",
      desc: "Tổng tài sản ròng cao nhất",
      unit: "xu",
      ...pick((p) => total(s, p.id), false),
    },
    {
      id: "landlord",
      icon: "🏡",
      title: "Địa chủ",
      desc: "Sở hữu nhiều lô đất nhất",
      unit: "lô",
      ...pick((p) => lotCount(p.id), true),
    },
    {
      id: "builder",
      icon: "🏗️",
      title: "Trùm xây dựng",
      desc: "Tổng cấp công trình cao nhất",
      unit: "cấp",
      ...pick((p) => levelSum(p.id), true),
    },
    {
      id: "cashking",
      icon: "💰",
      title: "Vua tiền mặt",
      desc: "Nhiều tiền mặt nhất",
      unit: "xu",
      ...pick((p) => p.cash, false),
    },
    {
      id: "lucky",
      icon: "🍀",
      title: "Thánh may mắn",
      desc: "Tổng thưởng cơ hội cao nhất",
      unit: "xu",
      ...pick((p) => st(p, "bonusEarned"), true),
    },
    {
      id: "sponsor",
      icon: "🤝",
      title: "Nhà tài trợ",
      desc: "Trả tiền thuê nhiều nhất",
      unit: "xu",
      ...pick((p) => st(p, "rentPaid"), true),
    },
    {
      id: "traveler",
      icon: "🧭",
      title: "Phượt thủ",
      desc: "Di chuyển nhiều bước nhất",
      unit: "bước",
      ...pick((p) => st(p, "steps"), true),
    },
    {
      id: "autoking",
      icon: "🤖",
      title: "Ông vua ủy thác",
      desc: "Thu nhập tự động nhiều nhất",
      unit: "xu",
      ...pick((p) => st(p, "autoEarned"), true),
    },
    {
      id: "generous",
      icon: "🎁",
      title: "Người hào phóng",
      desc: "Tặng xu & góp dự án nhiều nhất",
      unit: "xu",
      ...pick((p) => st(p, "gifted") + st(p, "contributed"), true),
    },
  ];
}
const emptyAway = (now, cash, assets, rank) => ({
  since: now,
  startCash: cash,
  startAssets: assets,
  startRank: rank,
  rolls: 0,
  steps: 0,
  buys: 0,
  builds: 0,
  salary: 0,
  income: 0,
  bonus: 0,
  rentIn: 0,
  rentOut: 0,
  penalty: 0,
  invested: 0,
});
export function summarizeReport(s, p, now = Date.now()) {
  const r = p.away ?? emptyAway(now, p.cash, assetValue(s, p.id), rankOf(s, p.id));
  const cashDelta = p.cash - r.startCash;
  const assetDelta = assetValue(s, p.id) - r.startAssets;
  return {
    since: r.since,
    until: now,
    awayMs: Math.max(0, now - r.since),
    rolls: r.rolls,
    steps: r.steps,
    buys: r.buys,
    builds: r.builds,
    salary: r.salary,
    income: r.income,
    bonus: r.bonus,
    rentIn: r.rentIn,
    rentOut: r.rentOut,
    penalty: r.penalty,
    invested: r.invested,
    cashDelta,
    assetDelta,
    netDelta: cashDelta + assetDelta,
    rankFrom: r.startRank,
    rankTo: rankOf(s, p.id),
  };
}
export function hasAwayActivity(r) {
  return (
    !!r &&
    (r.rolls > 0 ||
      r.income > 0 ||
      r.rentIn > 0 ||
      r.buys > 0 ||
      r.builds > 0 ||
      r.salary > 0 ||
      r.bonus > 0 ||
      r.penalty > 0)
  );
}
function ensurePlayer(s, p, now) {
  if (!p.autoCfg) p.autoCfg = defaultAutoCfg();
  if (!p.daily || p.daily.day !== dayKey(now)) p.daily = makeDaily(now);
  if (!p.away) p.away = emptyAway(now, p.cash, assetValue(s, p.id), rankOf(s, p.id));
  if (!p.lastSeen) p.lastSeen = now;
  if (typeof p.stamina !== "number") p.stamina = MAX_STAMINA;
  if (!p.items) p.items = defaultItems();
  if (!p.buffs) p.buffs = defaultBuffs();
  if (!p.stats) p.stats = defaultStats();
  if (!p.look) p.look = normalizeLook(null, p.id);
}
function addAway(s, p, now, patch) {
  ensurePlayer(s, p, now);
  for (const [k, v] of Object.entries(patch)) {
    p.away[k] = (p.away[k] || 0) + v;
  }
}
function addQuest(s, p, now, qid, amount = 1) {
  ensurePlayer(s, p, now);
  const q = p.daily.quests.find((item) => item.id === qid);
  if (q && !q.claimed) q.progress = Math.min(q.target, q.progress + amount);
}
export function create(start, rules = defaults, rand = null) {
  let starts = names.map(() => 0);
  if (typeof rand === "function") {
    const pool = Array.from({ length: tiles.length }, (_, i) => i);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    starts = pool.slice(0, names.length);
  }
  return {
    rules: { ...rules },
    start,
    end: start + 72 * H,
    tick: 0,
    slot: names.length,
    seq: 0,
    feed: [],
    market: [],
    project: { ...makeProject(0), completed: [] },
    lots: tiles.map(() => null),
    players: names.map((name, id) => ({
      id,
      name,
      look: normalizeLook(null, id),
      pos: starts[id],
      cash: rules.cash,
      auto: true,
      autoCfg: defaultAutoCfg(),
      dice: [],
      rolls: 0,
      paid: [0, 0, 0, 0],
      log: [],
      daily: makeDaily(start),
      away: emptyAway(start, rules.cash, 0, 1),
      lastReport: null,
      lastSeen: start,
      stamina: MAX_STAMINA,
      items: defaultItems(),
      buffs: defaultBuffs(),
      stats: defaultStats(),
      lastCard: null,
    })),
  };
}
function note(p, msg) {
  p.log.unshift(msg);
  p.log.length = Math.min(p.log.length, 15);
}
function pushFeed(s, p, text, now, isAuto, kind = "roll", meta = null) {
  ensureWorld(s);
  const entry = {
    fid: ++s.seq,
    id: p.id,
    name: p.name,
    auto: !!isAuto,
    kind,
    text,
    pos: meta?.lotIdx ?? p.pos,
    at: now,
    reactions: {},
  };
  if (meta) entry.meta = meta;
  s.feed.unshift(entry);
  s.feed.length = Math.min(s.feed.length, 25);
}
function invest(s, p, i, now = Date.now(), isAuto = false) {
  ensurePlayer(s, p, now);
  const d = s.lots[i];
  if (!tiles[i]?.price || (d ? d.id !== p.id || d.level >= 100 : p.pos !== i))
    throw Error("Không thể đầu tư tại ô này");
  const basePrice = d ? cost(i, d.level, s) : priceOf(i, s);
  const useDiscount = !isAuto && p.buffs.discount;
  const price = useDiscount ? Math.round(basePrice * 0.8) : basePrice;
  if (price > p.cash) throw Error("Chưa đủ xu");
  p.cash -= price;
  if (useDiscount) p.buffs.discount = false;
  s.lots[i] = { id: p.id, level: d ? d.level + 1 : 0 };
  addQuest(s, p, now, "invest", 1);
  if (isAuto)
    addAway(s, p, now, {
      [d ? "builds" : "buys"]: 1,
      invested: price,
    });
  note(
    p,
    (isAuto ? "Tự động · " : "") +
      (d ? "Xây cấp " + (d.level + 1) : "Mua đất") +
      " · " +
      tiles[i].place +
      (useDiscount ? " (giảm 20%)" : "") +
      " −" +
      price,
  );
  pushFeed(
    s,
    p,
    (d ? "xây cấp " + (d.level + 1) : "mua đất") + " tại " + tiles[i].place,
    now,
    isAuto,
    "invest",
    {
      lotIdx: i,
      level: s.lots[i].level,
      bought: !d,
      price,
      discount: useDiscount,
    },
  );
}
function autoInvest(s, p, now) {
  const cfg = p.autoCfg ?? defaultAutoCfg();
  const i = p.pos;
  const d = s.lots[i];
  const t = tiles[i];
  const price = t.price ? priceOf(i, s) : 0;
  const ownedCount = s.lots.reduce(
    (n, lot) => (lot?.id === p.id ? n + 1 : n),
    0,
  );
  const canBuy =
    (cfg.buy || (cfg.strategy === "developer" && ownedCount < 3)) &&
    t.price &&
    !d &&
    price >= (cfg.minPrice ?? 0) &&
    price <= (cfg.maxPrice ?? 500000) &&
    p.cash >= cfg.reserve + price;
  if (canBuy) {
    invest(s, p, i, now, true);
    return;
  }
  const canBuildHere =
    cfg.build &&
    t.price &&
    d &&
    d.id === p.id &&
    d.level < Math.min(100, cfg.maxLevel) &&
    price >= (cfg.minPrice ?? 0) &&
    price <= (cfg.maxPrice ?? 500000) &&
    p.cash >= cfg.reserve + cost(i, d.level, s);
  if (canBuildHere) {
    invest(s, p, i, now, true);
    return;
  }
  if (cfg.build && cfg.strategy === "developer") {
    let bestIdx = -1;
    let bestCost = Infinity;
    for (let k = 0; k < s.lots.length; k++) {
      const lot = s.lots[k];
      if (lot?.id !== p.id || lot.level >= Math.min(100, cfg.maxLevel))
        continue;
      const c = cost(k, lot.level, s);
      if (p.cash >= cfg.reserve + c && c < bestCost) {
        bestCost = c;
        bestIdx = k;
      }
    }
    if (bestIdx >= 0) invest(s, p, bestIdx, now, true);
  }
}
function move(s, p, now, die, auto) {
  ensurePlayer(s, p, now);
  const fromPos = p.pos;
  p.dice = [die(), die()];
  p.rolls++;
  const eff = auto ? 0.8 : staminaRate(p.stamina);
  if (!auto && p.stamina > 0) p.stamina = Math.max(0, p.stamina - 1);
  const steps = p.dice[0] + p.dice[1];
  let delta = 0,
    salaryGain = 0,
    bonusGain = 0,
    penaltyLoss = 0,
    rentOut = 0,
    ownerId = null,
    shielded = false,
    cardMeta = null,
    msg = "";
  for (let n = steps; n; n--) {
    p.pos = (p.pos + 1) % 96;
    if (p.pos % 24 === 0 && now - p.paid[p.pos / 24] >= H / 2) {
      p.paid[p.pos / 24] = now;
      const sal = Math.round((s.rules ?? defaults).salary * eff);
      delta += sal;
      salaryGain += sal;
      msg = "Lương ";
    }
  }
  const i = p.pos,
    d = s.lots[i],
    t = tiles[i];
  if (d && d.id !== p.id) {
    const owner = s.players[d.id];
    ownerId = owner.id;
    if (p.buffs.shield) {
      p.buffs.shield = false;
      shielded = true;
      msg += "Khiên miễn thuê của " + owner.name;
      note(owner, p.name + " dùng khiên tại " + t.place);
    } else {
      const amount = rent(i, d.level, s);
      delta -= amount;
      rentOut += amount;
      owner.cash += amount;
      addQuest(s, owner, now, "earn", 1);
      addAway(s, owner, now, { rentIn: amount });
      msg += "Thuê của " + owner.name;
      note(owner, p.name + " thuê · " + t.place + " +" + amount);
    }
  } else if (t.type === "Cơ hội") {
    const idx = (die() + die() + p.rolls) % CHANCE_CARDS.length;
    const card = CHANCE_CARDS[idx];
    const luckyMult = p.buffs.lucky > 0 ? 1.5 : 1;
    const gain = Math.round(card.cash * eff * luckyMult);
    delta += gain;
    bonusGain += gain;
    if (card.stamina) p.stamina = Math.min(MAX_STAMINA, p.stamina + card.stamina);
    if (card.item) p.items[card.item] = (p.items[card.item] || 0) + 1;
    p.lastCard = {
      kind: "chance",
      title: card.title,
      desc: card.desc,
      cash: gain,
      item: card.item || null,
      stamina: card.stamina || 0,
      at: now,
    };
    cardMeta = {
      kind: "chance",
      title: card.title,
      desc: card.desc,
      cash: gain,
      item: card.item || null,
      stamina: card.stamina || 0,
    };
    msg += card.title;
  } else if (t.type === "Biến cố") {
    const idx = (die() + die() + p.rolls) % RISK_CARDS.length;
    const card = RISK_CARDS[idx];
    delta += card.cash;
    penaltyLoss += -card.cash;
    p.lastCard = {
      kind: "risk",
      title: card.title,
      desc: card.desc,
      cash: card.cash,
      at: now,
    };
    cardMeta = {
      kind: "risk",
      title: card.title,
      desc: card.desc,
      cash: card.cash,
    };
    msg += card.title;
  }
  if (!auto && p.buffs.lucky > 0) p.buffs.lucky--;
  p.cash += delta;
  p.stats.steps += steps;
  p.stats.rentPaid += rentOut;
  p.stats.bonusEarned += bonusGain;
  if (auto && salaryGain + bonusGain > 0) {
    p.stats.autoEarned += salaryGain + bonusGain;
  }
  addQuest(s, p, now, "roll", 1);
  addQuest(s, p, now, "steps", steps);
  if (salaryGain > 0) addQuest(s, p, now, "earn", 1);
  if (auto)
    addAway(s, p, now, {
      rolls: 1,
      steps,
      salary: salaryGain,
      bonus: bonusGain,
      penalty: penaltyLoss,
      rentOut,
    });
  note(
    p,
    (auto ? "Tự động · " : "") +
      t.place +
      " · " +
      msg +
      (delta ? (delta > 0 ? " +" : " ") + delta : ""),
  );
  pushFeed(
    s,
    p,
    "đổ " +
      (p.dice[0] + p.dice[1]) +
      " → " +
      t.place +
      (msg ? " (" + msg.trim() + ")" : ""),
    now,
    auto,
    "roll",
    {
      from: fromPos,
      to: p.pos,
      steps,
      dice: [...p.dice],
      delta,
      salary: salaryGain,
      rent: rentOut,
      ownerId,
      shielded,
      card: cardMeta,
    },
  );
  if (auto) autoInvest(s, p, now);
}
export function nextAutoDue(s) {
  if (!s || s.paused || s.closed) return Infinity;
  const slot = Number.isInteger(s.slot) ? s.slot : names.length;
  if (s.tick > 0 && slot < names.length) {
    return Math.min(s.end, s.start + s.tick * interval + slot * stagger);
  }
  if (s.tick >= 864) return Infinity;
  return s.start + (s.tick + 1) * interval;
}
export function advance(s, now, die) {
  if (s.paused || s.closed) return;
  ensureWorld(s);
  if (!Number.isInteger(s.slot)) s.slot = names.length;
  const capped = Math.min(now, s.end);
  while (true) {
    if (s.slot >= names.length) {
      if (s.tick >= 864) break;
      const nextTickTime = s.start + (s.tick + 1) * interval;
      if (capped < nextTickTime) break;
      s.tick++;
      s.slot = 0;
      for (const p of s.players) {
        ensurePlayer(s, p, nextTickTime);
        if (p.stamina < MAX_STAMINA)
          p.stamina = Math.min(MAX_STAMINA, p.stamina + 1);
        if (s.tick % 12 === 0) {
          const inc = (s.rules ?? defaults).income;
          p.cash += inc;
          if (p.auto) p.stats.autoEarned += inc;
          addAway(s, p, nextTickTime, { income: inc });
        }
      }
    }
    while (s.slot < names.length) {
      const due = Math.min(s.end, s.start + s.tick * interval + s.slot * stagger);
      if (capped < due) return;
      const p = s.players[(s.slot + s.tick) % names.length];
      ensurePlayer(s, p, due);
      if (p.auto && (p.autoCfg?.roll ?? true)) move(s, p, due, die, true);
      s.slot++;
    }
  }
}
export function act(s, id, a, now, die) {
  if (s.paused) throw Error("Mùa đang tạm dừng");
  if (now >= s.end) throw Error("Mùa đã kết thúc");
  ensureWorld(s);
  const p = s.players[id];
  ensurePlayer(s, p, now);
  if (a.kind === "set_look" && a.look && typeof a.look === "object") {
    p.look = normalizeLook(a.look, id);
    p.lastSeen = now;
  } else if (a.kind === "auto" && typeof a.on === "boolean") {
    p.auto = a.on;
    if (a.autoCfg) p.autoCfg = normalizeAutoCfg(a.autoCfg, p.autoCfg);
  } else if (a.kind === "auto_cfg" && a.autoCfg) {
    p.autoCfg = normalizeAutoCfg(a.autoCfg, p.autoCfg);
  } else if (a.kind === "report_ack") {
    const report = summarizeReport(s, p, now);
    if (hasAwayActivity(report)) p.lastReport = report;
    p.away = emptyAway(now, p.cash, assetValue(s, id), rankOf(s, id));
    p.lastSeen = now;
  } else if (a.kind === "claim_quest" && typeof a.qid === "string") {
    const q = p.daily.quests.find((item) => item.id === a.qid);
    if (!q) throw Error("Không tìm thấy nhiệm vụ");
    if (q.claimed) throw Error("Đã nhận thưởng nhiệm vụ này");
    if (q.progress < q.target) throw Error("Chưa hoàn thành nhiệm vụ");
    q.claimed = true;
    p.cash += q.reward;
    if (q.item) p.items[q.item] = (p.items[q.item] || 0) + 1;
    note(
      p,
      "Nhiệm vụ · " +
        q.title +
        " +" +
        q.reward +
        (q.item ? " +1 " + ITEM_DEFS[q.item].name : ""),
    );
    pushFeed(
      s,
      p,
      "nhận thưởng nhiệm vụ " +
        q.title +
        " (+" +
        q.reward.toLocaleString("vi-VN") +
        " xu)",
      now,
      false,
      "quest",
      { qid: q.id, reward: q.reward, item: q.item || null },
    );
    p.lastSeen = now;
  } else if (a.kind === "use_item" && typeof a.itemId === "string") {
    const def = ITEM_DEFS[a.itemId];
    if (!def) throw Error("Vật phẩm không hợp lệ");
    if ((p.items[a.itemId] || 0) <= 0) throw Error("Bạn không có vật phẩm này");
    if (a.itemId === "shield") {
      if (p.buffs.shield) throw Error("Khiên miễn thuê đang kích hoạt");
      p.buffs.shield = true;
    } else if (a.itemId === "discount") {
      if (p.buffs.discount) throw Error("Phiếu giảm phí đang kích hoạt");
      p.buffs.discount = true;
    } else if (a.itemId === "energy") {
      if (p.stamina >= MAX_STAMINA) throw Error("Thể lực đang đầy");
      p.stamina = Math.min(MAX_STAMINA, p.stamina + 30);
    } else if (a.itemId === "lucky") {
      p.buffs.lucky = (p.buffs.lucky || 0) + 5;
    }
    p.items[a.itemId]--;
    note(p, "Dùng vật phẩm · " + def.icon + " " + def.name);
    pushFeed(
      s,
      p,
      "dùng " + def.icon + " " + def.name,
      now,
      false,
      "item",
      { itemId: a.itemId, icon: def.icon },
    );
    p.lastSeen = now;
  } else if (a.kind === "roll") {
    p.auto = false;
    p.lastSeen = now;
    move(s, p, now, die, false);
  } else if (
    a.kind === "invest" &&
    Number.isInteger(a.i) &&
    a.level === (s.lots[a.i]?.level ?? -1)
  ) {
    p.lastSeen = now;
    invest(s, p, a.i, now, false);
  } else if (
    a.kind === "react_feed" &&
    Number.isInteger(a.fid) &&
    FEED_REACTIONS.includes(a.emoji)
  ) {
    const item = s.feed.find((f) => f.fid === a.fid);
    if (!item) throw Error("Không tìm thấy tin này");
    if (!item.reactions || typeof item.reactions !== "object")
      item.reactions = {};
    const list = Array.isArray(item.reactions[a.emoji])
      ? item.reactions[a.emoji]
      : [];
    const idx = list.indexOf(id);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(id);
    if (list.length) item.reactions[a.emoji] = list;
    else delete item.reactions[a.emoji];
    p.lastSeen = now;
  } else if (a.kind === "gift_cash") {
    const to = a.to;
    const amount = a.amount;
    if (!Number.isInteger(to) || !s.players[to] || to === id)
      throw Error("Người nhận không hợp lệ");
    if (!Number.isInteger(amount) || amount < 1000 || amount > 500000)
      throw Error("Số xu tặng từ 1.000 đến 500.000");
    if (amount > p.cash) throw Error("Chưa đủ xu để tặng");
    const msg =
      typeof a.note === "string" ? a.note.trim().slice(0, 60) : "";
    const target = s.players[to];
    ensurePlayer(s, target, now);
    p.cash -= amount;
    target.cash += amount;
    p.stats.gifted += amount;
    note(
      p,
      "Tặng quà · " + target.name + " −" + amount + (msg ? " (" + msg + ")" : ""),
    );
    note(
      target,
      "Nhận quà từ " + p.name + " +" + amount + (msg ? " (" + msg + ")" : ""),
    );
    pushFeed(
      s,
      p,
      "tặng " +
        amount.toLocaleString("vi-VN") +
        " xu cho " +
        target.name +
        (msg ? ": " + msg : ""),
      now,
      false,
      "gift",
      { toId: target.id, toPos: target.pos, amount, note: msg },
    );
    p.lastSeen = now;
  } else if (a.kind === "market_list") {
    const i = a.i;
    const price = a.price;
    const lot = Number.isInteger(i) ? s.lots[i] : null;
    if (!lot || lot.id !== id) throw Error("Bạn không sở hữu lô đất này");
    if (s.market.some((m) => m.lotIdx === i))
      throw Error("Lô này đang được rao bán");
    const sysVal = value(i, lot.level, s);
    const minAsk = Math.round(sysVal * 0.5);
    const maxAsk = Math.round(sysVal * 3);
    if (!Number.isInteger(price) || price < minAsk || price > maxAsk)
      throw Error(
        "Giá rao từ " +
          minAsk.toLocaleString("vi-VN") +
          " đến " +
          maxAsk.toLocaleString("vi-VN") +
          " xu",
      );
    const msg =
      typeof a.note === "string" ? a.note.trim().slice(0, 60) : "";
    s.market.unshift({
      lid: ++s.seq,
      lotIdx: i,
      sellerId: id,
      askPrice: price,
      note: msg,
      createdAt: now,
    });
    pushFeed(
      s,
      p,
      "rao bán " +
        tiles[i].place +
        " (Cấp " +
        lot.level +
        ") giá " +
        price.toLocaleString("vi-VN") +
        " xu",
      now,
      false,
      "market",
      { sub: "list", lotIdx: i, level: lot.level, price },
    );
    p.lastSeen = now;
  } else if (a.kind === "market_cancel") {
    const idx = s.market.findIndex((m) => m.lid === a.lid);
    if (idx < 0) throw Error("Tin rao không còn tồn tại");
    if (s.market[idx].sellerId !== id)
      throw Error("Chỉ người bán mới hủy được tin này");
    s.market.splice(idx, 1);
    p.lastSeen = now;
  } else if (a.kind === "market_buy") {
    const idx = s.market.findIndex((m) => m.lid === a.lid);
    if (idx < 0) throw Error("Tin rao đã bán hoặc bị hủy");
    const listing = s.market[idx];
    if (listing.sellerId === id) throw Error("Không thể tự mua đất của mình");
    const lot = s.lots[listing.lotIdx];
    if (!lot || lot.id !== listing.sellerId) {
      s.market.splice(idx, 1);
      throw Error("Chủ lô đất đã thay đổi");
    }
    if (listing.askPrice > p.cash) throw Error("Chưa đủ xu để mua lại");
    const seller = s.players[listing.sellerId];
    ensurePlayer(s, seller, now);
    p.cash -= listing.askPrice;
    seller.cash += listing.askPrice;
    lot.id = id;
    s.market.splice(idx, 1);
    const placeName = tiles[listing.lotIdx].place;
    note(p, "Chợ đất · Mua " + placeName + " từ " + seller.name + " −" + listing.askPrice);
    note(seller, "Chợ đất · Bán " + placeName + " cho " + p.name + " +" + listing.askPrice);
    pushFeed(
      s,
      p,
      "mua lại " +
        placeName +
        " từ " +
        seller.name +
        " giá " +
        listing.askPrice.toLocaleString("vi-VN") +
        " xu",
      now,
      false,
      "market",
      {
        sub: "buy",
        lotIdx: listing.lotIdx,
        level: lot.level,
        price: listing.askPrice,
        peerId: seller.id,
      },
    );
    p.lastSeen = now;
  } else if (a.kind === "project_contribute") {
    const amount = a.amount;
    if (!Number.isInteger(amount) || amount < 10000 || amount > 1000000)
      throw Error("Mức góp từ 10.000 đến 1.000.000 xu");
    if (amount > p.cash) throw Error("Chưa đủ xu để đóng góp");
    const proj = s.project;
    const needed = Math.max(0, proj.target - proj.current);
    const used = Math.min(amount, needed > 0 ? needed : amount);
    p.cash -= used;
    p.stats.contributed += used;
    proj.current += used;
    proj.contributions[id] = (proj.contributions[id] || 0) + used;
    note(p, "Dự án chung · Góp " + proj.name + " −" + used);
    if (proj.current >= proj.target) {
      const doneName = proj.name;
      const rewardCash = proj.rewardCash;
      const rewardItem = proj.rewardItem;
      proj.completed.unshift({
        id: proj.id,
        name: doneName,
        target: proj.target,
        rewardCash,
        rewardItem,
        contributions: { ...proj.contributions },
        doneAt: now,
      });
      proj.completed.length = Math.min(proj.completed.length, 10);
      for (const m of s.players) {
        ensurePlayer(s, m, now);
        m.cash += rewardCash;
        if (rewardItem) m.items[rewardItem] = (m.items[rewardItem] || 0) + 1;
        note(
          m,
          "Hoàn thành " +
            doneName +
            " +" +
            rewardCash +
            (rewardItem ? " +1 " + ITEM_DEFS[rewardItem].name : ""),
        );
      }
      pushFeed(
        s,
        p,
        "góp hoàn thành dự án " +
          doneName +
          "! Cả nhà nhận +" +
          rewardCash.toLocaleString("vi-VN") +
          " xu",
        now,
        false,
        "project",
        {
          projectId: proj.id,
          projectName: doneName,
          amount: used,
          rewardCash,
          done: true,
          pct: 100,
        },
      );
      const nextProj = makeProject(proj.idx + 1);
      s.project = { ...nextProj, completed: proj.completed };
    } else {
      const pct = Math.floor((proj.current / proj.target) * 100);
      pushFeed(
        s,
        p,
        "góp " +
          used.toLocaleString("vi-VN") +
          " xu xây " +
          proj.name +
          " (" +
          pct +
          "%)",
        now,
        false,
        "project",
        {
          projectId: proj.id,
          projectName: proj.name,
          amount: used,
          done: false,
          pct,
        },
      );
    }
    p.lastSeen = now;
  } else throw Error("Ô đã thay đổi, hãy kiểm tra lại");
}
