import {
  randomBytes,
  createHmac,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import {
  names,
  create,
  defaults,
  advance,
  total,
  normalizeLook,
} from "./game.js";

export function phase(s, now = Date.now()) {
  return !s
    ? "waiting"
    : s.paused
      ? "paused"
      : now >= s.end
        ? "ended"
        : "running";
}
function check(ok, message = "Thao tác không hợp lệ") {
  if (!ok) throw Error(message);
}
const digest = (v) => createHash("sha256").update(v).digest();
export function controls(db, secret, pins) {
  check(secret.length >= 8, "ADMIN_KEY cần ít nhất 8 ký tự");
  db.exec(`CREATE TABLE IF NOT EXISTS management (id INTEGER PRIMARY KEY,data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS checkpoints (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, label TEXT, data TEXT)`);
  const get = (sql) => db.prepare(sql);
  const pepper =
    get("SELECT data FROM management WHERE id=2").get()?.data ??
    randomBytes(32).toString("hex");
  get("INSERT OR IGNORE INTO management VALUES(2,?)").run(pepper);
  const pinHash = (p) => createHmac("sha256", pepper).update(p).digest("hex");
  let cfg = JSON.parse(
    get("SELECT data FROM management WHERE id=1").get()?.data ?? "null",
  ) ?? {
    profiles: names.map((name) => ({ name })),
    rules: { ...defaults },
    version: 0,
  };
  if (cfg.profiles?.length !== names.length) {
    cfg.profiles = names.map((name) => ({ name }));
    cfg.version = (cfg.version || 0) + 1;
    get("INSERT OR REPLACE INTO management VALUES(1,?)").run(
      JSON.stringify(cfg),
    );
  }
  let token,
    expires = 0,
    failures = 0,
    until = 0;
  const valid = (auth) => Date.now() < expires && auth === "Bearer " + token;
  const match = (id, p, config = cfg) =>
    typeof p === "string" &&
    /^\d{6}$/.test(p) &&
    timingSafeEqual(
      Buffer.from(pinHash(p)),
      Buffer.from(config.profiles[id].pin ?? pinHash(pins[id])),
    );
  function login(key) {
    const now = Date.now();
    if (now >= until) {
      until = now + 60000;
      failures = 0;
    }
    check(failures < 6, "Thử lại sau một phút");
    if (
      typeof key !== "string" ||
      !timingSafeEqual(digest(key), digest(secret))
    ) {
      failures++;
      throw Error("Sai mật khẩu quản trị");
    }
    failures = 0;
    token = randomBytes(32).toString("hex");
    expires = now + 7200000;
    return { token };
  }
  const profiles = () =>
    cfg.profiles.map(({ name, photo, look }, i) => ({
      name,
      photo,
      look: normalizeLook(look, i),
    }));
  function status(s, online) {
    return {
      profiles: profiles(),
      online: [...new Set(online)],
      phase: phase(s),
      now: Date.now(),
      end: s?.end,
      paused: s?.paused,
      trial: !!s?.trial,
      version: cfg.version,
      rules: cfg.rules,
      current: s?.rules ?? defaults,
      players: s?.players.map((p) => ({
        rolls: p.rolls,
        auto: p.auto,
        strategy: p.autoCfg?.strategy ?? "balanced",
        total: total(s, p.id),
      })),
      backups: get(
        "SELECT id,at,label FROM checkpoints ORDER BY id DESC",
      ).all(),
    };
  }
  function change(a, state, die) {
    const now = Date.now(),
      c = structuredClone(cfg);
    let s = structuredClone(state),
      revoke = false;
    check(a.version === cfg.version, "Dữ liệu đã thay đổi. Hãy làm mới trang.");
    if (s) advance(s, now, die);
    const mode = phase(s, now);
    const backup = (label) => {
      get("INSERT INTO checkpoints(at,label,data) VALUES(?,?,?)").run(
        now,
        label + (s?.trial ? " · Thử" : " · Chính"),
        JSON.stringify({
          s,
          main: c.main,
          rules: c.rules,
          mainRules: c.mainRules,
        }),
      );
      get(
        "DELETE FROM checkpoints WHERE id NOT IN (SELECT id FROM checkpoints ORDER BY id DESC LIMIT 30)",
      ).run();
    };
    const freeze = (game, t) => {
      if (phase(game, t) === "running") game.paused = t;
    };
    db.exec("BEGIN IMMEDIATE");
    try {
      switch (a.op) {
        case "profile": {
          const p = c.profiles[a.id];
          check(Number.isInteger(a.id) && p);
          const n = typeof a.name === "string" ? a.name.trim() : "";
          check(
            n.length &&
              n.length <= 20 &&
              !/[\x00-\x1f]/.test(n) &&
              !c.profiles.some(
                (q) => q !== p && q.name.toLowerCase() === n.toLowerCase(),
              ),
            "Tên trống, trùng hoặc dài quá 20 ký tự",
          );
          p.name = n;
          if (a.photo !== undefined) {
            check(
              a.photo === "" ||
                (typeof a.photo === "string" &&
                  a.photo.length < 28000 &&
                  /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(
                    a.photo,
                  )),
              "Ảnh không hợp lệ",
            );
            p.photo = a.photo;
          }
          if (a.look !== undefined) {
            p.look = normalizeLook(a.look, a.id);
          }
          if (a.pin) {
            check(
              typeof a.pin === "string" && /^\d{6}$/.test(a.pin),
              "PIN cần 6 chữ số",
            );
            p.pin = pinHash(a.pin);
            revoke = a.id;
          }
          break;
        }
        case "rules": {
          const limits = {
            cash: [0, 100000000],
            land: [10, 500],
            rent: [0, 100],
            income: [0, 1000000],
            salary: [0, 1000000],
          };
          for (const [k, [min, max]] of Object.entries(limits)) {
            const v = a.rules?.[k];
            check(
              Number.isInteger(v) && v >= min && v <= max,
              "Thông số ngoài giới hạn",
            );
            c.rules[k] = v;
          }
          if (s && mode !== "ended")
            s.rules = { ...c.rules, cash: (s.rules ?? defaults).cash };
          break;
        }
        case "start":
          check(!s, "Hãy đặt lại mùa trước");
          s = create(now, c.rules, Math.random);
          break;
        case "trial":
          check(!s?.trial);
          backup("Trước khi thử");
          freeze(s, now);
          c.main = s;
          c.mainRules = { ...c.rules };
          s = { ...create(now, c.rules, Math.random), trial: true };
          revoke = true;
          break;
        case "return":
          check(s?.trial);
          backup("Trước khi trở về");
          s = c.main;
          c.rules = c.mainRules ?? c.rules;
          delete c.mainRules;
          delete c.main;
          revoke = true;
          break;
        case "pause":
          check(mode === "running");
          freeze(s, now);
          break;
        case "resume": {
          check(mode === "paused");
          const dt = now - s.paused;
          s.start += dt;
          s.end += dt;
          for (const p of s.players) {
            p.paid = p.paid.map((t) => (t ? t + dt : t));
            if (p.lastSeen) p.lastSeen += dt;
            if (p.away?.since) p.away.since += dt;
          }
          delete s.paused;
          break;
        }
        case "end":
          check(mode === "running" || mode === "paused");
          backup("Trước khi kết thúc");
          s.end = s.paused || now;
          s.closed = true;
          delete s.paused;
          break;
        case "reset":
          check(s);
          backup("Trước khi đặt lại");
          s = s.trial ? { ...create(now, c.rules, Math.random), trial: true } : null;
          revoke = true;
          break;
        case "backup":
          backup("Thủ công");
          break;
        case "restore": {
          check(Number.isInteger(a.id));
          const row = get("SELECT at,data FROM checkpoints WHERE id=?").get(
            a.id,
          );
          check(row, "Bản lưu không còn tồn tại");
          backup("Trước khi phục hồi");
          const old = JSON.parse(row.data);
          s = old.s;
          freeze(s, row.at);
          c.main = old.main;
          c.mainRules = old.mainRules;
          c.rules = old.rules;
          revoke = true;
          break;
        }
        default:
          throw Error("Lệnh không hợp lệ");
      }
      for (const game of [s, c.main])
        game?.players.forEach((p, i) => {
          p.name = c.profiles[i].name;
          if (c.profiles[i].look) p.look = normalizeLook(c.profiles[i].look, i);
        });
      c.version++;
      get("INSERT OR REPLACE INTO management VALUES(1,?)").run(
        JSON.stringify(c),
      );
      if (s)
        get("INSERT OR REPLACE INTO family_season VALUES(1,?)").run(
          JSON.stringify(s),
        );
      else db.exec("DELETE FROM family_season WHERE id=1");
      db.exec("COMMIT");
      cfg = c;
      return { s, revoke };
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  return {
    login,
    valid,
    match,
    profiles,
    status,
    change,
    logout() {
      expires = 0;
    },
  };
}
