import React, { useState, useEffect, useRef, memo } from "react";
import { ITEM_DEFS } from "./game.js";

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

export function useRollingNumber(target, duration = 420) {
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

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
  }, [target, duration]);

  return { val, flash };
}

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

export const DiceToast = memo(function DiceToast({ dice, active }) {
  if (!active || !dice?.length) return null;
  const sum = dice[0] + dice[1];
  const isDouble = dice[0] === dice[1];
  return (
    <div className="diceShowcase" aria-hidden="true">
      <div className={"dicePair" + (isDouble ? " isDouble" : "")}>
        <DieFace value={dice[0]} rolling />
        <DieFace value={dice[1]} rolling />
      </div>
      <div className="diceSumTag">
        <b>{sum} bước</b>
        {isDouble ? (
          <span>✨ ĐỔ ĐÔI!</span>
        ) : sum >= 10 ? (
          <span>🔥 ĐIỂM CAO!</span>
        ) : null}
      </div>
    </div>
  );
});

export const CardPopup = memo(function CardPopup({ card }) {
  if (!card) return null;
  const isChance = card.kind === "chance";
  const sign = card.cash > 0 ? "+" : "";
  return (
    <div
      className={"cardFlipToast " + (isChance ? "chance" : "risk")}
      aria-hidden="true"
    >
      <div className="cardBadge">
        {isChance ? "🍀 THẺ CƠ HỘI" : "⛈️ THẺ BIẾN CỐ"}
      </div>
      <b>{card.title}</b>
      <small>{card.desc}</small>
      <div className="cardRewards">
        {card.cash !== 0 && (
          <span>
            {sign}
            {card.cash.toLocaleString("vi-VN")} xu
          </span>
        )}
        {card.stamina > 0 && <span>⚡ +{card.stamina} thể lực</span>}
        {card.item && ITEM_DEFS[card.item] && (
          <span>
            {ITEM_DEFS[card.item].icon} +1 {ITEM_DEFS[card.item].name}
          </span>
        )}
      </div>
    </div>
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
