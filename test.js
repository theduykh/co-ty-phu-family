import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  act,
  advance,
  H,
  tiles,
  priceOf,
  cost,
  rent,
  total,
  value,
  bankSellPrice,
  interval,
  stagger,
  summarizeReport,
  hasAwayActivity,
  strategies,
  staminaRate,
  MAX_STAMINA,
  computeTitles,
  PROJECT_TEMPLATES,
  DEFAULT_LOOKS,
  normalizeLook,
  houseTier,
  makeFlash,
  FLASH_TEMPLATES,
  DAILY_TEMPLATES,
} from "./game.js";
import { viewFor, computePatch, applyPatch } from "./protocol.js";
const start = Date.now(),
  die = () => 1;
test("96 ô, 10 người, tranh mua, trả tiền thuê, tiền âm", () => {
  const s = create(start);
  assert.equal(tiles.length, 96);
  assert.equal(s.players.length, 13);
  assert.equal(priceOf(2, s), 208000);
  assert.equal(cost(2, 0, s), 41600);
  assert.equal(rent(2, 0, s), 8320);
  const roll = (id) => act(s, id, { kind: "roll" }, start, die);
  roll(0);
  roll(1);
  const buy = { kind: "invest", i: 2, level: -1 };
  act(s, 0, buy, start);
  assert.throws(() => act(s, 1, buy, start));
  s.players[0].cash = 20000000;
  const n = total(s, 0);
  for (let level = 0; level < 100; level++) {
    s.players[0].buildsLap = 0;
    act(s, 0, { ...buy, level }, start);
  }
  assert.equal(total(s, 0), n);
  assert.throws(() => act(s, 0, { ...buy, level: 100 }, start));
  s.players[2].cash = 0;
  assert.throws(() => roll(2));
  s.players[2].cash = 1;
  roll(2);
  assert(s.players[2].cash < 0);
  assert.equal(n - total(s, 0), s.players[2].cash - 1);
  assert.throws(() => roll(2));
  assert.equal(s.players[2].pos, 2);
});
test("giới hạn: 1 lô mua/vòng, tối đa 3 lần nâng cấp/vòng, nâng cấp được từ xa", () => {
  const s = create(start);
  const p = s.players[0];
  p.pos = 2; p.cash = 10000000;
  act(s, 0, { kind: "invest", i: 2, level: -1 }, start);
  p.pos = 3;
  assert.throws(() => act(s, 0, { kind: "invest", i: 3, level: -1 }, start));
  p.pos = 4;
  for (let lv = 0; lv < 3; lv++) act(s, 0, { kind: "invest", i: 2, level: lv }, start);
  assert.throws(() => act(s, 0, { kind: "invest", i: 2, level: 3 }, start));
  p.buildsLap = 0; p.boughtLap = false;
  act(s, 0, { kind: "invest", i: 2, level: 3 }, start);
});
test("ủy thác mặc định bật, hàng chờ cách nhau 20 giây, gieo tay dừng tự động", () => {
  const s = create(start);
  assert(s.players.every((p) => p.auto && p.autoCfg.strategy === "balanced"));
  // Turn off others except player 0 to test single-player auto buy cleanly
  for (let id = 1; id < s.players.length; id++) s.players[id].auto = false;
  advance(s, start + interval + 12 * stagger, die);
  assert.equal(s.lots[2].id, 0);
  const copy = JSON.parse(JSON.stringify(s));
  advance(copy, start + interval + 12 * stagger, die);
  assert.deepEqual(copy, s);
  act(copy, 0, { kind: "roll" }, start + interval + 12 * stagger, die);
  advance(copy, start + H + 12 * stagger, die);
  assert.equal(copy.players[0].rolls, 2);
  assert.equal(copy.players[1].cash, 1008000);
  // Test 20s staggered queue when all 13 players are on auto
  const q = create(start);
  advance(q, start + interval, die);
  assert.equal(q.players.filter((p) => p.rolls === 1).length, 1);
  advance(q, start + interval + stagger, die);
  assert.equal(q.players.filter((p) => p.rolls === 1).length, 2);
  advance(q, start + interval + 12 * stagger, die);
  assert.equal(q.players.filter((p) => p.rolls === 1).length, 13);
  assert(q.feed.length > 0);
});
test("khóa sau 72 giờ, 8640 lượt, không vượt cấp", () => {
  const s = create(start);
  for (const p of s.players) p.auto = true;
  advance(s, start + 90 * H, () => 1 + Math.floor(Math.random() * 6));
  assert.equal(s.tick, 864);
  assert(s.players.every((p) => p.rolls > 0 && p.rolls <= 864));
  assert(s.lots.every((d) => !d || d.level <= 100));
  assert.throws(() => act(s, 1, { kind: "roll" }, s.end, die));
  console.log("Snapshot bytes", Buffer.byteLength(JSON.stringify(s)));
});
test("chiến lược ủy thác, báo cáo quay lại và nhiệm vụ hằng ngày", () => {
  const s = create(start);
  assert.equal(Object.keys(strategies).length, 7);
  // Saver does not buy even when landing on unowned land
  for (let id = 0; id < s.players.length; id++) s.players[id].auto = false;
  act(s, 0, { kind: "auto", on: true, autoCfg: { strategy: "saver" } }, start);
  // Custom with roll: false stays put
  act(
    s,
    1,
    {
      kind: "auto",
      on: true,
      autoCfg: {
        strategy: "custom",
        roll: false,
        buy: false,
        build: false,
        reserve: 200000,
        maxPrice: 100000,
        maxLevel: 5,
      },
    },
    start,
  );
  // Balanced buys tile 2
  act(s, 2, { kind: "auto", on: true, autoCfg: { strategy: "balanced" } }, start);
  advance(s, start + interval + 12 * stagger, die);
  assert.equal(s.players[0].rolls, 1);
  assert.equal(s.lots[2].id, 2);
  assert.equal(s.players[1].rolls, 0);
  // Developer upgrades owned lot from afar
  s.lots[5] = { id: 3, level: 0 };
  act(
    s,
    3,
    { kind: "auto", on: true, autoCfg: { strategy: "developer" } },
    start + interval + 12 * stagger,
  );
  advance(s, start + 2 * interval + 12 * stagger, die);
  assert.equal(s.lots[5].level, 1);
  // Returning-player report tracks activity & rentIn
  act(s, 4, { kind: "roll" }, start + 2 * interval + 12 * stagger, die); // lands on tile 2 owned by player 2
  const rep = summarizeReport(s, s.players[2], start + 2 * interval + 12 * stagger);
  assert(hasAwayActivity(rep));
  assert.equal(rep.rolls, 2);
  assert.equal(rep.buys, 1);
  assert.equal(rep.builds, 1);
  assert.equal(s.lots[2].level, 1);
  assert(rep.rentIn > 0);
  act(s, 2, { kind: "report_ack" }, start + 2 * interval + 12 * stagger);
  assert.equal(s.players[2].lastReport.buys, 1);
  assert.equal(hasAwayActivity(s.players[2].away), false);
  // Daily & Flash quests: auto does NOT count, rent_in requires owner auto OFF
  const earnQ = s.players[2].daily.quests.find((q) => q.id === "d_earn_easy");
  assert.equal(earnQ.progress, 0); // owner 2 had auto ON when player 4 paid rent!
  act(s, 2, { kind: "auto", on: false }, start + 2 * interval + 12 * stagger);
  // Manual rolls & rent_in while auto is OFF
  s.players[5].pos = 0;
  act(s, 5, { kind: "roll" }, start + 2 * interval + 12 * stagger, die); // lands on tile 2 owned by player 2
  assert.equal(earnQ.progress, 1);
  s.players[6].pos = 0;
  act(s, 6, { kind: "roll" }, start + 2 * interval + 12 * stagger, die); // lands on tile 2 owned by player 2
  assert.equal(earnQ.progress, earnQ.target);
  const beforeCash = s.players[2].cash;
  act(s, 2, { kind: "claim_quest", scope: "daily", qid: "d_earn_easy" }, start + 2 * interval + 12 * stagger);
  assert.equal(s.players[2].cash, beforeCash + earnQ.reward);
  assert.throws(() =>
    act(s, 2, { kind: "claim_quest", scope: "daily", qid: "d_earn_easy" }, start + 2 * interval + 12 * stagger),
  );
  // Verify Flash quests: 11 templates, 4 unique groups, deterministic per (hourKey, playerId)
  assert.equal(FLASH_TEMPLATES.length, 11);
  assert.equal(DAILY_TEMPLATES.length, 10);
  const f1 = makeFlash(start, 2);
  const f2 = makeFlash(start, 2);
  assert.deepEqual(f1, f2);
  assert.equal(f1.quests.length, 4);
  assert.equal(new Set(f1.quests.map((q) => q.group)).size, 4);
  // Daily combos: 5/10 and 10/10
  for (const q of s.players[2].daily.quests.slice(0, 5)) q.progress = q.target;
  const c5Before = s.players[2].cash;
  const shieldBefore = s.players[2].items.shield;
  act(s, 2, { kind: "claim_combo", scope: "daily", cid: "d_combo_5" }, start + 2 * interval + 12 * stagger);
  assert.equal(s.players[2].cash, c5Before + 40000);
  assert.equal(s.players[2].items.shield, shieldBefore + 1);
  // Backward compatibility: old daily without combos/flash or legacy events[] schema re-initializes cleanly
  s.players[7].daily = { day: s.players[7].daily.day, quests: [] };
  delete s.players[7].flash;
  act(s, 7, { kind: "auto", on: false }, start + 2 * interval + 12 * stagger);
  assert.equal(s.players[7].daily.quests.length, 10);
  assert.equal(s.players[7].daily.combos.length, 2);
  assert.equal(s.players[7].flash.quests.length, 4);
  // Legacy schema with events[] array and old combo id ("flash_4")
  s.players[8].flash = {
    hour: s.players[7].flash.hour,
    quests: s.players[7].flash.quests.map((q) => ({ id: q.id, events: ["roll"], progress: 0, target: 1, claimed: false })),
    combos: [{ id: "flash_4", target: 4, reward: 10000, claimed: false }],
  };
  act(s, 8, { kind: "roll" }, start + 2 * interval + 12 * stagger, die);
  assert(s.players[8].flash.quests.every((q) => typeof q.event === "string"));
  assert.equal(s.players[8].flash.combos[0].id, "fl_combo_all");
  // Next day resets daily quests
  const nextDay = start + 25 * H;
  act(s, 2, { kind: "auto", on: false }, nextDay);
  assert.equal(
    s.players[2].daily.quests.find((q) => q.id === "d_earn_easy").claimed,
    false,
  );
  // Next hour resets flash quests
  const nextHour = start + 26 * H;
  const prevHour = s.players[2].flash.hour;
  act(s, 2, { kind: "auto", on: false }, nextHour);
  assert.notEqual(s.players[2].flash.hour, prevHour);
});
test("thể lực, thẻ sự kiện và vật phẩm hoạt động đúng", () => {
  assert.equal(staminaRate(100), 1.2);
  assert.equal(staminaRate(60), 1.0);
  assert.equal(staminaRate(40), 0.8);
  assert.equal(staminaRate(20), 0.7);
  assert.equal(staminaRate(5), 0.7);
  const s = create(start);
  // Stamina decreases on manual roll and recovers on tick
  act(s, 0, { kind: "roll" }, start, die);
  assert.equal(s.players[0].stamina, MAX_STAMINA - 1);
  advance(s, start + interval, die);
  assert.equal(s.players[0].stamina, MAX_STAMINA);
  // Rolling still works at 0 stamina and energy item restores +30
  s.players[0].stamina = 0;
  act(s, 0, { kind: "roll" }, start + interval, die);
  assert.equal(s.players[0].stamina, 0);
  act(s, 0, { kind: "use_item", itemId: "energy" }, start + interval);
  assert.equal(s.players[0].stamina, 30);
  // Shield blocks 1 rent payment
  s.lots[2] = { id: 1, level: 0 };
  act(s, 2, { kind: "use_item", itemId: "shield" }, start + interval);
  const cashBefore = s.players[2].cash;
  act(s, 2, { kind: "roll" }, start + interval, die); // lands on tile 2
  assert.equal(s.players[2].cash, cashBefore);
  assert.equal(s.players[2].buffs.shield, false);
  // Discount reduces invest cost by 20%
  s.players[3].pos = 2;
  s.lots[2] = null;
  s.players[3].items.discount = 1;
  act(s, 3, { kind: "use_item", itemId: "discount" }, start + interval);
  const p3Cash = s.players[3].cash;
  act(s, 3, { kind: "invest", i: 2, level: -1 }, start + interval);
  assert.equal(p3Cash - s.players[3].cash, Math.round(208000 * 0.8));
  // Event card recorded when landing on Cơ hội (tile 6)
  s.players[4].pos = 4;
  act(s, 4, { kind: "roll" }, start + interval, die); // lands on tile 6 (Cơ hội)
  assert.equal(s.players[4].lastCard.kind, "chance");
});
test("vị trí bắt đầu ngẫu nhiên không trùng nhau khi tạo mùa mới", () => {
  const s = create(start, undefined, Math.random);
  const positions = s.players.map((p) => p.pos);
  assert.equal(new Set(positions).size, 13);
  assert(positions.every((pos) => pos >= 0 && pos < 96));
});
test("giai đoạn 3: bảng tin cảm xúc, tặng quà, chợ đất, dự án chung và danh hiệu", () => {
  const s = create(start);
  // Gift cash on client-projected viewFor (other players lack .log)
  const projected = structuredClone(viewFor(s, 0));
  assert.equal(projected.players[1].log, undefined);
  act(projected, 0, { kind: "gift_cash", to: 1, amount: 10000, note: "Test" }, start);
  assert.equal(projected.players[0].cash, 990000);
  assert.equal(projected.players[1].cash, 1010000);
  // Gift cash
  act(s, 0, { kind: "gift_cash", to: 1, amount: 50000, note: "Chúc vui" }, start);
  assert.equal(s.players[0].cash, 950000);
  assert.equal(s.players[1].cash, 1050000);
  assert.equal(s.players[0].stats.gifted, 50000);
  assert.throws(() => act(s, 0, { kind: "gift_cash", to: 0, amount: 10000 }, start));
  // Feed reactions toggle
  const fid = s.feed[0].fid;
  act(s, 1, { kind: "react_feed", fid, emoji: "❤️" }, start);
  assert.deepEqual(s.feed[0].reactions["❤️"], [1]);
  act(s, 1, { kind: "react_feed", fid, emoji: "❤️" }, start);
  assert.equal(s.feed[0].reactions["❤️"], undefined);
  // Market list, buy, cancel
  s.lots[2] = { id: 0, level: 2 };
  const sysVal = value(2, 2, s);
  assert.throws(() =>
    act(s, 0, { kind: "market_list", i: 2, price: 1000 }, start),
  );
  act(
    s,
    0,
    { kind: "market_list", i: 2, price: sysVal, note: "Lô đẹp" },
    start,
  );
  const lid = s.market[0].lid;
  const p0Before = s.players[0].cash;
  const p2Before = s.players[2].cash;
  act(s, 2, { kind: "market_buy", lid }, start);
  assert.equal(s.lots[2].id, 2);
  assert.equal(s.players[0].cash, p0Before + sysVal);
  assert.equal(s.players[2].cash, p2Before - sysVal);
  assert.equal(s.market.length, 0);
  // Market cancel
  act(s, 2, { kind: "market_list", i: 2, price: sysVal }, start);
  const lid2 = s.market[0].lid;
  assert.throws(() => act(s, 0, { kind: "market_cancel", lid: lid2 }, start));
  act(s, 2, { kind: "market_cancel", lid: lid2 }, start);
  assert.equal(s.market.length, 0);
  // Cooperative project completion rewards all 10 players & starts next project
  s.players[3].cash = 3000000;
  act(s, 3, { kind: "project_contribute", amount: 1000000 }, start);
  assert.equal(s.project.current, 1000000);
  const p4Before = s.players[4].cash;
  act(s, 3, { kind: "project_contribute", amount: 1000000 }, start);
  assert.equal(s.project.completed.length, 1);
  assert.equal(s.project.id, PROJECT_TEMPLATES[1].id);
  assert.equal(s.players[4].cash, p4Before + PROJECT_TEMPLATES[0].rewardCash);
  // Titles
  const titles = computeTitles(s);
  assert.equal(titles.length, 9);
  assert.equal(titles.find((t) => t.id === "generous").winnerId, 3);
  assert.equal(titles.find((t) => t.id === "landlord").winnerId, 2);
});
test("giai đoạn 4: 13 tạo hình riêng, đổi ngoại hình, 8 bậc nhà và metadata hoạt cảnh bản đồ", () => {
  const s = create(start);
  assert.equal(DEFAULT_LOOKS.length, 13);
  const uniquePresetKeys = new Set(
    s.players.map((p) => `${p.look.body}:${p.look.hair}:${p.look.hat}:${p.look.acc}`),
  );
  assert.equal(uniquePresetKeys.size, 13);

  // Player customizes look & invalid values fall back safely
  act(
    s,
    0,
    {
      kind: "set_look",
      look: { body: "tall", hat: "crown", hair: "wavy", acc: "invalid_acc" },
    },
    start,
  );
  assert.equal(s.players[0].look.hat, "crown");
  assert.equal(s.players[0].look.hair, "wavy");
  assert.equal(s.players[0].look.acc, DEFAULT_LOOKS[0].acc);
  assert.deepEqual(normalizeLook(null, 12), DEFAULT_LOOKS[12]);

  // 8 visual building tiers from level 0 to 100
  assert.equal(houseTier(0), 0);
  assert.equal(houseTier(1), 1);
  assert.equal(houseTier(8), 2);
  assert.equal(houseTier(20), 3);
  assert.equal(houseTier(35), 4);
  assert.equal(houseTier(60), 5);
  assert.equal(houseTier(85), 6);
  assert.equal(houseTier(100), 7);

  // Feed metadata captures roll path, investment & rent transfer for live map choreography
  act(s, 0, { kind: "roll" }, start, die); // 0 -> 2
  assert.deepEqual(s.feed[0].meta.dice, [1, 1]);
  assert.equal(s.feed[0].meta.from, 0);
  assert.equal(s.feed[0].meta.to, 2);
  act(s, 0, { kind: "invest", i: 2, level: -1 }, start);
  assert.equal(s.feed[0].meta.bought, true);
  assert.equal(s.feed[0].meta.lotIdx, 2);
  act(s, 1, { kind: "roll" }, start, die); // lands on tile 2 owned by player 0
  assert.equal(s.feed[0].meta.ownerId, 0);
  assert(s.feed[0].meta.rent > 0);
});

