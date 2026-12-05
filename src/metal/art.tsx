import React from "react";
import { interpolateColors, useCurrentFrame } from "remotion";
import { FONT } from "../hielo/theme";

export const C = {
  skin: "#F7C59F",
  skinEdge: "#9C5B3B",
  nail: "#FFE3D3",
  metalLight: "#E8EEF5",
  metalDark: "#9EAABA",
  wood: "#E3A15C",
  woodGrain: "#B5702F",
  heat: "#FF3B30",
  cold: "#7FD6FF",
  hotMetal: "#FF4A1C",
  yellow: "#FFD84D",
  sky: "#8EE3FF",
  ink: "#1B1B1B",
};

const FINGERS = [
  { x: -105, len: 200 },
  { x: -35, len: 235 },
  { x: 35, len: 222 },
  { x: 103, len: 172 },
];

/** Index fingertip, in hand coordinates. */
export const INDEX_TIP = { x: -105, y: -320 };

/** Flat top-down hand, palm centred on (0,0), fingers pointing up. */
export const Hand: React.FC<{
  x: number;
  y: number;
  scale: number;
  tint?: string;
  tintAmount?: number;
  rotate?: number;
}> = ({ x, y, scale, tint = C.cold, tintAmount = 0, rotate = 0 }) => {
  const fill = interpolateColors(tintAmount, [0, 1], [C.skin, tint]);
  const stroke = { stroke: C.skinEdge, strokeWidth: 8 };
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <rect x={-115} y={120} width={230} height={700} fill={fill} {...stroke} />
      <rect
        x={-35}
        y={-150}
        width={74}
        height={190}
        rx={37}
        fill={fill}
        {...stroke}
        transform="translate(-150 40) rotate(-38)"
      />
      {FINGERS.map((f) => (
        <g key={f.x}>
          <rect
            x={f.x - 33}
            y={-120 - f.len}
            width={66}
            height={f.len + 60}
            rx={33}
            fill={fill}
            {...stroke}
          />
          <rect
            x={f.x - 20}
            y={-112 - f.len}
            width={40}
            height={40}
            rx={14}
            fill={C.nail}
            opacity={0.9}
          />
        </g>
      ))}
      <rect
        x={-150}
        y={-150}
        width={300}
        height={330}
        rx={110}
        fill={fill}
        {...stroke}
      />
      <path
        d="M -90 40 Q 0 80 90 30"
        stroke={C.skinEdge}
        strokeWidth={6}
        fill="none"
        opacity={0.35}
      />
    </g>
  );
};

/** Brushed-metal panel. */
export const MetalPanel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  hot?: number;
}> = ({ x, y, w, h, hot = 0 }) => {
  const light = interpolateColors(hot, [0, 1], [C.metalLight, "#FFB347"]);
  const dark = interpolateColors(hot, [0, 1], [C.metalDark, C.hotMetal]);
  const id = `metal-${x}-${y}-${w}`;
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} />
      {[0.15, 0.45, 0.75].map((p) => (
        <path
          key={p}
          d={`M ${x + w * p} ${y} l ${w * 0.18} 0 l ${-w * 0.5} ${h} l ${-w * 0.18} 0 Z`}
          fill="#FFFFFF"
          opacity={0.18}
        />
      ))}
      {[0.08, 0.92].flatMap((px) =>
        [0.06, 0.94].map((py) => (
          <circle
            key={`${px}${py}`}
            cx={x + w * px}
            cy={y + h * py}
            r={14}
            fill={dark}
            stroke="#FFFFFF"
            strokeWidth={4}
            opacity={0.7}
          />
        )),
      )}
    </g>
  );
};

/** Wooden board with grain. */
export const WoodPanel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
}> = ({ x, y, w, h }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={C.wood} />
    {new Array(9).fill(0).map((_, i) => {
      const gx = x + (w / 9) * (i + 0.5);
      return (
        <path
          key={i}
          d={`M ${gx} ${y} C ${gx + 30} ${y + h * 0.3}, ${gx - 30} ${y + h * 0.6}, ${gx + 10} ${y + h}`}
          stroke={C.woodGrain}
          strokeWidth={7}
          fill="none"
          opacity={0.55}
        />
      );
    })}
    <ellipse
      cx={x + w * 0.7}
      cy={y + h * 0.35}
      rx={34}
      ry={22}
      fill="none"
      stroke={C.woodGrain}
      strokeWidth={7}
    />
    <ellipse
      cx={x + w * 0.25}
      cy={y + h * 0.7}
      rx={24}
      ry={16}
      fill="none"
      stroke={C.woodGrain}
      strokeWidth={6}
    />
  </g>
);

