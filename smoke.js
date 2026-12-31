import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("output/playwright", { recursive: true });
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
    page.setDefaultTimeout(6000);
    page.on("pageerror", (e) => console.error(e));
    page.on("console", (m) => {
      if (m.type() === "error") console.error(m.text());
    });
    await page.goto("http://127.0.0.1:5196" + (process.env.FAMILY_BASE || ""));
    if (!i) await page.screenshot({ path: "output/playwright/lobby.png" });
    await page.getByRole("button", { name: i ? "Xuân Vũ" : "Mẹ" }).click();
    await page.getByPlaceholder("Mã PIN 6 số").fill(pins[i]);
    await page.getByText(/Vào bàn/).click();
    await page.getByText(/Gieo xúc/).waitFor();
  }
  const [a, b] = pages;
  await a.getByText("Xếp hạng").click();
  for (let i = 0; i < 6; ++i) {
    await b.getByText(/Gieo xúc/).click();
    await b.waitForTimeout(1150);
    if (await b.getByText(/Mua ·/).count()) break;
  }
  await b.getByText(/Mua ·/).click();
  await b.getByText(/Xây \+1/).click();
  await b.getByText(/Cấp 1/).waitFor();
  await a.getByText("Bản đồ").click();
  await a.waitForTimeout(650);
  for (const [i, page] of pages.entries()) {
    await page.waitForSelector("canvas[width='2520']");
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
  const nextIdx = (curIdx + 1) % 96;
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
  await b.waitForSelector("canvas[width='2520']");
  assert.equal(await b.locator(".world image").count(), 0);
  await b.getByText(/Gieo xúc/).click();
  await b.getByText(/Gieo xúc/).waitFor();
  console.log("PASS");
} finally {
  await browser?.close();
  proc.kill();
}
