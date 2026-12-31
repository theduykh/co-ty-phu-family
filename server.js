import http from "node:http";
import { randomBytes, randomInt, createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { names, create, advance, act, nextAutoDue } from "./game.js";
import { controls, phase } from "./control.js";
const env = process.env,
  production = env.NODE_ENV === "production";
const pins =
  env.PINS?.split(",") ??
  (existsSync("local-pins.txt")
    ? readFileSync("local-pins.txt", "utf8")
        .trim()
        .split(/\r?\n/)
        .map((line) => line.split(" ").at(-1))
    : names.map(() => String(randomInt(100000, 1000000))));
if (pins.length !== names.length || pins.some((p) => !/^\d{6}$/.test(p)))
  throw Error("Cần " + names.length + " PIN, mỗi PIN 6 số");
const base = env.FAMILY_BASE || "";
if (base && !/^\/[a-z0-9-]+$/.test(base))
  throw Error("FAMILY_BASE không hợp lệ");
if (
  production &&
  (!env.PINS || !(env.DATABASE_URL || env.FAMILY_DB?.startsWith("/")))
)
  throw Error("Thiếu PINS hoặc đường dẫn cơ sở dữ liệu");
if (!env.PINS && !existsSync("local-pins.txt"))
  writeFileSync(
    "local-pins.txt",
    names.map((n, i) => n + " " + pins[i]).join("\n"),
    { mode: 0o600 },
  );
const schema =
  "CREATE TABLE IF NOT EXISTS family_season(id integer PRIMARY KEY, data text NOT NULL)";
const select = "SELECT data FROM family_season WHERE id=1";
const upsert =
  "INSERT INTO family_season VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET data=excluded.data";
let raw, save, admin;
if (env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const db = new pg.Client({ connectionString: env.DATABASE_URL });
  await db.connect();
  if (
    (await db.query("SHOW server_encoding")).rows[0].server_encoding !== "UTF8"
  )
    throw Error("Cần PostgreSQL UTF8 để lưu tên và nhật ký tiếng Việt");
  if (
    !(await db.query("SELECT pg_try_advisory_lock(873401) AS locked")).rows[0]
      .locked
  )
    throw Error("Đã có server đang chạy");
  await db.query(schema);
  raw = (await db.query(select)).rows[0]?.data;
  save = (data) => db.query(upsert, [data]);
} else {
  const db = new DatabaseSync(env.FAMILY_DB || "family.sqlite");
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;");
  db.exec(schema);
  if (env.ADMIN_KEY) admin = controls(db, env.ADMIN_KEY, pins);
  raw = db.prepare(select).get()?.data;
  const stmt = db.prepare(upsert.replace("$1", "?"));
  save = (data) => stmt.run(data);
}
let state = raw ? JSON.parse(raw) : null,
  queue = Promise.resolve();
if (state && state.players?.length !== names.length) state = null;
const die = () => randomInt(1, 7),
  streams = new Map(),
  sessions = new Map(),
  attempts = new Map(),
  next = new Map(),
  disconnectedAt = new Map();
const OFFLINE_AUTO_MS = 5 * 60 * 1000;
function isOnline(id) {
  for (const key of streams.values()) {
    if (sessions.get(key)?.id === id) return true;
  }
  return false;
}
function onlineIds() {
  const set = new Set();
  for (const key of streams.values()) {
    const uid = sessions.get(key)?.id;
    if (Number.isInteger(uid)) set.add(uid);
  }
  return [...set];
}
function send(res, s) {
  if (!s) return;
  const id = sessions.get(streams.get(res))?.id;
  if (id === undefined || res.writableNeedDrain) return res.end();
  const players = s.players.map((p) =>
    p.id === id
      ? p
      : {
          id: p.id,
          name: p.name,
          look: p.look,
          cash: p.cash,
          pos: p.pos,
          rolls: p.rolls,
          auto: p.auto,
          dice: p.dice,
          stats: p.stats,
          buffs: p.buffs,
        },
  );
  res.write(
    "data: " +
      JSON.stringify({
        s: { ...s, players },
        online: onlineIds(),
        time: Date.now(),
      }) +
      "\n\n",
  );
}
function update(id, action, command) {
  const job = queue.then(async () => {
    const now = Date.now();
    if (command) {
      const { s, revoke } = admin.change(command, state, die);
      state = s;
      for (const [key, v] of sessions)
        if (revoke === true || revoke === v.id) sessions.delete(key);
      if (typeof revoke === "number") attempts.delete(revoke);
      if (revoke === true) next.clear();
      for (const [res, key] of streams) {
        if (!sessions.has(key) || !s) {
          streams.delete(res);
          res.end();
        } else send(res, s);
      }
      return;
    }
    if (!state && id === undefined) return;
    if (!state && admin) throw Error("Đang chờ quản trị viên mở mùa");
    if (!action && (state?.paused || state?.closed)) return;
    const offlineToEnable =
      !action && state && !state.paused && !state.closed
        ? state.players
            .filter(
              (p) =>
                !p.auto &&
                !isOnline(p.id) &&
                disconnectedAt.has(p.id) &&
                now - disconnectedAt.get(p.id) >= OFFLINE_AUTO_MS,
            )
            .map((p) => p.id)
        : [];
    if (
      state &&
      !action &&
      !offlineToEnable.length &&
      now < nextAutoDue(state)
    )
      return;
    const s = state ? structuredClone(state) : create(now, undefined, Math.random);
    const prevTick = state?.tick,
      prevSlot = state?.slot;
    for (const pid of offlineToEnable) s.players[pid].auto = true;
    advance(s, now, die);
    if (action) act(s, id, action, now, die);
    if (
      !state ||
      action ||
      offlineToEnable.length > 0 ||
      prevTick !== s.tick ||
      prevSlot !== s.slot
    ) {
      const writing = save(JSON.stringify(s));
      if (writing?.then) await writing;
      state = s;
      for (const [res] of streams) send(res, s);
    }
  });
  queue = job.catch(() => {});
  return job;
}
setInterval(() => update().catch(console.error), 5000);
setInterval(() => {
  for (const [key, v] of sessions)
    if (v.until < Date.now()) sessions.delete(key);
  for (const [res, key] of streams)
    if (!sessions.has(key) || res.writableNeedDrain) res.end();
    else res.write(": ping\n\n");
  for (const [k, v] of attempts) if (v.until < Date.now()) attempts.delete(k);
}, 20000);
const files = new Map();
for (const file of [
  "index.html",
  ...readdirSync("dist/assets").map((f) => "assets/" + f),
]) {
  files.set("/" + file, readFileSync("dist/" + file));
}
const hash = (t) => createHash("sha256").update(t).digest("hex");
http
  .createServer(async (req, res) => {
    const reply = (code, data) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    const url = req.url.split("?")[0];
    if (url !== base && !url.startsWith(base + "/")) return reply(404, {});
    const path = url.slice(base.length) || "/";
    if (!path.startsWith("/api/")) {
      const file = ["/", "/admin", "/admin/"].includes(path)
        ? "/index.html"
        : path;
      if (file === "/index.html") {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader(
          "Content-Security-Policy",
          "frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
        );
      }
      if (!files.has(file)) return reply(404, {});
      res.setHeader(
        "Content-Type",
        file.endsWith(".css")
          ? "text/css"
          : file.endsWith(".js")
            ? "text/javascript"
            : "text/html; charset=utf-8",
      );
      return res.end(files.get(file));
    }
    try {
      const key = hash(
        req.headers.cookie?.match(/(?:^|; *)family=([a-f0-9]+)/)?.[1] || "",
      );
      const session = sessions.get(key);
      if (req.method === "GET" && path === "/api/events") {
        if (!session || session.until < Date.now()) return reply(401, {});
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "private, no-store",
          "X-Accel-Buffering": "no",
        });
        streams.set(res, key);
        disconnectedAt.delete(session.id);
        res.on("close", () => {
          streams.delete(res);
          if (!isOnline(session.id)) disconnectedAt.set(session.id, Date.now());
          if (state) for (const [r] of streams) send(r, state);
        });
        if (state) {
          for (const [r] of streams) send(r, state);
        } else {
          send(res, state);
        }
        return;
      }
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json" ||
        req.headers["sec-fetch-site"] === "cross-site"
      )
        return reply(403, {});
      const auth = req.headers.authorization;
      const limit = path === "/api/admin" && admin?.valid(auth) ? 32000 : 1024;
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > limit) return reply(413, {});
      }
      const a = JSON.parse(body);
      if (!a || typeof a !== "object") return reply(400, {});
      if (path === "/api/lobby")
        return reply(200, {
          profiles: admin?.profiles(),
          phase: admin ? phase(state) : "open",
          trial: !!state?.trial,
        });
      if (path === "/api/admin") {
        if (!admin)
          return reply(404, { error: "Chưa cấu hình quản trị SQLite" });
        if (a.op === "login") return reply(200, admin.login(a.key));
        if (!admin.valid(auth))
          return reply(401, { error: "Đăng nhập lại để quản trị" });
        if (a.op === "logout") {
          admin.logout();
          return reply(200, {});
        }
        if (a.op !== "status" && a.op !== "online")
          await update(undefined, undefined, a);
        const online = [...streams.values()]
          .map((k) => sessions.get(k)?.id)
          .filter(Number.isInteger);
        if (a.op === "online")
          return reply(200, { online: [...new Set(online)] });
        return reply(200, admin.status(state, online));
      }
      if (path === "/api/login") {
        const id = a.id;
        if (!Number.isInteger(id) || !names[id]) return reply(400, {});
        const limit = attempts.get(id) ?? {
          count: 0,
          until: Date.now() + 60000,
        };
        attempts.set(id, limit);
        if (++limit.count > 6)
          return reply(429, { error: "Thử lại sau một phút" });
        if (admin ? !admin.match(id, a.pin) : pins[id] !== a.pin)
          return reply(401, { error: "Sai mã PIN" });
        attempts.delete(id);
        disconnectedAt.delete(id);
        await update(id);
        if (state && !state.paused && !state.closed && state.players[id]?.auto) {
          await update(id, { kind: "auto", on: false }).catch(() => {});
        }
        const token = randomBytes(32).toString("hex");
        sessions.set(hash(token), { id, until: Date.now() + 7 * 86400000 });
        res.setHeader(
          "Set-Cookie",
          "family=" +
            token +
            "; HttpOnly; SameSite=Strict; Path=" +
            (base || "/") +
            "; Max-Age=604800" +
            (production ? "; Secure" : ""),
        );
        return reply(200, { id });
      }
      if (path === "/api/me" && (!session || session.until < Date.now()))
        return reply(200, { id: null });
      if (!session || session.until < Date.now())
        return reply(401, { error: "Vui lòng đăng nhập lại" });
      const { id } = session;
      if (path === "/api/logout") {
        sessions.delete(key);
        for (const [r, k] of streams) if (k === key) r.end();
      } else if (path === "/api/action") {
        if (next.get(id) > Date.now())
          return reply(429, { error: "Chờ một nhịp nhé" });
        next.set(id, Date.now() + (a.kind === "roll" ? 850 : 150));
        await update(id, a);
      } else if (path !== "/api/me") return reply(404, {});
      reply(200, { id });
    } catch (err) {
      if (err.code) console.error(err);
      reply(400, { error: err.code ? "Lỗi lưu dữ liệu" : err.message });
    }
  })
  .listen(
    Number(env.PORT || 5180),
    env.HOST || (production ? "0.0.0.0" : "127.0.0.1"),
    () => console.log("Đại Gia Đình · " + (env.PORT || 5180)),
  );