/** Thermometer with a big outlined reading. `level` 0..1 is the liquid height. */
export const Thermometer: React.FC<{
  x: number;
  y: number;
  level: number;
  label: string;
  scale?: number;
}> = ({ x, y, level, label, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <rect
      x={-26}
      y={-200}
      width={52}
      height={230}
      rx={26}
      fill="#FFFFFF"
      stroke={C.ink}
      strokeWidth={7}
    />
    <rect
      x={-12}
      y={10 - 190 * level}
      width={24}
      height={190 * level + 20}
      rx={12}
      fill={C.heat}
    />
    <circle cy={50} r={44} fill={C.heat} stroke={C.ink} strokeWidth={7} />
    {[0, 1, 2, 3].map((i) => (
      <line
        key={i}
        x1={8}
        x2={22}
        y1={-160 + i * 45}
        y2={-160 + i * 45}
        stroke={C.ink}
        strokeWidth={4}
      />
    ))}
    <text
      x={0}
      y={170}
      textAnchor="middle"
      fontFamily={FONT}
      fontWeight={900}
      fontSize={76}
      fill="#FFFFFF"
      stroke={C.ink}
      strokeWidth={14}
      paintOrder="stroke"
    >
      {label}
    </text>
  </g>
);

/** Fat flat arrow pointing along `angle` (degrees, 0 = up). */
export const HeatArrow: React.FC<{
  x: number;
  y: number;
  angle: number;
  size?: number;
  color?: string;
  opacity?: number;
}> = ({ x, y, angle, size = 1, color = C.heat, opacity = 1 }) => (
  <g
    transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}
    opacity={opacity}
  >
    <path
      d="M -14 40 L -14 -6 L -32 -6 L 0 -46 L 32 -6 L 14 -6 L 14 40 Z"
      fill={color}
      stroke={C.ink}
      strokeWidth={5}
      strokeLinejoin="round"
    />
  </g>
);

export const Snowflake: React.FC<{
  x: number;
  y: number;
  r: number;
  rotate?: number;
}> = ({ x, y, r, rotate = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    {[0, 60, 120].map((a) => (
      <g key={a} transform={`rotate(${a})`}>
        <line
          x1={0}
          y1={-r}
          x2={0}
          y2={r}
          stroke="#FFFFFF"
          strokeWidth={r * 0.18}
          strokeLinecap="round"
        />
        {[-1, 1].map((s) => (
          <g key={s}>
            <line
              x1={0}
              y1={-r * 0.55 * s}
              x2={r * 0.3}
              y2={-r * 0.8 * s}
              stroke="#FFFFFF"
              strokeWidth={r * 0.12}
              strokeLinecap="round"
            />
            <line
              x1={0}
              y1={-r * 0.55 * s}
              x2={-r * 0.3}
              y2={-r * 0.8 * s}
              stroke="#FFFFFF"
              strokeWidth={r * 0.12}
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    ))}
  </g>
);

export const Sun: React.FC<{ x: number; y: number; r: number }> = ({
  x,
  y,
  r,
}) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`rotate(${frame * 2})`}>
        {new Array(12).fill(0).map((_, i) => (
          <rect
            key={i}
            x={-r * 0.12}
            y={-r * 1.55}
            width={r * 0.24}
            height={r * 0.42}
            rx={r * 0.12}
            fill="#FF9F1C"
            stroke={C.ink}
            strokeWidth={5}
            transform={`rotate(${i * 30})`}
          />
        ))}
      </g>
      <circle r={r} fill="#FFE24D" stroke={C.ink} strokeWidth={7} />
      <circle
        cx={-r * 0.3}
        cy={-r * 0.3}
        r={r * 0.22}
        fill="#FFFFFF"
        opacity={0.6}
      />
    </g>
  );
};

const DX = 46;
const DY = 64;

/** Chunky 3D steel block: cool gray gradient, strong reflection stripes. */
export const MetalBlock: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  frost?: number;
}> = ({ x, y, w, h, frost = 0 }) => {
  const frame = useCurrentFrame();
  const shine = ((frame * 6) % (w * 2.2)) - w * 0.6;
  return (
    <g>
      <defs>
        <linearGradient id="steel-front" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F4F8FC" />
          <stop offset="45%" stopColor="#B9C4D0" />
          <stop offset="100%" stopColor="#6E7B8B" />
        </linearGradient>
        <linearGradient id="steel-top" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#C8D2DD" />
        </linearGradient>
        <clipPath id="steel-clip">
          <rect x={x} y={y} width={w} height={h} />
        </clipPath>
      </defs>
      <polygon
        points={`${x},${y} ${x + w},${y} ${x + w + DX},${y - DY} ${x + DX},${y - DY}`}
        fill="url(#steel-top)"
        stroke={C.ink}
        strokeWidth={8}
        strokeLinejoin="round"
      />
      <polygon
        points={`${x + w},${y} ${x + w + DX},${y - DY} ${x + w + DX},${y + h - DY} ${x + w},${y + h}`}
        fill="#5F6B7A"
        stroke={C.ink}
        strokeWidth={8}
        strokeLinejoin="round"
      />
      <rect x={x} y={y} width={w} height={h} fill="url(#steel-front)" />
      <g clipPath="url(#steel-clip)">
        <path
          d={`M ${x + w * 0.18} ${y} l ${w * 0.2} 0 l ${-h * 0.55} ${h} l ${-w * 0.2} 0 Z`}
          fill="#FFFFFF"
          opacity={0.85}
        />
        <path
          d={`M ${x + w * 0.46} ${y} l ${w * 0.07} 0 l ${-h * 0.55} ${h} l ${-w * 0.07} 0 Z`}
          fill="#FFFFFF"
          opacity={0.7}
        />
        <path
          d={`M ${x + shine} ${y} l ${w * 0.12} 0 l ${-h * 0.55} ${h} l ${-w * 0.12} 0 Z`}
          fill="#FFFFFF"
          opacity={0.45}
        />
        {frost > 0 ? (
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill={C.cold}
            opacity={frost * 0.45}
          />
        ) : null}
      </g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="none"
        stroke={C.ink}
        strokeWidth={8}
      />
      {[
        [0.07, 0.06],
        [0.93, 0.06],
        [0.07, 0.94],
        [0.93, 0.94],
      ].map(([px, py]) => (
        <circle
          key={`${px}${py}`}
          cx={x + w * px}
          cy={y + h * py}
          r={11}
          fill="#8C98A8"
          stroke={C.ink}
          strokeWidth={4}
        />
      ))}
    </g>
  );
};

