import React from "react";

/** Flat, cute palette. */
export const G = {
  green: "#5ED84A",
  greenDark: "#35A838",
  line: "#1E5A26",
  belly: "#D2F57E",
  spot: "#FFE97A",
  cheek: "#FF8FB1",
  eye: "#1C2A22",
  mouth: "#5A1E2A",
  tongue: "#FF7C9C",
  ceiling: "#8FD8FF",
  ceilingDark: "#5CB8EC",
  sun: "#FFD84D",
  sunLight: "#FFF3B0",
  pink: "#FF6FA8",
};

export type ArmPose = "rest" | "wave" | "shrug" | "thumb";
export type Eyes = "open" | "happy" | "wide";
export type Mouth = "smile" | "open" | "grin";

export type GeckoProps = {
  x: number;
  /** y of the ceiling the feet stick to */
  y: number;
  scale: number;
  /** 0 = open, 1 = closed (both eyes) */
  blink?: number;
  /** 0..1 closes the viewer's-right eye only */
  wink?: number;
  look?: { x: number; y: number };
  eyes?: Eyes;
  mouth?: Mouth;
  arms?: ArmPose;
  /** free-running time in frames, drives the wave / shrug wiggle */
  t?: number;
  /** curl (0..1) of each of the 5 toes of the viewer's-right foot */
  curl?: number[];
  /** body swing in degrees, around the hips */
  sway?: number;
};

const HIP = { x: 100, y: 210 };
const FOOT = { x: 300, y: 22 };
const PIVOT = { x: 0, y: 190 };

const rot = (px: number, py: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  const dx = px - PIVOT.x;
  const dy = py - PIVOT.y;
  return {
    x: PIVOT.x + dx * Math.cos(a) - dy * Math.sin(a),
    y: PIVOT.y + dx * Math.sin(a) + dy * Math.cos(a),
  };
};

/** A thick limb with a dark outline. */
const Limb: React.FC<{ d: string; w: number }> = ({ d, w }) => (
  <>
    <path
      d={d}
      stroke={G.line}
      strokeWidth={w + 16}
      fill="none"
      strokeLinecap="round"
    />
    <path
      d={d}
      stroke={G.green}
      strokeWidth={w}
      fill="none"
      strokeLinecap="round"
    />
  </>
);

/** Sticky foot on the ceiling: palm + 5 spread toes with round pads. */
const Foot: React.FC<{ side: 1 | -1; curl?: number[] }> = ({ side, curl }) => {
  const cx = FOOT.x * side;
  const toes = [-118, -60, 0, 60, 118];
  return (
    <g>
      {toes.map((dx, i) => {
        const c = curl?.[i] ?? 0;
        // a curled toe swings down off the ceiling around the palm
        const angle = -side * 0 + c * 70 * (dx === 0 ? 1 : Math.sign(dx));
        const tx = cx + dx;
        const ty = 10;
        return (
          <g key={i} transform={`rotate(${angle} ${cx} ${FOOT.y + 18})`}>
            <path
              d={`M ${cx} ${FOOT.y + 18} L ${tx} ${ty + 6}`}
              stroke={G.line}
              strokeWidth={36}
              strokeLinecap="round"
            />
            <path
              d={`M ${cx} ${FOOT.y + 18} L ${tx} ${ty + 6}`}
              stroke={G.green}
              strokeWidth={22}
              strokeLinecap="round"
            />
            <ellipse
              cx={tx}
              cy={ty + 4}
              rx={30}
              ry={20}
              fill={G.greenDark}
              stroke={G.line}
              strokeWidth={7}
            />
            <ellipse
              cx={tx}
              cy={ty}
              rx={20}
              ry={9}
              fill={G.belly}
              opacity={0.9}
            />
          </g>
        );
      })}
      <ellipse
        cx={cx}
        cy={FOOT.y + 22}
        rx={50}
        ry={34}
        fill={G.green}
        stroke={G.line}
        strokeWidth={8}
      />
    </g>
  );
};

