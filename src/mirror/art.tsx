import React from "react";

export const M = {
  wall: "#FFD3E6",
  wallLine: "#FFFFFF",
  floor: "#C9F3E4",
  floorLine: "#A6E6D0",
  frame: "#FFC83D",
  frameDark: "#C98A00",
  glassA: "#E6F8FF",
  glassB: "#A8DCF5",
  skin: "#FFCBA4",
  skinDark: "#E9A77F",
  hair: "#6B3E26",
  hairLight: "#8C5636",
  shirt: "#FF7A4D",
  shirtDark: "#D9542A",
  line: "#3B2A20",
  cheek: "#FF8FA8",
  cyan: "#5CE1FF",
  yellow: "#FFE600",
  pink: "#FF7AC8",
};

/** Pastel tiled bathroom wall. */
export const Wall: React.FC = () => (
  <g>
    <rect x={-200} y={-200} width={1480} height={2320} fill={M.wall} />
    {Array.from({ length: 12 }, (_, i) => (
      <line
        key={`v${i}`}
        x1={i * 120 - 60}
        x2={i * 120 - 60}
        y1={-200}
        y2={2120}
        stroke={M.wallLine}
        strokeWidth={6}
      />
    ))}
    {Array.from({ length: 20 }, (_, i) => (
      <line
        key={`h${i}`}
        x1={-200}
        x2={1280}
        y1={i * 120 - 60}
        y2={i * 120 - 60}
        stroke={M.wallLine}
        strokeWidth={6}
      />
    ))}
  </g>
);

export const MIRROR = { x: 110, y: 380, w: 860, h: 1180, r: 70, frame: 38 };

/** The big mirror frame; children are drawn inside the glass (clipped). */
export const BigMirror: React.FC<{ t: number; children?: React.ReactNode }> = ({
  t,
  children,
}) => {
  const { x, y, w, h, r, frame } = MIRROR;
  const shine = ((t * 14) % 1800) - 500;
  return (
    <g>
      <defs>
        <linearGradient id="mr-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={M.glassA} />
          <stop offset="100%" stopColor={M.glassB} />
        </linearGradient>
        <clipPath id="mr-clip">
          <rect x={x} y={y} width={w} height={h} rx={r} />
        </clipPath>
      </defs>
      <rect
        x={x - frame}
        y={y - frame}
        width={w + frame * 2}
        height={h + frame * 2}
        rx={r + frame}
        fill={M.frame}
        stroke={M.line}
        strokeWidth={10}
      />
      <rect
        x={x - frame + 12}
        y={y - frame + 12}
        width={w + frame * 2 - 24}
        height={h + frame * 2 - 24}
        rx={r + frame - 12}
        fill="none"
        stroke="#FFE38A"
        strokeWidth={8}
      />
      <g clipPath="url(#mr-clip)">
        <rect x={x} y={y} width={w} height={h} fill="url(#mr-glass)" />
        {/* the reflected wall tiles, a little bluish */}
        {Array.from({ length: 8 }, (_, i) => (
          <line
            key={i}
            x1={x + i * 120 + 50}
            x2={x + i * 120 + 50}
            y1={y}
            y2={y + h}
            stroke="#FFFFFF"
            strokeWidth={5}
            opacity={0.5}
          />
        ))}
        {children}
        <g opacity={0.45}>
          <path
            d={`M ${x + shine} ${y} l 140 0 l -420 ${h} l -140 0 Z`}
            fill="#FFFFFF"
          />
          <path
            d={`M ${x + shine + 200} ${y} l 50 0 l -420 ${h} l -50 0 Z`}
            fill="#FFFFFF"
          />
        </g>
      </g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill="none"
        stroke={M.line}
        strokeWidth={8}
      />
    </g>
  );
};

const Limb: React.FC<{ d: string; w: number; color: string }> = ({
  d,
  w,
  color,
}) => (
  <>
    <path
      d={d}
      stroke={M.line}
      strokeWidth={w + 14}
      fill="none"
      strokeLinecap="round"
    />
    <path
      d={d}
      stroke={color}
      strokeWidth={w}
      fill="none"
      strokeLinecap="round"
    />
  </>
);

/**
 * The reflection: a friendly person facing us. Head centre at (x, y).
 * `raise` lifts the arm on the RIGHT of the screen.
 */
