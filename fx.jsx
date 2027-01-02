import React, { useState, useEffect, useRef, memo } from "react";
import { ITEM_DEFS, FEED_REACTIONS, tiles } from "./game.js";

const PIPS = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 25],
    [72, 25],
    [28, 50],
    [72, 50],
    [28, 75],
    [72, 75],
  ],
};

export function useRollingNumber(target, duration = 420, lite = false) {
  const [val, setVal] = useState(target);
  const [flash, setFlash] = useState("");
  const prevRef = useRef(target);

  useEffect(() => {
    const from = prevRef.current;
    if (from === target) return;
    prevRef.current = target;
    const dir = target > from ? "up" : "down";
    setFlash(dir);
    const clearFlash = setTimeout(() => setFlash(""), 650);

    if (lite || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(target);
      return () => clearTimeout(clearFlash);
    }

    let raf;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const ease = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(from + (target - from) * ease));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(clearFlash);
    };
  }, [target, duration, lite]);

  return { val, flash };
}

export const RollingStat = memo(function RollingStat({
  target,
  kindClass,
  title,
  ariaPrefix,
  format,
  lite = false,
  children,
}) {
  const { val, flash } = useRollingNumber(target, 420, lite);
  const formatted = format(val);
  return (
    <span
      className={
        "statItem " + kindClass + (flash ? " statFlash " + flash : "")
      }
      title={title}
      aria-label={`${ariaPrefix} ${formatted} xu`}
    >
      {children}
      <b>{formatted}</b>
    </span>
  );
});

export const DieFace = memo(function DieFace({ value = 1, rolling = false }) {
  const pts = PIPS[value] || PIPS[1];
  return (
    <svg
      className={"dieSvg" + (rolling ? " isRolling" : "")}
      viewBox="0 0 100 100"
      width="26"
      height="26"
      aria-hidden="true"
    >
      <rect
        x="5"
        y="5"
        width="90"
        height="90"
        rx="22"
        fill="#fffdf4"
        stroke="#d8c38a"
        strokeWidth="5"
      />
      {pts.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={value === 1 ? "12" : "9.2"}
          fill={value === 1 || value === 4 ? "#d63b2f" : "#0b5345"}
        />
      ))}
    </svg>
  );
});

const randFace = () => 1 + Math.floor(Math.random() * 6);

// While `rolling`, faces flicker randomly; when it stops, the real values show.
export function useTumble(dice, rolling) {
  const [faces, setFaces] = useState([randFace(), randFace()]);
  useEffect(() => {
    if (!rolling) return;
    const t = setInterval(() => setFaces([randFace(), randFace()]), 90);
    return () => clearInterval(t);
  }, [rolling]);
  return rolling || !dice?.length ? faces : dice;
}

export const RollingDice = memo(function RollingDice({ dice, rolling }) {
  const faces = useTumble(dice, rolling);
  return faces.map((x, k) => <DieFace key={k} value={x} rolling={rolling} />);
});

