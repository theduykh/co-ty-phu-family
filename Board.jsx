import React, {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  memo,
} from "react";
import { names, tiles, colors, houseTier } from "./game.js";
import { paint } from "./delta.js";
import {
  WIDTH,
  HEIGHT,
  rivers,
  channels,
  point,
  landmarks,
  plots,
  bridges,
  PROJECT_SITES,
} from "./geography.js";
const boatClip =
  "M0 0h" +
  WIDTH +
  "v" +
  HEIGHT +
  "H0Z " +
  bridges.map((b) => "M" + b.corners.join("L") + "Z").join(" ");
const sparks = channels.flatMap(({ points }) =>
  [0.22, 0.54, 0.81].map((f) => points[Math.floor(f * points.length)]),
);
import { loadModels, loadCharacters, looksSignature } from "./terrain.js";
import { ChibiSvg, memberPhoto } from "./avatars.jsx";

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const home = 1.63;
export const DICE_MS = 1100;
const STEP_MS = 350;
const skipMotion = () =>
  document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches;

// A step starts the CSS transition. Keep the last step active until it lands.
export function travel(from, to, onStep, onFinish) {
  const count = (to - from + tiles.length) % tiles.length;
  if (!count || count > 12 || skipMotion()) {
    onStep(to);
    onFinish();
    return;
  }
  let moved = 0;
  function advance() {
    if (moved === count) return onFinish();
    if (skipMotion()) {
      onStep(to);
      return onFinish();
    }
    onStep((from + ++moved) % tiles.length, moved - 1);
    timer = setTimeout(advance, STEP_MS);
  }
  let timer = setTimeout(advance, DICE_MS);
  return () => clearTimeout(timer);
}
const moneyShort = (n) =>
  Math.abs(n) >= 1000000
    ? (n / 1000000).toFixed(1).replace(".0", "") + "M"
    : Math.abs(n) >= 1000
      ? Math.round(n / 1000) + "k"
      : String(n);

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

const mooredSpots = channels
  .slice(0, 4)
  .map(({ points }) => points[Math.floor(points.length * 0.48)]);

const Boats = memo(function Boats({ boats, fallbackSvg, lite }) {
  const reduced =
    lite || matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    return mooredSpots.map(([bx, by], i) => {
      const img = boats?.[i % (boats?.length || 1)];
      if (!img && !fallbackSvg) return null;
      return (
        <g key={"m-" + i} transform={`translate(${bx} ${by})`}>
          <ellipse cx="1" cy="1.2" rx="8.8" ry="2.9" fill="#0d525c59" />
          {img ? (
            <image href={img} x="-14" y="-19" width="28" height="28" />
          ) : (
            <g aria-hidden="true">
              <path d="M-8 0 Q0 3.5 9 0 L6 -2.6 H-6 Z" fill="#8c4a23" />
              <ellipse cx="0" cy="-1.8" rx="4.2" ry="2" fill="#e6b86a" />
            </g>
          )}
        </g>
      );
    });
  }
  return rivers.slice(0, 4).map(([path], i) =>
    [0, 1, 2, 3].map((j) => {
      const duration = 82 + i * 9 + (j % 2) * 6,
        phase = (j + 0.25 + i * 0.19) / 4;
      const img = boats?.[(i + j) % boats.length];
      if (!img && !fallbackSvg) return null;
      return (
        <g key={i + "-" + j}>
          <animateMotion
            dur={duration + "s"}
            path={path}
            begin={-duration * phase + "s"}
            repeatCount="indefinite"
          />
          <path
            d="M-5 0l-13 -3.2m13 4.2l-12 1.4"
            fill="none"
            stroke="#d9fff5"
            strokeWidth=".75"
            opacity="0.85"
          />
          <ellipse cx="1" cy="1.2" rx="8.8" ry="2.9" fill="#0d525c59" />
          {img ? (
            <image href={img} x="-14" y="-19" width="28" height="28" />
          ) : (
            <g aria-hidden="true">
              <path d="M-8 0 Q0 3.5 9 0 L6 -2.6 H-6 Z" fill="#8c4a23" />
              <ellipse cx="0" cy="-1.8" rx="4.2" ry="2" fill="#e6b86a" />
            </g>
          )}
        </g>
      );
    }),
  );
});

const WaterAndSkyLife = memo(function WaterAndSkyLife({ night, lite }) {
  const reduced =
    lite || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const visibleSparks = lite
    ? sparks.filter((_, idx) => idx % 3 === 0)
    : sparks;
  return (
    <g className="ambientWorld" aria-hidden="true">
      {visibleSparks.map(([sx, sy], idx) => (
        <ellipse
          key={idx}
          cx={sx}
          cy={sy}
          rx="5.5"
          ry="1.1"
          fill={night ? "#ffe89e99" : "#ffffffb8"}
          className={reduced ? undefined : "riverSpark"}
          style={reduced ? undefined : { animationDelay: idx * -0.7 + "s" }}
        />
      ))}

      {night &&
        landmarks
          .filter((p) => p[2] === "lighthouse")
          .map(([x, y]) => (
            <g key={x} transform={`translate(${x} ${y - 16})`}>
              <circle
                r="6"
                fill="#fff4a678"
                className={reduced ? undefined : "beaconGlow"}
              />
              <path
                d="M0 0 L26 -9 L26 9 Z"
                fill="#ffe98530"
                className={reduced ? undefined : "beaconBeam"}
              />
            </g>
          ))}
      {/* Soft drifting cloud shadows & white Mekong egrets */}
      {!reduced && (
        <>
          {[
            [570, 295, 46, 17, "54s", "0s"],
            [1260, 810, 56, 20, "68s", "-22s"],
            [1740, 495, 42, 15, "60s", "-37s"],
          ].map(([cx, cy, rx, ry, dur, begin], idx) => (
            <ellipse
              key={idx}
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              fill={night ? "#06202a1c" : "#0d4a3e12"}
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                from="-160 -20"
                to="240 35"
                dur={dur}
                begin={begin}
                repeatCount="indefinite"
              />
            </ellipse>
          ))}
          <g opacity="0.82">
            <animateTransform
              attributeName="transform"
              type="translate"
              from="260 1090"
              to="1950 280"
              dur="44s"
              repeatCount="indefinite"
            />
            {[
              [0, 0],
              [-7, 4],
              [-5, -5],
            ].map(([bx, by], idx) => (
              <path
                key={idx}
                transform={`translate(${bx} ${by})`}
                d="M-3.2 0.8 Q-1.5 -1.8 0 0.3 Q1.5 -1.8 3.2 0.8"
                fill="none"
                stroke="#fffef8"
                strokeWidth="1.05"
                strokeLinecap="round"
              />
            ))}
          </g>
        </>
      )}
    </g>
  );
});

