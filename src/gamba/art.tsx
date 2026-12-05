import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { COLORS, lerp } from "../hielo/theme";

export const SHRIMP = {
  green: "#3DBE6E",
  greenDark: "#26914F",
  red: "#E0453A",
  blue: "#3A8DFF",
  orange: COLORS.orange,
};

export const STRIPES = ["#E0453A", "#F2A541", "#E8C468", "#3DBE6E", "#3A8DFF", "#8B5CF6"];

/** Club joint, in shrimp coordinates. */
export const SHOULDER = { x: 190, y: 25 };
const CLUB_REACH = 144;
const FOLDED = 110;
const STRUCK = -5;

export const clubAngle = (strike: number) => lerp(FOLDED, STRUCK, strike);

/** Club tip in shrimp coordinates for a given strike amount. */
export const clubTip = (strike: number) => {
  const a = (clubAngle(strike) * Math.PI) / 180;
  return {
    x: SHOULDER.x + Math.cos(a) * CLUB_REACH,
    y: SHOULDER.y + Math.sin(a) * CLUB_REACH,
  };
};

/** Mantis shrimp eye: oval with a coloured mid-band and pseudopupils. */
export const StripedEye: React.FC<{
  rx: number;
  ry: number;
  id: string;
  shimmer?: number;
}> = ({ rx, ry, id, shimmer = 0 }) => {
  const band = ry * 0.62;
  const rowH = band / STRIPES.length;
  return (
    <g>
      <defs>
        <clipPath id={`eye-${id}`}>
          <ellipse rx={rx} ry={ry} />
        </clipPath>
      </defs>
      <ellipse rx={rx} ry={ry} fill="#4FC9B3" />
      <g clipPath={`url(#eye-${id})`}>
        <rect x={-rx} y={-ry} width={rx * 2} height={ry - band / 2} fill="#3BA897" />
        {STRIPES.map((c, i) => (
          <rect
            key={c}
            x={-rx}
            y={-band / 2 + i * rowH}
            width={rx * 2}
            height={rowH + 0.5}
            fill={STRIPES[(i + Math.floor(shimmer)) % STRIPES.length]}
          />
        ))}
        {[-0.45, 0, 0.45].map((p) => (
          <ellipse key={p} cx={p * rx} cy={0} rx={rx * 0.09} ry={ry * 0.42} fill="#10213A" opacity={0.85} />
        ))}
        <ellipse cx={-rx * 0.35} cy={-ry * 0.55} rx={rx * 0.22} ry={ry * 0.12} fill="#FFFFFF" opacity={0.5} />
      </g>
      <ellipse rx={rx} ry={ry} fill="none" stroke="#10213A" strokeWidth={Math.max(3, rx * 0.06)} />
    </g>
  );
};

const Club: React.FC<{ angle: number; dark?: boolean }> = ({ angle, dark }) => (
  <g transform={`translate(${SHOULDER.x} ${SHOULDER.y}) rotate(${angle})`} opacity={dark ? 0.75 : 1}>
    <rect x={-6} y={-14} width={104} height={28} rx={14} fill={dark ? "#B8352C" : SHRIMP.red} />
    <ellipse cx={112} cy={0} rx={34} ry={27} fill={SHRIMP.orange} stroke={dark ? "#B8352C" : SHRIMP.red} strokeWidth={6} />
    <ellipse cx={104} cy={-9} rx={12} ry={7} fill="#FFFFFF" opacity={0.55} />
  </g>
);

