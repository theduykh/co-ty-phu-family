import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  memo,
} from "react";
import { createRoot } from "react-dom/client";
import {
  names as initial,
  defaults,
  priceOf,
  colors,
  total,
  tiles,
  rent,
  cost,
  value,
  bankSellPrice,
  strategies,
  defaultAutoCfg,
  summarizeReport,
  hasAwayActivity,
  dayKey,
  hourKey,
  makeDaily,
  makeFlash,
  H,
  MAX_STAMINA,
  staminaRate,
  ITEM_DEFS,
  nextAutoDue,
  FEED_REACTIONS,
  computeTitles,
  PROJECT_TEMPLATES,
  act,
} from "./game.js";
import { applyPatch } from "./protocol.js";
import Admin from "./Admin.jsx";
import Board, { DICE_MS, travel } from "./Board.jsx";
import { Avatar, LookModal, memberPhoto } from "./avatars.jsx";
import { loadCharacters, looksSignature } from "./terrain.js";
import {
  isSoundOn,
  toggleSound,
  playDice,
  playStep,
  playCoin,
  playBuild,
  playCard,
  playItem,
  playCelebrate,
  playRent,
  playError,
  playLand,
  playReaction,
  playQuest,
  playTick,
} from "./sound.js";
import {
  RollingStat,
  DieFace,
  DiceToast,
  RollingDice,
  CardPopup,
  RewardPopup,
  ActivityFeedStack,
  ReactionNoticeToast,
  FloatingDeltas,
  ConfettiBurst,
} from "./fx.jsx";
import "./style.css";
const money = (n) => n.toLocaleString("vi-VN");
const signed = (n) => (n > 0 ? "+" : "") + money(n);
const formatCountdown = (ms) => {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
};
const formatItemIcons = (itemsObj) => {
  if (!itemsObj || typeof itemsObj !== "object") return "";
  return Object.entries(itemsObj)
    .filter(([k, qty]) => ITEM_DEFS[k] && qty > 0)
    .map(([k, qty]) => (qty > 1 ? qty + " " : "") + ITEM_DEFS[k].icon)
    .join(" ");
};
const formatItemText = (itemsObj) => {
  if (!itemsObj || typeof itemsObj !== "object") return "";
  return Object.entries(itemsObj)
    .filter(([k, qty]) => ITEM_DEFS[k] && qty > 0)
    .map(([k, qty]) => `+${qty} ${ITEM_DEFS[k].icon}`)
    .join(" ");
};
const formatAway = (ms) => {
  const mins = Math.max(1, Math.floor(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? h + " giờ " + (m ? m + " phút" : "") : m + " phút";
};
const icons = [
  "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16",
  "M2 11l10-8 10 8M5 10v11h5v-7h4v7h5V10",
  "M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5m-4 2v6m-5 1h10",
  "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 12l2 2 4-4",
  "M12 3v3M5 7h14q2 0 2 3v7q0 3-2 3H5q-2 0-2-3v-7q0-3 2-3zM8 11v2m8-2v2m-6 3h4",
];
function vnAutoMood() {
  const hr = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      hour12: false,
    }).format(new Date()),
  );
  if (hr >= 6 && hr < 17) return "day";
  if (hr >= 17 && hr < 19) return "dusk";
  return "night";
}
function defaultLiteFx() {
  try {
    const saved = localStorage.getItem("family_lite_fx");
    if (saved === "1") return true;
    if (saved === "0") return false;
  } catch {}
  return (
    typeof matchMedia === "function" &&
    matchMedia("(pointer: coarse), (max-width: 768px)").matches
  );
}
const SeasonTimer = memo(function SeasonTimer({
  live,
  paused,
  end,
  trial,
  offset,
  onExpire,
}) {
  const [tickNow, setTickNow] = useState(Date.now);
  useEffect(() => {
    if (!live || paused) return;
    const t = setInterval(() => {
      if (!document.hidden) setTickNow(Date.now());
    }, 1000);
    return () => clearInterval(t);
  }, [live, paused]);
  const left = Math.max(
    0,
    Math.ceil((end - (paused || tickNow + offset)) / 1000),
  );
  const expired = left === 0;
  useEffect(() => {
    if (expired) onExpire?.();
  }, [expired, onExpire]);
  return (
    <small className="timer">
      {!live
        ? "Đang nối…"
        : paused
          ? "TẠM DỪNG"
          : left
            ? (trial ? "THỬ " : "CÒN ") +
              [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
                .map((x) => ("0" + x).slice(-2))
                .join(":")
            : "CHỐT HẠNG"}
    </small>
  );
});
const FlashTimerPill = memo(function FlashTimerPill({ nextReset, offset }) {
  const [tickNow, setTickNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) setTickNow(Date.now());
    }, 1000);
    return () => clearInterval(t);
  }, []);
  const leftMs = Math.max(0, nextReset - (tickNow + offset));
  return <span className="flashTimerPill">⏱ {formatCountdown(leftMs)}</span>;
});
const AutoWaitText = memo(function AutoWaitText({ due, offset }) {
  const [tickNow, setTickNow] = useState(Date.now);
  useEffect(() => {
    if (!Number.isFinite(due)) return;
    const t = setInterval(() => {
      if (!document.hidden) setTickNow(Date.now());
    }, 1000);
    return () => clearInterval(t);
  }, [due]);
  const waitSec = Number.isFinite(due)
    ? Math.max(0, Math.ceil((due - (tickNow + offset)) / 1000))
    : null;
  const waitText =
    waitSec === null
      ? "—"
      : String(Math.floor(waitSec / 60)).padStart(2, "0") +
        ":" +
        String(waitSec % 60).padStart(2, "0");
  return <b>{waitSec === 0 ? "Đang xử lý…" : waitText}</b>;
});
function HudStatIcon({ kind }) {
  if (kind === "cash")
    return (
      <svg className="hudIco" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <circle cx="10" cy="10" r="8.2" fill="#ffd43b" stroke="#b57c00" strokeWidth="1.4" />
        <circle cx="10" cy="10" r="5.6" fill="none" stroke="#fff3bf" strokeWidth="1" />
        <text x="10" y="13.2" textAnchor="middle" fontSize="8.8" fontWeight="900" fill="#7a4b00">
          ₫
        </text>
      </svg>
    );
  if (kind === "net")
    return (
      <svg className="hudIco" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <path d="M5.5 3.5h9l3.5 5L10 17 2 8.5z" fill="#63e6be" stroke="#087f5b" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M2 8.5h16M7 3.5l3 13.5 3-13.5" fill="none" stroke="#e6fcf5" strokeWidth="1" strokeLinejoin="round" />
      </svg>
    );
  if (kind === "rank")
    return (
      <svg className="hudIco" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
        <path d="M6 3h8v4.5a4 4 0 0 1-8 0z" fill="#ffc078" stroke="#c2410c" strokeWidth="1.2" />
        <path d="M6 4.5H3.5v1.3a2.5 2.5 0 0 0 2.5 2.5M14 4.5h2.5v1.3a2.5 2.5 0 0 1-2.5 2.5M10 11.5v3.5M6.8 16.5h6.4" fill="none" stroke="#ffe8cc" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg className="hudIco" viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
      <path d="M11.3 2.2 4.5 11h5l-.8 6.8 6.8-8.8h-5z" fill="#8ce99a" stroke="#1b7a3d" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}
function renderNoticeParts(text) {
  if (!text) return null;
  const segments = text.split(" · ");
  return segments.map((seg, idx) => {
    const tokens = seg.split(/([+\-−]\d[\d.]*)/g);
    const cls = idx === 0 && segments.length > 1 ? "nPlace" : "nDesc";
    return (
      <React.Fragment key={idx}>
        {idx > 0 && <span className="nSep"> · </span>}
        <span className={cls}>
          {tokens.map((tok, k) =>
            /^[+\-−]\d/.test(tok) ? (
              <b key={k} className={tok[0] === "+" ? "nPos" : "nNeg"}>
                {tok}
              </b>
            ) : (
              tok
            ),
          )}
        </span>
      </React.Fragment>
    );
  });
}
async function api(path, data = {}) {
  const r = await fetch(import.meta.env.BASE_URL + "api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const j = await r.json();
  if (!r.ok) throw Error(j.error || "Mất kết nối");
  return path === "lobby" ? j : j.id;
}
function projectOptimistic(baseState, uid, pending, serverNow) {
  if (!baseState || !pending.length) return baseState;
  const det = pending.filter((it) => it.action.kind !== "roll");
  if (!det.length) return baseState;
  const draft = structuredClone(baseState);
  const savedSeq = draft.seq;
  for (const it of det) {
    try {
      const prevFeed = draft.feed;
      act(draft, uid, it.action, serverNow);
      if (it.action.kind !== "react_feed") {
        draft.feed = prevFeed;
        draft.seq = savedSeq;
      }
    } catch {
      // Ignore if superseded by newer authoritative state
    }
  }
  return draft;
}

function App() {
  const [lobby, setLobby] = useState({});
  const [busts, setBusts] = useState(null);
  const names = lobby.profiles?.map((p) => p.name) ?? initial;
  const lobbyLooks = lobby.profiles?.map((p) => p.look);
  const lobbyLookSig = looksSignature(lobbyLooks);
  useEffect(() => {
    let active = true;
    loadCharacters(lobbyLooks).then((c) => {
      if (active && c?.bust) setBusts(c.bust);
    });
    return () => {
      active = false;
    };
  }, [lobbyLookSig]);
  const face = (i, lookOverride) => (
    <Avatar
      id={i}
      photo={memberPhoto(i, lobby.profiles?.[i], lobby.previewIds, true)}
      look={lookOverride ?? lobby.profiles?.[i]?.look}
      bust={busts?.[i]}
    />
  );
  useEffect(() => {
    const refresh = () =>
      api("lobby")
        .then(setLobby)
        .catch(() => {});
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  const [id, login] = useState(null),
    [choice, select] = useState(null),
    [error, warn] = useState(""),
    [s, sync] = useState(),
    [online, setOnline] = useState([]),
    [live, status] = useState(false),
    [offset, clock] = useState(0);
  const confirmedRef = useRef(null);
  const revRef = useRef(0);
  const onlineRef = useRef([]);
  const offsetRef = useRef(0);
  const wsRef = useRef(null);
  const pendingRef = useRef([]);
  const reqSeqRef = useRef(0);

  const projectAndSync = useCallback((uid) => {
    const baseState = confirmedRef.current;
    if (!baseState) return;
    if (typeof window !== "undefined" && window.gameStream) {
      window.lastFrame = {
        s: baseState,
        online: onlineRef.current,
        time: Date.now() + offsetRef.current,
      };
    }
    const projected = projectOptimistic(
      baseState,
      uid,
      pendingRef.current,
      Date.now() + offsetRef.current,
    );
    sync(projected);
  }, []);

  useEffect(() => {
    api("me")
      .then(login)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (id === null) return;
    let disposed = false;
    let retryTimer = null;
    let retryCount = 0;
    let fallbackEs = null;

    const clearPending = (err) => {
      const items = pendingRef.current.splice(0);
      for (const it of items) {
        clearTimeout(it.timer);
        if (err) it.reject(err);
      }
    };

    const verifySession = () => {
      api("me")
        .then((active) => {
          if (!disposed && active !== id) location.reload();
        })
        .catch((e) => {
          if (!disposed && e.message.includes("đăng nhập")) location.reload();
        });
    };

    const startSseFallback = () => {
      if (disposed || fallbackEs) return;
      const es = new EventSource(import.meta.env.BASE_URL + "api/events");
      fallbackEs = es;
      es.onmessage = (e) => {
        const j = JSON.parse(e.data);
        confirmedRef.current = j.s;
        if (Array.isArray(j.online)) {
          onlineRef.current = j.online;
          setOnline(j.online);
        }
        if (typeof j.time === "number") {
          offsetRef.current = j.time - Date.now();
          clock(offsetRef.current);
        }
        status(true);
        projectAndSync(id);
      };
      es.onerror = () => {
        status(false);
        verifySession();
      };
    };

    const connectWs = () => {
      if (disposed) return;
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      const proto = location.protocol === "https:" ? "wss://" : "ws://";
      const ws = new WebSocket(
        proto + location.host + import.meta.env.BASE_URL + "api/ws",
      );
      wsRef.current = ws;

      ws.onopen = () => {
        retryCount = 0;
        if (fallbackEs) {
          fallbackEs.close();
          fallbackEs = null;
        }
      };

      ws.onmessage = (e) => {
        let j;
        try {
          j = JSON.parse(e.data);
        } catch {
          return;
        }
        if (!j || typeof j !== "object") return;

        if (j.type === "pong") {
          if (typeof j.time === "number") {
            offsetRef.current = j.time - Date.now();
            clock(offsetRef.current);
          }
          return;
        }

        if (j.type === "err") {
          const idx = pendingRef.current.findIndex(
            (it) => it.reqId === j.reqId,
          );
          if (idx >= 0) {
            const [failed] = pendingRef.current.splice(idx, 1);
            clearTimeout(failed.timer);
            projectAndSync(id);
            failed.reject(new Error(j.error || "Thao tác không hợp lệ"));
          }
          return;
        }

        const acked = [];
        if (j.ackId !== undefined) {
          const remain = [];
          for (const it of pendingRef.current) {
            if (it.reqId <= j.ackId) {
              clearTimeout(it.timer);
              acked.push(it);
            } else {
              remain.push(it);
            }
          }
          pendingRef.current = remain;
        }

        if (j.type === "full" || (!j.type && j.s)) {
          confirmedRef.current = j.s;
          revRef.current = j.rev ?? revRef.current + 1;
          if (Array.isArray(j.online)) {
            onlineRef.current = j.online;
            setOnline(j.online);
          }
          if (typeof j.time === "number") {
            offsetRef.current = j.time - Date.now();
            clock(offsetRef.current);
          }
          status(true);
          projectAndSync(id);
        } else if (j.type === "delta") {
          if (!confirmedRef.current || j.baseRev !== revRef.current) {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "sync" }));
            }
            for (const it of acked) it.resolve();
            return;
          }
          if (j.patch) {
            confirmedRef.current = applyPatch(confirmedRef.current, j.patch);
          }
          revRef.current = j.rev;
          if (Array.isArray(j.online)) {
            onlineRef.current = j.online;
            setOnline(j.online);
          }
          if (typeof j.time === "number") {
            offsetRef.current = j.time - Date.now();
            clock(offsetRef.current);
          }
          status(true);
          projectAndSync(id);
        }

        for (const it of acked) it.resolve();
      };

      ws.onclose = (ev) => {
        if (wsRef.current === ws) wsRef.current = null;
        if (disposed || ws._testClosed || ev?.code === 4000) return;
        status(false);
        clearPending(new Error("Đang kết nối lại…"));
        projectAndSync(id);
        verifySession();
        retryCount++;
        if (retryCount >= 4 && !fallbackEs) {
          startSseFallback();
        }
        const delay = Math.min(2500, 180 * Math.pow(1.8, retryCount - 1));
        retryTimer = setTimeout(connectWs, delay);
      };

      ws.onerror = () => {
        // Handled cleanly in onclose
      };
    };

    connectWs();

    const onWake = () => {
      if (document.hidden || disposed) return;
      const cur = wsRef.current;
      if (cur && cur._testClosed) return;
      if (!cur || cur.readyState > WebSocket.OPEN) {
        retryCount = 0;
        connectWs();
      } else if (cur.readyState === WebSocket.OPEN) {
        cur.send(JSON.stringify({ type: "ping", t: Date.now() }));
      }
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", onWake);

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("online", onWake);
      if (retryTimer) clearTimeout(retryTimer);
      clearPending();
      if (fallbackEs) fallbackEs.close();
      if (wsRef.current) wsRef.current.close();
      wsRef.current = null;
    };
  }, [id, projectAndSync]);

  const sendAction = useCallback(
    (a) => {
      const isRoll = a.kind === "roll";
      const curBase = confirmedRef.current;
      if (!isRoll && curBase) {
        // Local validation & 0ms optimistic projection
        const nowEst = Date.now() + offsetRef.current;
        const preview = projectOptimistic(
          curBase,
          id,
          pendingRef.current,
          nowEst,
        );
        const checkClone = structuredClone(preview);
        act(checkClone, id, a, nowEst);
      }

      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        return new Promise((resolve, reject) => {
          const reqId = ++reqSeqRef.current;
          const timer = setTimeout(() => {
            const idx = pendingRef.current.findIndex(
              (it) => it.reqId === reqId,
            );
            if (idx >= 0) {
              pendingRef.current.splice(idx, 1);
              projectAndSync(id);
              reject(new Error("Kết nối chậm, hãy thử lại"));
            }
          }, 6000);
          pendingRef.current.push({ reqId, action: a, resolve, reject, timer });
          if (!isRoll) {
            projectAndSync(id);
          }
          ws.send(JSON.stringify({ type: "act", reqId, action: a }));
        });
      }

      return api("action", a);
    },
    [id, projectAndSync],
  );

  if (id !== null)
    return s ? (
      <Play
        {...{
          id,
          s,
          online,
          live,
          offset,
          busts,
          setBusts,
          profiles: lobby.profiles,
          portraitIds: lobby.portraitIds,
          sendAction,
        }}
      />
    ) : (
      <main>Đang vào Bến Tre…</main>
    );
  return (
    <main className="lobby">
      <div className="hero">
        <small>
          BẾN TRE　✦　
          {lobby.trial
            ? "MÙA THỬ"
            : lobby.phase === "waiting"
              ? "CHỜ MỞ MÙA"
              : "XỨ DỪA"}
        </small>
        <h1>Đại Gia Đình</h1>
        <svg viewBox="0 0 400 115" width="100%" aria-hidden="true">
          <circle cx="252" cy="52" r="43" fill="#ffdc70" />
          <path
            fill="#77bc78"
            d="M0 57Q54 14 141 50Q200 18 244 53Q355 14 400 38V110H0"
          />
          <path
            fill="#138065"
            d="M0 43Q70 29 125 66Q182 41 235 70Q320 36 400 48V110H0"
          />
          <path fill="#48bdb3" d="M0 69H400V115H0" />
          <path
            stroke="#ffe9a2"
            strokeWidth="3"
            strokeLinecap="round"
            d="M215 74h57m-43 8h64m-70 7h38m-26 8h38"
          />
          <path fill="#743b28" d="M106 82q46 10 99 -2l-17 15h-64z" />
          <path fill="#ff9954" d="M127 84q0-30 25-24h22q14 3 14 24" />
          <path fill="#563823" d="M130 84q2-36 21 0" />
          {[45, 83, 362].map((x, i) => (
            <g
              key={x}
              transform={
                "translate(" +
                x +
                " " +
                (i === 1 ? 37 : 20) +
                ") scale(" +
                (i === 1 ? 0.65 : 1) +
                ")"
              }
            >
              <path
                d="M0 2Q16 42 3 80"
                stroke="#935939"
                fill="none"
                strokeWidth="7"
              />
              {[0, 55, 140, 180, 225, 315].map((a) => (
                <path
                  key={a}
                  transform={"rotate(" + a + ")"}
                  fill="#075b4b"
                  d="M0 0Q24-22 48 5Q27-3 0 5"
                />
              ))}
            </g>
          ))}
        </svg>
      </div>
      <article>
        <h2>
          {choice === null ? (
            "Ai đang chơi đây?"
          ) : (
            <>
              {face(choice)} Chào {names[choice]}!
            </>
          )}
        </h2>
        {choice === null ? (
          <>
            <p>Chọn nhân vật của bạn để vào Xứ Dừa.</p>
            <div className="grid">
              {names.map((n, i) => (
                <button key={n} onClick={() => select(i)}>
                  <span style={{ background: colors[i] + "20" }}>
                    {face(i)}
                  </span>
                  {n}
                </button>
              ))}
            </div>
          </>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                login(
                  await api("login", { id: choice, pin: e.target.pin.value }),
                );
              } catch (e) {
                warn(e.message);
              }
            }}
          >
            <input
              autoFocus
              type="password"
              name="pin"
              placeholder="Mã PIN 6 số"
              inputMode="numeric"
              pattern="[0-9]{6}"
              required
              maxLength={6}
            />
            <p>{error}</p>
            <button className="primary">Vào bàn chơi →</button>
            <button
              type="button"
              onClick={() => {
                select(null);
                warn("");
              }}
            >
              Đổi nhân vật
            </button>
          </form>
        )}
        <footer>72 giờ　·　{names.length} thành viên　·　96 ô</footer>
      </article>
    </main>
  );
}
const formatTime = (ts) =>
  new Date(ts).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