const Hand: React.FC<{
  x: number;
  y: number;
  angle: number;
  thumb?: boolean;
}> = ({ x, y, angle, thumb }) =>
  thumb ? (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <rect
        x={-46}
        y={-30}
        width={92}
        height={74}
        rx={34}
        fill={G.green}
        stroke={G.line}
        strokeWidth={8}
      />
      <path
        d="M -30 0 H 30 M -30 22 H 30"
        stroke={G.line}
        strokeWidth={5}
        strokeLinecap="round"
        opacity={0.6}
      />
      <rect
        x={-22}
        y={-96}
        width={42}
        height={80}
        rx={21}
        fill={G.green}
        stroke={G.line}
        strokeWidth={8}
      />
      <ellipse cx={-1} cy={-84} rx={13} ry={9} fill={G.belly} />
    </g>
  ) : (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      {[-44, -15, 15, 44].map((a) => {
        const r = (a * Math.PI) / 180;
        const fx = Math.sin(r) * 58;
        const fy = -Math.cos(r) * 58;
        return (
          <g key={a}>
            <line
              x1={0}
              y1={0}
              x2={fx}
              y2={fy}
              stroke={G.line}
              strokeWidth={30}
              strokeLinecap="round"
            />
            <line
              x1={0}
              y1={0}
              x2={fx}
              y2={fy}
              stroke={G.green}
              strokeWidth={17}
              strokeLinecap="round"
            />
            <circle
              cx={fx}
              cy={fy}
              r={17}
              fill={G.greenDark}
              stroke={G.line}
              strokeWidth={6}
            />
          </g>
        );
      })}
      <circle r={34} fill={G.green} stroke={G.line} strokeWidth={8} />
    </g>
  );

const Eye: React.FC<{
  cx: number;
  cy: number;
  close: number;
  look: { x: number; y: number };
  mode: Eyes;
  id: string;
}> = ({ cx, cy, close, look, mode, id }) => {
  const r = mode === "wide" ? 112 : 100;
  if (mode === "happy") {
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r={118}
          fill={G.green}
          stroke={G.line}
          strokeWidth={8}
        />
        <path
          d={`M ${cx - 62} ${cy + 18} Q ${cx} ${cy - 62} ${cx + 62} ${cy + 18}`}
          stroke={G.eye}
          strokeWidth={22}
          fill="none"
          strokeLinecap="round"
        />
      </g>
    );
  }
  const ix = cx + look.x * 18;
  const iy = cy + look.y * 18;
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r + 18}
        fill={G.green}
        stroke={G.line}
        strokeWidth={8}
      />
      <clipPath id={id}>
        <circle cx={cx} cy={cy} r={r} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" />
        <circle cx={ix} cy={iy} r={r * 0.8} fill={G.eye} />
        <circle cx={ix} cy={iy} r={r * 0.55} fill="#2F4A3A" />
        <circle
          cx={ix - r * 0.27}
          cy={iy - r * 0.3}
          r={r * 0.27}
          fill="#FFFFFF"
        />
        <circle
          cx={ix + r * 0.28}
          cy={iy + r * 0.26}
          r={r * 0.12}
          fill="#FFFFFF"
        />
        <circle
          cx={ix + r * 0.05}
          cy={iy - r * 0.5}
          r={r * 0.07}
          fill="#FFFFFF"
          opacity={0.8}
        />
        {/* eyelid slides down */}
        <rect
          x={cx - r - 4}
          y={cy - r - 4}
          width={2 * r + 8}
          height={(2 * r + 8) * close}
          fill={G.greenDark}
        />
        {close > 0.05 ? (
          <line
            x1={cx - r}
            x2={cx + r}
            y1={cy - r - 4 + (2 * r + 8) * close}
            y2={cy - r - 4 + (2 * r + 8) * close}
            stroke={G.line}
            strokeWidth={10}
          />
        ) : null}
      </g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={G.line}
        strokeWidth={8}
      />
    </g>
  );
};

/**
 * The star: a cute cartoon gecko hanging UPSIDE DOWN from a ceiling.
 * Coordinates: ceiling at y = 0, centre at x = 0; about 1000 wide, 1000 tall.
 * Back feet stick to the ceiling, the big head hangs at the bottom facing us.
 */