function Portrait({ id, src, r, className }) {
  return (
    <g className={className} transform={"scale(" + r / 10 + ")"}>
      <circle cy="1.2" r="10.7" fill="#12383255" />
      <circle r="10" fill="white" stroke={colors[id]} strokeWidth="1.6" />
      {src ? (
        <image
          href={src}
          x="-9"
          y="-9"
          width="18"
          height="18"
          clipPath="url(#portrait-disc)"
          preserveAspectRatio="xMidYMid slice"
        />
      ) : (
        <text
          y="3.4"
          fontSize="10"
          fontWeight="bold"
          textAnchor="middle"
          fill={colors[id]}
        >
          {names[id][0]}
        </text>
      )}
    </g>
  );
}

const Markers = memo(
  function Markers({ lots, wide, night, photos }) {
    return tiles.map((t) => {
      const d = lots[t.i],
        color = d
          ? colors[d.id]
          : t.price
            ? "#fffcdf"
            : t.type === "Biến cố"
              ? "#fc8960"
              : "#ffcc46";
      return (
        <g
          key={t.i}
          transform={"translate(" + t.x + " " + t.y + ")"}
        >
          {d && plots[t.i] && (
            <g
              transform={
                "translate(" +
                (plots[t.i][0] - t.x + (plots[t.i][0] < t.x ? -10 : 10)) +
                " " +
                (plots[t.i][1] - t.y + 5) +
                ")"
              }
            >
              <title>{names[d.id]}</title>
              <Portrait
                className="lotOwner"
                id={d.id}
                src={photos[d.id]}
                r={wide ? 9 : 7.5}
              />
            </g>
          )}
          {night && d && d.level > 0 && (
            <circle r="10.5" cy="-3" fill="#ffd96636" />
          )}
          <circle r="6.8" cy="1.5" fill="#805431" />
          <circle data-tile={t.i} r="6.6" fill={color} stroke="#fffef6" strokeWidth=".85" />
          {!wide && (
            <text
              y="2"
              textAnchor="middle"
              fontSize={d ? "4.6" : "5.6"}
              fontWeight="850"
              fill={d ? "white" : "#173f40"}
            >
              {d
                ? "+" + d.level
                : t.price
                  ? t.i
                  : t.type === "Cơ hội"
                    ? "★"
                    : t.type === "Biến cố"
                      ? "!"
                      : "₫"}
            </text>
          )}
        </g>
      );
    });
  },
  (prev, next) =>
    prev.markersKey === next.markersKey &&
    prev.wide === next.wide &&
    prev.photos === next.photos &&
    prev.night === next.night,
);

const AMBIENT_LINES = {
  sea: ["🌊 Gió biển mát ghê!", "🦀 Ghé biển hóng gió!", "⛵ Sóng vỗ rì rào~"],
  garden: [
    "🥥 Dừa ngọt mát lành!",
    "🌺 Hương hoa thơm quá!",
    "🍃 Mát rượi bóng dừa~",
  ],
  market: [
    "🛍️ Chợ quê nhộn nhịp!",
    "🍬 Mua kẹo dừa thôi!",
    "🏮 Phố chợ đông vui!",
  ],
  auto: ["🤖 Đang dạo Xứ Dừa~", "🧭 Đi tuần gom đất!", "🛵 Vi vu khắp tỉnh~"],
  home: ["🏡 Đất nhà mình đây!", "✨ Chăm chút cơ ngơi!"],
};

function pickAmbientLine(player, tile, lot) {
  if (lot && lot.id === player.id) {
    return AMBIENT_LINES.home[player.rolls % AMBIENT_LINES.home.length];
  }
  const place = tile?.place || "";
  if (place.includes("Biển") || place.includes("Cồn")) {
    return AMBIENT_LINES.sea[
      (player.id + player.rolls) % AMBIENT_LINES.sea.length
    ];
  }
  if (place.includes("Vườn") || place.includes("Cái Mơn")) {
    return AMBIENT_LINES.garden[
      (player.id + player.rolls) % AMBIENT_LINES.garden.length
    ];
  }
  if (place.includes("Chợ")) {
    return AMBIENT_LINES.market[
      (player.id + player.rolls) % AMBIENT_LINES.market.length
    ];
  }
  return AMBIENT_LINES.auto[
    (player.id + player.rolls) % AMBIENT_LINES.auto.length
  ];
}

