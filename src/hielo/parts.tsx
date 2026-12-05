import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { COLORS, FONT, pop, tween } from "./theme";

/** Navy background with a soft blue glow and slowly drifting particles. */
export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% ${42 + Math.sin(frame / 90) * 4}%, rgba(43,47,207,0.35) 0%, rgba(43,47,207,0) 55%)`,
        }}
      />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {new Array(28).fill(0).map((_, i) => {
          const x = random(`px${i}`) * 1080;
          const speed = 0.4 + random(`ps${i}`) * 0.8;
          const y = (((random(`py${i}`) * 1920 - frame * speed) % 1920) + 1920) % 1920;
          const r = 2 + random(`pr${i}`) * 4;
          return (
            <circle
              key={i}
              cx={x + Math.sin(frame / 40 + i) * 12}
              cy={y}
              r={r}
              fill={i % 3 === 0 ? COLORS.gold : COLORS.blueSoft}
              opacity={0.18 + random(`po${i}`) * 0.2}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Scene wrapper: quick zoom-in entrance plus a slow continuous push-in. */
export const SceneShell: React.FC<{
  children: React.ReactNode;
  duration: number;
  /** false: start fully visible (used for a looping first scene). */
  enter?: boolean;
}> = ({ children, duration, enter: animateIn = true }) => {
  const frame = useCurrentFrame();
  const enter = animateIn ? tween(frame, 0, 10) : 1;
  const drift = 1 + (frame / Math.max(duration, 1)) * 0.05;
  return (
    <AbsoluteFill
      style={{
        opacity: enter,
        transform: `scale(${(1.08 - enter * 0.08) * drift})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Big title in the upper area (below TikTok's top bar). */
export const Headline: React.FC<{
  from: number;
  to?: number;
  children: React.ReactNode;
  size?: number;
  top?: number;
}> = ({ from, to = Infinity, children, size = 78, top = 250 }) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  const p = pop(frame, from, 13);
  const out = to === Infinity ? 0 : tween(frame, to - 6, 6);
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 70,
        right: 70,
        textAlign: "center",
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.08,
        letterSpacing: -1.5,
        color: COLORS.white,
        opacity: Math.min(p, 1) * (1 - out),
        transform: `translateY(${(1 - p) * -40 - out * 20}px) scale(${0.9 + 0.1 * p})`,
      }}
    >
      {children}
    </div>
  );
};

export const Accent: React.FC<{
  children: React.ReactNode;
  color?: string;
}> = ({ children, color = COLORS.gold }) => (
  <span style={{ color }}>{children}</span>
);