export const Gecko: React.FC<GeckoProps> = ({
  x,
  y,
  scale,
  blink = 0,
  wink = 0,
  look = { x: 0, y: 0 },
  eyes = "open",
  mouth = "smile",
  arms = "rest",
  t = 0,
  curl,
  sway = 0,
}) => {
  const hipL = rot(-HIP.x, HIP.y, sway);
  const hipR = rot(HIP.x, HIP.y, sway);
  const legPath = (hip: { x: number; y: number }, side: 1 | -1) =>
    `M ${hip.x} ${hip.y} Q ${side * 300} ${200} ${side * FOOT.x} ${FOOT.y + 30}`;

  // arm targets (in the swaying body frame)
  const wiggle = Math.sin(t * 0.45);
  const arm = (side: 1 | -1) => {
    const sx = side * 150;
    const sy = 560;
    let hx = side * 300;
    let hy = 690;
    let ang = side * 150;
    let thumb = false;
    if (arms === "shrug") {
      hx = side * 330;
      hy = 470 - Math.abs(Math.sin(t * 0.5)) * 30;
      ang = side * 40;
    }
    if (side === 1 && arms === "wave") {
      hx = 340 + wiggle * 22;
      hy = 400;
      ang = 20 + wiggle * 24;
    }
    if (side === 1 && arms === "thumb") {
      hx = 350;
      hy = 470;
      ang = 0;
      thumb = true;
    }
    const ex = (sx + hx) / 2 + side * 70;
    const ey = (sy + hy) / 2 + 30;
    return (
      <g key={side}>
        <Limb d={`M ${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`} w={44} />
        <Hand x={hx} y={hy} angle={ang} thumb={thumb} />
      </g>
    );
  };

  const spots: [number, number, number][] = [
    [-120, 300, 24],
    [130, 330, 20],
    [-140, 450, 16],
    [140, 470, 26],
    [-60, 230, 14],
    [70, 250, 16],
  ];
  const headSpots: [number, number, number][] = [
    [-200, 640, 20],
    [210, 650, 16],
    [0, 585, 22],
    [-60, 560, 12],
    [70, 560, 13],
  ];

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <radialGradient id="gk-skin" cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#8BEB6A" />
          <stop offset="60%" stopColor={G.green} />
          <stop offset="100%" stopColor={G.greenDark} />
        </radialGradient>
      </defs>
      {/* legs + feet (feet stay glued to the ceiling) */}
      <Limb d={legPath(hipL, -1)} w={56} />
      <Limb d={legPath(hipR, 1)} w={56} />
      <Foot side={-1} />
      <Foot side={1} curl={curl} />
      <g transform={`rotate(${sway} ${PIVOT.x} ${PIVOT.y})`}>
        {/* curly tail between the legs */}
        <path
          d="M 0 200 C 40 110, 150 90, 140 160 C 132 210, 70 200, 80 160"
          stroke={G.line}
          strokeWidth={58}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M 0 200 C 40 110, 150 90, 140 160 C 132 210, 70 200, 80 160"
          stroke={G.green}
          strokeWidth={42}
          fill="none"
          strokeLinecap="round"
        />
        {/* body */}
        <ellipse
          cx={0}
          cy={390}
          rx={178}
          ry={235}
          fill="url(#gk-skin)"
          stroke={G.line}
          strokeWidth={9}
        />
        <ellipse
          cx={0}
          cy={410}
          rx={100}
          ry={165}
          fill={G.belly}
          opacity={0.85}
        />
        {[300, 360, 420, 480].map((yy) => (
          <path
            key={yy}
            d={`M -60 ${yy} Q 0 ${yy + 14} 60 ${yy}`}
            stroke={G.greenDark}
            strokeWidth={5}
            fill="none"
            opacity={0.4}
          />
        ))}
        {spots.map(([sx, sy, r]) => (
          <circle key={`${sx}${sy}`} cx={sx} cy={sy} r={r} fill={G.spot} />
        ))}
        {arm(-1)}
        {arm(1)}
        {/* big head hanging at the bottom, face upright for the viewer */}
        <ellipse
          cx={0}
          cy={770}
          rx={300}
          ry={240}
          fill="url(#gk-skin)"
          stroke={G.line}
          strokeWidth={10}
        />
        {headSpots.map(([sx, sy, r]) => (
          <circle key={`${sx}${sy}`} cx={sx} cy={sy} r={r} fill={G.spot} />
        ))}
        <Eye
          cx={-135}
          cy={720}
          close={Math.max(blink, 0)}
          look={look}
          mode={eyes}
          id="gk-eye-l"
        />
        <Eye
          cx={135}
          cy={720}
          close={Math.max(blink, wink)}
          look={look}
          mode={eyes}
          id="gk-eye-r"
        />
        <ellipse
          cx={-215}
          cy={845}
          rx={56}
          ry={32}
          fill={G.cheek}
          opacity={0.85}
        />
        <ellipse
          cx={215}
          cy={845}
          rx={56}
          ry={32}
          fill={G.cheek}
          opacity={0.85}
        />
        <circle cx={-30} cy={835} r={7} fill={G.line} />
        <circle cx={30} cy={835} r={7} fill={G.line} />
        {mouth === "smile" ? (
          <path
            d="M -110 880 Q 0 960 110 880"
            stroke={G.line}
            strokeWidth={13}
            fill="none"
            strokeLinecap="round"
          />
        ) : mouth === "open" ? (
          <g>
            <ellipse
              cx={0}
              cy={905}
              rx={46}
              ry={54}
              fill={G.mouth}
              stroke={G.line}
              strokeWidth={8}
            />
            <ellipse cx={0} cy={935} rx={28} ry={18} fill={G.tongue} />
          </g>
        ) : (
          <g>
            <path
              d="M -125 875 Q 0 1000 125 875 Z"
              fill={G.mouth}
              stroke={G.line}
              strokeWidth={10}
              strokeLinejoin="round"
            />
            <ellipse cx={0} cy={940} rx={46} ry={22} fill={G.tongue} />
          </g>
        )}
      </g>
    </g>
  );
};