export const FrontPerson: React.FC<{
  x: number;
  y: number;
  s: number;
  blink?: number;
  mouth?: "smile" | "o";
  raise?: number;
  t?: number;
  tilt?: number;
}> = ({ x, y, s, blink = 0, mouth = "smile", raise = 0, t = 0, tilt = 0 }) => {
  const wave = raise > 0.95 ? Math.sin(t * 0.5) * 12 : 0;
  const hx = 170 + (240 - 170) * raise;
  const hy = 450 + (-70 - 450) * raise;
  const ey = 4 * (1 - blink);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* body */}
      <rect
        x={-35}
        y={95}
        width={70}
        height={70}
        fill={M.skin}
        stroke={M.line}
        strokeWidth={8}
      />
      <Limb d={`M -130 200 Q -175 330 -170 450`} w={50} color={M.skin} />
      <circle
        cx={-170}
        cy={455}
        r={40}
        fill={M.skin}
        stroke={M.line}
        strokeWidth={8}
      />
      <Limb
        d={`M 130 200 Q ${150 + 120 * raise} ${330 - 200 * raise} ${hx} ${hy}`}
        w={50}
        color={M.skin}
      />
      <g transform={`rotate(${wave} ${hx} ${hy})`}>
        <circle
          cx={hx}
          cy={hy}
          r={42}
          fill={M.skin}
          stroke={M.line}
          strokeWidth={8}
        />
        {raise > 0.5
          ? [-26, -9, 9, 26].map((dx) => (
              <rect
                key={dx}
                x={hx + dx - 9}
                y={hy - 70}
                width={18}
                height={44}
                rx={9}
                fill={M.skin}
                stroke={M.line}
                strokeWidth={6}
              />
            ))
          : null}
      </g>
      <rect
        x={-150}
        y={140}
        width={300}
        height={400}
        rx={95}
        fill={M.shirt}
        stroke={M.line}
        strokeWidth={9}
      />
      <path
        d="M -45 140 Q 0 200 45 140"
        fill={M.skin}
        stroke={M.line}
        strokeWidth={8}
      />
      <circle cx={0} cy={300} r={42} fill="#FFFFFF" opacity={0.9} />
      <path
        d="M -18 300 L -2 316 L 22 286"
        stroke={M.shirt}
        strokeWidth={10}
        fill="none"
        strokeLinecap="round"
      />
      {/* head */}
      <g transform={`rotate(${tilt} 0 60)`}>
        <circle
          cx={-120}
          cy={15}
          r={26}
          fill={M.skin}
          stroke={M.line}
          strokeWidth={8}
        />
        <circle
          cx={120}
          cy={15}
          r={26}
          fill={M.skin}
          stroke={M.line}
          strokeWidth={8}
        />
        <circle
          cx={0}
          cy={0}
          r={122}
          fill={M.skin}
          stroke={M.line}
          strokeWidth={9}
        />
        <path
          d="M -128 10 C -140 -150, 140 -150, 128 10 C 100 -50, 40 -75, 0 -45 C -40 -80, -100 -55, -128 10 Z"
          fill={M.hair}
          stroke={M.line}
          strokeWidth={8}
          strokeLinejoin="round"
        />
        <path
          d="M -70 -95 Q -20 -125 40 -110"
          stroke={M.hairLight}
          strokeWidth={12}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M -68 -22 Q -45 -34 -22 -22"
          stroke={M.line}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M 22 -22 Q 45 -34 68 -22"
          stroke={M.line}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
        />
        {[-45, 45].map((ex) => (
          <g key={ex}>
            {blink > 0.6 ? (
              <path
                d={`M ${ex - 20} 10 Q ${ex} 22 ${ex + 20} 10`}
                stroke={M.line}
                strokeWidth={8}
                fill="none"
                strokeLinecap="round"
              />
            ) : (
              <>
                <ellipse
                  cx={ex}
                  cy={10}
                  rx={19}
                  ry={22 * (1 - blink * 0.8)}
                  fill={M.line}
                />
                <circle cx={ex - 6} cy={10 - ey * 2} r={7} fill="#FFFFFF" />
              </>
            )}
          </g>
        ))}
        <ellipse cx={-78} cy={52} rx={24} ry={14} fill={M.cheek} />
        <ellipse cx={78} cy={52} rx={24} ry={14} fill={M.cheek} />
        <path
          d="M 0 22 Q 10 40 -4 46"
          stroke={M.skinDark}
          strokeWidth={7}
          fill="none"
          strokeLinecap="round"
        />
        {mouth === "smile" ? (
          <path
            d="M -38 66 Q 0 100 38 66"
            stroke={M.line}
            strokeWidth={9}
            fill="none"
            strokeLinecap="round"
          />
        ) : (
          <ellipse cx={0} cy={78} rx={20} ry={26} fill={M.line} />
        )}
      </g>
    </g>
  );
};