/** Flat, colourful mantis shrimp facing right. Origin near its middle. */
export const MantisShrimp: React.FC<{ strike: number; eyeTilt?: number }> = ({
  strike,
  eyeTilt = 0,
}) => {
  const frame = useCurrentFrame();
  const angle = clubAngle(strike);
  return (
    <g>
      {/* Tail fan */}
      <path d="M -300 -6 L -385 -80 Q -410 -6 -385 70 Z" fill={SHRIMP.blue} />
      <path d="M -300 0 L -372 -40 L -372 40 Z" fill={SHRIMP.red} />
      {/* Swimmerets */}
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M ${-250 + i * 52} 48 q 6 ${30 + Math.sin(frame / 4 + i) * 6} -14 36`}
          stroke={SHRIMP.orange}
          strokeWidth={8}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      {/* Abdomen */}
      {new Array(6).fill(0).map((_, i) => {
        const y = Math.sin(frame / 10 + i * 0.7) * 3;
        return (
          <g key={i} transform={`translate(${-305 + i * 50} ${y - 55})`}>
            <rect width={56} height={110} rx={26} fill={SHRIMP.green} stroke={SHRIMP.greenDark} strokeWidth={5} />
            <rect x={12} y={8} width={32} height={12} rx={6} fill={i % 2 ? SHRIMP.orange : SHRIMP.red} />
          </g>
        );
      })}
      {/* Walking legs */}
      {[10, 55, 100].map((x, i) => (
        <path
          key={x}
          d={`M ${x} 45 L ${x - 14 + Math.sin(frame / 6 + i) * 4} 112`}
          stroke={SHRIMP.blue}
          strokeWidth={10}
          strokeLinecap="round"
        />
      ))}
      {/* Back club */}
      <g transform="translate(-16 8)">
        <Club angle={angle + 6} dark />
      </g>
      {/* Carapace and head */}
      <ellipse cx={70} cy={-4} rx={112} ry={62} fill={SHRIMP.greenDark} />
      <ellipse cx={60} cy={-22} rx={80} ry={30} fill={SHRIMP.green} />
      <ellipse cx={188} cy={-14} rx={58} ry={46} fill={SHRIMP.green} stroke={SHRIMP.greenDark} strokeWidth={5} />
      {/* Antennae */}
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M 225 -40 Q ${290 + i * 10} ${-110 - i * 14} ${350 + i * 16} ${-100 - i * 30 + Math.sin(frame / 8 + i) * 8}`}
          stroke={SHRIMP.orange}
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <ellipse cx={262} cy={-40} rx={38} ry={13} fill={SHRIMP.orange} stroke={SHRIMP.red} strokeWidth={4} transform="rotate(-28 262 -40)" />
      {/* Eye stalks and eyes */}
      <path d="M 196 -48 L 206 -110" stroke={SHRIMP.green} strokeWidth={12} strokeLinecap="round" />
      <path d="M 222 -48 L 246 -102" stroke={SHRIMP.green} strokeWidth={12} strokeLinecap="round" />
      <g transform={`translate(206 -122) rotate(${-15 + eyeTilt + Math.sin(frame / 9) * 12})`}>
        <StripedEye rx={22} ry={17} id="s1" />
      </g>
      <g transform={`translate(250 -114) rotate(${15 - eyeTilt + Math.sin(frame / 7 + 2) * 12})`}>
        <StripedEye rx={22} ry={17} id="s2" />
      </g>
      {/* Front club */}
      <Club angle={angle} />
    </g>
  );
};