/** Sky-blue ceiling band with tiles and a soft shadow line. */
export const Ceiling: React.FC<{ y: number }> = ({ y }) => (
  <g>
    <rect x={-100} y={-100} width={1280} height={y + 100} fill={G.ceiling} />
    {Array.from({ length: 8 }, (_, i) => (
      <line
        key={i}
        x1={i * 160 - 20}
        x2={i * 160 - 20}
        y1={-100}
        y2={y}
        stroke={G.ceilingDark}
        strokeWidth={5}
        opacity={0.5}
      />
    ))}
    <rect x={-100} y={y - 10} width={1280} height={22} fill={G.ceilingDark} />
    <rect
      x={-100}
      y={y + 12}
      width={1280}
      height={10}
      fill="#000000"
      opacity={0.08}
    />
  </g>
);

/** Warm sunny background with slowly turning rays (always moving). */
export const Sunny: React.FC<{ t: number; cx?: number; cy?: number }> = ({
  t,
  cx = 540,
  cy = 1000,
}) => (
  <g>
    <rect width={1080} height={1920} fill={G.sun} />
    <g transform={`rotate(${t * 0.4} ${cx} ${cy})`}>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const b = a + Math.PI / 14;
        const R = 2000;
        return (
          <path
            key={i}
            d={`M ${cx} ${cy} L ${cx + Math.cos(a) * R} ${cy + Math.sin(a) * R} L ${cx + Math.cos(b) * R} ${cy + Math.sin(b) * R} Z`}
            fill="#FFE57A"
          />
        );
      })}
    </g>
    <circle cx={cx} cy={cy} r={520} fill={G.sunLight} opacity={0.55} />
  </g>
);