function Board({
  s,
  id,
  pick,
  step,
  walking,
  selected,
  profiles,
  portraitIds,
  online = [],
  topIconByPlayer = {},
  activeMood: activeMoodProp,
  liteFx = false,
  onBusts,
  onInspectMember,
  onMapFx,
}) {
  const p = tiles[step],
    target = tiles[selected] ?? p;
  const area = useRef(),
    worldRef = useRef(),
    canvas = useRef(),
    points = useRef(new Map()),
    start = useRef();
  const [size, resize] = useState({ w: 360, h: 400 }),
    [view, set] = useState({ x: target.x, y: target.y, z: home }),
    [assets, ready] = useState(null),
    [chars, setChars] = useState(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const walkingRef = useRef(walking);
  walkingRef.current = walking;

  const applyWorldDom = (v, isDragging) => {
    const el = worldRef.current;
    if (!el) return;
    const { w: cw, h: ch } = sizeRef.current;
    const curTx = cw / 2 - v.x * v.z;
    const curTy = ch / 2 - v.y * v.z;
    el.style.transition = isDragging
      ? "none"
      : walkingRef.current
        ? "transform var(--step-time) linear"
        : "transform 180ms ease-out";
    el.style.transform =
      "translate3d(" + curTx + "px," + curTy + "px,0) scale(" + v.z + ")";
  };

  // Peer step-by-step animated positions & live map choreography
  const [peerPos, setPeerPos] = useState(() => s.players.map((pl) => pl.pos));
  const [peerWalking, setPeerWalking] = useState({});
  const [bubbles, setBubbles] = useState({});
  const [flights, setFlights] = useState([]);
  const [bursts, setBursts] = useState([]);
  const lastFidRef = useRef(null);
  const peerTimersRef = useRef({});
  const peerPosRef = useRef(peerPos);
  peerPosRef.current = peerPos;

  const { w, h } = size;
  const [crowd, setCrowd] = useState(null);
  const overview = Math.min(w / WIDTH, h / HEIGHT);
  const center = { x: WIDTH / 2, y: HEIGHT / 2 };
  const wide = view.z < 1;
  const activeMood = activeMoodProp || vnAutoMood();
  const isNight = activeMood === "night";
  const isDusk = activeMood === "dusk";

  const focus = (t, z = home) => {
    const next = { x: t.x, y: t.y, z };
    viewRef.current = next;
    set(next);
  };
  const looks = s.players.map((pl, idx) => pl.look ?? profiles?.[idx]?.look);
  const lookSig = looksSignature(looks);
  const photos = useMemo(
    () =>
      names.map(
        (_, i) =>
          memberPhoto(i, profiles?.[i], portraitIds) || chars?.bust?.[i],
      ),
    [profiles, portraitIds, chars],
  );
  const onlineSet = useMemo(() => new Set(online), [online]);

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => {
      const nextSize = { w: e.contentRect.width, h: e.contentRect.height };
      resize((prev) =>
        prev.w === nextSize.w && prev.h === nextSize.h ? prev : nextSize,
      );
    });
    ro.observe(area.current);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    focus(target, viewRef.current.z < 1 ? home : viewRef.current.z);
  }, [target]);

  useEffect(() => {
    let mounted = true;
    loadModels(id, looks).then((a) => {
      if (!mounted) return;
      ready(a);
      if (a?.chars) {
        setChars(a.chars);
        onBusts?.(a.chars.bust);
      }
    });
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => {
    let mounted = true;
    loadCharacters(looks).then((c) => {
      if (!mounted || !c) return;
      setChars(c);
      onBusts?.(c.bust);
    });
    return () => {
      mounted = false;
    };
  }, [lookSig]);

  const lotsKey = s.lots
    .map((l) => (l ? l.id + "-" + houseTier(l.level) : ""))
    .join(",");
  const markersKey = s.lots
    .map((l) => (l ? l.id + ":" + l.level : ""))
    .join(",");
  useEffect(() => {
    if (assets) paint(canvas.current, s.lots, assets.sprite, s.project);
  }, [assets, lotsKey, s.project?.completed?.length, s.project?.current > 0]);

  // Helper to show a speech/action bubble above any of the 13 members
  const pushBubble = (pid, text, tone = "normal", ttl = 3800) => {
    const key = Date.now() + "-" + Math.random();
    setBubbles((prev) => ({
      ...prev,
      [pid]: { text, tone, key },
    }));
    setTimeout(() => {
      setBubbles((prev) => {
        if (prev[pid]?.key !== key) return prev;
        const next = { ...prev };
        delete next[pid];
        return next;
      });
    }, ttl);
  };

  const pushBurst = (tileIdx, kind, label = "", ttl = 1800) => {
    const tile = tiles[tileIdx];
    if (!tile) return;
    const bid = Date.now() + "-" + Math.random();
    setBursts((prev) => [
      ...prev.slice(-10),
      { bid, x: tile.x, y: tile.y, kind, label },
    ]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.bid !== bid));
    }, ttl);
  };

  const pushFlight = (fromXY, toXY, icon, label = "", ttl = 1250) => {
    if (!fromXY || !toXY) return;
    const flId = Date.now() + "-" + Math.random();
    setFlights((prev) => [
      ...prev.slice(-8),
      {
        flId,
        fx: fromXY[0],
        fy: fromXY[1],
        tx: toXY[0],
        ty: toXY[1],
        icon,
        label,
      },
    ]);
    setTimeout(() => {
      setFlights((prev) => prev.filter((f) => f.flId !== flId));
    }, ttl);
  };

  // Animate step-by-step road movement for all 12 other family members (online OR auto!)
  useEffect(() => {
    s.players.forEach((pl) => {
      if (pl.id === id) return;
      const pending = peerTimersRef.current[pl.id];
      if (pending?.to === pl.pos) return;
      pending?.cancel();
      delete peerTimersRef.current[pl.id];
      const cur = peerPosRef.current[pl.id] ?? pl.pos;
      if (cur === pl.pos) {
        if (pending) setPeerWalking((prev) => ({ ...prev, [pl.id]: false }));
        return;
      }
      const cancel = travel(
        cur,
        pl.pos,
        (nextTile, index) => {
          if (index === 0)
            setPeerWalking((prev) => ({ ...prev, [pl.id]: true }));
          setPeerPos((prev) => {
            const next = [...prev];
            next[pl.id] = nextTile;
            return next;
          });
        },
        () => {
          delete peerTimersRef.current[pl.id];
          setPeerWalking((prev) => ({ ...prev, [pl.id]: false }));
          // Friendly wave if landing on a tile occupied by another family member!
          const mate = s.players.find(
            (other) => other.id !== pl.id && other.pos === pl.pos,
          );
          if (mate) {
            pushBubble(mate.id, "👋 Chào " + pl.name + "!", "warm", 2600);
          }
        },
      );
      if (cancel) peerTimersRef.current[pl.id] = { to: pl.pos, cancel };
    });
  }, [s.players.map((pl) => pl.pos).join(",")]);

  useEffect(() => {
    return () => {
      Object.values(peerTimersRef.current).forEach((t) => t.cancel());
      peerTimersRef.current = {};
    };
  }, []);

  // Actor Director: watch new s.feed entries and choreograph map bubbles, bursts & coin flights!
  const topFid = s.feed?.[0]?.fid ?? 0;
  useEffect(() => {
    if (lastFidRef.current === null) {
      lastFidRef.current = topFid;
      // Show latest fresh event bubble if it happened within the last 12 seconds
      const latest = s.feed?.[0];
      if (latest && Date.now() - (latest.at || 0) < 12000) {
        pushBubble(
          latest.id,
          (latest.auto ? "🤖 " : "🎲 ") + latest.text.slice(0, 26),
          "normal",
          3200,
        );
      }
      return;
    }
    if (topFid <= lastFidRef.current) return;
    const fresh = (s.feed || [])
      .filter((item) => item.fid > lastFidRef.current)
      .reverse();
    lastFidRef.current = topFid;

    fresh.forEach((item) => {
      const m = item.meta || {};
      const actor = s.players[item.id];
      if (!actor) return;
      onMapFx?.(item);

      if (item.kind === "roll") {
        const diceTxt = m.dice ? `🎲 ${m.dice[0]}+${m.dice[1]}` : "🎲";
        const prefix = item.auto ? "🤖 " : "";
        let outcome = "";
        let tone = "normal";
        if (m.rent > 0) {
          outcome = ` · 💸 -${moneyShort(m.rent)}`;
          tone = "warn";
        } else if (m.shielded) {
          outcome = " · 🛡️ Chặn thuê!";
          tone = "good";
        } else if (m.card) {
          outcome = ` · ${m.card.kind === "chance" ? "🍀" : "⛈️"} ${m.card.title}`;
          tone = m.card.kind === "chance" ? "good" : "warn";
        } else if (m.salary > 0) {
          outcome = ` · 💰 +${moneyShort(m.salary)}`;
          tone = "good";
        }
        const travelMs = skipMotion()
          ? 0
          : DICE_MS + Math.min(12, m.steps || 4) * STEP_MS;
        setTimeout(
          () =>
            pushBubble(
              item.id,
              prefix + diceTxt,
              "normal",
              Math.max(4100, travelMs + 900),
            ),
          skipMotion() ? 0 : DICE_MS,
        );
        const destIdx = Number.isInteger(m.to) ? m.to : item.pos;
        setTimeout(() => {
          if (outcome) {
            pushBubble(item.id, prefix + diceTxt + outcome, tone, 4100);
          }
          pushBurst(
            destIdx,
            "ripple",
            m.delta ? (m.delta > 0 ? "+" : "") + moneyShort(m.delta) : "",
          );
          if (
            m.rent > 0 &&
            Number.isInteger(m.ownerId) &&
            s.players[m.ownerId]
          ) {
            const fromT = tiles[destIdx];
            const ownerT = tiles[s.players[m.ownerId].pos];
            pushFlight(
              [fromT.x, fromT.y - 10],
              [ownerT.x, ownerT.y - 14],
              "🪙",
              "+" + moneyShort(m.rent),
            );
            pushBubble(
              m.ownerId,
              `💰 +${moneyShort(m.rent)} tiền thuê!`,
              "good",
              3400,
            );
          }
        }, travelMs);
      } else if (item.kind === "invest") {
        const lotIdx = Number.isInteger(m.lotIdx) ? m.lotIdx : item.pos;
        const milestone =
          m.level >= 10 &&
          (m.level % 25 === 0 || m.level === 10 || m.level === 100);
        pushBubble(
          item.id,
          m.bought
            ? "🏡 Mua đất mới!"
            : (milestone ? "🎉 " : "🔨 ") + "Nâng +" + m.level + "!",
          "good",
          3800,
        );
        pushBurst(
          lotIdx,
          milestone ? "celebrate" : "build",
          m.bought ? "MỚI!" : "+" + m.level + " ✨",
          2100,
        );
      } else if (item.kind === "gift") {
        const fromT = tiles[actor.pos];
        const targetPl = Number.isInteger(m.toId) ? s.players[m.toId] : null;
        pushBubble(
          item.id,
          `🎁 Tặng ${moneyShort(m.amount || 0)} xu!`,
          "good",
          3800,
        );
        if (targetPl) {
          const toT = tiles[targetPl.pos];
          pushFlight(
            [fromT.x, fromT.y - 12],
            [toT.x, toT.y - 14],
            "🎁",
            "+" + moneyShort(m.amount || 0),
          );
          pushBubble(
            targetPl.id,
            `💝 Nhận quà từ ${actor.name}!`,
            "good",
            4000,
          );
        }
      } else if (item.kind === "market") {
        const lotIdx = Number.isInteger(m.lotIdx) ? m.lotIdx : item.pos;
        if (m.sub === "buy") {
          pushBubble(item.id, "🤝 Mua lại đất!", "good", 3800);
          pushBurst(lotIdx, "celebrate", "ĐỔI CHỦ!");
          if (Number.isInteger(m.peerId) && s.players[m.peerId]) {
            const fromT = tiles[actor.pos];
            const sellerT = tiles[s.players[m.peerId].pos];
            pushFlight(
              [fromT.x, fromT.y - 12],
              [sellerT.x, sellerT.y - 14],
              "🪙",
              "+" + moneyShort(m.price || 0),
            );
          }
        } else if (m.sub === "bank") {
          pushBubble(item.id, "🏦 Bán cho ngân hàng!", "good", 3500);
          pushBurst(lotIdx, "ripple", "ĐÃ BÁN");
        } else {
          pushBubble(item.id, "🏪 Đăng bán đất!", "normal", 3500);
          pushBurst(lotIdx, "ripple", "RAO BÁN");
        }
      } else if (item.kind === "project") {
        const site = PROJECT_SITES[m.projectId] || [286, 152];
        const fromT = tiles[actor.pos];
        pushBubble(
          item.id,
          m.done ? `🎆 Hoàn thành ${m.projectName}!` : `🏗️ Góp xây (${m.pct}%)`,
          "good",
          4200,
        );
        pushFlight(
          [fromT.x, fromT.y - 12],
          [site[0], site[1] - 8],
          m.done ? "🎆" : "🏗️",
          m.done ? "HOÀN THÀNH!" : m.pct + "%",
        );
      } else if (item.kind === "item") {
        pushBubble(item.id, `${m.icon || "🎒"} Dùng vật phẩm!`, "good", 3200);
        pushBurst(actor.pos, "ripple", m.icon || "✨");
      } else if (item.kind === "quest") {
        pushBubble(
          item.id,
          `✨ +${moneyShort(m.reward || 0)} thưởng NV!`,
          "good",
          3400,
        );
      }
    });
  }, [topFid]);

  // Subtle ambient family chatter every 8.5s (skipped in liteFx mobile eco mode to avoid idle SVG repaints)
  useEffect(() => {
    if (liteFx || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    let cursor = 0;
    const timer = setInterval(() => {
      if (document.hidden || s.paused) return;
      const member = s.players[cursor % s.players.length];
      cursor++;
      if (!member) return;
      setBubbles((prev) => {
        if (prev[member.id]) return prev;
        const tIdx =
          member.id === id
            ? step
            : (peerPosRef.current[member.id] ?? member.pos);
        const text = pickAmbientLine(member, tiles[tIdx], s.lots[tIdx]);
        const key = "amb-" + Date.now();
        setTimeout(() => {
          setBubbles((cur) => {
            if (cur[member.id]?.key !== key) return cur;
            const copy = { ...cur };
            delete copy[member.id];
            return copy;
          });
        }, 2900);
        return { ...prev, [member.id]: { text, tone: "ambient", key } };
      });
    }, 8500);
    return () => clearInterval(timer);
  }, [id, s.paused, liteFx]);

  function contact() {
    const [a, b = a] = points.current.values(),
      box = area.current.getBoundingClientRect();
    return {
      x: (a.x + b.x) / 2 - box.left - w / 2,
      y: (a.y + b.y) / 2 - box.top - h / 2,
      len: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }
  function down(e) {
    setCrowd((prev) => (prev === null ? prev : null));
    points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    area.current.setPointerCapture(e.pointerId);
    const curView = viewRef.current;
    start.current = {
      ...contact(),
      view: curView,
      moved: points.current.size > 1,
    };
    applyWorldDom(curView, true);
  }
  function move(e) {
    if (!points.current.has(e.pointerId)) return;
    points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const a = start.current,
      b = contact(),
      v = a.view;
    if (!a.moved && Math.hypot(b.x - a.x, b.y - a.y) < 6) return;
    a.moved = true;
    const z = clamp(a.len ? (v.z * b.len) / a.len : v.z, overview, 4);
    const next = {
      x: clamp(v.x + a.x / v.z - b.x / z, 0, WIDTH),
      y: clamp(v.y + a.y / v.z - b.y / z, 0, HEIGHT),
      z,
    };
    const prevWide = viewRef.current.z < 1;
    viewRef.current = next;
    applyWorldDom(next, true);
    if (z < 1 !== prevWide) {
      set(next);
    }
  }

  const actorPositions = useMemo(() => {
    const byTile = new Map();
    for (const a of s.players) {
      const tIdx = a.id === id ? step : (peerPos[a.id] ?? a.pos);
      const list = byTile.get(tIdx) ?? [];
      list.push(a);
      byTile.set(tIdx, list);
    }
    return [...byTile]
      .flatMap(([tIdx, peers]) => {
        const a =
          peers.find((p) => p.id === id) ??
          peers.find((p) => peerWalking[p.id] || bubbles[p.id]) ??
          peers[0];
        const tile = tiles[tIdx];
        const visible = !wide && peers.length <= 3 ? peers : [a];
        return visible.map((member, i) => ({
          a: member,
          tIdx,
          peers,
          grouped: visible.length < peers.length,
          x: tile.x + (i - (visible.length - 1) / 2) * 24,
          y: tile.y - (wide ? 0 : 6),
        }));
      })
      .sort((u, v) => u.y - v.y);
  }, [s.players, id, step, peerPos, peerWalking, bubbles, wide]);

  function up(e) {
    if (!points.current.has(e.pointerId)) return;
    const curView = viewRef.current;
    const wasMoved = start.current.moved;
    if (!wasMoved && e.type === "pointerup") {
      const b = contact(),
        x = curView.x + b.x / curView.z,
        y = curView.y + b.y / curView.z;
      const hitActor = [...actorPositions]
        .reverse()
        .find(({ x: ax, y: ay }) =>
          wide
            ? Math.hypot(x - ax, y - ay) <= 15
            : Math.abs(x - ax) <= 10 && y <= ay + 2 && y >= ay - 59,
        );
      const dist = (t) => {
        const d = Math.hypot(x - t.x, y - t.y);
        const site = plots[t.i];
        if (!site) return d;
        const [px, py] = site;
        const built = s.lots[t.i]?.level > 0;
        return Math.min(
          d,
          Math.hypot(
            Math.max(0, Math.abs(x - px) - 12),
            Math.max(0, y - py - 8, py - y - (built ? 25 : 8)),
          ),
        );
      };
      const tile = tiles.reduce((a, t) => (dist(a) < dist(t) ? a : t));
      const nearTile = dist(tile) * curView.z <= Math.max(22, curView.z * 7);
      if (nearTile && !(hitActor && !wide && y < hitActor.y - 29)) {
        pick(tile.i === step ? null : tile.i);
        focus(tile, wide ? home : curView.z);
        if (hitActor && hitActor.tIdx === tile.i)
          onInspectMember?.(hitActor.a.id);
        else onInspectMember?.(null);
      } else if (hitActor) {
        const actorTile = tiles[hitActor.tIdx];
        pick(hitActor.tIdx === step ? null : hitActor.tIdx);
        focus(actorTile, wide ? home : curView.z);
        onInspectMember?.(hitActor.a.id);
      } else if (wide) {
        onInspectMember?.(null);
        focus({ x: clamp(x, 0, WIDTH), y: clamp(y, 0, HEIGHT) });
      } else {
        onInspectMember?.(null);
      }
    }
    points.current.delete(e.pointerId);
    if (points.current.size) {
      start.current = { ...contact(), view: viewRef.current, moved: true };
    } else if (wasMoved) {
      set(viewRef.current);
      applyWorldDom(viewRef.current, false);
    } else {
      applyWorldDom(viewRef.current, false);
    }
  }

  const all = () => focus(center, overview);
  function back() {
    pick(null);
    onInspectMember?.(null);
    focus(p);
  }

  const tx = w / 2 - view.x * view.z,
    ty = h / 2 - view.y * view.z;
  const doneProjects = new Set((s.project?.completed || []).map((c) => c.id));

  return (
    <section
      className={"map mood-" + activeMood}
      ref={area}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      aria-label="Bản đồ Bến Tre. Kéo để xem, chụm hai ngón để thu phóng."
    >
      <div
        className="world"
        ref={worldRef}
        style={{
          width: WIDTH,
          height: HEIGHT,
          "--step-time": STEP_MS + "ms",
          transform:
            "translate3d(" + tx + "px," + ty + "px,0) scale(" + view.z + ")",
          transition: points.current.size
            ? "none"
            : walking
              ? "transform var(--step-time) linear"
              : "transform 180ms ease-out",
        }}
      >
        <canvas ref={canvas} />
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
          <defs>
            {!liteFx && (
              <clipPath id="boat-track">
                <path clipRule="evenodd" d={boatClip} />
              </clipPath>
            )}
            <clipPath id="portrait-disc">
              <circle r="9" />
            </clipPath>
          </defs>

          {/* Animated river boats & water/sky ambiance */}
          {liteFx ? (
            <g>
              <Boats boats={assets?.boats} fallbackSvg={!assets?.sprite} lite />
            </g>
          ) : (
            <g clipPath="url(#boat-track)">
              <Boats boats={assets?.boats} fallbackSvg={!assets?.sprite} />
            </g>
          )}
          <WaterAndSkyLife night={isNight} lite={liteFx} />

          {/* Cooperative project site badges */}
          {!wide &&
            Object.entries(PROJECT_SITES).map(([pid, [px, py, label]]) => {
              const isDone = doneProjects.has(pid);
              const isCur = s.project?.id === pid && s.project?.current > 0;
              if (!isDone && !isCur) return null;
              const pct = isDone
                ? "★"
                : Math.floor((s.project.current / s.project.target) * 100) +
                  "%";
              return (
                <g
                  key={pid}
                  transform={`translate(${px} ${py - (isDone ? 22 : 8)})`}
                >
                  <rect
                    x="-19"
                    y="-4.5"
                    width="38"
                    height="8.4"
                    rx="4.2"
                    fill={isDone ? "#fff3c4f2" : "#0b4f47e6"}
                    stroke={isDone ? "#d99416" : "#7be3c8"}
                    strokeWidth="0.7"
                  />
                  <text
                    y="1.2"
                    textAnchor="middle"
                    fontSize="3.7"
                    fontWeight="800"
                    fill={isDone ? "#6b3e00" : "#fffbe8"}
                  >
                    {pct + " " + label}
                  </text>
                </g>
              );
            })}

          <Markers
            lots={s.lots}
            photos={photos}
            markersKey={markersKey}
            wide={wide}
            night={isNight}
          />

          {/* Tile bursts (landing ripples, construction dust/hammer, level milestones) */}
          {bursts.map((b) => (
            <g
              key={b.bid}
              transform={`translate(${b.x} ${b.y})`}
              className={"mapBurst burst-" + b.kind}
            >
              <circle
                r={b.kind === "celebrate" ? "15" : "11"}
                fill="none"
                stroke={b.kind === "celebrate" ? "#ffcf33" : "#34d399"}
                strokeWidth="1.8"
                className="burstRing"
              />
              {b.kind !== "ripple" && (
                <text
                  y="-10"
                  textAnchor="middle"
                  fontSize="8"
                  className="burstIcon"
                >
                  {b.kind === "celebrate" ? "🎉" : "🔨"}
                </text>
              )}
              {b.label && (
                <text
                  y="-17"
                  textAnchor="middle"
                  fontSize="4.6"
                  fontWeight="900"
                  fill="#0b463d"
                  stroke="#fffef5"
                  strokeWidth="1.4"
                  paintOrder="stroke"
                  className="burstText"
                >
                  {b.label}
                </text>
              )}
            </g>
          ))}

          {wide &&
            [
              [...point(166, 65), "Châu Thành"],
              [...point(540, 126), "Bình Đại"],
              [...point(307, 272), "Bến Tre"],
              [...point(574, 417), "Ba Tri"],
              [...point(350, 493), "Thạnh Phú"],
            ].map(([x, y, label]) => (
              <text
                key={label}
                x={x}
                y={y}
                textAnchor="middle"
                fontSize={12 / view.z}
                fontWeight="800"
                fill="#073f3c"
                stroke="#fffbea"
                strokeWidth={3 / view.z}
                paintOrder="stroke"
              >
                {label}
              </text>
            ))}

          {selected != null && (
            <circle
              cx={target.x}
              cy={target.y}
              r="9.2"
              stroke="#ff862c"
              fill="none"
              strokeWidth="2.2"
            />
          )}

          {/* All 13 Family Members rendered in depth-sorted 3D Chibi models */}
          {actorPositions.map(({ a, x, y, peers, grouped, tIdx }) => {
            const isMe = a.id === id;
            const isWalking = (isMe && walking) || !!peerWalking[a.id];
            const isLive = onlineSet.has(a.id) || isMe;
            const photo = photos[a.id];
            const pawnImg = isWalking
              ? chars?.hop?.[a.id] || chars?.idle?.[a.id]
              : chars?.idle?.[a.id];

            const badgeIcon = topIconByPlayer?.[a.id] || "";
            const shortName =
              a.name.length > 9 ? a.name.slice(0, 8) + "…" : a.name;
            const bubble = bubbles[a.id];

            if (wide) {
              const r = isMe ? 19 : 15;
              return (
                <g key={a.id} transform={`translate(${x} ${y})`}>
                  {isMe && (
                    <circle
                      r="18.5"
                      fill="none"
                      stroke="#ffcf48"
                      strokeWidth="2.4"
                      opacity="0.9"
                    />
                  )}
                  <Portrait
                    id={a.id}
                    src={photo}
                    r={r}
                    className="playerPortrait"
                  />
                  <circle
                    cx={r * 0.72}
                    cy={-r * 0.72}
                    r="3.4"
                    fill={isLive ? "#16c172" : a.auto ? "#0e9f9a" : "#94a3b8"}
                    stroke="#fff"
                    strokeWidth="1"
                  />
                </g>
              );
            }

            const modelSize = isMe ? 40 : 34;
            const halfM = modelSize / 2;
            const tagY = isMe ? -63 : -54;

            const labelText = (badgeIcon ? badgeIcon + " " : "") + shortName;
            const tagW = Math.max(22, labelText.length * 3.05 + 7);
            return (
              <g
                key={a.id}
                className={
                  "mapActor" +
                  (isMe ? " isMe" : "") +
                  (isWalking ? " isHop" : "")
                }
                style={{ "--bob-delay": (a.id * -0.37).toFixed(2) + "s" }}
                transform={`translate(${x} ${y})`}
              >
                <ellipse
                  cy="-2.5"
                  rx={isMe ? "7.2" : "5.8"}
                  ry={isMe ? "2.7" : "2.1"}
                  fill="#12383259"
                />
                <ellipse
                  cy="-2.2"
                  rx="8"
                  ry="3.2"
                  fill="none"
                  stroke={colors[a.id]}
                  strokeWidth="1.3"
                />
                {isMe && (
                  <ellipse
                    className="meAura"
                    cy="-2.2"
                    rx="9.4"
                    ry="3.9"
                    fill="none"
                    stroke="#ffd447"
                    strokeWidth="1.4"
                  />
                )}
                {a.buffs?.shield && (
                  <circle
                    cy="-14"
                    r="13"
                    fill="#38bdf81c"
                    stroke="#38bdf8"
                    strokeWidth="1"
                    strokeDasharray="2.5 1.8"
                  />
                )}

                <g className="actorBody">
                  {pawnImg ? (
                    <image
                      href={pawnImg}
                      x={-halfM}
                      y={-modelSize * 0.84}
                      width={modelSize}
                      height={modelSize}
                    />
                  ) : (
                    <g transform={isMe ? "scale(1.06)" : "scale(0.92)"}>
                      <ChibiSvg
                        id={a.id}
                        look={a.look ?? profiles?.[a.id]?.look}
                        color={colors[a.id]}
                        mode="pawn"
                        pose={isWalking ? "hop" : "idle"}
                      />
                    </g>
                  )}
                </g>

                <g transform={isMe ? "translate(0 -44)" : "translate(0 -38)"}>
                  <path
                    d={isMe ? "M-4 10H4L0 16Z" : "M-4 8H4L0 14Z"}
                    fill={colors[a.id]}
                  />
                  {isMe && (
                    <circle
                      r="13.6"
                      fill="#fff2ac"
                      stroke="#ffc63d"
                      strokeWidth="1.5"
                    />
                  )}
                  <Portrait
                    id={a.id}
                    src={photo}
                    r={isMe ? 11.5 : 9.5}
                    className="playerPortrait"
                  />
                </g>
                {/* Nameplate */}
                <g transform={`translate(0 ${tagY})`} className="actorTag">
                  <rect
                    x={-tagW / 2}
                    y="-5.2"
                    width={tagW}
                    height="9.4"
                    rx="4.7"
                    fill={isMe ? colors[a.id] : "#fffef7f2"}
                    stroke={colors[a.id]}
                    strokeWidth={isMe ? "0.95" : "0.85"}
                  />
                  <circle
                    cx={-tagW / 2 + 3.8}
                    cy="-0.5"
                    r="1.8"
                    fill={isLive ? "#18c96e" : a.auto ? "#0ea5a0" : "#9aa8a4"}
                    stroke={isMe ? "#fff" : "none"}
                    strokeWidth="0.45"
                  />
                  <text
                    x="1.7"
                    y="1.2"
                    textAnchor="middle"
                    fontSize="4.1"
                    fontWeight="850"
                    fill={isMe ? "#ffffff" : "#103a35"}
                  >
                    {labelText}
                  </text>
                </g>

                {grouped && (
                  <g
                    transform="translate(13 -12)"
                    pointerEvents="all"
                    role="button"
                    tabIndex={0}
                    aria-label={`Xem ${peers.length} người ở ô ${tIdx}`}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setCrowd(tIdx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setCrowd(tIdx);
                      }
                    }}
                  >
                    <circle r="9" fill="transparent" />
                    <circle
                      r="6.5"
                      fill="#114e49"
                      stroke="white"
                      strokeWidth=".9"
                    />
                    <text
                      fill="white"
                      fontSize="5"
                      fontWeight="850"
                      y="1.7"
                      textAnchor="middle"
                    >
                      +{peers.length - 1}
                    </text>
                  </g>
                )}
                {/* Live speech / action bubble above nameplate */}
                {bubble &&
                  (() => {
                    const bw = Math.min(
                      76,
                      Math.max(28, bubble.text.length * 2.55 + 8),
                    );
                    const bgFill =
                      bubble.tone === "good"
                        ? "#ecfdf5f7"
                        : bubble.tone === "warn"
                          ? "#fff7edf7"
                          : bubble.tone === "ambient"
                            ? "#fffef8eb"
                            : "#fffffffa";
                    const borderCol =
                      bubble.tone === "good"
                        ? "#10b981"
                        : bubble.tone === "warn"
                          ? "#f97316"
                          : colors[a.id];
                    return (
                      <g
                        key={bubble.key}
                        transform={`translate(0 ${tagY - 12.2})`}
                        className="actorBubble"
                      >
                        <rect
                          x={-bw / 2}
                          y="-5.8"
                          width={bw}
                          height="10.2"
                          rx="5"
                          fill={bgFill}
                          stroke={borderCol}
                          strokeWidth="0.8"
                        />
                        <polygon
                          points="-2.2,4.3 2.2,4.3 0,6.8"
                          fill={bgFill}
                          stroke={borderCol}
                          strokeWidth="0.6"
                        />
                        <text
                          y="0.8"
                          textAnchor="middle"
                          fontSize="3.75"
                          fontWeight="800"
                          fill="#0f3b35"
                        >
                          {bubble.text}
                        </text>
                      </g>
                    );
                  })()}
              </g>
            );
          })}

          {/* Parabolic flying coins / gifts / project contributions across the map */}
          {flights.map((f) => {
            const mx = (f.fx + f.tx) / 2;
            const my = Math.min(f.fy, f.ty) - 28;
            const arcPath = `M${f.fx} ${f.fy} Q${mx} ${my} ${f.tx} ${f.ty}`;
            return (
              <g key={f.flId} className="mapFlight">
                <path
                  d={arcPath}
                  fill="none"
                  stroke="#ffd44788"
                  strokeWidth="1.2"
                  strokeDasharray="2.5 2.5"
                />
                <g>
                  <animateMotion dur="1.05s" path={arcPath} fill="freeze" />
                  <text y="2" textAnchor="middle" fontSize="8.5">
                    {f.icon}
                  </text>
                  {f.label && (
                    <text
                      y="-5.5"
                      textAnchor="middle"
                      fontSize="4.2"
                      fontWeight="900"
                      fill="#065f46"
                      stroke="#fffef5"
                      strokeWidth="1.3"
                      paintOrder="stroke"
                    >
                      {f.label}
                    </text>
                  )}
                </g>
              </g>
            );
          })}

          {/* Subtle Dusk / Night atmospheric tint overlay */}
          {(isDusk || isNight) && (
            <rect
              x="0"
              y="0"
              width={WIDTH}
              height={HEIGHT}
              fill={isNight ? "#08293b26" : "#ff8c381a"}
              pointerEvents="none"
            />
          )}
        </svg>
      </div>

      {crowd !== null && (
        <div className="mapCrowd" onPointerDown={(e) => e.stopPropagation()}>
          <button onClick={() => setCrowd(null)}>Ô {crowd} · Đóng ×</button>
          {actorPositions
            .find((p) => p.tIdx === crowd)
            ?.peers.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setCrowd(null);
                  onInspectMember?.(p.id);
                }}
              >
                {photos[p.id] && (
                  <img src={photos[p.id]} alt="" width="26" height="26"
                    style={{borderColor: colors[p.id]}} />
                )}
                {p.name}
              </button>
            ))}
        </div>
      )}
      <div className="mapTools" onPointerDown={(e) => e.stopPropagation()}>
        <button aria-label="Toàn cảnh" onClick={all}>
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15" />
          </svg>
        </button>
        <button
          aria-label="Phóng to"
          onClick={() =>
            focus(viewRef.current, Math.min(4, viewRef.current.z * 1.5))
          }
        >
          +
        </button>
        <button
          aria-label="Thu nhỏ"
          onClick={() =>
            viewRef.current.z / 1.5 < overview
              ? all()
              : focus(viewRef.current, viewRef.current.z / 1.5)
          }
        >
          −
        </button>
        <button aria-label="Về vị trí" onClick={back}>
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
          >
            <circle cx="12" cy="12" r="7.5" />
            <circle cx="12" cy="12" r="2.3" fill="currentColor" />
            <path d="M12 1v3.5m0 15V23M1 12h3.5m15 0H23" />
          </svg>
        </button>
      </div>
      {wide && <div className="place overviewLabel">Bến Tre · 96 ô</div>}
    </section>
  );
}
export default memo(Board);
