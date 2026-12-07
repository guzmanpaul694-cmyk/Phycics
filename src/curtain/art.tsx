import React from "react";
import { lerp } from "../hielo/theme";

export const K = {
  wallIn: "#CDEBFF",
  wallInLine: "#FFFFFF",
  wallOut: "#FFD3E6",
  tub: "#FFFFFF",
  tubRim: "#8FD3F5",
  rod: "#C9D3DE",
  curtain: "#FFE27A",
  curtainDark: "#F2B93B",
  dot: "#FFFFFF",
  skin: "#FFCBA4",
  skinDark: "#E9A77F",
  cap: "#FF8FC8",
  suit: "#2EC4B6",
  line: "#3B2A20",
  cheek: "#FF8FA8",
  water: "#5CC8FF",
  hot: "#FF7A1A",
  cyan: "#5CE1FF",
  yellow: "#FFE600",
  pink: "#FF7AC8",
};

export const SHOWER = {
  rodY: 380,
  floor: 1520,
  curtainX: 650,
  right: 1040,
  headX: 200,
  headY: 480,
};

/** Shower stall: tiled wall, tub, rod, shower head. */
export const Bathroom: React.FC = () => (
  <g>
    <rect width={1080} height={1920} fill={K.wallIn} />
    {Array.from({ length: 10 }, (_, i) => (
      <line
        key={`v${i}`}
        x1={i * 120 + 20}
        x2={i * 120 + 20}
        y1={0}
        y2={SHOWER.floor}
        stroke={K.wallInLine}
        strokeWidth={6}
      />
    ))}
    {Array.from({ length: 14 }, (_, i) => (
      <line
        key={`h${i}`}
        x1={0}
        x2={1080}
        y1={i * 120 + 40}
        y2={i * 120 + 40}
        stroke={K.wallInLine}
        strokeWidth={6}
      />
    ))}
    {/* pipe + shower head */}
    <path
      d={`M 0 300 L 120 300 Q 170 300 175 350 L 180 ${SHOWER.headY - 40}`}
      stroke="#9AA6B2"
      strokeWidth={28}
      fill="none"
      strokeLinecap="round"
    />
    <path
      d={`M 0 300 L 120 300 Q 170 300 175 350 L 180 ${SHOWER.headY - 40}`}
      stroke="#DDE5EC"
      strokeWidth={14}
      fill="none"
      strokeLinecap="round"
    />
    <path
      d={`M ${SHOWER.headX - 80} ${SHOWER.headY} L ${SHOWER.headX + 60} ${SHOWER.headY - 70} L ${SHOWER.headX + 90} ${SHOWER.headY - 10} Z`}
      fill="#DDE5EC"
      stroke={K.line}
      strokeWidth={9}
      strokeLinejoin="round"
    />
    {/* tub */}
    <rect
      x={-20}
      y={SHOWER.floor}
      width={1120}
      height={420}
      fill={K.tub}
      stroke={K.line}
      strokeWidth={10}
    />
    <rect
      x={-20}
      y={SHOWER.floor - 10}
      width={1120}
      height={34}
      rx={17}
      fill={K.tubRim}
      stroke={K.line}
      strokeWidth={9}
    />
    {[150, 420, 690, 960].map((x) => (
      <circle key={x} cx={x} cy={SHOWER.floor + 200} r={22} fill="#E4F4FC" />
    ))}
  </g>
);

export const Rod: React.FC = () => (
  <g>
    <rect
      x={30}
      y={SHOWER.rodY - 14}
      width={1020}
      height={28}
      rx={14}
      fill={K.rod}
      stroke={K.line}
      strokeWidth={8}
    />
  </g>
);

/** Falling water from the shower head. */
export const Water: React.FC<{ t: number }> = ({ t }) => (
  <g>
    {Array.from({ length: 22 }, (_, i) => {
      const spread = (i % 11) / 10;
      const sx = SHOWER.headX - 50 + spread * 120;
      const ex = SHOWER.headX - 60 + spread * 330;
      const phase = (i * 37) % 100;
      const k = ((t * 3.2 + phase) % 100) / 100;
      const x = lerp(sx, ex, k);
      const y = lerp(SHOWER.headY + 20, SHOWER.floor - 20, k);
      return (
        <g key={i} opacity={0.9}>
          <line
            x1={x}
            y1={y}
            x2={x - (ex - sx) * 0.05}
            y2={y - 46}
            stroke={K.water}
            strokeWidth={12}
            strokeLinecap="round"
          />
        </g>
      );
    })}
  </g>
);

