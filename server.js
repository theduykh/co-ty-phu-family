import http from "node:http";
import { randomBytes, randomInt, createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { names, create, advance, act, nextAutoDue } from "./game.js";
import { controls, phase } from "./control.js";
import { viewFor, computePatch, jsonEq } from "./protocol.js";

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
  stateRev = 1,
  queue = Promise.resolve();
if (state && state.players?.length !== names.length) state = null;

// Write-behind persistence: respond to players immediately from RAM, coalesce disk writes
let saveDirty = false,
  saveTimer = null,
  firstDirtyAt = 0;

async function flushSave() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (!saveDirty || !state) {
    saveDirty = false;
    firstDirtyAt = 0;
    return;
  }
  saveDirty = false;
  firstDirtyAt = 0;
  try {
    const writing = save(JSON.stringify(state));
    if (writing?.then) await writing;
  } catch (err) {
    console.error("Lỗi ghi dữ liệu nền:", err);
  }
}

function flushSaveSync() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (!saveDirty || !state) return;
  saveDirty = false;
  firstDirtyAt = 0;
  try {
    save(JSON.stringify(state));
  } catch (err) {
    console.error("Lỗi flush khi thoát:", err);
  }
}

function scheduleSave() {
  if (!state) return;
  const now = Date.now();
  if (!saveDirty) firstDirtyAt = now;
  saveDirty = true;
  if (now - firstDirtyAt >= 900) {
    flushSave();
    return;
  }
  if (!saveTimer) {
    saveTimer = setTimeout(() => {
      saveTimer = null;
      flushSave();
    }, 180);
  }
}

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    flushSaveSync();
    process.exit(0);
  });
}
process.on("beforeExit", flushSaveSync);

const die = () => randomInt(1, 7),
  streams = new Map(), // Legacy SSE fallback: res -> sessionKey
  wsClients = new Map(), // WebSocket clients: socket -> { key, rev, lastView, lastOnline, ackId, alive }
  sessions = new Map(),
  attempts = new Map(),
  next = new Map(),
  disconnectedAt = new Map();
const OFFLINE_AUTO_MS = 5 * 60 * 1000;
const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