/** Crab seen from the front-side; `cracks` = [club crack, bubble crack]. */
export const Crab: React.FC<{ cracks: [number, number]; recoil: number }> = ({ cracks, recoil }) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${recoil * 26} 0)`}>
      {[-1, 1].map((side) =>
        [0, 1, 2].map((i) => (
          <path
            key={`${side}${i}`}
            d={`M ${side * 80} ${20 + i * 18} q ${side * 70} ${10} ${side * 90} ${60 + Math.sin(frame / 5 + i) * 6}`}
            stroke="#C7792A"
            strokeWidth={12}
            fill="none"
            strokeLinecap="round"
          />
        )),
      )}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 120} -60) rotate(${side * 20 + Math.sin(frame / 8) * 6})`}>
          <path d={`M 0 0 L ${side * 30} -40`} stroke="#C7792A" strokeWidth={14} strokeLinecap="round" />
          <ellipse cx={side * 44} cy={-70} rx={36} ry={30} fill={COLORS.orange} stroke="#C7792A" strokeWidth={5} />
          <path d={`M ${side * 30} -96 L ${side * 46} -70`} stroke={COLORS.bg} strokeWidth={6} />
        </g>
      ))}
      <ellipse cx={0} cy={0} rx={128} ry={82} fill={COLORS.orange} stroke="#C7792A" strokeWidth={7} />
      <ellipse cx={-10} cy={-28} rx={70} ry={22} fill="#F7C27A" opacity={0.7} />
      {[-30, 30].map((x) => (
        <g key={x}>
          <path d={`M ${x} -70 L ${x} -100`} stroke="#C7792A" strokeWidth={8} />
          <circle cx={x} cy={-104} r={12} fill={COLORS.bg} />
          <circle cx={x + 3} cy={-108} r={4} fill="#FFFFFF" />
        </g>
      ))}
      {/* Cracks, drawn on as the hits land */}
      <path
        d="M -128 -4 L -84 -16 L -60 8 L -22 -6 L 4 18"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - cracks[0]}
        stroke={COLORS.bg}
        strokeWidth={8}
        fill="none"
        strokeLinejoin="round"
      />
      <path
        d="M -120 30 L -80 40 L -64 66 M -80 40 L -40 36 L -10 56 L 30 44 M -60 8 L -46 -40 L -10 -54"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - cracks[1]}
        stroke={COLORS.bg}
        strokeWidth={8}
        fill="none"
        strokeLinejoin="round"
      />
    </g>
  );
};

export const SnailShell: React.FC<{ r?: number; crack?: number }> = ({ r = 60, crack = 0 }) => (
  <g>
    <circle r={r} fill={COLORS.gold} stroke="#C9A24C" strokeWidth={6} />
    <path
      d={`M 0 0 m ${r * 0.1} 0 a ${r * 0.1} ${r * 0.1} 0 1 1 ${-r * 0.2} 0 a ${r * 0.3} ${r * 0.3} 0 1 1 ${r * 0.5} 0 a ${r * 0.5} ${r * 0.5} 0 1 1 ${-r * 0.85} 0`}
      stroke="#B08A3E"
      strokeWidth={6}
      fill="none"
    />
    <path
      d={`M ${-r} -6 L ${-r * 0.55} -18 L ${-r * 0.35} 10 L 0 -8`}
      pathLength={1}
      strokeDasharray="1 1"
      strokeDashoffset={1 - crack}
      stroke={COLORS.bg}
      strokeWidth={7}
      fill="none"
    />
  </g>
);

/** Spider-web crack radiating from (0,0), drawn on with `progress`. */
export const GlassCrack: React.FC<{ seed: string; size: number; progress: number; lines?: number }> = ({
  seed,
  size,
  progress,
  lines = 10,
}) => {
  if (progress <= 0) return null;
  const rays = new Array(lines).fill(0).map((_, i) => {
    const base = (i / lines) * Math.PI * 2 + random(`${seed}a${i}`) * 0.4;
    const len = size * (0.6 + random(`${seed}l${i}`) * 0.4);
    const pts: [number, number][] = [[0, 0]];
    for (let k = 1; k <= 5; k++) {
      const r = (len * k) / 5;
      const a = base + (random(`${seed}j${i}${k}`) - 0.5) * 0.35;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  });
  const rings = [0.25, 0.5].map((f) =>
    rays.map((pts) => {
      const p = pts[Math.round(f * 5)];
      return `${p[0]},${p[1]}`;
    }),
  );
  return (
    <g>
      {rays.map((pts, i) => (
        <polyline
          key={i}
          points={pts.map((p) => p.join(",")).join(" ")}
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - progress}
          stroke="#FFFFFF"
          strokeWidth={5}
          fill="none"
          strokeLinejoin="round"
        />
      ))}
      {rings.map((pts, i) => (
        <polygon
          key={i}
          points={pts.join(" ")}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={3}
          opacity={Math.max(0, progress * 1.4 - 0.4 - i * 0.2) * 0.8}
        />
      ))}
      <circle r={16 * Math.min(progress * 2, 1)} fill="#FFFFFF" opacity={0.9} />
    </g>
  );
};