/** Ice cube drawn with its top-left corner at (0,0). */
export const IceCube: React.FC<{ size?: number }> = ({ size = 150 }) => {
  const s = size;
  return (
    <g>
      <rect
        width={s}
        height={s}
        rx={s * 0.16}
        fill={COLORS.ice}
        stroke={COLORS.white}
        strokeWidth={6}
      />
      <rect
        x={s * 0.12}
        y={s * 0.12}
        width={s * 0.76}
        height={s * 0.76}
        rx={s * 0.1}
        fill="none"
        stroke={COLORS.iceEdge}
        strokeWidth={4}
        opacity={0.8}
      />
      <path
        d={`M ${s * 0.22} ${s * 0.5} L ${s * 0.22} ${s * 0.26} Q ${s * 0.22} ${s * 0.22} ${s * 0.26} ${s * 0.22} L ${s * 0.5} ${s * 0.22}`}
        stroke={COLORS.white}
        strokeWidth={s * 0.07}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
};

export const WaxBlock: React.FC<{ size?: number }> = ({ size = 150 }) => {
  const s = size;
  return (
    <g>
      <rect width={s} height={s} rx={s * 0.12} fill={COLORS.gold} />
      <rect
        y={s * 0.7}
        width={s}
        height={s * 0.3}
        rx={s * 0.12}
        fill="#C9A24C"
      />
      <rect
        x={s * 0.16}
        y={s * 0.16}
        width={s * 0.3}
        height={s * 0.08}
        rx={s * 0.04}
        fill="#FFF3CC"
        opacity={0.8}
      />
    </g>
  );
};

const GLASS = "M 40 20 L 460 20 L 420 600 Q 418 612 405 612 L 95 612 Q 82 612 80 600 Z";
export const WATER_Y = 250;

/**
 * A glass/beaker with liquid, a solid block (ice or wax) and splash droplets.
 * Drawn in a 500x620 coordinate space.
 */
export const Vessel: React.FC<{
  id: string;
  width: number;
  liquid: string;
  liquidOpacity?: number;
  solid: "ice" | "wax";
  solidY: number;
  solidRotation?: number;
  waveAmp: number;
  splashFrame?: number;
  splashColor?: string;
  style?: React.CSSProperties;
}> = ({
  id,
  width,
  liquid,
  liquidOpacity = 0.6,
  solid,
  solidY,
  solidRotation = 0,
  waveAmp,
  splashFrame,
  splashColor = COLORS.iceEdge,
  style,
}) => {
  const frame = useCurrentFrame();
  const size = 150;
  let wave = `M -10 ${WATER_Y}`;
  for (let x = -10; x <= 510; x += 20) {
    wave += ` L ${x} ${WATER_Y + Math.sin(x / 38 + frame / 5) * waveAmp}`;
  }
  wave += " L 510 640 L -10 640 Z";

  const splashT = splashFrame === undefined ? -1 : frame - splashFrame;
  return (
    <svg
      viewBox="0 -420 500 1040"
      width={width}
      height={(width * 1040) / 500}
      style={{ overflow: "visible", ...style }}
    >
      <defs>
        <clipPath id={`glass-${id}`}>
          <path d={GLASS} />
        </clipPath>
      </defs>
      <path d={GLASS} fill="rgba(255,255,255,0.05)" />
      <g
        transform={`translate(${250 - size / 2} ${solidY}) rotate(${solidRotation} ${size / 2} ${size / 2})`}
      >
        {solid === "ice" ? <IceCube size={size} /> : <WaxBlock size={size} />}
      </g>
      <g clipPath={`url(#glass-${id})`}>
        <path d={wave} fill={liquid} opacity={liquidOpacity} />
        <path
          d={wave.split(" L 510 640")[0]}
          stroke={COLORS.white}
          strokeWidth={5}
          fill="none"
          opacity={0.55}
        />
      </g>
      {splashT >= 0 && splashT < 22
        ? new Array(9).fill(0).map((_, i) => {
            const angle = -Math.PI / 2 + (i - 4) * 0.32;
            const v = 15 + random(`${id}-s${i}`) * 9;
            const t = splashT;
            const x = 250 + Math.cos(angle) * v * t;
            const y = WATER_Y + Math.sin(angle) * v * t + 0.9 * t * t;
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={9 - t * 0.3}
                fill={splashColor}
                opacity={1 - t / 22}
              />
            );
          })
        : null}
      <path
        d={GLASS}
        fill="none"
        stroke={COLORS.white}
        strokeWidth={10}
        strokeLinejoin="round"
      />
      <path
        d="M 80 70 L 108 470"
        stroke={COLORS.white}
        strokeWidth={10}
        strokeLinecap="round"
        opacity={0.25}
      />
    </svg>
  );
};

/**
 * Y position of a dropped ice cube: falls from above, splashes, bobs, then
 * floats with a gentle idle motion.
 */
export const floatingCubeY = (frame: number, dropAt: number) => {
  const rest = WATER_Y - 38;
  const fall = 14;
  if (frame < dropAt) return -3000;
  if (frame < dropAt + fall) {
    const t = (frame - dropAt) / fall;
    return -600 + (rest + 40 + 600) * t * t;
  }
  const t = frame - dropAt - fall;
  return (
    rest +
    40 * Math.exp(-t / 9) * Math.cos(t / 3.2) +
    Math.sin(frame / 14) * 5
  );
};

/** Water molecule: big oxygen, two small hydrogens (104.5° apart). */
export const Molecule: React.FC<{
  x: number;
  y: number;
  angle: number;
  scale?: number;
}> = ({ x, y, angle, scale = 1 }) => {
  const half = (104.5 / 2) * (Math.PI / 180);
  const a = (angle * Math.PI) / 180;
  const d = 30;
  const h1 = [Math.cos(a - half) * d, Math.sin(a - half) * d];
  const h2 = [Math.cos(a + half) * d, Math.sin(a + half) * d];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx={h1[0]} cy={h1[1]} r={12} fill={COLORS.white} />
      <circle cx={h2[0]} cy={h2[1]} r={12} fill={COLORS.white} />
      <circle r={22} fill={COLORS.blue} stroke={COLORS.blueSoft} strokeWidth={4} />
    </g>
  );
};

/** Flat fish facing right, centred at (0,0). */
export const Fish: React.FC<{
  x: number;
  y: number;
  flip: boolean;
  color: string;
  opacity?: number;
  scale?: number;
  wiggle: number;
}> = ({ x, y, flip, color, opacity = 1, scale = 1, wiggle }) => (
  <g
    transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * scale} ${scale})`}
    opacity={opacity}
  >
    <path
      d={`M -38 0 L -68 ${-22 + wiggle} L -68 ${22 + wiggle} Z`}
      fill={color}
    />
    <ellipse cx={0} cy={0} rx={46} ry={26} fill={color} />
    <path d="M -6 -24 Q 8 -40 22 -22 Z" fill={color} />
    <circle cx={24} cy={-6} r={6} fill={COLORS.bg} />
    <path
      d="M 2 -18 Q -8 0 2 18"
      stroke={COLORS.bg}
      strokeWidth={4}
      fill="none"
      opacity={0.35}
    />
  </g>
);