/**
 * The real person, seen from behind (over the shoulder), looking into the
 * mirror. We see the back of the head and a sliver of the right cheek and
 * eyelashes ("lost profile"), so a blink still reads. `raise` lifts the
 * arm on the RIGHT of the screen (their right hand).
 */
export const BackPerson: React.FC<{
  x: number;
  y: number;
  s: number;
  blink?: number;
  raise?: number;
  t?: number;
}> = ({ x, y, s, blink = 0, raise = 0, t = 0 }) => {
  const wave = raise > 0.95 ? Math.sin(t * 0.5) * 12 : 0;
  const hx = 330 + (420 - 330) * raise;
  const hy = 620 + (-170 - 620) * raise;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Limb
        d={`M 250 330 Q ${330 + 60 * raise} ${450 - 300 * raise} ${hx} ${hy}`}
        w={80}
        color={M.skin}
      />
      <g transform={`rotate(${wave} ${hx} ${hy})`}>
        <circle
          cx={hx}
          cy={hy}
          r={66}
          fill={M.skin}
          stroke={M.line}
          strokeWidth={9}
        />
        {raise > 0.5
          ? [-40, -14, 14, 40].map((dx) => (
              <rect
                key={dx}
                x={hx + dx - 13}
                y={hy - 110}
                width={27}
                height={66}
                rx={13}
                fill={M.skin}
                stroke={M.line}
                strokeWidth={8}
              />
            ))
          : null}
        {raise > 0.5 ? (
          <rect
            x={hx - 95}
            y={hy - 30}
            width={50}
            height={26}
            rx={13}
            fill={M.skin}
            stroke={M.line}
            strokeWidth={8}
            transform={`rotate(-30 ${hx - 70} ${hy - 17})`}
          />
        ) : null}
      </g>
      <ellipse
        cx={0}
        cy={430}
        rx={390}
        ry={240}
        fill={M.shirt}
        stroke={M.line}
        strokeWidth={10}
      />
      <path
        d="M -150 330 Q 0 400 150 330"
        stroke={M.shirtDark}
        strokeWidth={10}
        fill="none"
        opacity={0.6}
      />
      <rect
        x={-70}
        y={170}
        width={140}
        height={130}
        fill={M.skinDark}
        stroke={M.line}
        strokeWidth={9}
      />
      <circle
        cx={-228}
        cy={20}
        r={44}
        fill={M.skin}
        stroke={M.line}
        strokeWidth={9}
      />
      <clipPath id="bp-head">
        <circle cx={0} cy={0} r={232} />
      </clipPath>
      <circle cx={0} cy={0} r={232} fill={M.hair} />
      <g clipPath="url(#bp-head)">
        {/* lost profile: right cheek + lashes peeking out */}
        <ellipse cx={226} cy={70} rx={62} ry={130} fill={M.skin} />
        <ellipse
          cx={224}
          cy={110}
          rx={26}
          ry={16}
          fill={M.cheek}
          opacity={0.9}
        />
        <path
          d={`M 196 ${20 + blink * 14} Q 214 ${8 + blink * 22} 232 ${14 + blink * 16}`}
          stroke={M.line}
          strokeWidth={9}
          fill="none"
          strokeLinecap="round"
        />
        {[0, 1, 2].map((i) => (
          <line
            key={i}
            x1={206 + i * 10}
            y1={14 + blink * 18 - 2}
            x2={204 + i * 12}
            y2={14 + blink * 18 - 16 + blink * 20}
            stroke={M.line}
            strokeWidth={5}
            strokeLinecap="round"
          />
        ))}
        <path
          d="M -200 -150 Q -60 -230 120 -170"
          stroke={M.hairLight}
          strokeWidth={22}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M -150 -60 Q -40 -110 80 -70"
          stroke={M.hairLight}
          strokeWidth={14}
          fill="none"
          strokeLinecap="round"
          opacity={0.7}
        />
        <path
          d="M -120 60 Q 0 20 110 70"
          stroke={M.hairLight}
          strokeWidth={12}
          fill="none"
          strokeLinecap="round"
          opacity={0.5}
        />
      </g>
      <circle
        cx={0}
        cy={0}
        r={232}
        fill="none"
        stroke={M.line}
        strokeWidth={10}
      />
    </g>
  );
};

