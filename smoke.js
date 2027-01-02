import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { WIDTH, RESOLUTION, plots } from "./geography.js";
mkdirSync("output/playwright", { recursive: true });
function photoIds(folder) {
  const dir = "dist/" + folder;
  return existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => /^\d+\.jpg$/.test(f))
        .map((f) => parseInt(f, 10))
    : [];
}
const previews = photoIds("previews");
const portraits = photoIds("portraits");
const member = portraits.includes(1)
  ? 'img[src$="/api/portraits/1"]'
  : ":is(.portrait, .chibiAvatar)";
const pins = Array.from({ length: 13 }, () => "123456");
const proc = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    NODE_ENV: "test",
    DATABASE_URL: "",
    PINS: pins.join(","),
    FAMILY_DB: ":memory:",
    PORT: "5196",
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await once(proc.stdout, "data");
  browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  const pages = [];
  for (let i = 0; i < 2; i++) {
    const page = await browser.newPage({
      viewport: { width: i ? 360 : 390, height: i ? 640 : 844 },
      isMobile: true,
      hasTouch: true,
    });
    pages.push(page);
    if (!i)
      await page.addInitScript(() => {
        // Replay synthetic map states in this tab only, without server writes.
        const NativeWS = window.WebSocket;
        window.WebSocket = class extends NativeWS {
          constructor(...args) {
            super(...args);
            window.gameStream = this;
          }
          close(code, reason) {
            this._testClosed = true;
            super.close(code, reason);
          }
        };
      });
    page.setDefaultTimeout(6000);
    page.on("pageerror", (e) => console.error(e));
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    await page.goto("http://127.0.0.1:5196" + (process.env.FAMILY_BASE || ""));
    await page.waitForFunction(
      (count) =>
        [
          ...document.querySelectorAll('.grid img[src*="/api/previews/"]'),
        ].filter((img) => img.naturalWidth === 64).length === count,
      previews.length,
    );
    if (!i)
      await page.screenshot({
        path: "output/playwright/lobby.png",
        fullPage: true,
      });
    await page.getByRole("button", { name: i ? "Xuân Vũ" : "Mẹ" }).click();
    await page.getByPlaceholder("Mã PIN 6 số").fill(pins[i]);
    await page.getByText(/Vào bàn/).click();
    await page.getByText(/Gieo xúc/).waitFor();
  }
  const [a, b] = pages;
  if (portraits.includes(0)) {
    const portraitUrl = new URL(
      (process.env.FAMILY_BASE || "") + "/api/portraits/0",
      a.url(),
    );
    assert.equal((await fetch(portraitUrl)).status, 401);
    assert.equal(
      (await a.request.get(portraitUrl.href)).headers()["content-type"],
      "image/jpeg",
    );
  }
  await a.getByText("Xếp hạng").click();
  await a.waitForFunction(
    (count) =>
      [
        ...document.querySelectorAll('.rankRow img[src*="/api/portraits/"]'),
      ].filter((img) => img.naturalWidth === 160).length === count,
    portraits.length,
  );
  await a.screenshot({ path: "output/playwright/ranking.png" });
  for (let i = 0; i < 6; ++i) {
    await b.getByText(/Gieo xúc/).click();
    await b.waitForSelector(".rollBtn:enabled");
    if (await b.getByText(/Mua ·/).count()) break;
  }
  await b.getByText(/Mua ·/).click();
  await b.getByText(/Xây \+1/).click();
  await b.getByText(/Cấp 1/).waitFor();
  await b.locator(".metaOwner " + member).waitFor();
  await b.getByText("Nhà đất", { exact: true }).click();
  await b.locator("h2 " + member).waitFor();
  await b.screenshot({ path: "output/playwright/assets.png" });
  await b.getByText("Bản đồ").click();
  await a.getByText("Bảng tin", { exact: true }).click();
  await a
    .locator(".feedText " + member)
    .first()
    .waitFor();
  await a.screenshot({ path: "output/playwright/feed.png" });
  await a.getByText("Bản đồ").click();
  await a.waitForTimeout(650);
  for (const [i, page] of pages.entries()) {
    await page.waitForSelector(`canvas[width='${WIDTH * RESOLUTION}']`);
    assert((await page.locator("svg image").count()) > 1);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: "output/playwright/game" + i + ".png" });
  }
  assert(
    (
      (await a
        .locator(".world svg")
        .innerText()
        .catch(() => "")) || (await a.locator(".world svg").textContent())
    ).includes("+1"),
  );
  await b.getByText("Ủy thác").click();
  await b.getByText("Ủy thác tự động").waitFor();
  await b.getByText(/\/13 thành viên/).waitFor();
  await b.reload();
  await b.locator(".isMe .playerPortrait").waitFor();
  await b.getByText("Ủy thác").waitFor();
  const scale = () =>
    a
      .locator(".world")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  const tap = async (name) => {
    await a.getByRole("button", { name, exact: true }).tap();
    await a.waitForTimeout(260);
  };
  await tap("Toàn cảnh");
  assert((await scale()) < 1);
  await a.screenshot({ path: "output/playwright/overview.png" });
  await tap("Về vị trí");
  const original = await scale();
  const curText = await a.locator(".panel small").first().textContent();
  const curIdx = Number(curText.match(/Ô (\d+)/)?.[1] ?? 0);
  const nextIdx = await a
    .locator("[data-tile]")
    .evaluateAll((nodes, current) => {
      const map = document.querySelector(".map").getBoundingClientRect();
      const candidates = nodes.filter((node) => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return (
          document.elementFromPoint(x + width / 2, y + height / 2)?.closest(".map") &&
          !document.elementFromPoint(x + width / 2, y + height / 2)?.closest("button") &&
          +node.dataset.tile !== current &&
          x >= 0 &&
          x + width <= map.width &&
          y > map.top + 90 &&
          y + height < map.bottom - 12 &&
          (x < map.width - 60 || y < map.bottom - 200)
        );
      });
      return Number(candidates[0].dataset.tile);
    }, curIdx);
  const tile = await a.locator(`[data-tile='${nextIdx}']`).boundingBox();
  await a.touchscreen.tap(tile.x + tile.width / 2, tile.y + tile.height / 2);
  await a
    .locator(".panel small")
    .filter({ hasText: new RegExp("Ô " + nextIdx + "\\b") })
    .waitFor();
  await tap("Về vị trí");
  const box = await a.locator(".map").boundingBox();
  const client = await a.context().newCDPSession(a);
  const touch = (type, d) =>
    client.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: d
        ? [-1, 1].map((sign, id) => ({
            id,
            x: box.width / 2 + sign * d,
            y: box.y + box.height / 2,
          }))
        : [],
    });
  await touch("touchStart", 36);
  await touch("touchMove", 65);
  await touch("touchEnd");
  await a.waitForTimeout(300);
  assert((await scale()) > original);
  await tap("Về vị trí");
  for (const [width, height] of [
    [320, 568],
    [844, 390],
  ]) {
    await a.setViewportSize({ width, height });
    await a.waitForTimeout(350);
    await a.screenshot({
      path: "output/playwright/mobile" + width + ".png",
    });
    assert(
      await a.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight,
      ),
    );
  }
  await b.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : get.call(this, type, ...args);
    };
  });
  await b.emulateMedia({ reducedMotion: "reduce" });
  await b.reload();
  await b.waitForSelector(`canvas[width='${WIDTH * RESOLUTION}']`);
  await b.locator(".isMe .playerPortrait").waitFor();
  assert.equal(await b.locator(".actorBody image").count(), 0);
  await b.getByText(/Gieo xúc/).click();
  await b.getByText(/Gieo xúc/).waitFor();
  await a.setViewportSize({ width: 390, height: 844 });
  await a.evaluate((sites) => {
    window.gameStream.close();
    window.previewMap = (level, crowded, first = 29) => {
      const frame = structuredClone(window.lastFrame);
      frame.s.players.forEach(
        (p, i) => (p.pos = crowded ? first : (first + i) % 96),
      );
      frame.s.lots = sites.map((p, i) =>
        p && level >= 0 ? { level, id: i % 13 } : null,
      );
      if (level === 100)
        frame.s.project.completed = [
          { id: "bridge" },
          { id: "park" },
          { id: "market" },
        ];
      window.gameStream.onmessage({ data: JSON.stringify(frame) });
    };
  }, plots);
  await a.evaluate(() => window.previewMap(-1, false, 0));
  await a.waitForTimeout(1200);
  await tap("Về vị trí");
  await a.screenshot({ path: "output/playwright/cho-ben-tre.png" });
  await tap("Toàn cảnh");
  await a.screenshot({ path: "output/playwright/ben-tre.png" });
  await tap("Về vị trí");
  const hashes = [];
  for (const level of [-1, 0, 1, 100]) {
    await a.evaluate((l) => window.previewMap(l, false), level);
    await a.waitForTimeout(level < 0 ? 1400 : 350);
    await tap("Về vị trí");
    assert.equal(
      await a.locator(".lotOwner").count(),
      level < 0 ? 0 : plots.filter(Boolean).length,
    );
    if (
      level >= 0 &&
      portraits.some((id) => plots.some((p, i) => p && i % 13 === id))
    ) {
      const owner = a
        .locator('.lotOwner image[href*="/api/portraits/"]')
        .first();
      await owner.waitFor();
      assert.match(await owner.getAttribute("href"), /api\/portraits\//);
    }
    hashes.push(
      await a.locator(".world canvas").evaluate(
        (c, [x, y, z]) => {
          const bytes = c
            .getContext("2d")
            .getImageData((x - 8) * z, (y - 20) * z, 16 * z, 20 * z).data;
          return bytes.reduce((h, v) => Math.imul(h ^ v, 16777619), 2166136261);
        },
        [...plots[29], RESOLUTION],
      ),
    );
    await a.screenshot({ path: "output/playwright/bridge-" + level + ".png" });
  }
  assert.equal(new Set(hashes).size, 4);
  const mapWorld = await a.locator(".world").boundingBox();
  const unit = mapWorld.width / WIDTH;
  const [px, py] = plots[28];
  await a.touchscreen.tap(mapWorld.x + px * unit, mapWorld.y + py * unit);
  await a
    .locator(".panel small")
    .filter({ hasText: /Ô 28\b/ })
    .waitFor();
  await tap("Về vị trí");
  await tap("Toàn cảnh");
  await a.screenshot({ path: "output/playwright/full-map.png" });
  await tap("Về vị trí");
  await a.evaluate(() => window.previewMap(100, true));
  const group = a
    .locator(".mapActor text")
    .filter({ hasText: /^\+12$/ })
    .first();
  await group.waitFor();
  await a.waitForTimeout(300);
  const badgeBox = await group.boundingBox();
  await a.touchscreen.tap(
    badgeBox.x + badgeBox.width / 2,
    badgeBox.y + badgeBox.height / 2,
  );
  await a.waitForSelector(".mapCrowd");
  assert.equal(await a.locator(".mapCrowd button").count(), 14);
  await a.screenshot({ path: "output/playwright/members.png" });
  await a.locator(".mapCrowd button").first().click();
  await a.bringToFront();
  await a.emulateMedia({ reducedMotion: "no-preference" });
  for (const [destination, steps] of [
    [31, 2],
    [43, 12],
  ]) {
    const start = await a.evaluate((dest) => {
      window.previewMap(100, false, dest);
      return performance.now();
    }, destination);
    await a.waitForSelector(".mapActor.isMe.isHop");
    await a.waitForSelector(".rollBtn:enabled");
    const elapsed = (await a.evaluate(() => performance.now())) - start;
    console.log(steps, "steps including dice:", Math.round(elapsed), "ms");
    assert(elapsed >= 440 + steps * 350 - 60);
  }
  console.log("PASS");
} finally {
  await browser?.close();
  proc.kill();
}