/** Chunky 3D wooden block: warm brown, grain lines, knots, end-grain rings. */
export const WoodBlock: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
}> = ({ x, y, w, h }) => (
  <g>
    <defs>
      <clipPath id="wood-clip">
        <rect x={x} y={y} width={w} height={h} />
      </clipPath>
      <clipPath id="wood-top-clip">
        <polygon
          points={`${x},${y} ${x + w},${y} ${x + w + DX},${y - DY} ${x + DX},${y - DY}`}
        />
      </clipPath>
    </defs>
    <polygon
      points={`${x},${y} ${x + w},${y} ${x + w + DX},${y - DY} ${x + DX},${y - DY}`}
      fill="#E9B272"
    />
    <g clipPath="url(#wood-top-clip)">
      {[1, 2, 3, 4, 5].map((i) => (
        <ellipse
          key={i}
          cx={x + w * 0.55}
          cy={y - DY / 2}
          rx={i * 46}
          ry={i * 9}
          fill="none"
          stroke="#B9783C"
          strokeWidth={4}
        />
      ))}
    </g>
    <polygon
      points={`${x},${y} ${x + w},${y} ${x + w + DX},${y - DY} ${x + DX},${y - DY}`}
      fill="none"
      stroke={C.ink}
      strokeWidth={8}
      strokeLinejoin="round"
    />
    <polygon
      points={`${x + w},${y} ${x + w + DX},${y - DY} ${x + w + DX},${y + h - DY} ${x + w},${y + h}`}
      fill="#7E4A1E"
      stroke={C.ink}
      strokeWidth={8}
      strokeLinejoin="round"
    />
    <rect x={x} y={y} width={w} height={h} fill="#B8692A" />
    <g clipPath="url(#wood-clip)">
      {new Array(11).fill(0).map((_, i) => {
        const gy = y + (h / 11) * (i + 0.5);
        return (
          <path
            key={i}
            d={`M ${x - 10} ${gy} C ${x + w * 0.3} ${gy - 18}, ${x + w * 0.55} ${gy + 22}, ${x + w + 10} ${gy - 6}`}
            stroke="#7A3F12"
            strokeWidth={i % 3 === 0 ? 8 : 5}
            fill="none"
            opacity={0.75}
          />
        );
      })}
      {[
        { cx: 0.68, cy: 0.32, r: 34 },
        { cx: 0.28, cy: 0.72, r: 24 },
      ].map((k) => (
        <g key={k.cx}>
          <ellipse
            cx={x + w * k.cx}
            cy={y + h * k.cy}
            rx={k.r * 1.6}
            ry={k.r}
            fill="#C98543"
            stroke="#6B3510"
            strokeWidth={6}
          />
          <ellipse
            cx={x + w * k.cx}
            cy={y + h * k.cy}
            rx={k.r * 0.8}
            ry={k.r * 0.5}
            fill="#6B3510"
          />
        </g>
      ))}
    </g>
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      fill="none"
      stroke={C.ink}
      strokeWidth={8}
    />
  </g>
);
