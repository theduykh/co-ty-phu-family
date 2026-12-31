import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const key = randomBytes(24).toString("hex"),
  base = "/nam-luyen-family-game",
  url = "http://127.0.0.1:5197" + base;
const server = spawn(process.execPath, ["server.js"], {
  cwd: "deploy/app",
  env: {
    ...process.env,
    NODE_ENV: "test",
    PORT: "5197",
    FAMILY_BASE: base,
    FAMILY_DB: ":memory:",
    DATABASE_URL: "",
    PINS: Array.from({ length: 13 }, () => "123456").join(","),
    ADMIN_KEY: key,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
let b;
try {
  await once(server.stdout, "data");
  const call = (path, obj) =>
    fetch(url + "/api/" + path, {
      headers: { "Content-Type": "application/json" },
      method: "POST",
      body: JSON.stringify(obj),
    });
  assert.equal((await call("admin", { op: "start" })).status, 401);
  assert.equal((await call("login", { id: 0, pin: "123456" })).status, 400);
  b = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  const options = {
    viewport: { width: 360, height: 720 },
    isMobile: true,
    hasTouch: true,
  };
  const p = await b.newPage(options),
    q = await b.newPage(options);
  for (const page of [p, q]) {
    page.setDefaultTimeout(4500);
    page.on("pageerror", (e) => console.error(e));
  }
  p.on("dialog", (dialog) => dialog.accept());
  const btn = (name, page = p) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const click = (name, page) => btn(name, page).click();
  const shot = async (name) => {
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.screenshot({ path: "output/playwright/admin-" + name + ".png" });
  };
  mkdirSync("output/playwright", { recursive: true });
  await p.goto(url + "/admin");
  await p.fill("[name=secret]", key);
  await click("Đăng nhập");
  await btn("Bắt đầu mùa chính").waitFor();
  await shot("home");
  await click("Kinh tế");
  await p.fill("[name=cash]", "2000000");
  await click("Lưu thông số");
  await p.getByRole("status").waitFor();
  await click("Mùa giải");
  await click("Bắt đầu mùa chính");
  await btn("Tạm dừng mùa").waitFor();
  await q.goto(url);
  await click(/Mẹ/, q);
  await q.fill("[name=pin]", "123456");
  await click(/Vào bàn/, q);
  await btn(/Gieo xúc/, q).waitFor();
  await click("Tạm dừng mùa");
  await btn(/Mùa đang tạm dừng/, q).waitFor();
  await click("Tiếp tục mùa");
  await click(/Gieo xúc/, q);
  await click(/Làm mới/);
  await click("Gia đình");
  await p.getByText("1 người trực tuyến").waitFor();
  await shot("members");
  await click(/Mẹ/);
  await p.fill("[name=player]", "Ba");
  await p.fill("[name=pin]", "200000");
  await p.setInputFiles(
    "input[type=file]",
    "output/playwright/admin-home.png",
  );
  await p.waitForSelector(".pic img");
  await click("Lưu thành viên");
  await btn(/Ba/).waitFor();
  await btn(/Ba/, q).waitFor();
  assert.equal((await call("login", { id: 0, pin: "123456" })).status, 401);
  assert.equal((await call("login", { id: 0, pin: "200000" })).status, 200);
  await click("Mùa giải");
  await click("Tạo mùa thử");
  await click("Trở về mùa chính");
  await btn("Tiếp tục mùa").waitFor();
  await click("Kết thúc mùa");
  await p.getByText("Đã kết thúc", { exact: true }).waitFor();
  await click("Đặt lại mùa");
  await btn("Bắt đầu mùa chính").waitFor();
  await click("Bản lưu");
  await p.setViewportSize({ width: 320, height: 568 });
  await click("Tạo bản lưu");
  await p.getByText(/Thủ công/).waitFor();
  await shot("saves");
  await btn("Phục hồi").nth(1).click();
  await click("Mùa giải");
  await p.getByText("Đã kết thúc", { exact: true }).waitFor();
  await click("Thoát");
  await btn("Đăng nhập").waitFor();
  console.log("ADMIN PASS");
} finally {
  await b?.close();
  server.kill();
}