/* ---------- top-down view ---------- */

export const Floor: React.FC = () => (
  <g>
    <rect x={-200} y={-200} width={1480} height={2320} fill={M.floor} />
    {Array.from({ length: 12 }, (_, i) => (
      <line
        key={`v${i}`}
        x1={i * 140 - 70}
        x2={i * 140 - 70}
        y1={-200}
        y2={2120}
        stroke={M.floorLine}
        strokeWidth={6}
      />
    ))}
    {Array.from({ length: 18 }, (_, i) => (
      <line
        key={`h${i}`}
        x1={-200}
        x2={1280}
        y1={i * 140 - 40}
        y2={i * 140 - 40}
        stroke={M.floorLine}
        strokeWidth={6}
      />
    ))}
  </g>
);

export const TOP = {
  mirrorY: 1010,
  x1: 230,
  x2: 850,
  person: 1250,
  refl: 770,
  cx: 540,
};

/** The mirror from above: a thick framed bar. */
export const TopMirror: React.FC<{ t: number; glow?: number }> = ({
  t,
  glow = 0,
}) => {
  const { x1, x2, mirrorY } = TOP;
  const sx = x1 + ((t * 12) % (x2 - x1 + 200)) - 100;
  return (
    <g>
      {glow > 0 ? (
        <rect
          x={x1 - 30}
          y={mirrorY - 44}
          width={x2 - x1 + 60}
          height={88}
          rx={44}
          fill={M.cyan}
          opacity={0.5 * glow}
        />
      ) : null}
      <rect
        x={x1}
        y={mirrorY - 26}
        width={x2 - x1}
        height={52}
        rx={18}
        fill={M.frame}
        stroke={M.line}
        strokeWidth={9}
      />
      <rect
        x={x1 + 14}
        y={mirrorY - 12}
        width={x2 - x1 - 28}
        height={24}
        rx={8}
        fill={M.glassB}
      />
      <clipPath id="tm-clip">
        <rect
          x={x1 + 14}
          y={mirrorY - 12}
          width={x2 - x1 - 28}
          height={24}
          rx={8}
        />
      </clipPath>
      <rect
        clipPath="url(#tm-clip)"
        x={sx}
        y={mirrorY - 12}
        width={60}
        height={24}
        fill="#FFFFFF"
        opacity={0.8}
      />
    </g>
  );
};

/**
 * A person seen from straight above, facing UP in local coordinates
 * (nose at -y, their right hand at +x). `rot` turns them (180 = facing down).
 */
