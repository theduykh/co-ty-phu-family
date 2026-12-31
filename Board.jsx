import React, {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  memo,
} from "react";
import { tiles, colors } from "./game.js";
import { paint, rivers } from "./delta.js";
import { loadModels } from "./terrain.js";
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const home = 2.45;
const Boats = memo(function Boats({ image }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  return rivers.slice(0, 3).map(([path], i) =>
    [0, 1, 2, 3, 4].map((j) => {
      const duration = 86 + i * 7,
        phase = (j + 0.3 + i * 0.21) / 5;
      return (
        <g key={j}>
          <animateMotion
            dur={duration + "s"}
            path={path}
            begin={-duration * phase + "s"}
            repeatCount="indefinite"
            {...(reduced
              ? {
                  keyPoints: phase + ";" + phase,
                  keyTimes: "0;1",
                  calcMode: "linear",
                }
              : {})}
          />
          <path
            d="M-6 0l-13 -3m13 4l-12 1"
            fill="none"
            stroke="#d9fff5"
            strokeWidth=".7"
          />
          <ellipse cx="1" cy="1" rx="9" ry="3" fill="#105b6666" />
          <image href={image} x="-14" y="-19" width="28" height="28" />
        </g>
      );
    }),
  );
});
const Markers = memo(function Markers({ s, wide }) {
  return tiles.map((t) => {
    const d = s.lots[t.i],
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
        data-tile={t.i}
      >
        <circle r="6.8" cy="1.5" fill="#805431" />
        <circle r="6.6" fill={color} stroke="#fffef6" strokeWidth=".85" />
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
});
function Board({ s, id, pick, step, selected, profiles, faces }) {
  const p = tiles[step],
    target = tiles[selected] ?? p;
  const area = useRef(),
    canvas = useRef(),
    points = useRef(new Map()),
    start = useRef();
  const [size, resize] = useState({ w: 360, h: 400 }),
    [view, set] = useState({ x: target.x, y: target.y, z: home }),
    [assets, ready] = useState(null);
  const { w, h } = size;
  const overview = Math.min(w / 825, h / 575);
  const wide = view.z < 1;
  const focus = (t, z = home) => set({ x: t.x, y: t.y, z });
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      resize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(area.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    focus(target, wide ? home : view.z);
  }, [target]);
  useEffect(() => {
    let mounted = true;
    loadModels(id).then((a) => {
      if (mounted) ready(a);
    });
    return () => {
      mounted = false;
    };
  }, [id]);
  const lotsKey = s.lots
    .map((l) => (l ? l.id + "-" + Math.min(2, Math.floor(l.level / 25)) : ""))
    .join(",");
  useEffect(() => {
    if (assets) paint(canvas.current, s.lots, assets.sprite);
  }, [assets, lotsKey]);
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
    points.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    area.current.setPointerCapture(e.pointerId);
    start.current = { ...contact(), view, moved: points.current.size > 1 };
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
    set({
      x: clamp(v.x + a.x / v.z - b.x / z, -40, 677),
      y: clamp(v.y + a.y / v.z - b.y / z, 90, 570),
      z,
    });
  }
  function up(e) {
    if (!points.current.has(e.pointerId)) return;
    if (!start.current.moved && e.type === "pointerup") {
      const b = contact(),
        x = view.x + b.x / view.z,
        y = view.y + b.y / view.z;
      const dist = (t) => Math.hypot(x - t.x, y - t.y);
      const tile = tiles.reduce((a, t) => (dist(a) < dist(t) ? a : t));
      if (dist(tile) * view.z <= Math.max(22, view.z * 7)) {
        pick(tile.i === step ? null : tile.i);
        focus(tile, wide ? home : view.z);
      } else if (wide) focus({ x: clamp(x, -40, 677), y: clamp(y, 90, 570) });
    }
    points.current.delete(e.pointerId);
    if (points.current.size)
      start.current = { ...contact(), view, moved: true };
  }
  const all = () => focus({ x: 310, y: 330 }, overview);
  function back() {
    pick(null);
    focus(p);
  }
  const tx = w / 2 - (view.x + 100) * view.z,
    ty = h / 2 - view.y * view.z;
  return (
    <section
      className="map"
      ref={area}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      aria-label="Bản đồ Bến Tre. Kéo để xem, chụm hai ngón để thu phóng."
    >
      <div
        className="world"
        style={{
          transform:
            "translate3d(" + tx + "px," + ty + "px,0) scale(" + view.z + ")",
          transition: points.current.size
            ? "none"
            : step !== s.players[id].pos
              ? "transform 75ms linear"
              : "transform 180ms ease-out",
        }}
      >
        <canvas ref={canvas} />
        <svg viewBox="-100 0 840 630">
          <defs>
            <clipPath id="boat-track">
              <path
                clipRule="evenodd"
                d="M-100 0h840v630h-840z M280 184l49 -22 4 9 -49 22z M364 263l33 -28 6 8 -33 28z M498 176l9 4 -14 33 -9 -4z"
              />
            </clipPath>
            {s.players.map((a) => (
              <clipPath key={a.id} id={"av-clip-" + a.id}>
                <circle r={wide ? 12 : 6.2} />
              </clipPath>
            ))}
          </defs>
          {assets?.boat && (
            <g clipPath="url(#boat-track)">
              <Boats image={assets.boat} />
            </g>
          )}
          <Markers {...{ s, wide }} />
          {wide &&
            [
              [166, 65, "Châu Thành"],
              [540, 126, "Bình Đại"],
              [307, 272, "Bến Tre"],
              [574, 417, "Ba Tri"],
              [350, 493, "Thạnh Phú"],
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
          {(() => {
            const byTile = new Map();
            for (const a of s.players) {
              if (a.id === id) continue;
              const list = byTile.get(a.pos) ?? [];
              list.push(a);
              byTile.set(a.pos, list);
            }
            const r = wide ? 13.5 : 7.2;
            const imgSize = wide ? 24 : 12.4;
            return s.players
              .filter((a) => a.id !== id)
              .map((a) => {
                const peers = byTile.get(a.pos) ?? [a];
                const idx = peers.indexOf(a);
                const angle =
                  peers.length > 1 ? (idx / peers.length) * Math.PI * 2 : -Math.PI / 4;
                const spread = peers.length > 1 ? (wide ? 10 : 7) : wide ? 0 : 6.5;
                const ox = Math.cos(angle) * spread;
                const oy = Math.sin(angle) * spread - (wide ? 0 : 6.5);
                const photo = profiles?.[a.id]?.photo;
                const emoji = faces?.[a.id] ?? "🙂";
                return (
                  <g
                    key={a.id}
                    transform={
                      "translate(" +
                      (tiles[a.pos].x + ox) +
                      " " +
                      (tiles[a.pos].y + oy) +
                      ")"
                    }
                  >
                    <circle
                      r={r}
                      fill="#fffdf5"
                      stroke={colors[a.id]}
                      strokeWidth={wide ? 2.8 : 1.6}
                    />
                    {photo ? (
                      <image
                        href={photo}
                        x={-imgSize / 2}
                        y={-imgSize / 2}
                        width={imgSize}
                        height={imgSize}
                        clipPath={"url(#av-clip-" + a.id + ")"}
                        preserveAspectRatio="xMidYMid slice"
                      />
                    ) : (
                      <text
                        y={wide ? 5 : 2.6}
                        textAnchor="middle"
                        fontSize={wide ? "14" : "7.4"}
                      >
                        {emoji}
                      </text>
                    )}
                    {a.auto && !wide && (
                      <circle
                        cx={r * 0.68}
                        cy={-r * 0.68}
                        r="2.4"
                        fill="#0a7d5c"
                        stroke="white"
                        strokeWidth="0.7"
                      />
                    )}
                  </g>
                );
              });
          })()}
          {selected != null && (
            <circle
              cx={target.x}
              cy={target.y}
              r="9"
              stroke="#ff862c"
              fill="none"
              strokeWidth="2"
            />
          )}
          <g transform={"translate(" + p.x + " " + p.y + ")"}>
            <circle
              r={wide ? 16 : 8}
              fill={wide ? "#fffdf5" : "none"}
              stroke={colors[id]}
              strokeWidth={wide ? 3.5 : 1.8}
            />
            {wide ? (
              profiles?.[id]?.photo ? (
                <image
                  href={profiles[id].photo}
                  x="-12"
                  y="-12"
                  width="24"
                  height="24"
                  clipPath={"url(#av-clip-" + id + ")"}
                  preserveAspectRatio="xMidYMid slice"
                />
              ) : (
                <text y="5.5" textAnchor="middle" fontSize="16">
                  {faces?.[id] ?? "🙂"}
                </text>
              )
            ) : (
              <>
                <ellipse cy="-6" rx="6" ry="2.2" fill="#15363066" />
                {profiles?.[id]?.photo ? (
                  <>
                    <circle cy="-14" r="9" fill="#fffdf5" stroke={colors[id]} strokeWidth="2" />
                    <image
                      href={profiles[id].photo}
                      x="-6.2"
                      y="-20.2"
                      width="12.4"
                      height="12.4"
                      clipPath={"url(#av-clip-" + id + ")"}
                      preserveAspectRatio="xMidYMid slice"
                    />
                  </>
                ) : assets?.pawn ? (
                  <image
                    href={assets.pawn}
                    x="-20"
                    y="-33.5"
                    width="40"
                    height="40"
                  />
                ) : (
                  <circle cy="-13" r="6" fill={colors[id]} />
                )}
              </>
            )}
          </g>
        </svg>
      </div>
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
          onClick={() => focus(view, Math.min(4, view.z * 1.5))}
        >
          +
        </button>
        <button
          aria-label="Thu nhỏ"
          onClick={() =>
            view.z / 1.5 < overview ? all() : focus(view, view.z / 1.5)
          }
        >
          −
        </button>
        <button aria-label="Về vị trí" onClick={back}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="2.5" fill="currentColor" />
            <path d="M12 0v4m0 16v4M0 12h4m16 0h4" />
          </svg>
        </button>
      </div>
      <div className="place">
        {wide
          ? "Bến Tre · 96 ô"
          : "Ô " + (selected ?? step) + " · " + target.place}
      </div>
    </section>
  );
}
export default memo(Board);
