import React, { useState, memo } from "react";
import { colors, LOOK_OPTIONS, normalizeLook } from "./game.js";

const HAIR_COLORS = [
  "#1e1a1a", // Mẹ
  "#23201e", // Xuân Vũ
  "#1e1715", // Bích Thủy
  "#2a2320", // Thế Duy
  "#6e5444", // Ngọc Trân
  "#2d221c", // Thạch Mai
  "#2b211e", // Cẩm Tú
  "#231c1a", // Công Tâm (giữ nguyên)
  "#422118", // Thùy Vy (giữ nguyên)
  "#3b2416", // Xíu (giữ nguyên)
  "#1c1a19", // Rin
  "#211c19", // Châu
  "#221d1a", // Sữa
];

// Pure vector SVG Chibi (used both as crisp fallback when WebGL is off and in previews).
// IMPORTANT: Uses zero <image> elements so WebGL-disabled mode keeps .world image count === 0.
export const ChibiSvg = memo(function ChibiSvg({
  id = 0,
  look,
  color,
  mode = "avatar",
  pose = "idle",
}) {
  const st = normalizeLook(look, id);
  const c = color || colors[id % colors.length] || "#147952";
  const hairCol = HAIR_COLORS[id % HAIR_COLORS.length];
  const isKid = st.body === "kid";
  const isToddler = st.body === "toddler";
  const isTall = st.body === "tall";
  const hop = pose === "hop";

  const renderBackHair = () => (
    <g transform={hop ? "translate(0 -1.8)" : undefined}>
      {st.hair === "long" && (
        <path
          d="M-10.8 -13 Q-12.8 -1 -9.8 5.5 L9.8 5.5 Q12.8 -1 10.8 -13 Z"
          fill={hairCol}
        />
      )}
      {st.hair === "wavy" && (
        <path
          d="M-11.5 -12 Q-14.5 -3 -11.2 4.5 L11.2 4.5 Q14.5 -3 11.5 -12 Z"
          fill={hairCol}
        />
      )}
      {st.hair === "bob" && (
        <path
          d="M-11.2 -13 Q-12.8 -3 -9.8 1.2 L9.8 1.2 Q12.8 -3 11.2 -13 Z"
          fill={hairCol}
        />
      )}
      {st.hair === "ponytail" && (
        <path d="M8 -14 Q16 -12 14 -2 Q11 -1 9 -7 Z" fill={hairCol} />
      )}
    </g>
  );

  const renderHead = () => (
    <g transform={hop ? "translate(0 -1.8)" : undefined}>
      {st.hair === "bun" && <circle cx="0" cy="-21" r="5.2" fill={hairCol} />}
      {(st.hair === "twin" || st.hair === "pigtails") && (
        <>
          <circle cx="-11.5" cy={st.hair === "pigtails" ? "-15" : "-6"} r="3.6" fill={hairCol} />
          <circle cx="11.5" cy={st.hair === "pigtails" ? "-15" : "-6"} r="3.6" fill={hairCol} />
        </>
      )}

      {/* Ears & Face */}
      <circle cx="-9.8" cy="-10" r="2.2" fill="#f7b385" />
      <circle cx="9.8" cy="-10" r="2.2" fill="#f7b385" />
      <ellipse
        cx="0"
        cy="-10.5"
        rx={isToddler ? "10.4" : "9.8"}
        ry={isToddler ? "9.8" : "9.4"}
        fill="#ffd1a6"
      />

      {/* Rosy cheeks */}
      <ellipse cx="-5.6" cy="-8.2" rx="2.1" ry="1.2" fill="#ff857a" opacity="0.55" />
      <ellipse cx="5.6" cy="-8.2" rx="2.1" ry="1.2" fill="#ff857a" opacity="0.55" />

      {/* Eyes */}
      <ellipse cx="-3.7" cy="-10.6" rx="1.35" ry="1.7" fill="#2b1912" />
      <ellipse cx="3.7" cy="-10.6" rx="1.35" ry="1.7" fill="#2b1912" />
      <circle cx="-3.2" cy="-11.2" r="0.55" fill="#fff" />
      <circle cx="4.2" cy="-11.2" r="0.55" fill="#fff" />

      {/* Warm smile */}
      <path
        d={
          isToddler
            ? "M-2.2 -6.8 Q0 -4.6 2.2 -6.8"
            : "M-2.8 -6.8 Q0 -4.4 2.8 -6.8"
        }
        fill="none"
        stroke="#8c3b2b"
        strokeWidth="1.25"
        strokeLinecap="round"
      />

      {/* Glasses / Sunglasses accessory on face */}
      {st.acc === "glasses" && (
        <g stroke="#1e2d3b" strokeWidth="1.1" fill="#ffffff33">
          <circle cx="-3.8" cy="-10.5" r="2.8" />
          <circle cx="3.8" cy="-10.5" r="2.8" />
          <path d="M-1 -10.5 H1" fill="none" />
        </g>
      )}
      {st.acc === "shades" && (
        <g>
          <rect x="-7.4" y="-12.8" width="6.4" height="4.2" rx="1.2" fill="#171f26" />
          <rect x="1.0" y="-12.8" width="6.4" height="4.2" rx="1.2" fill="#171f26" />
          <rect x="-1.2" y="-11.6" width="2.4" height="1.1" fill="#171f26" />
          <path d="M-6.2 -11.9 L-4.1 -11.9" stroke="#7d90a1" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M2.2 -11.9 L4.3 -11.9" stroke="#7d90a1" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      )}

      {/* Front hair bangs */}
      {st.hair === "spiky" ? (
        <path
          d="M-10 -14 L-7 -21 L-3 -16 L0 -22 L4 -16 L8 -21 L10 -14 Q0 -17 -10 -14 Z"
          fill={hairCol}
        />
      ) : st.hair === "curl" ? (
        <g fill={hairCol}>
          <circle cx="0" cy="-19.2" r="3.2" />
          <circle cx="-3.5" cy="-18.4" r="2.4" />
          <circle cx="3.5" cy="-18.4" r="2.4" />
        </g>
      ) : st.hair === "parted" ? (
        <path
          d="M-10.2 -13 Q-6 -21 3 -19.5 Q10 -18.5 10.2 -13 Q4 -16 -2 -14.5 Q-7 -17 -10.2 -13 Z"
          fill={hairCol}
        />
      ) : (
        <path
          d="M-10.2 -12.8 Q-8 -20.5 0 -20.5 Q8 -20.5 10.2 -12.8 Q5 -16.5 0 -15.2 Q-5 -16.5 -10.2 -12.8 Z"
          fill={hairCol}
        />
      )}

      {/* Hats & Headwear */}
      {st.hat === "nonla" && (
        <g>
          <path d="M-15.5 -15.5 L0 -27.5 L15.5 -15.5 Q0 -13 -15.5 -15.5 Z" fill="#f3ca6e" stroke="#b98732" strokeWidth="0.8" />
          <path d="M-7.5 -21.5 Q0 -20 7.5 -21.5" fill="none" stroke={c} strokeWidth="1.2" />
        </g>
      )}
      {st.hat === "cap" && (
        <g>
          <path d="M-10 -15.5 Q-9 -23 0 -23 Q9 -23 10 -15.5 Z" fill={c} />
          <path d="M-3 -16.2 Q7 -18 14.5 -14.5 Q7 -13.5 -3 -15 Z" fill="#fff3c4" stroke={c} strokeWidth="0.7" />
        </g>
      )}
      {st.hat === "sunhat" && (
        <g>
          <ellipse cx="0" cy="-16" rx="15.5" ry="3.4" fill="#f7d683" stroke="#c5943c" strokeWidth="0.7" />
          <path d="M-8.5 -16.5 Q-7.5 -23.5 0 -23.5 Q7.5 -23.5 8.5 -16.5 Z" fill="#fbe39e" />
          <rect x="-8.3" y="-18.2" width="16.6" height="2" rx="1" fill={c} />
        </g>
      )}
      {st.hat === "headband" && (
        <g>
          <path d="M-10.8 -11 Q-11 -22 0 -22 Q11 -22 10.8 -11" fill="none" stroke={c} strokeWidth="2.3" />
          <rect x="-12.8" y="-13.5" width="3.2" height="5.6" rx="1.5" fill={c} />
          <rect x="9.6" y="-13.5" width="3.2" height="5.6" rx="1.5" fill={c} />
        </g>
      )}
      {st.hat === "bow" && (
        <g transform="translate(5.5 -19.5) rotate(14)">
          <path d="M0 0 L-5.5 -3.2 L-5 3.2 Z M0 0 L5.5 -3.2 L5 3.2 Z" fill={c} />
          <circle r="1.8" fill="#ffe48f" />
        </g>
      )}
      {st.hat === "beret" && (
        <g>
          <ellipse cx="1.2" cy="-19.5" rx="10.8" ry="4.4" transform="rotate(-9 1.2 -19.5)" fill={c} />
          <circle cx="1.5" cy="-23.8" r="1.2" fill="#ffe596" />
        </g>
      )}
      {st.hat === "crown" && (
        <path
          d="M-7 -18.5 L-8 -25 L-3.5 -21.2 L0 -26.2 L3.5 -21.2 L8 -25 L7 -18.5 Z"
          fill="#ffcf4a"
          stroke="#c98400"
          strokeWidth="0.8"
        />
      )}
      {st.hat === "fedora" && (
        <g>
          <ellipse cx="0" cy="-16.8" rx="13.5" ry="2.6" fill="#4f3624" />
          <path d="M-8 -17 Q-7 -24 0 -23.5 Q7 -24 8 -17 Z" fill="#6b4930" />
          <rect x="-7.8" y="-19" width="15.6" height="1.9" fill={c} />
        </g>
      )}
      {st.hat === "flower_crown" && (
        <g>
          <circle cx="-6" cy="-17.8" r="2.4" fill="#ff7aa2" />
          <circle cx="-2" cy="-19.2" r="2.5" fill="#ffd84d" />
          <circle cx="2.3" cy="-19.2" r="2.5" fill="#ff8f52" />
          <circle cx="6.2" cy="-17.8" r="2.4" fill="#a5e65a" />
        </g>
      )}
      {st.hat === "propeller" && (
        <g>
          <path d="M-9.5 -16 Q-8.5 -22.5 0 -22.5 Q8.5 -22.5 9.5 -16 Z" fill={c} />
          <rect x="-0.8" y="-25.5" width="1.6" height="3.5" fill="#d99b26" />
          <ellipse cx="0" cy="-25.5" rx="7.5" ry="1.3" fill="#ffcf48" />
        </g>
      )}
      {st.hat === "dino" && (
        <g>
          <path d="M-10.5 -14.5 Q-10 -23.5 0 -23.5 Q10 -23.5 10.5 -14.5 Z" fill="#35a862" />
          <polygon points="-4,-23 -1.5,-27 1,-23" fill="#ffcf54" />
          <polygon points="1.5,-22.8 4,-26.3 6,-22" fill="#ffcf54" />
          <circle cx="-4.5" cy="-18.5" r="1.1" fill="#fff" />
          <circle cx="4.5" cy="-18.5" r="1.1" fill="#fff" />
        </g>
      )}
      {st.hat === "bunny" && (
        <g>
          <ellipse cx="-4.6" cy="-25" rx="2.6" ry="6.2" transform="rotate(-8 -4.6 -25)" fill="#fff5f8" stroke={c} strokeWidth="0.9" />
          <ellipse cx="4.6" cy="-25" rx="2.6" ry="6.2" transform="rotate(8 4.6 -25)" fill="#fff5f8" stroke={c} strokeWidth="0.9" />
          <ellipse cx="-4.6" cy="-24.8" rx="1.2" ry="3.8" transform="rotate(-8 -4.6 -24.8)" fill="#ff9ebb" />
          <ellipse cx="4.6" cy="-24.8" rx="1.2" ry="3.8" transform="rotate(8 4.6 -24.8)" fill="#ff9ebb" />
        </g>
      )}
      {st.hat === "bear" && (
        <g>
          <circle cx="-7.5" cy="-20.5" r="3.6" fill="#9c633b" />
          <circle cx="7.5" cy="-20.5" r="3.6" fill="#9c633b" />
          <circle cx="-7.5" cy="-20.5" r="1.8" fill="#f3c19d" />
          <circle cx="7.5" cy="-20.5" r="1.8" fill="#f3c19d" />
        </g>
      )}
    </g>
  );

  const bodyScale = isToddler ? 0.8 : isKid ? 0.9 : isTall ? 1.08 : 1;
  const renderBody = () => (
    <g transform={`scale(${bodyScale})`}>
      {/* Cape behind body */}
      {st.acc === "cape" && (
        <path d="M-6 -1 L-10 11 L10 11 L6 -1 Z" fill="#ff5c4d" opacity="0.9" />
      )}
      {/* Legs */}
      <rect
        x="-4.8"
        y={hop ? "7.5" : "9"}
        width="3.4"
        height="4.8"
        rx="1.6"
        fill="#4d3427"
        transform={hop ? "rotate(-16 -3 9)" : undefined}
      />
      <rect
        x="1.4"
        y={hop ? "7.2" : "9"}
        width="3.4"
        height="4.8"
        rx="1.6"
        fill="#4d3427"
        transform={hop ? "rotate(16 3 9)" : undefined}
      />
      {/* Outfit */}
      <path
        d="M-6.8 -1.5 Q0 -3 6.8 -1.5 L8.4 9.5 Q0 10.8 -8.4 9.5 Z"
        fill={c}
        stroke="#ffffff66"
        strokeWidth="0.6"
      />
      {/* Arms */}
      <ellipse
        cx="-8.3"
        cy={hop ? "1.2" : "3.4"}
        rx="2.1"
        ry="3.8"
        fill={c}
        transform={hop ? "rotate(38 -8.3 1.2)" : "rotate(14 -8.3 3.4)"}
      />
      <ellipse
        cx="8.3"
        cy={hop ? "1.2" : "3.4"}
        rx="2.1"
        ry="3.8"
        fill={c}
        transform={hop ? "rotate(-38 8.3 1.2)" : "rotate(-14 8.3 3.4)"}
      />

      {/* Body Accessories */}
      {st.acc === "bib" && (
        <path d="M-4.8 -1 Q0 5.5 4.8 -1 Z" fill="#fffdf2" stroke="#ffd56b" strokeWidth="0.8" />
      )}
      {st.acc === "scarf" && (
        <g fill="#ffe27a">
          <rect x="-6.5" y="-2.2" width="13" height="2.8" rx="1.3" />
          <rect x="1.8" y="-0.5" width="2.8" height="6" rx="1.2" />
        </g>
      )}
      {st.acc === "tie" && (
        <polygon points="0,-1.2 -1.8,5.5 0,7.5 1.8,5.5" fill="#ffd859" />
      )}
      {st.acc === "ribbon" && (
        <g transform="translate(0 0.8)">
          <polygon points="0,0 -4,-2.2 -3.6,2.2" fill="#ffd9ec" />
          <polygon points="0,0 4,-2.2 3.6,2.2" fill="#ffd9ec" />
          <circle r="1.2" fill="#fff" />
        </g>
      )}
      {st.acc === "star" && (
        <circle cx="2.8" cy="2.6" r="2.1" fill="#ffe15c" stroke="#fff" strokeWidth="0.5" />
      )}
      {st.acc === "flower" && (
        <circle cx="3.2" cy="2.2" r="2.2" fill="#ff94b8" stroke="#fff59d" strokeWidth="0.8" />
      )}
      {(st.acc === "bag" || st.acc === "heart") && (
        <g>
          <line x1="-5" y1="-1" x2="5.5" y2="7" stroke="#fff0c2" strokeWidth="1.1" />
          <circle cx="5.4" cy="6.8" r="2.7" fill={st.acc === "heart" ? "#ff6b8b" : "#f4b95a"} />
        </g>
      )}
      {st.acc === "camera" && (
        <rect x="-3" y="2" width="6" height="4.2" rx="1" fill="#2c3540" stroke="#e5edf5" strokeWidth="0.6" />
      )}
      {st.acc === "fan" && (
        <ellipse cx="9.5" cy="5.5" rx="3.2" ry="2.5" fill="#e6a95c" stroke="#8f5922" strokeWidth="0.6" />
      )}
      {st.acc === "balloon" && (
        <g>
          <line x1="9.5" y1="3" x2="12" y2="-5" stroke="#fff" strokeWidth="0.8" />
          <circle cx="12.2" cy="-7" r="3" fill="#ff6b6b" />
        </g>
      )}
    </g>
  );

  if (mode === "pawn") {
    const pawnScale = isToddler ? 0.86 : isKid ? 0.93 : isTall ? 1.05 : 1;
    return (
      <g transform={`translate(0 -12) scale(${pawnScale})`} aria-hidden="true">
        {renderBackHair()}
        {renderBody()}
        {renderHead()}
      </g>
    );
  }

  return (
    <svg
      className="chibiAvatar"
      viewBox="-18 -30 36 39"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="0" cy="-10.5" r="17" fill={c + "22"} />
      {renderBackHair()}
      {renderBody()}
      {renderHead()}
    </svg>
  );
});

export function memberPhoto(id, profile, availableIds, preview = false) {
  if (profile?.photo) return profile.photo;
  if (!availableIds?.includes(id)) return undefined;
  return import.meta.env.BASE_URL + (preview ? "api/previews/" : "api/portraits/") + id;
}

export const Avatar = memo(function Avatar({
  id = 0,
  photo,
  look,
  bust,
  className = "",
}) {
  const c = colors[id % colors.length] || "#147952";
  if (photo) {
    return (
      <img
        className={"portrait " + className}
        src={photo}
        alt=""
        aria-hidden="true"
        style={{ borderColor: c }}
      />
    );
  }
  if (bust) {
    return (
      <img
        className={"portrait chibiBust " + className}
        src={bust}
        alt=""
        aria-hidden="true"
        style={{ borderColor: c, background: c + "1f" }}
      />
    );
  }
  return <ChibiSvg id={id} look={look} color={c} mode="avatar" />;
});

export function LookModal({ id, name, initialLook, onClose, onSave }) {
  const [draft, setDraft] = useState(() => normalizeLook(initialLook, id));
  const c = colors[id % colors.length];
  const groups = [
    ["body", "Dáng người"],
    ["hat", "Mũ & Nón"],
    ["hair", "Kiểu tóc"],
    ["acc", "Phụ kiện"],
  ];
  return (
    <div className="reportBackdrop" role="dialog" aria-modal="true">
      <div className="reportCard lookModalCard">
        <h2>Tạo hình của {name}</h2>
        <div className="lookPreviewBox" style={{ background: c + "18", borderColor: c + "55" }}>
          <div className="lookPreviewPawn">
            <svg viewBox="-22 -34 44 48" width="84" height="92" aria-hidden="true">
              <ellipse cx="0" cy="11" rx="11" ry="3.5" fill="#15363033" />
              <g transform="translate(0 12)">
                <ChibiSvg id={id} look={draft} color={c} mode="pawn" />
              </g>
            </svg>
          </div>
          <div className="lookPreviewText">
            <b>{name}</b>
            <small>Hiển thị trực tiếp trên bản đồ Bến Tre & bảng xếp hạng</small>
            <button
              type="button"
              className="miniBtn muted"
              onClick={() => setDraft(normalizeLook(null, id))}
            >
              Mặc định của {name}
            </button>
          </div>
        </div>
        {groups.map(([key, label]) => (
          <div className="lookSection" key={key}>
            <small>{label}</small>
            <div className="lookChips">
              {LOOK_OPTIONS[key].map(([val, text]) => (
                <button
                  key={val}
                  type="button"
                  className={draft[key] === val ? "chipBtn active" : "chipBtn"}
                  onClick={() => setDraft({ ...draft, [key]: val })}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="modalActions">
          <button type="button" className="reportOpenBtn" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => onSave(draft)}
          >
            Lưu ngoại hình
          </button>
        </div>
      </div>
    </div>
  );
}