function encodeWsFrame(opcode, payloadBuf) {
  const len = payloadBuf.length;
  let hdr;
  if (len < 126) {
    hdr = Buffer.allocUnsafe(2);
    hdr[0] = 0x80 | opcode;
    hdr[1] = len;
  } else if (len < 65536) {
    hdr = Buffer.allocUnsafe(4);
    hdr[0] = 0x80 | opcode;
    hdr[1] = 126;
    hdr.writeUInt16BE(len, 2);
  } else {
    hdr = Buffer.allocUnsafe(10);
    hdr[0] = 0x80 | opcode;
    hdr[1] = 127;
    hdr.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([hdr, payloadBuf]);
}

function sendWsJson(socket, obj) {
  if (socket.destroyed || !socket.writable) return false;
  if (socket.writableLength > 512 * 1024) {
    socket.destroy();
    return false;
  }
  socket.write(encodeWsFrame(0x1, Buffer.from(JSON.stringify(obj), "utf8")));
  return true;
}

function closeWs(socket) {
  if (!socket.destroyed && socket.writable) {
    try {
      socket.write(encodeWsFrame(0x8, Buffer.alloc(0)));
    } catch {}
  }
  socket.end();
}

function isOnline(id) {
  for (const key of streams.values()) {
    if (sessions.get(key)?.id === id) return true;
  }
  for (const c of wsClients.values()) {
    if (sessions.get(c.key)?.id === id) return true;
  }
  return false;
}

function onlineIds() {
  const set = new Set();
  for (const key of streams.values()) {
    const uid = sessions.get(key)?.id;
    if (Number.isInteger(uid)) set.add(uid);
  }
  for (const c of wsClients.values()) {
    const uid = sessions.get(c.key)?.id;
    if (Number.isInteger(uid)) set.add(uid);
  }
  return [...set];
}

function sendSse(res, s, online) {
  if (!s) return;
  const id = sessions.get(streams.get(res))?.id;
  if (id === undefined || res.writableNeedDrain) return res.end();
  res.write(
    "data: " +
      JSON.stringify({
        s: viewFor(s, id),
        online,
        time: Date.now(),
      }) +
      "\n\n",
  );
}

function sendWsState(socket, client, s, online, forceFull = false, ackInfo = null) {
  if (!s) return;
  const id = sessions.get(client.key)?.id;
  if (id === undefined) {
    wsClients.delete(socket);
    closeWs(socket);
    return;
  }
  const nextView = structuredClone(viewFor(s, id));
  const now = Date.now();
  const extra = {};
  if (ackInfo && ackInfo.socket === socket && ackInfo.reqId !== undefined) {
    extra.ackId = ackInfo.reqId;
  }

  if (forceFull || !client.lastView) {
    client.lastView = nextView;
    client.lastOnline = online;
    const rev = (client.rev || 0) + 1;
    client.rev = rev;
    sendWsJson(socket, {
      type: "full",
      rev,
      s: nextView,
      online,
      time: now,
      ...extra,
    });
    return;
  }

  const patch = computePatch(client.lastView, nextView);
  const onlineChanged = !jsonEq(client.lastOnline, online);
  if (!patch && !onlineChanged && !extra.ackId) {
    return;
  }
  const baseRev = client.rev;
  const rev = baseRev + 1;
  client.lastView = nextView;
  client.lastOnline = online;
  client.rev = rev;
  const msg = {
    type: "delta",
    baseRev,
    rev,
    time: now,
    ...extra,
  };
  if (patch) msg.patch = patch;
  if (onlineChanged) msg.online = online;
  sendWsJson(socket, msg);
}

function broadcast(s, forceFull = false, ackInfo = null) {
  if (!s) return;
  const online = onlineIds();
  for (const [res] of streams) sendSse(res, s, online);
  for (const [socket, client] of wsClients) {
    sendWsState(socket, client, s, online, forceFull, ackInfo);
  }
}

function actionCooldownMs(kind) {
  if (kind === "roll") return 400;
  if (
    kind === "invest" ||
    kind === "react_feed" ||
    kind === "claim_quest" ||
    kind === "claim_combo" ||
    kind === "use_item"
  ) {
    return 25;
  }
  return 80;
}

function update(id, action, command, ackInfo = null) {
  const job = queue.then(async () => {
    const now = Date.now();
    if (command) {
      await flushSave();
      const { s, revoke } = admin.change(command, state, die);
      state = s;
      stateRev++;
      if (state) {
        const writing = save(JSON.stringify(state));
        if (writing?.then) await writing;
      }
      for (const [key, v] of sessions)
        if (revoke === true || revoke === v.id) sessions.delete(key);
      if (typeof revoke === "number") attempts.delete(revoke);
      if (revoke === true) next.clear();
      for (const [res, key] of streams) {
        if (!sessions.has(key) || !s) {
          streams.delete(res);
          res.end();
        }
      }
      for (const [socket, client] of wsClients) {
        if (!sessions.has(client.key) || !s) {
          wsClients.delete(socket);
          closeWs(socket);
        }
      }
      if (s) broadcast(s, true);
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
    const s = state
      ? structuredClone(state)
      : create(now, undefined, Math.random);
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
      const wasInitial = !state;
      state = s;
      stateRev++;
      // Broadcast immediately before disk I/O for sub-millisecond responsiveness
      broadcast(s, wasInitial, ackInfo);
      scheduleSave();
    }
  });
  queue = job.catch(() => {});
  return job;
}

setInterval(() => update().catch(console.error), 5000);
setInterval(() => {
  const now = Date.now();
  for (const [key, v] of sessions) if (v.until < now) sessions.delete(key);
  for (const [res, key] of streams)
    if (!sessions.has(key) || res.writableNeedDrain) res.end();
    else res.write(": ping\n\n");
  for (const [socket, client] of wsClients) {
    if (!sessions.has(client.key)) {
      wsClients.delete(socket);
      closeWs(socket);
    } else if (!client.alive) {
      wsClients.delete(socket);
      socket.destroy();
    } else {
      client.alive = false;
      if (!socket.destroyed && socket.writable) {
        socket.write(encodeWsFrame(0x9, Buffer.alloc(0)));
      }
    }
  }
  for (const [k, v] of attempts) if (v.until < now) attempts.delete(k);
}, 20000);

const files = new Map();
for (const file of [
  "index.html",
  ...readdirSync("dist/assets").map((f) => "assets/" + f),
]) {
  files.set("/" + file, readFileSync("dist/" + file));
}
const portraits = new Map();
const previews = new Map();
for (const id of names.keys()) {
  const path = "dist/portraits/" + id + ".jpg";
  if (existsSync(path)) portraits.set("/api/portraits/" + id, readFileSync(path));
  const preview = "dist/previews/" + id + ".jpg";
  if (existsSync(preview)) previews.set("/api/previews/" + id, readFileSync(preview));
}
const hash = (t) => createHash("sha256").update(t).digest("hex");

function getSessionFromCookie(req) {
  const key = hash(
    req.headers.cookie?.match(/(?:^|; *)family=([a-f0-9]+)/)?.[1] || "",
  );
  return { key, session: sessions.get(key) };
}

const server = http.createServer(async (req, res) => {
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
    const { key, session } = getSessionFromCookie(req);
    if (req.method === "GET" && previews.has(path)) {
      res.writeHead(200, {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=600",
      });
      return res.end(previews.get(path));
    }
    if (req.method === "GET" && portraits.has(path)) {
      if (!session || session.until < Date.now()) return reply(401, {});
      res.writeHead(200, {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, max-age=600",
      });
      return res.end(portraits.get(path));
    }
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
        if (state) broadcast(state);
      });
      if (state) broadcast(state);
      else sendSse(res, state, onlineIds());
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
        portraitIds: [...names.keys()].filter(id => portraits.has("/api/portraits/" + id)),
        previewIds: [...names.keys()].filter(id => previews.has("/api/previews/" + id)),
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
      const online = onlineIds();
      if (a.op === "online") return reply(200, { online });
      return reply(200, {
        ...admin.status(state, online),
        previewIds: [...names.keys()].filter(id => previews.has("/api/previews/" + id)),
      });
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
      for (const [sock, c] of wsClients) {
        if (c.key === key) {
          wsClients.delete(sock);
          closeWs(sock);
        }
      }
    } else if (path === "/api/action") {
      if (next.get(id) > Date.now())
        return reply(429, { error: "Chờ một nhịp nhé" });
      next.set(id, Date.now() + actionCooldownMs(a.kind));
      await update(id, a);
    } else if (path !== "/api/me") return reply(404, {});
    reply(200, { id });
  } catch (err) {
    if (err.code) console.error(err);
    reply(400, { error: err.code ? "Lỗi lưu dữ liệu" : err.message });
  }
});