/** Left edge of the curtain at height y, for a billow `b` (0 = hanging straight). */
const leftEdge = (y: number, b: number) => {
  const pts: [number, number][] = [
    [SHOWER.rodY + 10, SHOWER.curtainX],
    [800, SHOWER.curtainX - 110 * b],
    [1050, SHOWER.curtainX - 230 * b],
    [1300, SHOWER.curtainX - 300 * b],
    [SHOWER.floor, SHOWER.curtainX - 255 * b],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    const [y0, x0] = pts[i];
    const [y1, x1] = pts[i + 1];
    if (y <= y1) {
      const k = (y - y0) / (y1 - y0);
      const e = k * k * (3 - 2 * k);
      return lerp(x0, x1, e);
    }
  }
  return pts[pts.length - 1][1];
};

/** The polka-dot shower curtain, billowing in toward the left by `b`. */
export const Curtain: React.FC<{ b: number; t: number }> = ({ b, t }) => {
  const bb = b + 0.06 * Math.sin(t * 0.35) * (0.4 + b);
  const ys = Array.from(
    { length: 29 },
    (_, i) => SHOWER.rodY + 10 + ((SHOWER.floor - SHOWER.rodY - 10) * i) / 28,
  );
  const edge = ys.map((y) => `${leftEdge(y, bb)} ${y}`).join(" L ");
  const outline = `M ${edge} L ${SHOWER.right} ${SHOWER.floor} L ${SHOWER.right} ${SHOWER.rodY + 10} Z`;
  const fold = (k: number) =>
    ys.map((y) => `${lerp(leftEdge(y, bb), SHOWER.right, k)} ${y}`).join(" L ");
  return (
    <g>
      <path
        d={outline}
        fill={K.curtain}
        stroke={K.line}
        strokeWidth={10}
        strokeLinejoin="round"
      />
      {[0.16, 0.36, 0.56, 0.76].map((k) => (
        <path
          key={k}
          d={`M ${fold(k)}`}
          stroke={K.curtainDark}
          strokeWidth={12}
          fill="none"
          opacity={0.7}
        />
      ))}
      {Array.from({ length: 7 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => {
          const y = SHOWER.rodY + 90 + r * 160 + (c % 2) * 70;
          const k = 0.08 + c * 0.24 + (r % 2) * 0.1;
          if (k > 0.95) return null;
          return (
            <circle
              key={`${r}-${c}`}
              cx={lerp(leftEdge(y, bb), SHOWER.right, k)}
              cy={y}
              r={20}
              fill={K.dot}
              opacity={0.9}
            />
          );
        }),
      )}
      {/* shading on the billowing edge */}
      <path
        d={`M ${fold(0)} L ${[...ys]
          .reverse()
          .map((y) => `${lerp(leftEdge(y, bb), SHOWER.right, 0.07)} ${y}`)
          .join(" L ")} Z`}
        fill={K.curtainDark}
        opacity={0.35}
      />
      {Array.from({ length: 6 }, (_, i) => (
        <circle
          key={i}
          cx={SHOWER.curtainX + 20 + i * 70}
          cy={SHOWER.rodY}
          r={20}
          fill="none"
          stroke="#9AA6B2"
          strokeWidth={10}
        />
      ))}
    </g>
  );
};

export type Face = "smile" | "o" | "laugh";