/** Burst of light for collapsing bubbles. */
export const Flash: React.FC<{ x: number; y: number; t: number; size?: number }> = ({ x, y, t, size = 60 }) => {
  if (t < 0 || t > 12) return null;
  const s = Math.sin((t / 12) * Math.PI);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={s}>
      <circle r={size * 0.5} fill={COLORS.gold} opacity={0.5} />
      <path
        d={`M 0 ${-size} L ${size * 0.18} ${-size * 0.18} L ${size} 0 L ${size * 0.18} ${size * 0.18} L 0 ${size} L ${-size * 0.18} ${size * 0.18} L ${-size} 0 L ${-size * 0.18} ${-size * 0.18} Z`}
        fill="#FFFFFF"
      />
    </g>
  );
};

/** Underwater backdrop: light rays, seaweed and a dark seafloor. */
export const SeaFloor: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10213A" />
            <stop offset="55%" stopColor="#123A6E" />
            <stop offset="100%" stopColor="#10213A" />
          </linearGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#sea)" />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M ${120 + i * 260} 0 l 120 0 l -60 1040 l -90 0 Z`}
            fill="#FFFFFF"
            opacity={0.035 + 0.025 * Math.sin(frame / 20 + i)}
          />
        ))}
        <path d="M 0 1030 Q 270 990 540 1020 T 1080 1010 L 1080 1920 L 0 1920 Z" fill="#1B3358" />
        {new Array(18).fill(0).map((_, i) => (
          <ellipse
            key={i}
            cx={random(`peb${i}`) * 1080}
            cy={1050 + random(`pey${i}`) * 120}
            rx={8 + random(`per${i}`) * 16}
            ry={5 + random(`per${i}`) * 8}
            fill={i % 3 === 0 ? "#8A6E3A" : "#2A4A75"}
          />
        ))}
        {[40, 95, 985, 1040].map((x, i) => {
          const sway = Math.sin(frame / 18 + i) * 30;
          return (
            <path
              key={x}
              d={`M ${x} 1040 Q ${x + sway} 900 ${x - sway * 0.5} ${760 + i * 25}`}
              stroke={i % 2 ? SHRIMP.greenDark : SHRIMP.green}
              strokeWidth={22}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Aquarium tank with the shrimp inside, seen through the front glass. */
export const Aquarium: React.FC<{
  strike: number;
  crack1: number;
  crack2: number;
}> = ({ strike, crack1, crack2 }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="tank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2F6FD6" />
          <stop offset="100%" stopColor={COLORS.blue} />
        </linearGradient>
      </defs>
      <rect x={90} y={460} width={900} height={690} rx={18} fill="url(#tank)" />
      <path d="M 90 1060 Q 540 1020 990 1070 L 990 1150 L 90 1150 Z" fill="#C9A24C" />
      {new Array(10).fill(0).map((_, i) => {
        const y = 1050 - ((frame * (1.6 + random(`ab${i}`)) + random(`aby${i}`) * 560) % 560);
        return (
          <circle
            key={i}
            cx={140 + random(`abx${i}`) * 800 + Math.sin(frame / 9 + i) * 8}
            cy={y}
            r={6 + random(`abr${i}`) * 8}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={3}
            opacity={0.4}
          />
        );
      })}
      <g transform="translate(470 900) scale(0.85)">
        <MantisShrimp strike={strike} />
      </g>
      {/* Water line and glass shine */}
      <rect x={90} y={460} width={900} height={36} fill="#FFFFFF" opacity={0.15} />
      <path d="M 170 540 L 300 540 L 170 760 Z" fill="#FFFFFF" opacity={0.1} />
      <clipPath id="tank-glass">
        <rect x={90} y={460} width={900} height={690} rx={18} />
      </clipPath>
      <g clipPath="url(#tank-glass)">
        <g transform="translate(760 880)">
          <GlassCrack seed="c1" size={170} progress={crack1} lines={8} />
        </g>
        <g transform="translate(760 880)">
          <GlassCrack seed="c2" size={430} progress={crack2} lines={13} />
        </g>
      </g>
      <rect x={90} y={460} width={900} height={690} rx={18} fill="none" stroke="#9FB3CF" strokeWidth={24} />
    </svg>
  );
};