server.on("upgrade", (req, socket, head) => {
  const reject = (statusLine = "400 Bad Request") => {
    try {
      socket.write(`HTTP/1.1 ${statusLine}\r\nConnection: close\r\n\r\n`);
    } catch {}
    socket.destroy();
  };

  try {
    const url = (req.url || "").split("?")[0];
    if (url !== base + "/api/ws") return reject("404 Not Found");
    if (
      req.headers.upgrade?.toLowerCase() !== "websocket" ||
      !req.headers["sec-websocket-key"]
    ) {
      return reject("400 Bad Request");
    }
    if (req.headers["sec-fetch-site"] === "cross-site") {
      return reject("403 Forbidden");
    }
    if (req.headers.origin) {
      let originHost = "";
      try {
        originHost = new URL(req.headers.origin).host;
      } catch {
        return reject("403 Forbidden");
      }
      if (req.headers.host && originHost !== req.headers.host) {
        return reject("403 Forbidden");
      }
    }

    const { key, session } = getSessionFromCookie(req);
    if (!session || session.until < Date.now()) {
      return reject("401 Unauthorized");
    }

    const accept = createHash("sha1")
      .update(req.headers["sec-websocket-key"].trim() + WS_GUID)
      .digest("base64");

    socket.setNoDelay(true);
    socket.setKeepAlive(true, 30000);
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\n" +
        "Upgrade: websocket\r\n" +
        "Connection: Upgrade\r\n" +
        `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );

    const client = {
      key,
      rev: 0,
      lastView: null,
      lastOnline: null,
      alive: true,
    };
    wsClients.set(socket, client);
    disconnectedAt.delete(session.id);

    const cleanup = () => {
      if (!wsClients.delete(socket)) return;
      if (!isOnline(session.id)) disconnectedAt.set(session.id, Date.now());
      if (state) broadcast(state);
    };
    socket.on("close", cleanup);
    socket.on("error", cleanup);

    // Send initial full snapshot to this socket & notify peers of online list change
    if (state) {
      sendWsState(socket, client, state, onlineIds(), true);
      broadcast(state);
    }

    let buf = head && head.length ? Buffer.from(head) : Buffer.alloc(0);
    let fragments = [];
    let fragLen = 0;

    const handleWsMessage = async (rawText) => {
      let msg;
      try {
        msg = JSON.parse(rawText);
      } catch {
        return;
      }
      if (!msg || typeof msg !== "object") return;
      const curSession = sessions.get(key);
      if (!curSession || curSession.until < Date.now()) {
        wsClients.delete(socket);
        closeWs(socket);
        return;
      }
      if (msg.type === "ping") {
        sendWsJson(socket, { type: "pong", t: msg.t, time: Date.now() });
        return;
      }
      if (msg.type === "sync") {
        if (state) sendWsState(socket, client, state, onlineIds(), true);
        return;
      }
      if (msg.type === "act" && msg.action && typeof msg.action === "object") {
        const uid = curSession.id;
        const reqId = msg.reqId;
        const a = msg.action;
        const now = Date.now();
        if (next.get(uid) > now) {
          sendWsJson(socket, {
            type: "err",
            reqId,
            rev: stateRev,
            error: "Chờ một nhịp nhé",
          });
          return;
        }
        next.set(uid, now + actionCooldownMs(a.kind));
        try {
          await update(uid, a, undefined, { socket, reqId });
        } catch (err) {
          if (err.code) console.error(err);
          sendWsJson(socket, {
            type: "err",
            reqId,
            rev: stateRev,
            error: err.code ? "Lỗi lưu dữ liệu" : err.message,
          });
        }
      }
    };

    const parseBuffer = () => {
      while (buf.length >= 2) {
        const b0 = buf[0];
        const b1 = buf[1];
        const fin = (b0 & 0x80) !== 0;
        if ((b0 & 0x70) !== 0) {
          socket.destroy();
          return;
        }
        const opcode = b0 & 0x0f;
        const masked = (b1 & 0x80) !== 0;
        if (!masked) {
          socket.destroy();
          return;
        }
        let len = b1 & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (buf.length < 4) return;
          len = buf.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (buf.length < 10) return;
          const big = buf.readBigUInt64BE(2);
          if (big > 8192n) {
            socket.destroy();
            return;
          }
          len = Number(big);
          offset = 10;
        }
        if (len > 8192 || fragLen + len > 8192) {
          socket.destroy();
          return;
        }
        if (buf.length < offset + 4 + len) return;

        const mask = buf.subarray(offset, offset + 4);
        const src = buf.subarray(offset + 4, offset + 4 + len);
        const data = Buffer.allocUnsafe(len);
        for (let i = 0; i < len; i++) data[i] = src[i] ^ mask[i & 3];
        buf = buf.subarray(offset + 4 + len);
        client.alive = true;

        if (opcode === 0x8) {
          closeWs(socket);
          return;
        }
        if (opcode === 0x9) {
          if (data.length <= 125 && !socket.destroyed && socket.writable) {
            socket.write(encodeWsFrame(0xa, data));
          }
          continue;
        }
        if (opcode === 0xa) {
          continue;
        }
        if (opcode === 0x1 || opcode === 0x0) {
          if (opcode === 0x1 && fin && fragments.length === 0) {
            handleWsMessage(data.toString("utf8"));
          } else {
            fragments.push(data);
            fragLen += len;
            if (fin) {
              const full = Buffer.concat(fragments, fragLen).toString("utf8");
              fragments = [];
              fragLen = 0;
              handleWsMessage(full);
            }
          }
        } else {
          socket.destroy();
          return;
        }
      }
    };

    socket.on("data", (chunk) => {
      buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
      parseBuffer();
    });
    if (buf.length) parseBuffer();
  } catch {
    reject("500 Internal Server Error");
  }
});

server.listen(
  Number(env.PORT || 5180),
  env.HOST || (production ? "0.0.0.0" : "127.0.0.1"),
  () => console.log("Đại Gia Đình · " + (env.PORT || 5180)),
);