/** A cartoon person in a swimsuit and shower cap, facing us. Head centre at (x, y). */
export const ShowerPerson: React.FC<{
  x: number;
  y: number;
  s: number;
  face?: Face;
  blink?: number;
  arms?: "rest" | "up";
  t?: number;
}> = ({ x, y, s, face = "smile", blink = 0, arms = "rest", t = 0 }) => {
  const up = arms === "up";
  const jig = up ? Math.sin(t * 0.6) * 8 : 0;
  const arm = (side: 1 | -1) => {
    const hx = up ? side * 190 : side * 165;
    const hy = up ? -20 + jig * side : 400;
    const d = `M ${side * 120} 170 Q ${side * (up ? 220 : 175)} ${up ? 150 : 290} ${hx} ${hy}`;
    return (
      <g key={side}>
        <path
          d={d}
          stroke={K.line}
          strokeWidth={60}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={d}
          stroke={K.skin}
          strokeWidth={46}
          fill="none"
          strokeLinecap="round"
        />
        <circle
          cx={hx}
          cy={hy}
          r={36}
          fill={K.skin}
          stroke={K.line}
          strokeWidth={8}
        />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* legs */}
      {[-1, 1].map((side) => (
        <g key={side}>
          <rect
            x={side * 55 - 36}
            y={380}
            width={72}
            height={290}
            rx={34}
            fill={K.skin}
            stroke={K.line}
            strokeWidth={9}
          />
          <ellipse
            cx={side * 70}
            cy={668}
            rx={58}
            ry={26}
            fill={K.skin}
            stroke={K.line}
            strokeWidth={9}
          />
        </g>
      ))}
      <rect
        x={-30}
        y={100}
        width={60}
        height={60}
        fill={K.skin}
        stroke={K.line}
        strokeWidth={8}
      />
      {arm(-1)}
      {arm(1)}
      <path
        d="M -130 150 Q -150 300 -120 450 L 120 450 Q 150 300 130 150 Q 0 120 -130 150 Z"
        fill={K.suit}
        stroke={K.line}
        strokeWidth={9}
        strokeLinejoin="round"
      />
      <path
        d="M -60 150 Q 0 210 60 150"
        fill={K.skin}
        stroke={K.line}
        strokeWidth={8}
      />
      <path
        d="M -90 280 Q 0 310 90 280"
        stroke="#FFFFFF"
        strokeWidth={12}
        fill="none"
        opacity={0.6}
        strokeLinecap="round"
      />
      {/* head */}
      <circle
        cx={-112}
        cy={20}
        r={24}
        fill={K.skin}
        stroke={K.line}
        strokeWidth={8}
      />
      <circle
        cx={112}
        cy={20}
        r={24}
        fill={K.skin}
        stroke={K.line}
        strokeWidth={8}
      />
      <circle
        cx={0}
        cy={0}
        r={115}
        fill={K.skin}
        stroke={K.line}
        strokeWidth={9}
      />
      {/* shower cap with frill */}
      <path
        d="M -130 -10 C -140 -170, 140 -170, 130 -10 Z"
        fill={K.cap}
        stroke={K.line}
        strokeWidth={8}
        strokeLinejoin="round"
      />
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx={-128 + i * 32}
          cy={-10}
          r={18}
          fill={K.cap}
          stroke={K.line}
          strokeWidth={6}
        />
      ))}
      <circle cx={-50} cy={-95} r={14} fill="#FFFFFF" opacity={0.7} />
      <circle cx={30} cy={-110} r={10} fill="#FFFFFF" opacity={0.7} />
      {/* eyes */}
      {[-42, 42].map((ex) =>
        face === "laugh" || blink > 0.6 ? (
          <path
            key={ex}
            d={`M ${ex - 20} 32 Q ${ex} ${face === "laugh" ? 12 : 42} ${ex + 20} 32`}
            stroke={K.line}
            strokeWidth={8}
            fill="none"
            strokeLinecap="round"
          />
        ) : (
          <g key={ex}>
            <ellipse
              cx={ex}
              cy={30}
              rx={face === "o" ? 22 : 18}
              ry={face === "o" ? 26 : 21}
              fill="#FFFFFF"
              stroke={K.line}
              strokeWidth={6}
            />
            <circle cx={ex} cy={32} r={face === "o" ? 10 : 12} fill={K.line} />
            <circle cx={ex - 4} cy={27} r={4} fill="#FFFFFF" />
          </g>
        ),
      )}
      <ellipse cx={-74} cy={68} rx={22} ry={13} fill={K.cheek} />
      <ellipse cx={74} cy={68} rx={22} ry={13} fill={K.cheek} />
      {face === "smile" ? (
        <path
          d="M -32 78 Q 0 104 32 78"
          stroke={K.line}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />
      ) : face === "o" ? (
        <ellipse
          cx={0}
          cy={88}
          rx={20}
          ry={24}
          fill="#7A1F2E"
          stroke={K.line}
          strokeWidth={6}
        />
      ) : (
        <path
          d="M -40 74 Q 0 130 40 74 Z"
          fill="#7A1F2E"
          stroke={K.line}
          strokeWidth={7}
          strokeLinejoin="round"
        />
      )}
    </g>
  );
};

/** A tiny spinning tornado of warm air. */
export const Tornado: React.FC<{
  x: number;
  y: number;
  s: number;
  t: number;
  opacity?: number;
}> = ({ x, y, s, t, opacity = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
    {Array.from({ length: 9 }, (_, i) => {
      const yy = -360 + i * 85;
      const rx = 190 - i * 18 + Math.sin(t * 0.3 + i) * 8;
      const cx = Math.sin(t * 0.15 + i * 0.5) * 18;
      const a = t * 0.35 + i * 0.9;
      return (
        <g key={i}>
          <ellipse
            cx={cx}
            cy={yy}
            rx={rx}
            ry={rx * 0.22}
            fill="none"
            stroke="#2A6FA8"
            strokeWidth={24}
            opacity={0.9}
          />
          <ellipse
            cx={cx}
            cy={yy}
            rx={rx}
            ry={rx * 0.22}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={14}
            opacity={0.85}
          />
          <ellipse
            cx={cx}
            cy={yy}
            rx={rx}
            ry={rx * 0.22}
            fill="none"
            stroke="#9FD8F5"
            strokeWidth={5}
            strokeDasharray="40 30"
            strokeDashoffset={-t * 10}
          />
          <circle
            cx={cx + Math.cos(a) * rx}
            cy={yy + Math.sin(a) * rx * 0.22}
            r={12}
            fill={K.hot}
            opacity={0.9}
          />
        </g>
      );
    })}
  </g>
);

/** A wavy rising heat line with an arrowhead. */
export const HeatWave: React.FC<{
  x: number;
  y: number;
  h: number;
  t: number;
  color?: string;
}> = ({ x, y, h, t, color = K.hot }) => {
  const pts = Array.from({ length: 12 }, (_, i) => {
    const yy = y - (h * i) / 11;
    return `${x + Math.sin(i * 0.9 + t * 0.3) * 18} ${yy}`;
  }).join(" L ");
  const topX = x + Math.sin(11 * 0.9 + t * 0.3) * 18;
  return (
    <g>
      <path
        d={`M ${pts}`}
        stroke="#111"
        strokeWidth={22}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${pts}`}
        stroke={color}
        strokeWidth={12}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M ${topX - 26} ${y - h + 18} L ${topX} ${y - h - 22} L ${topX + 26} ${y - h + 18} Z`}
        fill={color}
        stroke="#111"
        strokeWidth={6}
        strokeLinejoin="round"
      />
    </g>
  );
};