export const DiceToast = memo(function DiceToast({ dice, active, rolling }) {
  const faces = useTumble(dice, rolling);
  if (!active && !rolling) return null;
  if (!rolling && !dice?.length) return null;
  const sum = dice?.length ? dice[0] + dice[1] : 0;
  const isDouble = !rolling && dice?.length && dice[0] === dice[1];
  return (
    <div className="diceShowcase" aria-hidden="true">
      <div className={"dicePair" + (isDouble ? " isDouble" : "")}>
        <DieFace value={faces[0]} rolling={rolling} />
        <DieFace value={faces[1]} rolling={rolling} />
      </div>
      <div className="diceSumTag">
        {rolling ? (
          <b>Đang gieo…</b>
        ) : (
          <>
            <b>{sum} bước</b>
            {isDouble ? (
              <span>✨ ĐỔ ĐÔI!</span>
            ) : sum >= 10 ? (
              <span>🔥 ĐIỂM CAO!</span>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
});

export const CardPopup = memo(function CardPopup({ card, onClose }) {
  if (!card) return null;
  const isChance = card.kind === "chance";
  const sign = card.cash > 0 ? "+" : "";
  const hasCash = typeof card.cash === "number" && card.cash !== 0;
  return (
    <div className="tier2ClickAway" onClick={onClose}>
      <button
        type="button"
        className={"cardFlipToast " + (isChance ? "chance" : "risk")}
        onClick={(e) => {
          e.stopPropagation();
          onClose?.();
        }}
        aria-live="assertive"
        title="Chạm để đóng"
      >
        <div className="cardBadge">
          {isChance ? "🍀 THẺ CƠ HỘI" : "⛈️ THẺ BIẾN CỐ"}
        </div>
        <b className="cardTitle">{card.title}</b>
        <small className="cardDesc">{card.desc}</small>
        {hasCash && (
          <div className={"cardBigAmount " + (card.cash > 0 ? "pos" : "neg")}>
            {sign}
            {card.cash.toLocaleString("vi-VN")} xu
          </div>
        )}
        {(card.stamina > 0 || (card.item && ITEM_DEFS[card.item])) && (
          <div className="cardRewards">
            {card.stamina > 0 && <span>⚡ +{card.stamina} thể lực</span>}
            {card.item && ITEM_DEFS[card.item] && (
              <span>
                {ITEM_DEFS[card.item].icon} +1 {ITEM_DEFS[card.item].name}
              </span>
            )}
          </div>
        )}
      </button>
    </div>
  );
});

export const RewardPopup = memo(function RewardPopup({ notice, avatar, onClose }) {
  if (!notice) return null;
  const tone = notice.tone || "pos";
  const tier = notice.tier === 3 ? 3 : 2;
  const reduced =
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (tier === 3) {
    return (
      <div
        className={"rewardBackdrop tier-3 " + tone}
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-live="assertive"
      >
        {tone === "pos" && !reduced && (
          <div className="modalConfetti" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => {
              const left = ((i * 37) % 92) + 4;
              const delay = (i % 6) * 0.07;
              const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
              return (
                <i
                  key={i}
                  className="confettiPiece"
                  style={{
                    left: left + "%",
                    background: col,
                    animationDelay: delay + "s",
                  }}
                />
              );
            })}
          </div>
        )}
        <div
          className={"rewardModal tier-3 " + tone}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="rewardBadge">{avatar} {notice.badge}</div>
          {notice.amountText && (
            <div className="rewardBigAmount">{notice.amountText}</div>
          )}
          {notice.title && <b className="rewardTitle">{notice.title}</b>}
          {notice.detail && (
            <small className="rewardDetail">{notice.detail}</small>
          )}
          <button
            type="button"
            className="rewardCloseBtn"
            onClick={onClose}
          >
            {tone === "neg" ? "Đã hiểu" : "Tuyệt vời!"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="tier2ClickAway" onClick={onClose}>
      <button
        type="button"
        className={"rewardToast tier-2 " + tone}
        onClick={(e) => {
          e.stopPropagation();
          onClose?.();
        }}
        aria-live="assertive"
        title="Chạm để đóng"
      >
        <div className="rewardBadge">{avatar} {notice.badge}</div>
        {notice.amountText && (
          <div className="rewardBigAmount">{notice.amountText}</div>
        )}
        {notice.title && <b className="rewardTitle">{notice.title}</b>}
        {notice.detail && <small className="rewardDetail">{notice.detail}</small>}
      </button>
    </div>
  );
});

function classifyFeedTier(item) {
  const m = item.meta || {};
  if (item.kind === "project" && m.done) return 3;
  if (item.kind === "gift" && (m.amount || 0) >= 100000) return 3;
  if (item.kind === "market" && m.sub === "buy" && (m.price || 0) >= 100000)
    return 3;
  if (item.kind === "quest" && (m.reward || 0) >= 100000) return 3;
  if (
    item.kind === "invest" &&
    (m.level === 50 || m.level === 75 || m.level === 100)
  )
    return 3;

  // Tier 2: all chance/risk cards, all rent/tax tiles, shield blocks, or >= 15k amounts
  if (item.kind === "roll" && (m.card || m.rent > 0 || m.shielded)) return 2;
  if (Math.abs(m.delta || 0) >= 15000) return 2;
  if (item.kind === "gift" && (m.amount || 0) >= 15000) return 2;
  if (item.kind === "quest" && (m.reward || 0) >= 15000) return 2;
  if (item.kind === "invest" && (m.bought || m.level === 10 || m.level === 25))
    return 2;
  return 1;
}

function formatFeedDetail(item, players, myId) {
  const m = item.meta || {};
  const tier = classifyFeedTier(item);
  const fmtMoney = (n) => Math.abs(n).toLocaleString("vi-VN");
  const place =
    Number.isInteger(m.to) && tiles[m.to]?.place
      ? tiles[m.to].place
      : Number.isInteger(item.pos) && tiles[item.pos]?.place
        ? tiles[item.pos].place
        : "";

  if (item.kind === "roll") {
    if (m.card) {
      const c = m.card;
      const isChance = c.kind === "chance";
      const extras = [];
      if (c.cash) {
        extras.push((c.cash > 0 ? "+" : "−") + fmtMoney(c.cash) + " xu");
      }
      if (c.stamina > 0) extras.push("+" + c.stamina + " thể lực");
      if (c.item && ITEM_DEFS[c.item]) {
        extras.push("+1 " + ITEM_DEFS[c.item].icon + " " + ITEM_DEFS[c.item].name);
      }
      if (m.salary > 0) extras.push("lương +" + fmtMoney(m.salary));
      return {
        tier,
        tone: isChance ? "chance" : "risk",
        icon: isChance ? "🍀 " : "⛈️ ",
        body: (
          <>
            <b>{item.name}</b>{" "}
            <span className="fTag">{isChance ? "Cơ hội" : "Biến cố"}:</span>{" "}
            {c.title}
            {extras.length > 0 && (
              <>
                {" · "}
                <strong className={isChance ? "fPos" : "fNeg"}>
                  {extras.join(" · ")}
                </strong>
              </>
            )}
          </>
        ),
      };
    }

    if (m.rent > 0) {
      const ownerName =
        Number.isInteger(m.ownerId) && players?.[m.ownerId]
          ? m.ownerId === myId
            ? "bạn"
            : players[m.ownerId].name
          : "chủ đất";
      return {
        tier,
        tone: "rent",
        icon: "💸 ",
        body: (
          <>
            <b>{item.name}</b> trả{" "}
            <strong className="fNeg">−{fmtMoney(m.rent)} xu</strong> tiền thuê
            cho <b>{ownerName}</b>
            {place ? ` tại ${place}` : ""}
            {m.salary > 0 && (
              <>
                {" "}
                · <strong className="fPos">lương +{fmtMoney(m.salary)}</strong>
              </>
            )}
          </>
        ),
      };
    }

    if (m.shielded) {
      const ownerName =
        Number.isInteger(m.ownerId) && players?.[m.ownerId]
          ? m.ownerId === myId
            ? "bạn"
            : players[m.ownerId].name
          : "chủ đất";
      return {
        tier,
        tone: "shield",
        icon: "🛡️ ",
        body: (
          <>
            <b>{item.name}</b> dùng khiên miễn thuê của <b>{ownerName}</b>
            {place ? ` tại ${place}` : ""}
          </>
        ),
      };
    }

    if (m.salary > 0) {
      return {
        tier,
        tone: "chance",
        icon: "💰 ",
        body: (
          <>
            <b>{item.name}</b> qua trạm{" "}
            <strong className="fPos">+{fmtMoney(m.salary)} xu</strong>
            {place ? ` · ${place}` : ""}
          </>
        ),
      };
    }
  }

  return {
    tier,
    tone: tier === 3 ? "major" : "normal",
    icon: null,
    body: (
      <>
        <b>{item.name}</b> {item.text}
      </>
    ),
  };
}

export const ActivityFeedStack = memo(function ActivityFeedStack({
  feed,
  players,
  myId,
  face,
  feedIcon,
  onSelect,
  onReact,
}) {
  const [entries, setEntries] = useState([]);
  const [openFid, setOpenFid] = useState(null);
  const seenRef = useRef(new Set());
  const dismissedRef = useRef(new Set());
  const exitingTimersRef = useRef({});
  const autoTimersRef = useRef({});
  const openFidRef = useRef(null);
  openFidRef.current = openFid;

  const scheduleExit = (fid) => {
    if (autoTimersRef.current[fid]) {
      clearTimeout(autoTimersRef.current[fid]);
      delete autoTimersRef.current[fid];
    }
    dismissedRef.current.add(fid);
    if (openFidRef.current === fid) setOpenFid(null);
    if (exitingTimersRef.current[fid]) return;
    exitingTimersRef.current[fid] = setTimeout(() => {
      delete exitingTimersRef.current[fid];
      setEntries((cur) => cur.filter((x) => x.item.fid !== fid));
    }, 380);
  };

  const pauseAutoFade = (fid) => {
    if (autoTimersRef.current[fid]) {
      clearTimeout(autoTimersRef.current[fid]);
      delete autoTimersRef.current[fid];
    }
  };

  const scheduleAutoFade = (fid, delayMs = 5000) => {
    if (autoTimersRef.current[fid] || dismissedRef.current.has(fid)) return;
    if (openFidRef.current === fid) return;
    autoTimersRef.current[fid] = setTimeout(() => {
      delete autoTimersRef.current[fid];
      if (openFidRef.current === fid) return;
      setEntries((cur) =>
        cur.map((e) => (e.item.fid === fid ? { ...e, exiting: true } : e)),
      );
      scheduleExit(fid);
    }, delayMs);
  };

  const toggleReactBar = (fid) => {
    setOpenFid((cur) => {
      if (cur === fid) {
        scheduleAutoFade(fid, 3000);
        return null;
      }
      if (cur !== null) scheduleAutoFade(cur, 3000);
      pauseAutoFade(fid);
      return fid;
    });
  };

  const handlePickEmoji = (fid, emoji) => {
    onReact?.(fid, emoji);
    setOpenFid(null);
    scheduleAutoFade(fid, 2500);
  };

  useEffect(() => {
    const others = (feed || []).filter(
      (item) =>
        item &&
        item.id !== myId &&
        item.fid &&
        !dismissedRef.current.has(item.fid),
    );
    // Keep newest 3 in chronological order: oldest at top, newest at bottom
    const latestThree = others.slice(0, 3).reverse();
    const latestIds = new Set(latestThree.map((it) => it.fid));

    setEntries((prev) => {
      const prevMap = new Map(prev.map((e) => [e.item.fid, e]));
      const prevActiveIds = new Set(
        prev.filter((e) => !e.exiting).map((e) => e.item.fid),
      );
      const hasNew = latestThree.some((it) => !prevActiveIds.has(it.fid));
      const sameLength =
        prev.filter((e) => !e.exiting).length === latestThree.length;
      if (!hasNew && sameLength) {
        // Keep reaction counts fresh on currently visible entries
        let changed = false;
        const updated = prev.map((e) => {
          const freshItem = latestThree.find((it) => it.fid === e.item.fid);
          if (freshItem && freshItem !== e.item) {
            changed = true;
            return { ...e, item: freshItem };
          }
          return e;
        });
        return changed ? updated : prev;
      }

      const next = [];
      // Keep items that just fell off briefly so they smoothly animate out upward
      for (const old of prev) {
        if (old.exiting) {
          next.push(old);
        } else if (!latestIds.has(old.item.fid)) {
          const eid = old.item.fid;
          next.push({ ...old, exiting: true });
          scheduleExit(eid);
        }
      }
      for (const it of latestThree) {
        const existing = prevMap.get(it.fid);
        const isFresh =
          !existing && seenRef.current.size > 0 && !seenRef.current.has(it.fid);
        next.push({ item: it, exiting: false, fresh: isFresh });
        seenRef.current.add(it.fid);
        scheduleAutoFade(it.fid);
      }
      return next;
    });
  }, [feed, myId]);

  useEffect(() => {
    return () => {
      Object.values(exitingTimersRef.current).forEach(clearTimeout);
      exitingTimersRef.current = {};
      Object.values(autoTimersRef.current).forEach(clearTimeout);
      autoTimersRef.current = {};
    };
  }, []);

  if (!entries.length) return null;
  const activeEntries = entries.filter((e) => !e.exiting);

  return (
    <div className="activityFeedStack" aria-live="polite">
      {entries.map(({ item, exiting, fresh }) => {
        const activeIdx = activeEntries.findIndex(
          (e) => e.item.fid === item.fid,
        );
        const ageRank = exiting
          ? 3
          : Math.max(0, activeEntries.length - 1 - activeIdx);
        const detail = formatFeedDetail(item, players, myId);
        const isOpen = openFid === item.fid && !exiting;
        return (
          <div
            key={item.fid}
            className={
              "feedStackItem" +
              (exiting ? " isExiting" : "") +
              (fresh ? " isEntering" : "") +
              (isOpen ? " isReactOpen" : "") +
              " age-" +
              ageRank +
              " tier-" +
              detail.tier +
              " tone-" +
              detail.tone
            }
          >
            <button
              type="button"
              className="liveFeed"
              onClick={() => toggleReactBar(item.fid)}
              title="Chạm để thả biểu cảm"
            >
              {face(item.id)} {detail.icon ?? feedIcon(item)}
              {detail.body}
            </button>
            {isOpen && (
              <div className="feedReactPop" role="group" aria-label="Thả biểu cảm">
                {FEED_REACTIONS.map((emoji) => {
                  const users = item.reactions?.[emoji] || [];
                  const mine = users.includes(myId);
                  return (
                    <button
                      key={emoji}
                      type="button"
                      className={"feedReactBtn" + (mine ? " on" : "")}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePickEmoji(item.fid, emoji);
                      }}
                    >
                      <span>{emoji}</span>
                      {users.length > 0 && <small>{users.length}</small>}
                    </button>
                  );
                })}
                {Number.isInteger(item.pos) && (
                  <button
                    type="button"
                    className="feedReactBtn jump"
                    title="Xem ô trên bản đồ"
                    aria-label="Xem ô trên bản đồ"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(item.pos);
                      setOpenFid(null);
                      scheduleAutoFade(item.fid, 2000);
                    }}
                  >
                    📍
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
});

export const ReactionNoticeToast = memo(function ReactionNoticeToast({
  avatar,
  notice,
  onClose,
}) {
  if (!notice) return null;
  return (
    <button
      type="button"
      className="reactionNoticeToast"
      onClick={onClose}
      aria-live="polite"
      title="Chạm để đóng"
    >
      {avatar}
      <span className="reactNoticeEmoji">{notice.emoji}</span>
      <span className="reactNoticeText">
        <b>{notice.fromName}</b> đã thả <b>{notice.emoji}</b> cho hoạt động của bạn!
      </span>
    </button>
  );
});

export const FloatingDeltas = memo(function FloatingDeltas({ items }) {
  if (!items?.length) return null;
  return (
    <div className="floatLayer" aria-hidden="true">
      {items.map((it) => (
        <span key={it.id} className={"floatPill " + it.tone}>
          {it.text}
        </span>
      ))}
    </div>
  );
});

const CONFETTI_COLORS = [
  "#ffcf48",
  "#18c96e",
  "#ff6b8b",
  "#38bdf8",
  "#f97316",
  "#a855f7",
];

export const ConfettiBurst = memo(function ConfettiBurst({ burstKey, banner }) {
  if (!burstKey) return null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <div className="confettiOverlay" key={burstKey} aria-hidden="true">
      {banner && <div className="celebrateBanner">{banner}</div>}
      {!reduced &&
        Array.from({ length: 22 }, (_, i) => {
          const left = ((i * 37) % 92) + 4;
          const delay = (i % 6) * 0.06;
          const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
          return (
            <i
              key={i}
              className="confettiPiece"
              style={{
                left: left + "%",
                background: col,
                animationDelay: delay + "s",
              }}
            />
          );
        })}
    </div>
  );
});
