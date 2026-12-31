import React, { useState, useEffect } from "react";
import { LOOK_OPTIONS, normalizeLook } from "./game.js";
import { ChibiSvg } from "./avatars.jsx";
import "./admin.css";
const tabs = ["Mùa giải", "Gia đình", "Kinh tế", "Bản lưu"];
const symbols = [
  "M4 4h16v16H4z M4 10h16 M9 2v4 M15 2v4 M8 15h3",
  "M12 21v-2a5 5 0 0 0-10 0v2 M11 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4a4 4 0 0 1 0 8 M16 14q6 0 6 7",
  "M4 4v16h17 M9 15v-4 M14 15V6 M19 15V9",
  "M3 7h18v14H3z M2 3h20v4H2z M9 12h6",
];
const phases = {
  waiting: "Chờ mở mùa",
  running: "Đang diễn ra",
  paused: "Tạm dừng",
  ended: "Đã kết thúc",
};
const fmt = (n) => n.toLocaleString("vi-VN");
const date = (t) =>
  new Date(t).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });
async function image(file) {
  if (!file?.type.startsWith("image/") || file.size > 12e6)
    throw Error("Chọn ảnh dưới 12 MB");
  const b = await createImageBitmap(file);
  const c = document.createElement("canvas");
  c.height = c.width = 128;
  const m = Math.min(b.width, b.height);
  c.getContext("2d").drawImage(
    b,
    (b.width - m) / 2,
    (b.height - m) / 2,
    m,
    m,
    0,
    0,
    128,
    128,
  );
  b.close();
  return c.toDataURL("image/jpeg", 0.78);
}
const fields = [
  ["cash", "Tiền khởi đầu (xu)", 0, 100000000],
  ["land", "Giá đất so với giá gốc (%)", 10, 500],
  ["rent", "Tiền thuê cơ bản (% giá đất)", 0, 100],
  ["income", "Thu nhập mỗi giờ (xu)", 0, 1000000],
  ["salary", "Lương qua trạm (xu)", 0, 1000000],
];
export default function Admin() {
  const [token, auth] = useState(""),
    [d, set] = useState(),
    [tab, show] = useState(0),
    [busy, lock] = useState(false),
    [msg, tell] = useState(""),
    [edit, select] = useState(null),
    [photo, pick] = useState(),
    [lookDraft, setLookDraft] = useState(null),
    [time, tick] = useState(Date.now());
  const home = import.meta.env.BASE_URL;
  async function request(data, t = token) {
    const r = await fetch(home + "api/admin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + t,
      },
      body: JSON.stringify(data),
    });
    if (r.status === 401) {
      auth("");
      set(null);
    }
    const j = await r.json();
    if (!r.ok) throw Error(j.error || "Không thực hiện được");
    return j;
  }
  async function run(op, data = {}, question) {
    if (busy || (question && !confirm(question))) return;
    lock(true);
    tell("");
    try {
      let j = await request({ op, version: d?.version, ...data });
      if (op === "logout") {
        set(null);
        auth("");
        show(0);
        select(null);
        return;
      }
      if (op === "login") {
        const key = j.token;
        j = await request({ op: "status" }, key);
        auth(key);
      }
      set({ ...j, offset: j.now - Date.now() });
      tick(Date.now());
      select(null);
      pick(undefined);
      setLookDraft(null);
      if (!["login", "status"].includes(op)) tell("Đã lưu thay đổi");
    } catch (e) {
      tell(e.message);
    } finally {
      lock(false);
    }
  }
  useEffect(() => {
    document.title = "Quản trị · Đại Gia Đình";
    if (!token) return;
    let active = true;
    const poll = setInterval(async () => {
      if (document.hidden) return;
      try {
        const j = await request({ op: "online" });
        if (active) set((old) => old && { ...old, online: j.online });
      } catch (e) {
        if (active) tell(e.message);
      }
    }, 10000);
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => {
      active = false;
      clearInterval(poll);
      clearInterval(t);
    };
  }, [token]);
  const avatar = (p, i) => (
    <span className="av">
      {p.photo ? (
        <img alt="" src={p.photo} />
      ) : (
        <ChibiSvg id={i} look={p.look} mode="avatar" />
      )}
    </span>
  );
  const left = d
    ? Math.max(
        0,
        Math.ceil(((d.end || 0) - (d.paused || time + d.offset)) / 1000),
      )
    : 0;
  const phase = d?.phase === "running" && !left ? "ended" : d?.phase;
  const action = (op, title, question, style = "") => (
    <button className={style} onClick={() => run(op, {}, question)}>
      {title}
    </button>
  );
  const person = d?.profiles[edit];
  return (
    <main className="manage">
      <div className="brand">
        <a href={home}>‹ Bàn chơi</a>
        <strong>Xứ Dừa</strong>
        {d ? (
          <button disabled={busy} onClick={() => run("logout")}>
            Thoát
          </button>
        ) : (
          <span>Quản trị</span>
        )}
      </div>
      <div className="river">
        <small>ĐẠI GIA ĐÌNH　 /　 BẾN TRE</small>
        <h1>{d ? tabs[tab] : "Quản trị game"}</h1>
        <svg
          viewBox="0 0 340 85"
          width="100%"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <circle cx="265" cy="55" r="29" fill="#ffcf70" />
          <path
            fill="#378977"
            d="M0 57Q45 20 94 51T193 51Q220 33 257 58Q309 15 340 36V85H0Z"
          />
          <path fill="#5cbaab" d="M0 57H340V85H0Z" />
          <path
            stroke="#ffe793"
            strokeWidth="2"
            d="M251 61h30m-24 6h35m-48 5h25"
          />
          <path
            fill="#103f39"
            d="M137 62q28 6 56-1l-9 9h-38zM151 62q5-23 24 0zM317 66Q320 40 307 22Q323 34 323 66Z M308 24q-15-17-35 6Q294 22 308 24q-15 0-15 19Q300 28 308 24q9-6 27 6Q337 13 308 24q18-23 23-15Q318 1 308 24q0-21-20-22z"
          />
        </svg>
      </div>
      {msg && (
        <button role="status" className="feedback" onClick={() => tell("")}>
          {msg}　×
        </button>
      )}
      {!d ? (
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            run("login", { key: e.target.secret.value });
          }}
        >
          <h2>Đăng nhập quản trị</h2>
          <p>Dùng mật khẩu riêng của chủ nhà.</p>
          <label>
            Mật khẩu
            <input
              name="secret"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button disabled={busy} className="go">
            Đăng nhập
          </button>
        </form>
      ) : (
        <>
          <fieldset disabled={busy}>
            {tab === 0 && (
              <>
                <section className="card">
                  <div className="pair">
                    <small>{d.trial ? "MÙA THỬ" : "MÙA CHÍNH"} · 72 GIỜ</small>
                    <button onClick={() => run("status")}>↻ Làm mới</button>
                  </div>
                  <h2>{phases[phase]}</h2>
                  {phase === "waiting" ? (
                    <p>
                      Đồng hồ chỉ chạy khi bạn bấm bắt đầu. Mỗi người nhận{" "}
                      {fmt(d.rules.cash)} xu.
                    </p>
                  ) : (
                    <>
                      <div className="digits">
                        {[
                          Math.floor(left / 3600),
                          Math.floor(left / 60) % 60,
                          left % 60,
                        ]
                          .map((n) => String(n).padStart(2, "0"))
                          .join(":")}
                      </div>
                      <progress max="259200" value={259200 - left} />
                      <p>
                        {phase === "paused"
                          ? "Đồng hồ và ủy thác đã dừng."
                          : (phase === "ended"
                              ? "Đã chốt hạng lúc "
                              : "Chốt hạng lúc ") +
                            date(d.end) +
                            " (giờ Việt Nam)"}
                      </p>
                    </>
                  )}
                  {phase === "waiting" &&
                    action(
                      "start",
                      "Bắt đầu mùa chính",
                      "Bắt đầu tính 72 giờ ngay bây giờ?",
                      "go",
                    )}
                  {phase === "running" &&
                    action("pause", "Tạm dừng mùa", null, "go")}
                  {phase === "paused" &&
                    action("resume", "Tiếp tục mùa", null, "go")}
                  {["running", "paused"].includes(phase) &&
                    action(
                      "end",
                      "Kết thúc mùa",
                      "Chốt hạng ngay và dừng mọi lượt chơi?",
                      "danger",
                    )}
                  {phase !== "waiting" &&
                    action(
                      "reset",
                      "Đặt lại mùa",
                      d.trial
                        ? "Lưu và chơi thử lại từ đầu?"
                        : "Lưu ván hiện tại rồi đưa mùa chính về trạng thái chờ? Mọi người sẽ đăng xuất.",
                      "danger",
                    )}
                </section>
                <button className="card pair wide" onClick={() => show(1)}>
                  <span>Đang trực tuyến</span>
                  <b>{d.online.length} / {d.profiles.length}　›</b>
                </button>
                <section className="card">
                  <h2>{d.trial ? "Đang chơi thử" : "Chơi thử"}</h2>
                  <p>
                    Bàn chơi dùng chung cho cả nhà. Mùa chính được giữ riêng và
                    tạm dừng trong lúc thử. Hồ sơ và PIN dùng chung.
                  </p>
                  {d.trial
                    ? action(
                        "return",
                        "Trở về mùa chính",
                        "Lưu mùa thử và đưa mọi người về sảnh chính?",
                        "wide",
                      )
                    : action(
                        "trial",
                        "Tạo mùa thử",
                        "Chuyển cả nhà sang bàn thử mới và đăng xuất người chơi?",
                        "wide",
                      )}
                </section>
              </>
            )}
            {tab === 1 &&
              (!person ? (
                <section className="card">
                  <h2>{d.online.length} người trực tuyến</h2>
                  <p>
                    Cập nhật kết nối mỗi 10 giây. Chọn một người để chỉnh sửa.
                  </p>
                  {d.profiles.map((p, i) => (
                    <button
                      key={i}
                      className="member"
                      onClick={() => {
                        select(i);
                        pick(undefined);
                        setLookDraft(normalizeLook(p.look, i));
                        tell("");
                        window.scrollTo(0, 0);
                      }}
                    >
                      {avatar(p, i)}
                      <span>
                        {p.name}
                        <em>
                          {d.players
                            ? fmt(d.players[i].total) +
                              " xu · " +
                              d.players[i].rolls +
                              " lượt"
                            : "Chưa mở mùa"}
                        </em>
                      </span>
                      <em className={d.online.includes(i) ? "on" : ""}>
                        {d.online.includes(i) ? "● Online" : "Offline"} ›
                      </em>
                    </button>
                  ))}
                </section>
              ) : (
                <form
                  className="card"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = e.target;
                    run(
                      "profile",
                      {
                        id: edit,
                        name: f.player.value,
                        photo,
                        look: lookDraft ?? normalizeLook(person.look, edit),
                        pin: f.pin.value,
                      },
                      f.pin.value
                        ? "Đổi PIN và đăng xuất thành viên này?"
                        : null,
                    );
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      select(null);
                      setLookDraft(null);
                    }}
                  >
                    ‹ Danh sách
                  </button>
                  <div className="pic">
                    {avatar(
                      {
                        photo: photo ?? person.photo,
                        look: lookDraft ?? person.look,
                      },
                      edit,
                    )}
                  </div>
                  <div className="pair">
                    <label className="upload">
                      Chọn ảnh
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files[0];
                          if (!f) return;
                          lock(true);
                          try {
                            pick(await image(f));
                          } catch {
                            tell("Dùng ảnh JPG hoặc PNG dưới 12 MB");
                          } finally {
                            lock(false);
                          }
                        }}
                      />
                    </label>
                    <button type="button" onClick={() => pick("")}>
                      Dùng biểu tượng
                    </button>
                  </div>
                  <label>
                    Tên hiển thị
                    <input
                      name="player"
                      required
                      maxLength={20}
                      defaultValue={person.name}
                    />
                  </label>
                  <div className="adminLookBox">
                    <strong>Tạo hình nhân vật trên bản đồ</strong>
                    {[
                      ["body", "Dáng"],
                      ["hat", "Mũ / Nón"],
                      ["hair", "Kiểu tóc"],
                      ["acc", "Phụ kiện"],
                    ].map(([k, title]) => {
                      const cur = lookDraft ?? normalizeLook(person.look, edit);
                      return (
                        <label key={k} className="adminLookRow">
                          <span>{title}</span>
                          <select
                            value={cur[k]}
                            onChange={(e) =>
                              setLookDraft({ ...cur, [k]: e.target.value })
                            }
                          >
                            {LOOK_OPTIONS[k].map(([val, lbl]) => (
                              <option key={val} value={val}>
                                {lbl}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })}
                  </div>
                  <label>
                    PIN mới
                    <input
                      type="password"
                      autoComplete="new-password"
                      name="pin"
                      maxLength={6}
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      placeholder="Để trống để giữ PIN cũ"
                    />
                  </label>
                  <button className="go">Lưu thành viên</button>
                </form>
              ))}
            {tab === 2 && (
              <form
                className="card"
                onSubmit={(e) => {
                  e.preventDefault();
                  const rules = Object.fromEntries(
                    [...new FormData(e.target)].map(([k, v]) => [k, Number(v)]),
                  );
                  run(
                    "rules",
                    { rules },
                    "Lưu thông số? Giá đất và tiền thuê mới ảnh hưởng cả lô đã mua trong mùa đang mở.",
                  );
                }}
              >
                <h2>Thông số kinh tế</h2>
                <p>
                  Tiền khởi đầu chỉ áp dụng cho mùa mới. Các mục khác áp dụng
                  ngay trên bàn hiện tại nếu chưa kết thúc và làm mặc định cho
                  mùa sau.
                </p>
                {fields.map(([key, title, min, max]) => (
                  <label key={key}>
                    {title}
                    <input
                      type="number"
                      name={key}
                      required
                      inputMode="numeric"
                      min={min}
                      max={max}
                      defaultValue={d.rules[key]}
                    />
                    <em>
                      {fmt(min)} – {fmt(max)}
                      {d.players ? " · Mùa này " + fmt(d.current[key]) : ""}
                    </em>
                  </label>
                ))}
                <button className="go">Lưu thông số</button>
              </form>
            )}
            {tab === 3 && (
              <section className="card">
                <h2>Sao lưu và phục hồi</h2>
                <p>
                  Giữ 30 bản gần nhất của bàn chơi và kinh tế. Phục hồi giữ tên,
                  ảnh và PIN hiện tại, đăng xuất người chơi và tạm dừng ván đang
                  chạy. Hệ thống tự lưu trước khi thay thế.
                </p>
                {action("backup", "Tạo bản lưu", null, "go")}
                {!d.backups.length && <p>Chưa có bản lưu trong game.</p>}
                {d.backups.map((b) => (
                  <div className="pair save" key={b.id}>
                    <span>
                      #{b.id} · {date(b.at)}
                      <em>{b.label}</em>
                    </span>
                    <button
                      onClick={() =>
                        run(
                          "restore",
                          { id: b.id },
                          "Phục hồi bản #" +
                            b.id +
                            " ngày " +
                            date(b.at) +
                            "? Ván hiện tại sẽ được lưu trước.",
                        )
                      }
                    >
                      Phục hồi
                    </button>
                  </div>
                ))}
              </section>
            )}
          </fieldset>
          <div className="dock">
            {tabs.map((t, i) => (
              <button
                key={t}
                aria-current={tab === i ? "page" : undefined}
                disabled={busy}
                onClick={() => {
                  show(i);
                  select(null);
                  tell("");
                  window.scrollTo(0, 0);
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d={symbols[i]} />
                </svg>
                {t}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