export const TopPerson: React.FC<{
  x: number;
  y: number;
  rot: number;
  raised?: "left" | "right";
  ghost?: boolean;
  tint?: boolean;
  pulse?: number;
  opacity?: number;
}> = ({ x, y, rot, raised, ghost, tint, pulse = 0, opacity = 1 }) => {
  const shirt = ghost ? "#FFFFFF" : tint ? "#FF9C7A" : M.shirt;
  const hair = ghost ? "#E8E8FF" : tint ? "#8A6352" : M.hair;
  const stroke = ghost ? "#7A7AB8" : M.line;
  const dash = ghost ? "18 12" : undefined;
  const hand = (side: 1 | -1) => {
    const up =
      (side === 1 && raised === "right") || (side === -1 && raised === "left");
    return (
      <g key={side}>
        {up ? (
          <circle
            cx={side * 150}
            cy={-20}
            r={62 + pulse * 10}
            fill={M.yellow}
            opacity={0.75}
          />
        ) : null}
        <circle
          cx={side * 150}
          cy={up ? -20 : 0}
          r={up ? 40 : 30}
          fill={ghost ? "#FFFFFF" : M.skin}
          stroke={stroke}
          strokeWidth={8}
          strokeDasharray={dash}
        />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={opacity}>
      {hand(-1)}
      {hand(1)}
      <ellipse
        cx={0}
        cy={0}
        rx={140}
        ry={62}
        fill={shirt}
        stroke={stroke}
        strokeWidth={9}
        strokeDasharray={dash}
      />
      <ellipse
        cx={0}
        cy={-80}
        rx={20}
        ry={18}
        fill={ghost ? "#FFFFFF" : M.skin}
        stroke={stroke}
        strokeWidth={7}
      />
      <circle
        cx={0}
        cy={0}
        r={76}
        fill={hair}
        stroke={stroke}
        strokeWidth={9}
        strokeDasharray={dash}
      />
      <path
        d="M -40 -20 Q 0 -50 40 -20"
        stroke={ghost ? "#C8C8F0" : M.hairLight}
        strokeWidth={12}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
};

/** Thick arrow with an outline. */
export const Arrow: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  w?: number;
}> = ({ x1, y1, x2, y2, color, w = 34 }) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 4) return null;
  const head = Math.min(70, len * 0.6);
  return (
    <g transform={`translate(${x1} ${y1}) rotate(${(a * 180) / Math.PI})`}>
      <path
        d={`M 0 ${-w / 2} L ${len - head} ${-w / 2} L ${len - head} ${-w * 1.3} L ${len} 0 L ${len - head} ${w * 1.3} L ${len - head} ${w / 2} L 0 ${w / 2} Z`}
        fill={color}
        stroke="#111"
        strokeWidth={9}
        strokeLinejoin="round"
      />
    </g>
  );
};

/** A cute cartoon brain that can wink. */
export const Brain: React.FC<{
  x: number;
  y: number;
  s: number;
  wink?: number;
}> = ({ x, y, s, wink = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M -300 30 C -360 -120, -230 -260, -90 -230 C -40 -300, 60 -300, 100 -235 C 240 -270, 370 -130, 310 20 C 370 120, 260 250, 120 220 C 60 280, -60 280, -120 220 C -260 250, -370 130, -300 30 Z"
      fill="#FF9EC4"
      stroke="#8A2550"
      strokeWidth={14}
      strokeLinejoin="round"
    />
    <path
      d="M 0 -250 C -30 -150, 30 -80, 0 0"
      stroke="#D9638F"
      strokeWidth={12}
      fill="none"
      strokeLinecap="round"
    />
    {[
      "M -230 -120 q 60 -30 90 20",
      "M -260 40 q 50 -50 110 -10",
      "M -170 170 q 20 -60 80 -50",
      "M 140 -170 q 60 0 70 60",
      "M 170 -30 q 70 -20 110 30",
      "M 120 160 q 50 -60 110 -20",
      "M -120 -190 q 10 50 60 60",
      "M 60 -200 q -10 50 -60 70",
    ].map((d) => (
      <path
        key={d}
        d={d}
        stroke="#D9638F"
        strokeWidth={12}
        fill="none"
        strokeLinecap="round"
      />
    ))}
    <ellipse
      cx={-95}
      cy={40}
      rx={44}
      ry={52}
      fill="#FFFFFF"
      stroke="#3B1A2A"
      strokeWidth={8}
    />
    <circle cx={-90} cy={48} r={26} fill="#3B1A2A" />
    <circle cx={-100} cy={36} r={9} fill="#FFFFFF" />
    {wink > 0.5 ? (
      <path
        d="M 50 45 Q 95 15 140 45"
        stroke="#3B1A2A"
        strokeWidth={14}
        fill="none"
        strokeLinecap="round"
      />
    ) : (
      <>
        <ellipse
          cx={95}
          cy={40}
          rx={44}
          ry={52 * (1 - wink)}
          fill="#FFFFFF"
          stroke="#3B1A2A"
          strokeWidth={8}
        />
        <circle cx={100} cy={48} r={26 * (1 - wink)} fill="#3B1A2A" />
      </>
    )}
    <ellipse cx={-170} cy={120} rx={36} ry={20} fill="#FF6FA0" />
    <ellipse cx={170} cy={120} rx={36} ry={20} fill="#FF6FA0" />
    <path
      d="M -70 130 Q 0 200 70 130 Z"
      fill="#7A1F45"
      stroke="#3B1A2A"
      strokeWidth={8}
      strokeLinejoin="round"
    />
    <ellipse cx={0} cy={162} rx={26} ry={12} fill="#FF7C9C" />
  </g>
);