export const GlueBottle: React.FC<{ x: number; y: number; s: number }> = ({
  x,
  y,
  s,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M -22 -170 L 0 -215 L 22 -170 Z"
      fill="#FF8A1F"
      stroke="#222"
      strokeWidth={7}
      strokeLinejoin="round"
    />
    <rect
      x={-46}
      y={-175}
      width={92}
      height={60}
      rx={12}
      fill="#FF8A1F"
      stroke="#222"
      strokeWidth={8}
    />
    <rect
      x={-95}
      y={-120}
      width={190}
      height={250}
      rx={40}
      fill="#FFFFFF"
      stroke="#222"
      strokeWidth={9}
    />
    <rect
      x={-95}
      y={-50}
      width={190}
      height={100}
      fill="#3D8BFF"
      stroke="#222"
      strokeWidth={7}
    />
    <text
      x={0}
      y={22}
      textAnchor="middle"
      fontFamily="Montserrat"
      fontWeight={900}
      fontSize={60}
      fill="#FFFFFF"
    >
      GLUE
    </text>
    <rect
      x={-70}
      y={-105}
      width={22}
      height={45}
      rx={10}
      fill="#FFFFFF"
      opacity={0.7}
    />
  </g>
);

export const RedX: React.FC<{ x: number; y: number; s: number }> = ({
  x,
  y,
  s,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[45, -45].map((a) => (
      <g key={a} transform={`rotate(${a})`}>
        <rect x={-150} y={-30} width={300} height={60} rx={30} fill="#000" />
        <rect x={-140} y={-21} width={280} height={42} rx={21} fill="#FF2D2D" />
      </g>
    ))}
  </g>
);

export const Heart: React.FC<{
  x: number;
  y: number;
  s: number;
  fill?: string;
}> = ({ x, y, s, fill = G.pink }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M 0 30 C -60 -10, -40 -60, 0 -30 C 40 -60, 60 -10, 0 30 Z"
    fill={fill}
    stroke="#7A1F45"
    strokeWidth={5}
    strokeLinejoin="round"
  />
);

export const Sparkle: React.FC<{
  x: number;
  y: number;
  s: number;
  fill?: string;
}> = ({ x, y, s, fill = "#FFFFFF" }) => (
  <path
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M 0 -50 Q 8 -8 50 0 Q 8 8 0 50 Q -8 8 -50 0 Q -8 -8 0 -50 Z"
    fill={fill}
    stroke="#B88A00"
    strokeWidth={4}
  />
);

/** A round atom buddy with a tiny face. */
export const Atom: React.FC<{
  x: number;
  y: number;
  r: number;
  color: string;
  happy?: number;
  spin?: number;
}> = ({ x, y, r, color, happy = 0, spin = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 60, 120].map((a) => (
      <ellipse
        key={a}
        rx={r * 1.45}
        ry={r * 0.5}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={r * 0.07}
        opacity={0.75}
        transform={`rotate(${a + spin})`}
      />
    ))}
    <circle r={r} fill={color} stroke="#2A2A40" strokeWidth={r * 0.09} />
    <circle
      cx={-r * 0.35}
      cy={-r * 0.4}
      r={r * 0.2}
      fill="#FFFFFF"
      opacity={0.6}
    />
    {happy > 0.5 ? (
      <>
        <path
          d={`M ${-r * 0.48} ${-r * 0.02} q ${r * 0.14} ${-r * 0.2} ${r * 0.28} 0`}
          stroke="#2A2A40"
          strokeWidth={r * 0.1}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M ${r * 0.2} ${-r * 0.02} q ${r * 0.14} ${-r * 0.2} ${r * 0.28} 0`}
          stroke="#2A2A40"
          strokeWidth={r * 0.1}
          fill="none"
          strokeLinecap="round"
        />
      </>
    ) : (
      <>
        <circle cx={-r * 0.33} cy={-r * 0.08} r={r * 0.13} fill="#2A2A40" />
        <circle cx={r * 0.33} cy={-r * 0.08} r={r * 0.13} fill="#2A2A40" />
      </>
    )}
    <ellipse
      cx={-r * 0.58}
      cy={r * 0.2}
      rx={r * 0.17}
      ry={r * 0.1}
      fill={G.cheek}
    />
    <ellipse
      cx={r * 0.58}
      cy={r * 0.2}
      rx={r * 0.17}
      ry={r * 0.1}
      fill={G.cheek}
    />
    <path
      d={`M ${-r * 0.22} ${r * 0.22} Q 0 ${r * 0.45} ${r * 0.22} ${r * 0.22}`}
      stroke="#2A2A40"
      strokeWidth={r * 0.09}
      fill="none"
      strokeLinecap="round"
    />
  </g>
);

export const Magnifier: React.FC<{ x: number; y: number; s: number }> = ({
  x,
  y,
  s,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect
      x={95}
      y={-28}
      width={210}
      height={56}
      rx={28}
      fill="#8A4B1F"
      stroke="#222"
      strokeWidth={9}
      transform="rotate(40)"
    />
    <circle r={150} fill="#CFF3FF" opacity={0.12} />
    <circle r={150} fill="none" stroke="#222" strokeWidth={34} />
    <circle r={150} fill="none" stroke="#FFC83D" strokeWidth={20} />
    <path
      d="M -90 -50 A 105 105 0 0 1 -40 -100"
      stroke="#FFFFFF"
      strokeWidth={16}
      fill="none"
      strokeLinecap="round"
    />
  </g>
);

export const FryingPan: React.FC<{
  x: number;
  y: number;
  s: number;
  rotate: number;
}> = ({ x, y, s, rotate }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`}>
    <rect
      x={-32}
      y={-470}
      width={64}
      height={260}
      rx={30}
      fill="#5A3418"
      stroke="#111"
      strokeWidth={9}
    />
    <circle cx={0} cy={-440} r={14} fill="#111" />
    <circle r={240} fill="#2B2E35" stroke="#111" strokeWidth={12} />
    <circle r={195} fill="#3A3E47" />
    <path
      d="M -150 -80 A 170 170 0 0 1 -60 -160"
      stroke="#6A707C"
      strokeWidth={18}
      fill="none"
      strokeLinecap="round"
    />
  </g>
);