test("giao thức Delta thu nhỏ >98% gói tin và khôi phục state chính xác 100%", () => {
  const s = create(start);
  const clean = (x) => JSON.parse(JSON.stringify(x));
  let clientView = clean(viewFor(s, 0));

  const stepAndVerify = (fn, maxPatchBytes = 2500) => {
    fn();
    const expected = clean(viewFor(s, 0));
    const patch = computePatch(clientView, expected);
    assert.ok(patch, "Patch phải tồn tại khi state đổi");
    const patchBytes = Buffer.byteLength(JSON.stringify(patch));
    const fullBytes = Buffer.byteLength(JSON.stringify(expected));
    assert.ok(
      patchBytes < maxPatchBytes,
      `Patch quá lớn: ${patchBytes} bytes (full=${fullBytes})`,
    );
    clientView = clean(applyPatch(clientView, patch));
    assert.deepEqual(clientView, expected);
    return { patchBytes, fullBytes };
  };

  // 1. Roll + buy + rapid 5x upgrade
  const rRoll = stepAndVerify(() => act(s, 0, { kind: "roll" }, start, die));
  const rBuy = stepAndVerify(() =>
    act(s, 0, { kind: "invest", i: 2, level: -1 }, start),
  );
  for (let lv = 0; lv < 5; lv++) {
    stepAndVerify(
      () => {
        s.players[0].buildsLap = 0;
        act(s, 0, { kind: "invest", i: 2, level: lv }, start);
      },
      900,
    );
  }

  // 2. Emoji reaction on feed (< 120 bytes!)
  const fid = s.feed[0].fid;
  const rReact = stepAndVerify(
    () => act(s, 1, { kind: "react_feed", fid, emoji: "❤️" }, start),
    150,
  );
  stepAndVerify(
    () => act(s, 1, { kind: "react_feed", fid, emoji: "❤️" }, start),
    150,
  );

  // 3. Pause & Resume (top-level property deletion `delete s.paused`)
  stepAndVerify(() => {
    s.paused = start + 1000;
  }, 150);
  stepAndVerify(() => {
    delete s.paused;
    s.end += 1000;
  }, 300);

  console.log(
    `Delta bytes: roll=${rRoll.patchBytes}B, buy=${rBuy.patchBytes}B, react=${rReact.patchBytes}B vs full=${rRoll.fullBytes}B`,
  );
});
test("bán đất cho ngân hàng (70%) và khóa gieo xúc xắc khi tiền mặt ≤ 0", () => {
  const s = create(start);
  const p = s.players[0];
  p.pos = 2;
  p.cash = 1000000;
  act(s, 0, { kind: "invest", i: 2, level: -1 }, start);
  act(s, 0, { kind: "invest", i: 2, level: 0 }, start);
  // Non-owner cannot sell player 0's lot
  assert.throws(() => act(s, 1, { kind: "sell_bank", i: 2 }, start));
  // Player 0 lists the lot on market, then chooses to sell to bank instead
  const sysVal = value(2, 1, s);
  const expectedBank = bankSellPrice(2, 1, s);
  assert.equal(expectedBank, Math.round(sysVal * 0.7));
  act(s, 0, { kind: "market_list", i: 2, price: sysVal }, start);
  assert.equal(s.market.length, 1);
  // Force cash to 0 -> cannot roll manually or via auto advance
  p.cash = 0;
  assert.throws(() => act(s, 0, { kind: "roll" }, start, die));
  p.auto = true;
  for (let id = 1; id < s.players.length; id++) s.players[id].auto = false;
  advance(s, start + interval + 12 * stagger, die);
  assert.equal(p.rolls, 0);
  // Force cash negative -> still cannot roll
  p.cash = -50000;
  assert.throws(() => act(s, 0, { kind: "roll" }, start + interval, die));
  // Sell lot to bank -> gets 70% immediately, clears lot and listing, feed updated
  act(s, 0, { kind: "sell_bank", i: 2 }, start + interval);
  assert.equal(s.lots[2], null);
  assert.equal(s.market.length, 0);
  assert.equal(p.cash, -50000 + expectedBank);
  assert.equal(s.feed[0].meta.sub, "bank");
  assert.equal(s.feed[0].meta.price, expectedBank);
  // Now cash > 0, player can roll again
  assert(p.cash > 0);
  act(s, 0, { kind: "roll" }, start + interval, die);
  assert.equal(p.rolls, 1);
});