/** Round label badge ("LOW", "HIGH"). */
export const Badge: React.FC<{
  x: number;
  y: number;
  s: number;
  text: string;
  fill: string;
  size?: number;
}> = ({ x, y, s, text, fill, size = 64 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect
      x={-size * 1.6}
      y={-size * 0.75}
      width={size * 3.2}
      height={size * 1.5}
      rx={size * 0.75}
      fill={fill}
      stroke="#111"
      strokeWidth={9}
    />
    <text
      y={size * 0.36}
      textAnchor="middle"
      fontFamily="Montserrat"
      fontWeight={900}
      fontSize={size}
      fill="#FFFFFF"
      stroke="#111"
      strokeWidth={8}
      paintOrder="stroke fill"
    >
      {text}
    </text>
  </g>
);

/** Supercomputer: server racks with blinking lights + a big screen showing a swirl simulation. */
export const Supercomputer: React.FC<{ t: number; sim: number }> = ({
  t,
  sim,
}) => (
  <g>
    {[60, 860].map((x, r) => (
      <g key={x}>
        <rect
          x={x}
          y={760}
          width={160}
          height={760}
          rx={16}
          fill="#2D3748"
          stroke="#111"
          strokeWidth={10}
        />
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i}>
            <rect
              x={x + 18}
              y={790 + i * 60}
              width={124}
              height={40}
              rx={6}
              fill="#4A5568"
            />
            <circle
              cx={x + 40}
              cy={810 + i * 60}
              r={8}
              fill={Math.sin(t * 0.7 + i * 1.7 + r) > 0 ? "#3DFF8F" : "#1F5135"}
            />
            <circle
              cx={x + 66}
              cy={810 + i * 60}
              r={8}
              fill={
                Math.sin(t * 0.9 + i * 2.3 + r) > 0.3 ? "#5CE1FF" : "#1E4A57"
              }
            />
          </g>
        ))}
      </g>
    ))}
    <rect
      x={250}
      y={820}
      width={580}
      height={480}
      rx={26}
      fill="#1A202C"
      stroke="#111"
      strokeWidth={12}
    />
    <rect x={272} y={842} width={536} height={436} rx={12} fill="#0F2744" />
    <rect
      x={500}
      y={1300}
      width={80}
      height={110}
      fill="#2D3748"
      stroke="#111"
      strokeWidth={9}
    />
    <rect
      x={410}
      y={1400}
      width={260}
      height={40}
      rx={18}
      fill="#2D3748"
      stroke="#111"
      strokeWidth={9}
    />
    <clipPath id="sim-clip">
      <rect x={272} y={842} width={536} height={436} rx={12} />
    </clipPath>
    <g clipPath="url(#sim-clip)">
      {/* vector field swirling around the screen centre */}
      {Array.from({ length: 7 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => {
          const px = 300 + c * 62;
          const py = 870 + r * 64;
          const dx = px - 540;
          const dy = py - 1060;
          const d = Math.hypot(dx, dy) + 1;
          const a = Math.atan2(dy, dx) + Math.PI / 2 + t * 0.05;
          const len = 34 * sim;
          const hue = Math.max(0, 220 - (260 - Math.min(d, 260)) * 0.8);
          return (
            <line
              key={`${r}-${c}`}
              x1={px}
              y1={py}
              x2={px + Math.cos(a) * len}
              y2={py + Math.sin(a) * len}
              stroke={`hsl(${hue}, 95%, 60%)`}
              strokeWidth={8}
              strokeLinecap="round"
            />
          );
        }),
      )}
      <circle cx={540} cy={1060} r={40 * sim} fill="#FF4D6D" opacity={0.8} />
    </g>
  </g>
);