const feedIcon = (item) =>
  item.kind === "gift"
    ? "🎁 "
    : item.kind === "market"
      ? "🏪 "
      : item.kind === "project"
        ? "🏗️ "
        : item.kind === "invest"
          ? "🏠 "
          : item.kind === "quest"
            ? "✨ "
            : item.kind === "item"
              ? "🎒 "
              : item.auto
                ? "🤖 "
                : "🎲 ";
function GiftModal({ target, face, maxCash, onClose, onSend }) {
  const [amount, setAmount] = useState(20000);
  const [noteText, setNoteText] = useState("");
  return (
    <div className="reportBackdrop" role="dialog" aria-modal="true">
      <div className="reportCard">
        <h2>
          Tặng quà cho {face(target.id)} {target.name}
        </h2>
        <p className="reportLead">
          Số dư của bạn: <b>{money(maxCash)} xu</b>
        </p>
        <div className="quickAmts">
          {[10000, 20000, 50000, 100000].map((v) => (
            <button
              key={v}
              type="button"
              className={amount === v ? "chipBtn active" : "chipBtn"}
              onClick={() => setAmount(v)}
            >
              {money(v)}
            </button>
          ))}
        </div>
        <label className="cfgNum">
          Số xu (1.000–500.000)
          <input
            type="number"
            min="1000"
            max="500000"
            step="1000"
            value={amount}
            onChange={(e) =>
              setAmount(Math.max(0, parseInt(e.target.value || "0", 10)))
            }
          />
        </label>
        <input
          className="modalText"
          type="text"
          maxLength={60}
          placeholder="Lời nhắn ngắn (không bắt buộc)"
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
        />
        <div className="modalActions">
          <button type="button" className="reportOpenBtn" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="primary"
            disabled={amount < 1000 || amount > 500000 || amount > maxCash}
            onClick={() => onSend(amount, noteText)}
          >
            Gửi {money(amount)} xu
          </button>
        </div>
      </div>
    </div>
  );
}
function ListLotModal({ lotIdx, lot, listing, s, onClose, onConfirm, onSellBank }) {
  const sysVal = value(lotIdx, lot.level, s);
  const bankVal = bankSellPrice(lotIdx, lot.level, s);
  const minAsk = Math.round(sysVal * 0.5);
  const maxAsk = Math.round(sysVal * 3);
  const [mode, setMode] = useState(listing ? "bank" : "market");
  const [price, setPrice] = useState(sysVal);
  const [noteText, setNoteText] = useState("");
  return (
    <div className="reportBackdrop" role="dialog" aria-modal="true">
      <div className="reportCard">
        <h2>Bán {tiles[lotIdx].place}</h2>
        <p className="reportLead">
          Cấp {lot.level} · Giá trị lô đất <b>{money(sysVal)} xu</b>
        </p>
        <div className="subTabs sellTabs">
          <button
            type="button"
            className={mode === "market" ? "active" : ""}
            disabled={!!listing}
            onClick={() => setMode("market")}
          >
            Rao bán chợ
          </button>
          <button
            type="button"
            className={mode === "bank" ? "active" : ""}
            onClick={() => setMode("bank")}
          >
            Bán ngân hàng (70%)
          </button>
        </div>
        {mode === "market" ? (
          <>
            <label className="cfgNum">
              Giá bán ({money(minAsk)}–{money(maxAsk)})
              <input
                type="number"
                min={minAsk}
                max={maxAsk}
                step="1000"
                value={price}
                onChange={(e) =>
                  setPrice(Math.max(0, parseInt(e.target.value || "0", 10)))
                }
              />
            </label>
            <input
              className="modalText"
              type="text"
              maxLength={60}
              placeholder="Ghi chú cho người mua (tùy chọn)"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
            />
            <div className="modalActions">
              <button type="button" className="reportOpenBtn" onClick={onClose}>
                Hủy
              </button>
              <button
                type="button"
                className="primary"
                disabled={price < minAsk || price > maxAsk}
                onClick={() => onConfirm(price, noteText)}
              >
                Đăng bán
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="bankSellBox">
              <div className="bankSellRow">
                <span>Tổng giá trị lô đất</span>
                <b>{money(sysVal)} xu</b>
              </div>
              <div className="bankSellRow">
                <span>Tỷ lệ thu mua</span>
                <b>70%</b>
              </div>
              <div className="bankSellRow total">
                <span>Thực nhận ngay</span>
                <b>+{money(bankVal)} xu</b>
              </div>
            </div>
            <p className="bankSellHint">
              Giao dịch thực hiện ngay lập tức, lô đất sẽ trả về cho ngân hàng.
              {listing ? " Tin rao bán trên chợ sẽ được tự động hủy." : ""}
            </p>
            <div className="modalActions">
              <button type="button" className="reportOpenBtn" onClick={onClose}>
                Hủy
              </button>
              <button
                type="button"
                className="primary bankSellBtn"
                onClick={onSellBank}
              >
                Bán ngay · +{money(bankVal)}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
function ReportCard({ avatar, report, onClose, ackLabel = "Đã hiểu" }) {
  if (!report) return null;
  const rows = [
    ["Thời gian vắng", formatAway(report.awayMs)],
    ["Lượt / bước", report.rolls + " lượt · " + report.steps + " bước"],
    ["Mua đất / xây nhà", report.buys + " lô · " + report.builds + " cấp"],
    ["Lương qua trạm", signed(report.salary) + " xu"],
    ["Thu nhập nền", signed(report.income) + " xu"],
    ["Thưởng cơ hội", signed(report.bonus) + " xu"],
    ["Thu tiền thuê", signed(report.rentIn) + " xu"],
    ["Trả tiền thuê", signed(-report.rentOut) + " xu"],
    ["Phạt sự cố", signed(-report.penalty) + " xu"],
    ["Chi đầu tư", signed(-report.invested) + " xu"],
    ["Chênh tiền mặt", signed(report.cashDelta) + " xu"],
    ["Tài sản đất tăng", signed(report.assetDelta) + " xu"],
    ["Hạng", "#" + report.rankFrom + " → #" + report.rankTo],
  ];
  return (
    <div className="reportBackdrop" role="dialog" aria-modal="true">
      <div className="reportCard">
        <h2>{avatar} Báo cáo khi quay lại</h2>
        <p className="reportLead">
          Tổng tài sản thay đổi <b>{signed(report.netDelta)} xu</b>
        </p>
        <div className="reportGrid">
          {rows.map(([label, val]) => (
            <div className="reportRow" key={label}>
              <span>{label}</span>
              <b>{val}</b>
            </div>
          ))}
        </div>
        <button className="primary" onClick={onClose}>
          {ackLabel}
        </button>
      </div>
    </div>
  );
}
function Play({
  s,
  id,
  online = [],
  live,
  offset,
  busts,
  setBusts,
  profiles,
  portraitIds,
  sendAction,
}) {
  const p = s.players[id],
    [tab, show] = useState(0),
    [selected, pick] = useState(null),
    [err, warn] = useState(""),
    [busy, lock] = useState(false),
    [now, time] = useState(Date.now()),
    [step, walk] = useState(p.pos),
    [walking, setWalking] = useState(false),
    [showReport, setShowReport] = useState(false),
    [checkedReturn, setCheckedReturn] = useState(false),
    [cfgDraft, setCfgDraft] = useState(() => p.autoCfg ?? defaultAutoCfg()),
    [landSub, setLandSub] = useState("mine"),
    [rankSub, setRankSub] = useState("rank"),
    [giftTarget, setGiftTarget] = useState(null),
    [sellIdx, setSellIdx] = useState(null),
    [projAmt, setProjAmt] = useState(50000),
    [showLook, setShowLook] = useState(false),
    [inspectedId, setInspectedId] = useState(null),
    [soundOn, setSoundOn] = useState(isSoundOn),
    [rollingNow, setRollingNow] = useState(false),
    [diceToast, setDiceToast] = useState(false),
    [cardToast, setCardToast] = useState(null),
    [rewardToast, setRewardToast] = useState(null),
    [reactionNotice, setReactionNotice] = useState(null),
    [pendingRoll, setPendingRoll] = useState(false),
    [shownCash, setShownCash] = useState(p.cash),
    [shownNet, setShownNet] = useState(() => total(s, id)),
    [shownLog, setShownLog] = useState(p.log[0] || ""),
    [floats, setFloats] = useState([]),
    [celebrate, setCelebrate] = useState(null),
    [questPop, setQuestPop] = useState({}),
    [moodPref, setMoodPref] = useState("auto"),
    [liteFx, setLiteFx] = useState(defaultLiteFx);
  const toggleLiteFx = () => {
    setLiteFx((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("family_lite_fx", next ? "1" : "0");
      } catch {}
      return next;
    });
  };
  const activeMood = moodPref === "auto" ? vnAutoMood() : moodPref;
  const cycleMood = () => {
    const order = ["auto", "day", "dusk", "night"];
    setMoodPref(order[(order.indexOf(moodPref) + 1) % order.length]);
  };
  const moodIcon =
    activeMood === "night" ? "🌙" : activeMood === "dusk" ? "🌅" : "☀️";
  const moodLabel =
    moodPref === "auto"
      ? "Tự động"
      : moodPref === "night"
        ? "Đêm"
        : moodPref === "dusk"
          ? "Chiều"
          : "Ngày";
  const prevCashRef = useRef(p.cash);
  const prevRollsRef = useRef(p.rolls);
  const lastCardAtRef = useRef(p.lastCard?.at ?? 0);
  const completedQuestsRef = useRef(null);
  const pendingRollRef = useRef(false);
  const pendingCardRef = useRef(null);
  const pendingFeedMetaRef = useRef(null);
  const latestRef = useRef({ s, p, id });
  latestRef.current = { s, p, id };
  const cardTimerRef = useRef(null);
  const rewardTimerRef = useRef(null);
  const reactionTimerRef = useRef(null);
  const prevMyReactionsRef = useRef(null);

  const addFloat = (text, tone = "up") => {
    const fid = Date.now() + "-" + Math.random();
    setFloats((prev) => [...prev.slice(-4), { id: fid, text, tone }]);
    setTimeout(() => {
      setFloats((prev) => prev.filter((x) => x.id !== fid));
    }, 1750);
  };

  const showReward = (notice, ms) => {
    if (rewardTimerRef.current) clearTimeout(rewardTimerRef.current);
    const tier = notice.tier === 3 ? 3 : 2;
    const ttl = ms ?? (tier === 3 ? 5000 : 3200);
    setRewardToast({ ...notice, tier, key: Date.now() + "-" + Math.random() });
    rewardTimerRef.current = setTimeout(() => {
      setRewardToast(null);
      rewardTimerRef.current = null;
    }, ttl);
  };

  const showCard = (card, ms = 3400) => {
    if (cardTimerRef.current) clearTimeout(cardTimerRef.current);
    setCardToast(card);
    cardTimerRef.current = setTimeout(() => {
      setCardToast((cur) => (cur?.at === card.at ? null : cur));
      cardTimerRef.current = null;
    }, ms);
  };

  useEffect(() => {
    return () => {
      if (cardTimerRef.current) clearTimeout(cardTimerRef.current);
      if (rewardTimerRef.current) clearTimeout(rewardTimerRef.current);
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    };
  }, []);

  // Notify online player when someone else reacts to their activity
  useEffect(() => {
    const currentKeys = new Set();
    const newlyReceived = [];
    for (const item of s.feed || []) {
      if (item.id !== id || !item.reactions) continue;
      for (const [emoji, users] of Object.entries(item.reactions)) {
        if (!Array.isArray(users)) continue;
        for (const fromId of users) {
          if (fromId === id) continue;
          const key = `${item.fid}:${emoji}:${fromId}`;
          currentKeys.add(key);
          if (
            prevMyReactionsRef.current &&
            !prevMyReactionsRef.current.has(key)
          ) {
            newlyReceived.push({
              key,
              emoji,
              fromId,
              fromName: s.players[fromId]?.name || "Người nhà",
            });
          }
        }
      }
    }
    prevMyReactionsRef.current = currentKeys;
    if (newlyReceived.length > 0) {
      const latest = newlyReceived[0];
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
      playReaction();
      setReactionNotice(latest);
      reactionTimerRef.current = setTimeout(() => {
        setReactionNotice((cur) => (cur?.key === latest.key ? null : cur));
        reactionTimerRef.current = null;
      }, 3600);
    }
  }, [s.feed, id]);

  const triggerCelebrate = (banner) => {
    const key = Date.now() + "-" + Math.random();
    setCelebrate({ key, banner });
    setTimeout(() => {
      setCelebrate((cur) => (cur?.key === key ? null : cur));
    }, 2600);
  };

  const flushLanding = () => {
    const { s: curS, p: curP, id: curId } = latestRef.current;
    const wasPendingRoll = pendingRollRef.current;
    pendingRollRef.current = false;
    setPendingRoll(false);

    const diff = curP.cash - prevCashRef.current;
    prevCashRef.current = curP.cash;
    setShownCash(curP.cash);
    setShownNet(total(curS, curId));
    setShownLog(curP.log[0] || "");

    const card = pendingCardRef.current;
    pendingCardRef.current = null;
    const latestRollEntry = (curS.feed || []).find(
      (it) =>
        it.id === curId &&
        it.kind === "roll" &&
        it.meta?.to === curP.pos,
    );
    const meta = pendingFeedMetaRef.current || latestRollEntry?.meta || null;
    pendingFeedMetaRef.current = null;

    if (!wasPendingRoll && !card && diff === 0 && !(meta?.rent > 0)) return;

    const place = tiles[curP.pos]?.place || "";
    if (card) {
      playCard(card.kind);
      showCard(card);
      if (meta?.salary > 0) {
        addFloat("💰 +" + money(meta.salary) + " xu lương", "up");
      }
      return;
    }

    if (meta?.shielded) {
      playItem();
      showReward({
        tier: 2,
        tone: "info",
        badge: "🛡️ MIỄN TIỀN THUÊ",
        amountText: "0 xu",
        title: place,
        detail: "Khiên bảo vệ đã chặn tiền thuê!",
      });
      return;
    }

    if (wasPendingRoll && meta?.rent > 0) {
      const ownerName =
        Number.isInteger(meta.ownerId) && curS.players[meta.ownerId]
          ? curS.players[meta.ownerId].name
          : "chủ đất";
      playRent();
      addFloat(
        diff !== 0 ? signed(diff) + " xu" : "−" + money(meta.rent) + " xu",
        diff > 0 ? "up" : "down",
      );
      showReward({
        tier: 2,
        tone: "neg",
        badge: "💸 TRẢ TIỀN THUÊ",
        amountText: "−" + money(meta.rent) + " xu",
        memberId: meta.ownerId,
        title: "Trả cho " + ownerName,
        detail:
          meta.salary > 0
            ? `${place} · Đã nhận lương +${money(meta.salary)} xu`
            : place,
      });
      return;
    }

    if (diff !== 0) {
      playCoin(diff > 0);
      addFloat(signed(diff) + " xu", diff > 0 ? "up" : "down");
      if (wasPendingRoll) {
        const absDiff = Math.abs(diff);
        // Tier 1 (< 15k and not rent/card): float pill only!
        if (absDiff < 15000) return;

        const tier = absDiff >= 100000 ? 3 : 2;
        if (tier === 3 && diff > 0) playCelebrate();
        let badge =
          tier === 3
            ? diff > 0
              ? "🏆 THƯỞNG LỚN"
              : "🚨 PHẠT LỚN"
            : diff > 0
              ? "🎉 NHẬN THƯỞNG"
              : "⚠️ BỊ PHẠT / CHI";
        let title = place;
        let detail = "";
        if (meta?.salary > 0 && diff > 0) {
          badge = "💰 LƯƠNG QUA TRẠM";
          title = place;
          detail = "Hoàn thành lượt di chuyển";
        }
        showReward({
          tier,
          tone: diff > 0 ? "pos" : "neg",
          badge,
          amountText: signed(diff) + " xu",
          title,
          detail,
        });
      }
    }
  };

  useEffect(() => {
    if (p.rolls > prevRollsRef.current) {
      prevRollsRef.current = p.rolls;
      pendingRollRef.current = true;
      setPendingRoll(true);
      setDiceToast(true);
      const t = setTimeout(() => setDiceToast(false), DICE_MS + 1500);
      return () => clearTimeout(t);
    }
  }, [p.rolls]);

  useEffect(() => {
    if (pendingRollRef.current) return;
    setShownNet(total(s, id));
  }, [s, id]);

  useEffect(() => {
    if (pendingRollRef.current) return;
    setShownLog(p.log[0] || "");
  }, [p.log[0]]);

  useEffect(() => {
    if (pendingRollRef.current) return;
    const diff = p.cash - prevCashRef.current;
    if (diff !== 0) {
      prevCashRef.current = p.cash;
      setShownCash(p.cash);
      setShownNet(total(s, id));
      addFloat(signed(diff) + " xu", diff > 0 ? "up" : "down");
      playCoin(diff > 0);
    }
  }, [p.cash]);


  useEffect(() => {
    const at = p.lastCard?.at ?? 0;
    if (at && at > lastCardAtRef.current) {
      lastCardAtRef.current = at;
      if (pendingRollRef.current) {
        pendingCardRef.current = p.lastCard;
      } else {
        showCard(p.lastCard);
        playCard(p.lastCard.kind);
      }
    }
  }, [p.lastCard?.at]);

  const handleMapFx = (item) => {
    const m = item.meta || {};
    if (item.kind === "roll" && item.id === id) {
      pendingFeedMetaRef.current = m;
      return;
    }
    if (item.kind === "project" && m.done) {
      playCelebrate();
      showReward({
        tier: 3,
        tone: "pos",
        badge: "🎆 HOÀN THÀNH DỰ ÁN CHUNG",
        amountText: m.rewardCash ? "+" + money(m.rewardCash) + " xu" : "THÀNH CÔNG!",
        title: m.projectName || "Dự án gia đình",
        detail: "Cả nhà cùng nhận phần thưởng!",
      });
      return;
    }
    if (item.kind === "gift" && (item.id === id || m.toId === id)) {
      playCelebrate();
      if (m.toId === id && m.amount > 0) {
        if (m.amount >= 15000) {
          showReward({
            tier: m.amount >= 100000 ? 3 : 2,
            tone: "pos",
            badge: m.amount >= 100000 ? "🏆 QUÀ LỚN GIA ĐÌNH" : "💝 NHẬN QUÀ GIA ĐÌNH",
            amountText: "+" + money(m.amount) + " xu",
            memberId: item.id,
            title: "Từ " + item.name,
            detail: m.note || "",
          });
        } else {
          addFloat(<>{face(item.id)} 💝 +{money(m.amount)} xu từ {item.name}</>, "up");
        }
      } else {
        triggerCelebrate("🎁 Đã gửi quà yêu thương!");
      }
      return;
    }
    if (item.kind === "market" && m.sub === "bank" && item.id === id) {
      playCelebrate();
      const price = m.price || 0;
      showReward({
        tier: price >= 100000 ? 3 : 2,
        tone: "pos",
        badge: "🏦 BÁN CHO NGÂN HÀNG",
        amountText: "+" + money(price) + " xu",
        title: tiles[m.lotIdx]?.place || "Lô đất gia đình",
        detail: "Giao dịch thành công ngay lập tức (70% giá trị)",
      });
      return;
    }
    if (item.kind === "market" && m.sub === "buy" && (item.id === id || m.peerId === id)) {
      playCelebrate();
      const price = m.price || 0;
      if (m.peerId === id && price >= 100000) {
        showReward({
          tier: 3,
          tone: "pos",
          badge: "🏆 BÁN ĐẤT THÀNH CÔNG",
          amountText: "+" + money(price) + " xu",
          title: tiles[m.lotIdx]?.place || "Lô đất gia đình",
          memberId: item.id,
          detail: "Giao dịch với " + item.name,
        });
      } else {
        triggerCelebrate("🤝 Giao dịch đất thành công!");
      }
      return;
    }
    if (item.id !== id) return;
    if (item.kind === "invest") {
      const milestone =
        m.level === 10 || m.level === 25 || m.level === 50 || m.level === 75 || m.level === 100;
      playBuild(milestone || m.bought);
      if (m.level === 50 || m.level === 75 || m.level === 100) {
        showReward({
          tier: 3,
          tone: "pos",
          badge: "🏗️ CỘT MỐC CÔNG TRÌNH",
          amountText: "Cấp " + m.level,
          title: tiles[m.lotIdx]?.place || "Lô đất của bạn",
          detail: "Chúc mừng công trình nâng cấp vượt bậc!",
        });
      } else if (m.bought) {
        triggerCelebrate("🏡 Sở hữu lô đất mới!");
      } else if (m.level === 10 || m.level === 25) {
        triggerCelebrate("🎉 Công trình mốc +" + m.level + "!");
      }
    } else if (item.kind === "quest") {
      playCelebrate();
      const itemText = formatItemText(m.items);
      const reward = m.reward || 0;
      if (reward >= 100000) {
        showReward({
          tier: 3,
          tone: "pos",
          badge: m.cid ? "🏆 FULL COMBO NHIỆM VỤ" : "🏆 THƯỞNG NHIỆM VỤ LỚN",
          amountText: "+" + money(reward) + " xu",
          title: itemText || "Chúc mừng hoàn thành!",
          detail: "Đã cộng vào ví của bạn",
        });
      } else if (reward >= 15000) {
        showReward({
          tier: 2,
          tone: "pos",
          badge: m.cid ? "🎉 THƯỞNG COMBO" : "✨ THƯỞNG NHIỆM VỤ",
          amountText: "+" + money(reward) + " xu",
          title: itemText || "Hoàn thành nhiệm vụ!",
          detail: "",
        });
      } else {
        addFloat(
          "✨ +" + money(reward) + " xu" + (itemText ? " " + itemText : ""),
          "up",
        );
      }
    } else if (item.kind === "item") {
      playItem();
      addFloat((m.icon || "🎒") + " Đã kích hoạt!", "up");
    }
  };
  const handleMapFxRef = useRef(handleMapFx);
  handleMapFxRef.current = handleMapFx;
  const stableHandleMapFx = useCallback(
    (item) => handleMapFxRef.current(item),
    [],
  );

  const face = (pid) => s.players[pid] && (
    <Avatar
      id={pid}
      photo={memberPhoto(pid, profiles?.[pid], portraitIds)}
      look={s.players[pid]?.look ?? profiles?.[pid]?.look}
      bust={busts?.[pid]}
    />
  );
  useEffect(() => {
    if (p.autoCfg) setCfgDraft(p.autoCfg);
  }, [p.autoCfg?.strategy]);
  useEffect(() => {
    const syncClock = () => {
      if (!document.hidden) time(Date.now());
    };
    const t = setInterval(syncClock, 30000);
    document.addEventListener("visibilitychange", syncClock);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", syncClock);
    };
  }, []);
  const handleSeasonExpire = useCallback(() => time(Date.now()), []);
  useEffect(() => {
    if (checkedReturn || !p.away) return;
    setCheckedReturn(true);
    const serverNow = Date.now() + offset;
    if (serverNow - p.away.since >= 5 * 60 * 1000 && hasAwayActivity(p.away)) {
      setShowReport(true);
    }
  }, [p.away, offset, checkedReturn]);
  useEffect(() => {
    return travel(step, p.pos, (next, index) => {
      if (index !== undefined) {
        setWalking(true);
        playStep(index);
      }
      walk(next);
    }, () => {
      setWalking(false);
      playLand();
      flushLanding();
    });
  }, [p.rolls, p.pos]);
  const i = selected ?? step,
    t = tiles[i],
    d = s.lots[i],
    left = Math.max(0, Math.ceil((s.end - (s.paused || now + offset)) / 1000)),
    needCash = p.cash <= 0,
    disabled = !!s.paused || !left || !live || busy || walking || step !== p.pos;
  async function run(a) {
    warn("");
    const isRoll = a.kind === "roll";
    if (isRoll) {
      lock(true);
      setRollingNow(true);
      playDice();
      pick(null);
    }
    try {
      await (sendAction ? sendAction(a) : api("action", a));
    } catch (e) {
      playError();
      warn(e.message);
    } finally {
      if (isRoll) {
        setTimeout(() => setRollingNow(false), DICE_MS);
        lock(false);
      }
    }
  }
  useEffect(() => {
    if (s.paused || !live || left <= 0 || left > 10) return;
    playTick(left <= 3);
  }, [left]);
  const runRef = useRef(null);
  runRef.current = run;
  const handleReactFeed = useCallback(
    (fid, emoji) => runRef.current({ kind: "react_feed", fid, emoji }),
    [],
  );

  const { totals, ranksByPlayer, ranked } = useMemo(() => {
    const tots = s.players.map((_, idx) => total(s, idx));
    const sorted = [...s.players].sort((a, b) => tots[b.id] - tots[a.id]);
    const ranks = new Array(s.players.length);
    for (let idx = 0; idx < sorted.length; idx++) {
      const pl = sorted[idx];
      ranks[pl.id] =
        idx > 0 && tots[sorted[idx - 1].id] === tots[pl.id]
          ? ranks[sorted[idx - 1].id]
          : idx + 1;
    }
    return { totals: tots, ranksByPlayer: ranks, ranked: sorted };
  }, [s]);

  const titles = useMemo(() => computeTitles(s), [s]);
  const topIconSig = titles
    .map((tInfo) => `${tInfo.id}:${tInfo.winnerId ?? ""}`)
    .join("|");
  const topIconByPlayer = useMemo(() => {
    const map = {};
    for (const tInfo of titles) {
      if (tInfo.winnerId !== null && !map[tInfo.winnerId]) {
        map[tInfo.winnerId] = tInfo.icon;
      }
    }
    return map;
  }, [topIconSig]);

  const market = Array.isArray(s.market) ? s.market : [];
  const listing = market.find((m) => m.lotIdx === i);
  const project = s.project || {
    ...PROJECT_TEMPLATES[0],
    current: 0,
    contributions: {},
    completed: [],
  };
  const serverNow = now + offset;
  const activeDaily =
    p.daily &&
    p.daily.day === dayKey(serverNow) &&
    Array.isArray(p.daily.quests) &&
    p.daily.quests.length === 10 &&
    p.daily.quests.every((q) => q && typeof q.event === "string") &&
    Array.isArray(p.daily.combos) &&
    p.daily.combos.length === 2
      ? p.daily
      : makeDaily(serverNow);
  const activeFlash =
    p.flash &&
    p.flash.hour === hourKey(serverNow) &&
    Array.isArray(p.flash.quests) &&
    p.flash.quests.length === 4 &&
    p.flash.quests.every((q) => q && typeof q.event === "string") &&
    Array.isArray(p.flash.combos) &&
    p.flash.combos.length === 1
      ? p.flash
      : makeFlash(serverNow, id);
  const flashNextReset = (activeFlash.hour + 1) * H - 7 * H;
  const flashDoneCount = activeFlash.quests.filter(
    (q) => q.progress >= q.target,
  ).length;
  const dailyDoneCount = activeDaily.quests.filter(
    (q) => q.progress >= q.target,
  ).length;
  const easyDaily = activeDaily.quests.filter((q) => q.tier !== "hard");
  const hardDaily = activeDaily.quests.filter((q) => q.tier === "hard");
  const claimableCount =
    activeFlash.quests.filter((q) => q.progress >= q.target && !q.claimed).length +
    activeFlash.combos.filter((c) => flashDoneCount >= c.target && !c.claimed).length +
    activeDaily.quests.filter((q) => q.progress >= q.target && !q.claimed).length +
    activeDaily.combos.filter((c) => dailyDoneCount >= c.target && !c.claimed).length;

  useEffect(() => {
    const doneKeys = new Set();
    const newlyDone = [];
    for (const q of activeFlash.quests) {
      if (q.progress >= q.target) {
        const k = `f:${activeFlash.hour}:${q.id}`;
        doneKeys.add(k);
        if (completedQuestsRef.current && !completedQuestsRef.current.has(k) && !q.claimed) {
          newlyDone.push(q.title);
        }
      }
    }
    for (const q of activeDaily.quests) {
      if (q.progress >= q.target) {
        const k = `d:${activeDaily.day}:${q.id}`;
        doneKeys.add(k);
        if (completedQuestsRef.current && !completedQuestsRef.current.has(k) && !q.claimed) {
          newlyDone.push(q.title);
        }
      }
    }
    if (newlyDone.length > 0) {
      playQuest();
      for (const title of newlyDone.slice(0, 2)) {
        addFloat("🎉 Hoàn thành: " + title, "up");
      }
    }
    completedQuestsRef.current = doneKeys;
  }, [activeFlash, activeDaily]);

  const claimWithFx = (scope, payload, key) => {
    setQuestPop((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setQuestPop((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 650);
    run({ ...payload, scope });
  };
  const currentAutoCfg = p.autoCfg ?? defaultAutoCfg();
  const stamina = typeof p.stamina === "number" ? p.stamina : MAX_STAMINA;
  const effPct = Math.round(staminaRate(stamina) * 100);
  const buffs = p.buffs ?? { shield: false, discount: false, lucky: 0 };
  const items = p.items ?? { shield: 0, energy: 0, discount: 0, lucky: 0 };
  const rawInvestPrice = t.price ? (d ? cost(i, d.level, s) : priceOf(i, s)) : 0;
  const finalInvestPrice = buffs.discount
    ? Math.round(rawInvestPrice * 0.8)
    : rawInvestPrice;
  const pendingSummary =
    p.away && hasAwayActivity(p.away) ? summarizeReport(s, p, serverNow) : null;
  const activeReport = showReport ? pendingSummary || p.lastReport : null;
  const saveCfg = (nextCfg) => {
    setCfgDraft(nextCfg);
    run({ kind: "auto_cfg", autoCfg: nextCfg });
  };
  return (
    <main
      className={
        "game" +
        (tab === 0 ? " isMapTab" : " isListTab") +
        (liteFx ? " isLiteFx" : "")
      }
    >
      <div className="topHud">
        <header>
          <span className="headLeft">
            <button
              type="button"
              className="meHeadBtn"
              onClick={() => setShowLook(true)}
              title="Chạm để chỉnh ngoại hình nhân vật"
            >
              {face(id)} <span>{p.name}</span>
            </button>
            {(buffs.shield || buffs.discount || buffs.lucky > 0) && (
              <span className="buffIcons" aria-label="Hiệu ứng đang bật">
                {buffs.shield && <i title="Khiên bảo vệ bật">🛡️</i>}
                {buffs.discount && <i title="Giảm 20% phí xây/mua">🎟️</i>}
                {buffs.lucky > 0 && (
                  <i title={`May mắn ×${buffs.lucky}`}>🍀{buffs.lucky}</i>
                )}
              </span>
            )}
          </span>
          <SeasonTimer
            live={live}
            paused={s.paused}
            end={s.end}
            trial={s.trial}
            offset={offset}
            onExpire={handleSeasonExpire}
          />
          <span className="headActions">
            <button
              type="button"
              className="iconHeadBtn"
              onClick={toggleLiteFx}
              title={
                liteFx
                  ? "Chế độ Mát máy đang bật (chạm để bật đầy đủ hiệu ứng)"
                  : "Hiệu ứng đầy đủ (chạm để bật chế độ Mát máy)"
              }
              aria-label={liteFx ? "Chế độ Mát máy đang bật" : "Hiệu ứng đầy đủ"}
            >
              {liteFx ? "🌿" : "✨"}
            </button>
            {tab === 0 && (
              <button
                type="button"
                className="iconHeadBtn"
                onClick={cycleMood}
                title={`Ánh sáng bản đồ: ${moodLabel} (chạm để đổi)`}
                aria-label="Ánh sáng bản đồ"
              >
                {moodIcon}
              </button>
            )}
            <button
              type="button"
              className="iconHeadBtn soundBtn"
              aria-label={soundOn ? "Tắt âm thanh" : "Bật âm thanh"}
              title={soundOn ? "Đang bật âm thanh" : "Đang tắt âm thanh"}
              onClick={() => setSoundOn(toggleSound())}
            >
              {soundOn ? "🔊" : "🔇"}
            </button>
            <button
              className="exitBtn"
              onClick={async () => {
                await api("logout");
                location.reload();
              }}
            >
              Thoát
            </button>
          </span>
        </header>
        <div className="stats" aria-label="Chỉ số người chơi">
          <RollingStat
            target={shownCash}
            kindClass="cash"
            title="Tiền mặt"
            ariaPrefix="Tiền mặt"
            format={money}
            lite={liteFx}
          >
            <HudStatIcon kind="cash" />
          </RollingStat>
          <RollingStat
            target={shownNet}
            kindClass="net"
            title="Tài sản ròng"
            ariaPrefix="Tài sản ròng"
            format={money}
            lite={liteFx}
          >
            <HudStatIcon kind="net" />
          </RollingStat>
          <span
            className="statItem rank"
            title="Thứ hạng"
            aria-label={`Hạng ${ranksByPlayer[id]}`}
          >
            <HudStatIcon kind="rank" />
            <b>#{ranksByPlayer[id]}</b>
          </span>
          <span
            className="statItem stamina"
            title="Thể lực"
            aria-label={`Thể lực ${stamina}, hiệu suất ${effPct}%`}
          >
            <HudStatIcon kind="stamina" />
            <b>
              {stamina}·{effPct}%
            </b>
          </span>
        </div>
      </div>
      <FloatingDeltas items={floats} />
      <ConfettiBurst burstKey={celebrate?.key} banner={celebrate?.banner} />
      <CardPopup card={cardToast} onClose={() => setCardToast(null)} />
      <RewardPopup avatar={face(rewardToast?.memberId)} notice={rewardToast} onClose={() => setRewardToast(null)} />
      <ReactionNoticeToast
        avatar={face(reactionNotice?.fromId)}
        notice={reactionNotice}
        onClose={() => setReactionNotice(null)}
      />
      {tab === 0 ? (
        <>
          <div className="mapWrap">
            <Board
              {...{
                s,
                id,
                pick,
                step,
                walking,
                selected,
                profiles,
                portraitIds,
                online,
                topIconByPlayer,
                activeMood,
                liteFx,
                onBusts: setBusts,
                onInspectMember: setInspectedId,
                onMapFx: stableHandleMapFx,
              }}
            />
            <DiceToast dice={p.dice} active={diceToast} rolling={rollingNow} />
            <ActivityFeedStack
              feed={s.feed}
              players={s.players}
              myId={id}
              face={face}
              feedIcon={feedIcon}
              onSelect={pick}
              onReact={handleReactFeed}
            />
            {inspectedId !== null && s.players[inspectedId] && (() => {
              const m = s.players[inspectedId];
              const mOnline = online.includes(m.id) || m.id === id;
              const mRank = ranksByPlayer[m.id];
              return (
                <div className="memberPeek">
                  <span className="peekWho">
                    {face(m.id)}
                    <span>
                      <b>
                        {m.name} {topIconByPlayer[m.id] || ""}
                      </b>
                      <small>
                        Hạng #{mRank} · {money(totals[m.id])} xu ·{" "}
                        {mOnline ? "🟢 Online" : m.auto ? "🤖 Ủy thác" : "Nghỉ"}
                      </small>
                    </span>
                  </span>
                  <span className="peekActs">
                    {m.id === id ? (
                      <button
                        type="button"
                        className="miniBtn"
                        onClick={() => {
                          setInspectedId(null);
                          setShowLook(true);
                        }}
                      >
                        🎨 Tạo hình
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="miniBtn buy"
                        disabled={disabled || p.cash < 1000}
                        onClick={() => {
                          setInspectedId(null);
                          setGiftTarget(m);
                        }}
                      >
                        🎁 Tặng
                      </button>
                    )}
                    <button
                      type="button"
                      className="miniBtn muted"
                      aria-label="Đóng thẻ thành viên"
                      onClick={() => setInspectedId(null)}
                    >
                      ×
                    </button>
                  </span>
                </div>
              );
            })()}
          </div>
          <article className="panel">
            <div className="panelHead">
              <div className="panelTitle">
                <small className="tileNo">Ô {i}</small>
                <h2 title={t.place}>{t.place}</h2>
                <span className="tileRegion">{t.region}</span>
              </div>
              {selected !== null && (
                <button className="backPosBtn" onClick={() => pick(null)}>
                  Về ô {p.pos}
                </button>
              )}
            </div>
            {t.price ? (
              <div className="row lotSummary">
                <div className="lotMeta">
                  <span className="metaType">{t.name}</span>
                  <span className="metaSep">·</span>
                  {d ? (
                    <span
                      className="metaOwner"
                      style={{ color: colors[d.id] }}
                    >
                      {face(d.id)}
                      {s.players[d.id].name}
                    </span>
                  ) : (
                    <span className="metaEmpty">Đất trống</span>
                  )}
                  {d && (
                    <>
                      <span className="metaSep">·</span>
                      <span className="metaLevel">Cấp {d.level}</span>
                    </>
                  )}
                  <span className="metaSep">·</span>
                  <span
                    className={
                      "metaRent " +
                      (d?.id === id ? "mine" : d ? "other" : "free")
                    }
                  >
                    Thuê {money(rent(i, d?.level || 0, s))}
                  </span>
                  {listing && <span className="metaListed">Đang rao</span>}
                </div>
                {listing && listing.sellerId !== id ? (
                  <button
                    className="buy lotActBtn"
                    disabled={disabled || p.cash < listing.askPrice}
                    onClick={() => run({ kind: "market_buy", lid: listing.lid })}
                  >
                    Mua lại · {money(listing.askPrice)}
                  </button>
                ) : !d && i === p.pos ? (
                  <button
                    className="buy lotActBtn"
                    title={
                      p.boughtLap ? "Mỗi vòng chỉ mua 1 lô đất" : ""
                    }
                    disabled={disabled || !!p.boughtLap}
                    onClick={() =>
                      run({ kind: "invest", i, level: -1 })
                    }
                  >
                    {p.boughtLap ? "Đã mua vòng này" : "Mua"} ·{" "}
                    {money(finalInvestPrice)}
                    {buffs.discount ? " (−20%)" : ""}
                  </button>
                ) : d?.id === id ? (
                  <div className="lotActGroup">
                    {d.level < 100 && (
                      <button
                        className="buy lotActBtn"
                        title={
                          (p.buildsLap || 0) >= 3
                            ? "Đã nâng cấp 3 lần trong vòng này"
                            : ""
                        }
                        disabled={disabled || (p.buildsLap || 0) >= 3}
                        onClick={() =>
                          run({ kind: "invest", i, level: d.level })
                        }
                      >
                        Xây +1 ({p.buildsLap || 0}/3) ·{" "}
                        {money(finalInvestPrice)}
                        {buffs.discount ? " (−20%)" : ""}
                      </button>
                    )}
                    <button
                      className="sell lotActBtn"
                      disabled={disabled}
                      onClick={() => setSellIdx(i)}
                    >
                      Bán đất
                    </button>
                  </div>
                ) : (
                  <b className="metaPrice">
                    {money(value(i, d?.level || 0, s))} xu
                  </b>
                )}
              </div>
            ) : (
              <p className="specialMeta">
                <span
                  className={
                    "metaType " +
                    (t.type === "Cơ hội"
                      ? "chance"
                      : t.type === "Biến cố"
                        ? "risk"
                        : "salary")
                  }
                >
                  {t.type}
                </span>
                <span className="metaSep"> · </span>
                <span className="metaSpecialDesc">
                  {i === 0
                    ? "Xuất phát"
                    : t.type === "Cơ hội"
                      ? "Rút thẻ Cơ hội gia đình"
                      : t.type === "Biến cố"
                        ? "Rút thẻ Biến cố bất ngờ"
                        : "+" +
                          money((s.rules ?? defaults).salary) +
                          " xu nếu đủ 30 phút"}
                </span>
              </p>
            )}
            <p
              className={"notice" + (needCash && !pendingRoll ? " needCash" : "")}
              aria-live="polite"
            >
              {pendingRoll
                ? rollingNow
                  ? "🎲 Đang gieo xúc xắc…"
                  : "🚶 Đang di chuyển…"
                : needCash
                  ? "⚠️ Tiền mặt ≤ 0 xu. Hãy bán đất hoặc chờ tiền mặt lớn hơn 0 để gieo xúc xắc tiếp."
                  : renderNoticeParts(
                      shownLog || "Kéo bản đồ, chụm hai ngón để thu phóng.",
                    )}
            </p>
            <button
              disabled={disabled || needCash}
              className={"primary rollBtn" + (rollingNow ? " rolling" : "")}
              onClick={() => run({ kind: "roll" })}
            >
              {!needCash && (p.dice.length || rollingNow) ? (
                <span className="diceInline">
                  <RollingDice dice={p.dice} rolling={rollingNow} />
                </span>
              ) : needCash ? (
                "⚠️ "
              ) : (
                "🎲 "
              )}
              {s.paused
                ? "Mùa đang tạm dừng"
                : !left
                  ? "Hết mùa"
                  : needCash
                    ? "Bán đất hoặc chờ > 0 xu"
                    : "Gieo xúc xắc"}
            </button>
          </article>
        </>
      ) : (
        <article className="list">
          {tab === 1 ? (
            <>
              <div className="subTabs">
                <button
                  className={landSub === "mine" ? "active" : ""}
                  onClick={() => setLandSub("mine")}
                >
                  Đất của tôi
                </button>
                <button
                  className={landSub === "market" ? "active" : ""}
                  onClick={() => setLandSub("market")}
                >
                  Chợ đất ({market.length})
                </button>
              </div>
              {landSub === "mine" ? (
                <>
                  <h2>{face(id)} Đất của {p.name}</h2>
                  <p>Chạm vào lô đất để nâng cấp hoặc rao bán trên chợ.</p>
                  {!s.lots.some((l) => l?.id === id) && (
                    <p>Gieo đến đất trống rồi chọn Mua.</p>
                  )}
                  {tiles.map(({ i, place }) => {
                    const lot = s.lots[i];
                    if (lot?.id !== id) return null;
                    const listed = market.find((m) => m.lotIdx === i);
                    return (
                      <div className="lotRow" key={i}>
                        <button
                          className="lotMain"
                          onClick={() => {
                            pick(i);
                            show(0);
                          }}
                        >
                          <span>
                            {place} · Ô {i}
                          </span>
                          <b>Cấp {lot.level}</b>
                        </button>
                        {listed ? (
                          <div className="lotActGroup">
                            <button
                              className="miniBtn sell"
                              disabled={disabled}
                              onClick={() => setSellIdx(i)}
                            >
                              Bán NH
                            </button>
                            <button
                              className="miniBtn muted"
                              disabled={disabled}
                              onClick={() =>
                                run({ kind: "market_cancel", lid: listed.lid })
                              }
                            >
                              Hủy rao
                            </button>
                          </div>
                        ) : (
                          <button
                            className="miniBtn sell"
                            disabled={disabled}
                            onClick={() => setSellIdx(i)}
                          >
                            Bán đất
                          </button>
                        )}
                      </div>
                    );
                  })}
                </>
              ) : (
                <>
                  <h2>Chợ đất gia đình</h2>
                  <p>Mua lại lô đất người nhà đang rao. Xếp hạng vẫn tính theo giá hệ thống.</p>
                  {!market.length && (
                    <p className="emptyNote">
                      Chưa có lô đất nào được rao bán. Vào mục &ldquo;Đất của tôi&rdquo; để đăng bán.
                    </p>
                  )}
                  <div className="cardList">
                    {market.map((m) => {
                      const lot = s.lots[m.lotIdx];
                      if (!lot) return null;
                      const seller = s.players[m.sellerId];
                      const sysVal = value(m.lotIdx, lot.level, s);
                      return (
                        <div className="famCard" key={m.lid}>
                          <div className="famHead">
                            <b>
                              {tiles[m.lotIdx].place} · Cấp {lot.level}
                            </b>
                            <span className="priceTag">{money(m.askPrice)} xu</span>
                          </div>
                          <small>
                            Người bán: {face(seller.id)} {seller.name} · Giá hệ thống:{" "}
                            {money(sysVal)} xu
                          </small>
                          {m.note && <p className="famNote">&ldquo;{m.note}&rdquo;</p>}
                          <div className="famFoot">
                            <button
                              className="miniBtn muted"
                              onClick={() => {
                                pick(m.lotIdx);
                                show(0);
                              }}
                            >
                              Xem ô {m.lotIdx}
                            </button>
                            {m.sellerId === id ? (
                              <button
                                className="miniBtn muted"
                                disabled={disabled}
                                onClick={() =>
                                  run({ kind: "market_cancel", lid: m.lid })
                                }
                              >
                                Hủy rao
                              </button>
                            ) : (
                              <button
                                className="buy miniBtn"
                                disabled={disabled || p.cash < m.askPrice}
                                onClick={() =>
                                  run({ kind: "market_buy", lid: m.lid })
                                }
                              >
                                Mua lại
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          ) : tab === 2 ? (
            <>
              <div className="subTabs four">
                {[
                  ["rank", "Hạng"],
                  ["titles", "Danh hiệu"],
                  ["feed", "Bảng tin"],
                  ["project", "Dự án"],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    className={rankSub === k ? "active" : ""}
                    onClick={() => setRankSub(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {rankSub === "rank" ? (
                <>
                  <h2>Bảng xếp hạng</h2>
                  <p>Tiền mặt + giá trị đất và công trình. Chạm 🎁 để tặng xu.</p>
                  {ranked.map((a) => (
                    <div className="row rankRow" key={a.id}>
                      <span>
                        #{ranksByPlayer[a.id]}　{face(a.id)} {a.name}{" "}
                        {topIconByPlayer[a.id] && (
                          <span className="titleBadge" title="Danh hiệu dẫn đầu">
                            {topIconByPlayer[a.id]}
                          </span>
                        )}
                      </span>
                      <span className="rankRight">
                        <b>{money(totals[a.id])}</b>
                        {a.id !== id && (
                          <button
                            className="giftBtn"
                            disabled={disabled || p.cash < 1000}
                            aria-label={"Tặng quà cho " + a.name}
                            onClick={() => setGiftTarget(a)}
                          >
                            🎁
                          </button>
                        )}
                      </span>
                    </div>
                  ))}
                </>
              ) : rankSub === "titles" ? (
                <>
                  <h2>Danh hiệu gia đình</h2>
                  <p>Tự động cập nhật theo thành tích suốt mùa.</p>
                  <div className="cardList">
                    {titles.map((tInfo) => {
                      const winner =
                        tInfo.winnerId !== null ? s.players[tInfo.winnerId] : null;
                      return (
                        <div className="famCard titleCard" key={tInfo.id}>
                          <div className="famHead">
                            <b>
                              {tInfo.icon} {tInfo.title}
                            </b>
                            {winner ? (
                              <span className="winnerChip">
                                {face(winner.id)} {winner.name}
                              </span>
                            ) : (
                              <span className="winnerChip empty">Chưa có</span>
                            )}
                          </div>
                          <small>
                            {tInfo.desc}
                            {winner
                              ? " · " + money(tInfo.value) + " " + tInfo.unit
                              : ""}
                          </small>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : rankSub === "feed" ? (
                <>
                  <h2>Bảng tin gia đình</h2>
                  <p>Hoạt động gần nhất của cả nhà. Thả cảm xúc để cổ vũ nhé!</p>
                  {!(s.feed?.length > 0) && (
                    <p className="emptyNote">Chưa có hoạt động nào.</p>
                  )}
                  <div className="cardList">
                    {(s.feed || []).map((item, idx) => (
                      <div className="famCard feedCard" key={item.fid || idx}>
                        <div className="famHead">
                          <span className="feedText">
                            {face(item.id)} {feedIcon(item)}
                            <b>{item.name}</b> {item.text}
                          </span>
                          <small>{item.at ? formatTime(item.at) : ""}</small>
                        </div>
                        <div className="feedActions">
                          <div className="reactions">
                            {FEED_REACTIONS.map((emoji) => {
                              const users = item.reactions?.[emoji] || [];
                              const mine = users.includes(id);
                              return (
                                <button
                                  key={emoji}
                                  className={"reactBtn" + (mine ? " on" : "")}
                                  disabled={disabled || !item.fid}
                                  onClick={() =>
                                    run({
                                      kind: "react_feed",
                                      fid: item.fid,
                                      emoji,
                                    })
                                  }
                                >
                                  {emoji}
                                  {users.length > 0 ? " " + users.length : ""}
                                </button>
                              );
                            })}
                          </div>
                          {Number.isInteger(item.pos) && (
                            <button
                              className="miniBtn muted"
                              onClick={() => {
                                pick(item.pos);
                                show(0);
                              }}
                            >
                              Ô {item.pos}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <h2>Dự án chung</h2>
                  <p>Cả nhà cùng góp xu xây công trình, hoàn thành ai cũng có thưởng!</p>
                  <div className="famCard projectCard">
                    <div className="famHead">
                      <b>🏗️ {project.name}</b>
                      <span className="priceTag">
                        {Math.min(
                          100,
                          Math.floor((project.current / project.target) * 100),
                        )}
                        %
                      </span>
                    </div>
                    <small>{project.desc}</small>
                    <div className="questBar">
                      <i
                        style={{
                          width:
                            Math.min(
                              100,
                              Math.round((project.current / project.target) * 100),
                            ) + "%",
                        }}
                      />
                    </div>
                    <small>
                      Đã góp <b>{money(project.current)}</b> /{" "}
                      {money(project.target)} xu · Thưởng mỗi người: +
                      {money(project.rewardCash)} xu{" "}
                      {project.rewardItem ? ITEM_DEFS[project.rewardItem]?.icon : ""}
                    </small>
                    <div className="quickAmts">
                      {[50000, 100000, 200000].map((v) => (
                        <button
                          key={v}
                          className={projAmt === v ? "chipBtn active" : "chipBtn"}
                          onClick={() => setProjAmt(v)}
                        >
                          {money(v)}
                        </button>
                      ))}
                    </div>
                    <button
                      className="primary"
                      disabled={disabled || p.cash < projAmt}
                      onClick={() =>
                        run({ kind: "project_contribute", amount: projAmt })
                      }
                    >
                      Góp {money(projAmt)} xu
                    </button>
                  </div>
                  <h3>Đóng góp hiện tại</h3>
                  {Object.keys(project.contributions || {}).length === 0 ? (
                    <p className="emptyNote">Hãy là người đầu tiên góp xu nhé!</p>
                  ) : (
                    Object.entries(project.contributions)
                      .sort((a, b) => b[1] - a[1])
                      .map(([pid, amt]) => {
                        const m = s.players[Number(pid)];
                        if (!m) return null;
                        return (
                          <div className="row" key={pid}>
                            <span>
                              {face(m.id)} {m.name}
                            </span>
                            <b>{money(amt)} xu</b>
                          </div>
                        );
                      })
                  )}
                  {project.completed?.length > 0 && (
                    <>
                      <h3>Dự án đã hoàn thành</h3>
                      <div className="cardList">
                        {project.completed.map((c, idx) => (
                          <div className="famCard" key={idx}>
                            <div className="famHead">
                              <b>✅ {c.name}</b>
                              <small>{formatTime(c.doneAt)}</small>
                            </div>
                            <small>
                              Mục tiêu {money(c.target)} xu · Mỗi người đã nhận +
                              {money(c.rewardCash)} xu
                            </small>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </>
          ) : tab === 3 ? (
            <>
              <h2>Túi đồ</h2>
              <p>Nhận vật phẩm từ nhiệm vụ hoặc thẻ Cơ hội.</p>
              <div className="bagGrid">
                {Object.values(ITEM_DEFS).map((def) => {
                  const count = items[def.id] || 0;
                  const active =
                    (def.id === "shield" && buffs.shield) ||
                    (def.id === "discount" && buffs.discount) ||
                    (def.id === "lucky" && buffs.lucky > 0);
                  return (
                    <div className="bagCard" key={def.id}>
                      <div className="bagHead">
                        <b>
                          {def.icon} {def.name}
                        </b>
                        <span>×{count}</span>
                      </div>
                      <small>{def.desc}</small>
                      <button
                        className={active ? "reportOpenBtn" : "buy"}
                        disabled={disabled || count <= 0}
                        onClick={() => run({ kind: "use_item", itemId: def.id })}
                      >
                        {active && def.id !== "lucky" ? "Đang bật" : "Dùng"}
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="questSectionHead">
                <h3>Nhiệm vụ Flash</h3>
                <FlashTimerPill nextReset={flashNextReset} offset={offset} />
              </div>
              <p>
                Làm mới mỗi giờ (00:00 → 23:00). Chỉ tính khi tự thao tác (thu tiền
                thuê cần tắt auto).
              </p>
              <div className="questList">
                {activeFlash.quests.map((q) => {
                  const done = q.progress >= q.target;
                  const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
                  const popKey = "flash:" + q.id;
                  const iconStr = formatItemIcons(q.items);
                  return (
                    <div
                      className={
                        "questCard" +
                        (q.claimed ? " claimed" : done ? " ready" : "") +
                        (questPop[popKey] ? " claimingPop" : "")
                      }
                      key={q.id}
                    >
                      <div className="questHead">
                        <b className="questTitleWrap">
                          <em className="questGroupTag">{q.group}</em>
                          {q.title}
                        </b>
                        <span>
                          +{money(q.reward)} xu
                          {iconStr ? " " + iconStr : ""}
                        </span>
                      </div>
                      <small>{q.desc}</small>
                      <div className={"questBar" + (done && !q.claimed ? " shimmer" : "")}>
                        <i style={{ width: pct + "%" }} />
                      </div>
                      <div className="questFoot">
                        <span>
                          {money(q.progress)}/{money(q.target)}
                        </span>
                        {q.claimed ? (
                          <span className="questDone">Đã nhận</span>
                        ) : done ? (
                          <button
                            className="buy pulseClaimBtn"
                            disabled={disabled}
                            onClick={() =>
                              claimWithFx("flash", { kind: "claim_quest", qid: q.id }, popKey)
                            }
                          >
                            Nhận thưởng
                          </button>
                        ) : (
                          <span>Đang làm</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {activeFlash.combos.map((c) => {
                  const ready = flashDoneCount >= c.target;
                  const pct = Math.min(100, Math.round((flashDoneCount / c.target) * 100));
                  const popKey = "flash:" + c.id;
                  return (
                    <div
                      className={
                        "questCard comboCard" +
                        (c.claimed ? " claimed" : ready ? " ready" : "") +
                        (questPop[popKey] ? " claimingPop" : "")
                      }
                      key={c.id}
                    >
                      <div className="questHead">
                        <b>🔥 {c.title}</b>
                        <span>
                          +{money(c.reward)} xu {formatItemIcons(c.items)}
                        </span>
                      </div>
                      <div className={"questBar" + (ready && !c.claimed ? " shimmer" : "")}>
                        <i style={{ width: pct + "%" }} />
                      </div>
                      <div className="questFoot">
                        <span>
                          {flashDoneCount}/{c.target} nhiệm vụ
                        </span>
                        {c.claimed ? (
                          <span className="questDone">Đã nhận</span>
                        ) : ready ? (
                          <button
                            className="buy pulseClaimBtn"
                            disabled={disabled}
                            onClick={() =>
                              claimWithFx("flash", { kind: "claim_combo", cid: c.id }, popKey)
                            }
                          >
                            Nhận combo
                          </button>
                        ) : (
                          <span>Cần {c.target - flashDoneCount} nữa</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="questSectionHead">
                <h3>Nhiệm vụ hằng ngày</h3>
                <span className="dailyCountPill">{dailyDoneCount}/10</span>
              </div>
              <p>Làm mới lúc 00:00 giờ Việt Nam (UTC+7).</p>
              <div className="questList">
                {activeDaily.combos.map((c) => {
                  const ready = dailyDoneCount >= c.target;
                  const pct = Math.min(100, Math.round((dailyDoneCount / c.target) * 100));
                  const popKey = "daily:" + c.id;
                  return (
                    <div
                      className={
                        "questCard comboCard" +
                        (c.claimed ? " claimed" : ready ? " ready" : "") +
                        (questPop[popKey] ? " claimingPop" : "")
                      }
                      key={c.id}
                    >
                      <div className="questHead">
                        <b>{c.target === 10 ? "👑 " : "🎁 "}{c.title}</b>
                        <span>
                          +{money(c.reward)} xu {formatItemIcons(c.items)}
                        </span>
                      </div>
                      <div className={"questBar" + (ready && !c.claimed ? " shimmer" : "")}>
                        <i style={{ width: pct + "%" }} />
                      </div>
                      <div className="questFoot">
                        <span>
                          {dailyDoneCount}/{c.target} nhiệm vụ
                        </span>
                        {c.claimed ? (
                          <span className="questDone">Đã nhận</span>
                        ) : ready ? (
                          <button
                            className="buy pulseClaimBtn"
                            disabled={disabled}
                            onClick={() =>
                              claimWithFx("daily", { kind: "claim_combo", cid: c.id }, popKey)
                            }
                          >
                            Nhận combo
                          </button>
                        ) : (
                          <span>Cần {c.target - dailyDoneCount} nữa</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <h4 className="questSubHead">Dễ (5)</h4>
              <div className="questList">
                {easyDaily.map((q) => {
                  const done = q.progress >= q.target;
                  const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
                  const popKey = "daily:" + q.id;
                  const iconStr = formatItemIcons(q.items);
                  return (
                    <div
                      className={
                        "questCard" +
                        (q.claimed ? " claimed" : done ? " ready" : "") +
                        (questPop[popKey] ? " claimingPop" : "")
                      }
                      key={q.id}
                    >
                      <div className="questHead">
                        <b>{q.title}</b>
                        <span>
                          +{money(q.reward)} xu
                          {iconStr ? " " + iconStr : ""}
                        </span>
                      </div>
                      <small>{q.desc}</small>
                      <div className={"questBar" + (done && !q.claimed ? " shimmer" : "")}>
                        <i style={{ width: pct + "%" }} />
                      </div>
                      <div className="questFoot">
                        <span>
                          {money(q.progress)}/{money(q.target)}
                        </span>
                        {q.claimed ? (
                          <span className="questDone">Đã nhận</span>
                        ) : done ? (
                          <button
                            className="buy pulseClaimBtn"
                            disabled={disabled}
                            onClick={() =>
                              claimWithFx("daily", { kind: "claim_quest", qid: q.id }, popKey)
                            }
                          >
                            Nhận thưởng
                          </button>
                        ) : (
                          <span>Đang làm</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <h4 className="questSubHead hard">Khó / Chậm hơn (5)</h4>
              <div className="questList">
                {hardDaily.map((q) => {
                  const done = q.progress >= q.target;
                  const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
                  const popKey = "daily:" + q.id;
                  const iconStr = formatItemIcons(q.items);
                  return (
                    <div
                      className={
                        "questCard hardCard" +
                        (q.claimed ? " claimed" : done ? " ready" : "") +
                        (questPop[popKey] ? " claimingPop" : "")
                      }
                      key={q.id}
                    >
                      <div className="questHead">
                        <b>{q.title}</b>
                        <span>
                          +{money(q.reward)} xu
                          {iconStr ? " " + iconStr : ""}
                        </span>
                      </div>
                      <small>{q.desc}</small>
                      <div className={"questBar" + (done && !q.claimed ? " shimmer" : "")}>
                        <i style={{ width: pct + "%" }} />
                      </div>
                      <div className="questFoot">
                        <span>
                          {money(q.progress)}/{money(q.target)}
                        </span>
                        {q.claimed ? (
                          <span className="questDone">Đã nhận</span>
                        ) : done ? (
                          <button
                            className="buy pulseClaimBtn"
                            disabled={disabled}
                            onClick={() =>
                              claimWithFx("daily", { kind: "claim_quest", qid: q.id }, popKey)
                            }
                          >
                            Nhận thưởng
                          </button>
                        ) : (
                          <span>Đang làm</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            (() => {
              const autoMembers = s.players.filter((q) => q.auto);
              const due = nextAutoDue(s);
              return (
                <>
                  <h2>Ủy thác tự động</h2>
                  <p>
                    Hệ thống tự điều hành hoàn toàn: khi bắt đầu mùa mới, cả nhà
                    mặc định bật chiến lược <b>Cân bằng</b>. Khi bạn đăng nhập,
                    ủy thác tự tạm ngắt để bạn chơi tay; sau 5 phút rời game,
                    server tự bật lại.
                  </p>
                  <div className="autoStatusCard">
                    <div className="autoStatusRow">
                      <span>Trạng thái của bạn</span>
                      <b>{p.auto ? "🤖 Đang tự động" : "🎮 Đang chơi trực tiếp"}</b>
                    </div>
                    <div className="autoStatusRow">
                      <span>Chế độ ủy thác</span>
                      <button
                        type="button"
                        className={p.auto ? "miniBtn muted" : "buy miniBtn"}
                        disabled={disabled}
                        onClick={() => run({ kind: "auto", on: !p.auto })}
                      >
                        {p.auto ? "Tạm tắt ủy thác" : "Bật ủy thác ngay"}
                      </button>
                    </div>
                    <div className="autoStatusRow">
                      <span>Lượt ủy thác kế tiếp</span>
                      <AutoWaitText due={due} offset={offset} />
                    </div>
                    <div className="autoStatusRow">
                      <span>Đang bật ủy thác</span>
                      <b>
                        {autoMembers.length}/{s.players.length} thành viên
                      </b>
                    </div>
                    {autoMembers.length > 0 && (
                      <div className="autoChips">
                        {autoMembers.map((m) => (
                          <span key={m.id}>
                            {face(m.id)} {m.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <h3>Chọn chiến lược khi bạn vắng mặt</h3>
              <div className="strategyGrid">
                {Object.entries(strategies).map(([key, item]) => (
                  <button
                    key={key}
                    className={
                      "strategyBtn" +
                      (currentAutoCfg.strategy === key ? " selected" : "")
                    }
                    disabled={disabled}
                    onClick={() => {
                      const nextCfg =
                        key === "custom"
                          ? currentAutoCfg.strategy === "custom"
                            ? { ...cfgDraft, strategy: "custom" }
                            : { ...strategies.custom, strategy: "custom" }
                          : {
                              strategy: key,
                              roll: item.roll,
                              buy: item.buy,
                              build: item.build,
                              reserve: item.reserve,
                              minPrice: item.minPrice,
                              maxPrice: item.maxPrice,
                              maxLevel: item.maxLevel,
                            };
                      saveCfg(nextCfg);
                    }}
                  >
                    <b>{item.label}</b>
                    <small>{item.desc}</small>
                  </button>
                ))}
              </div>
              {currentAutoCfg.strategy === "custom" && (
                <div className="customCfg">
                  <div className="cfgToggles">
                    {[
                      ["roll", "Tự gieo"],
                      ["buy", "Tự mua"],
                      ["build", "Tự xây"],
                    ].map(([k, lbl]) => (
                      <label key={k}>
                        <input
                          type="checkbox"
                          checked={!!cfgDraft[k]}
                          onChange={(e) =>
                            setCfgDraft({ ...cfgDraft, [k]: e.target.checked })
                          }
                        />{" "}
                        {lbl}
                      </label>
                    ))}
                  </div>
                  <label className="cfgNum">
                    Dự phòng (xu)
                    <input
                      type="number"
                      min="0"
                      max="50000000"
                      step="10000"
                      value={cfgDraft.reserve}
                      onChange={(e) =>
                        setCfgDraft({
                          ...cfgDraft,
                          reserve: Math.max(0, parseInt(e.target.value || "0", 10)),
                        })
                      }
                    />
                  </label>
                  <label className="cfgNum">
                    Giá đất tối đa (xu)
                    <input
                      type="number"
                      min="0"
                      max="10000000"
                      step="10000"
                      value={cfgDraft.maxPrice}
                      onChange={(e) =>
                        setCfgDraft({
                          ...cfgDraft,
                          maxPrice: Math.max(0, parseInt(e.target.value || "0", 10)),
                        })
                      }
                    />
                  </label>
                  <label className="cfgNum">
                    Cấp nâng tối đa
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={cfgDraft.maxLevel}
                      onChange={(e) =>
                        setCfgDraft({
                          ...cfgDraft,
                          maxLevel: Math.min(
                            100,
                            Math.max(0, parseInt(e.target.value || "0", 10)),
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    className="buy"
                    disabled={disabled}
                    onClick={() => saveCfg({ ...cfgDraft, strategy: "custom" })}
                  >
                    Lưu tùy chỉnh
                  </button>
                </div>
              )}
              {(pendingSummary || p.lastReport) && (
                <button
                  className="reportOpenBtn"
                  onClick={() => setShowReport(true)}
                >
                  Xem báo cáo khi quay lại
                </button>
              )}
              <p>
                Mỗi giờ cả nhà nhận {money((s.rules ?? defaults).income)} xu. Khi
                tiền mặt ≤ 0, hãy bán đất hoặc chờ tiền mặt lớn hơn 0 mới được
                gieo tiếp. Mỗi điểm lương trên đường hồi sau 30 phút.
              </p>
              <h2>Nhật ký · {p.rolls} lượt</h2>
              {p.log.map((m, i) => (
                <p key={i}>{m}</p>
              ))}
                </>
              );
            })()
          )}
        </article>
      )}
      {activeReport && (
        <ReportCard
          avatar={face(id)}
          report={activeReport}
          ackLabel={pendingSummary ? "Đã hiểu" : "Đóng"}
          onClose={async () => {
            setShowReport(false);
            if (pendingSummary) await run({ kind: "report_ack" });
          }}
        />
      )}
      {giftTarget && (
        <GiftModal
          target={giftTarget}
          face={face}
          maxCash={p.cash}
          onClose={() => setGiftTarget(null)}
          onSend={async (amount, noteText) => {
            await run({
              kind: "gift_cash",
              to: giftTarget.id,
              amount,
              note: noteText,
            });
            setGiftTarget(null);
          }}
        />
      )}
      {sellIdx !== null && s.lots[sellIdx]?.id === id && (
        <ListLotModal
          lotIdx={sellIdx}
          lot={s.lots[sellIdx]}
          listing={market.find((m) => m.lotIdx === sellIdx)}
          s={s}
          onClose={() => setSellIdx(null)}
          onConfirm={async (price, noteText) => {
            await run({
              kind: "market_list",
              i: sellIdx,
              price,
              note: noteText,
            });
            setSellIdx(null);
          }}
          onSellBank={async () => {
            await run({
              kind: "sell_bank",
              i: sellIdx,
            });
            setSellIdx(null);
          }}
        />
      )}
      {showLook && (
        <LookModal
          id={id}
          name={p.name}
          initialLook={p.look ?? profiles?.[id]?.look}
          onClose={() => setShowLook(false)}
          onSave={async (nextLook) => {
            await run({ kind: "set_look", look: nextLook });
            setShowLook(false);
          }}
        />
      )}
      {err && (
        <button className="error" onClick={() => warn("")}>
          {err} ×
        </button>
      )}
      <nav>
        {[
          "Bản đồ",
          "Nhà đất",
          "Xếp hạng",
          "Nhiệm vụ",
          p.auto ? "Tự động ✓" : "Ủy thác",
        ].map((n, i) => (
          <button
            key={i}
            className={tab === i ? "active" : ""}
            aria-current={tab === i ? "page" : undefined}
            onClick={() => {
              show(i);
              warn("");
            }}
          >
            {i === 3 && claimableCount > 0 && (
              <span className="navBadge">{claimableCount}</span>
            )}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d={icons[i]} />
            </svg>
            {n}
          </button>
        ))}
      </nav>
    </main>
  );
}
createRoot(document.getElementById("root")).render(
  /\/admin\/?$/.test(location.pathname) ? <Admin /> : <App />,
);
