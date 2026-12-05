import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { Accent, Headline, Molecule } from "../parts";
import { BEATS } from "../timings";
import { COLORS, easeInOut, FONT, lerp, pop, tween } from "../theme";

const { lock, emptySpace, moreRoom, lighter, floats } = BEATS.why;

const BOX_W = 1000;
const BOX_H = 680;

type Pt = { x: number; y: number };

/** Honeycomb lattice (like hexagonal ice): vertices = molecules, edges = bonds. */
const buildLattice = () => {
  const R = 74;
  const W = Math.sqrt(3) * R;
  const centers: Pt[] = [];
  for (let r = 0; r < 4; r++) {
    const cols = r % 2 === 0 ? 5 : 4;
    for (let c = 0; c < cols; c++) {
      centers.push({ x: c * W + (r % 2) * (W / 2), y: r * 1.5 * R });
    }
  }
  const vertexMap = new Map<string, Pt>();
  const edgeSet = new Set<string>();
  const key = (p: Pt) => `${Math.round(p.x)},${Math.round(p.y)}`;
  for (const c of centers) {
    const ring: Pt[] = [];
    for (let k = 0; k < 6; k++) {
      const a = ((60 * k - 90) * Math.PI) / 180;
      const p = { x: c.x + Math.cos(a) * R, y: c.y + Math.sin(a) * R };
      vertexMap.set(key(p), p);
      ring.push(p);
    }
    for (let k = 0; k < 6; k++) {
      const a = key(ring[k]);
      const b = key(ring[(k + 1) % 6]);
      edgeSet.add(a < b ? `${a}|${b}` : `${b}|${a}`);
    }
  }
  const vertices = [...vertexMap.values()];
  const xs = vertices.map((v) => v.x);
  const ys = vertices.map((v) => v.y);
  const dx = (BOX_W - (Math.max(...xs) + Math.min(...xs))) / 2;
  const dy = (BOX_H - (Math.max(...ys) + Math.min(...ys))) / 2;
  const shift = (p: Pt) => ({ x: p.x + dx, y: p.y + dy });

  const edges = [...edgeSet].map((e) => {
    const [a, b] = e.split("|").map((k) => shift(vertexMap.get(k) as Pt));
    return { a, b };
  });

  const molecules = vertices.map((v, i) => {
    const p = shift(v);
    // Point the hydrogens toward two of the neighbouring molecules.
    const neighbours = edges
      .filter((e) => (e.a.x === p.x && e.a.y === p.y) || (e.b.x === p.x && e.b.y === p.y))
      .map((e) => (e.a.x === p.x && e.a.y === p.y ? e.b : e.a))
      .map((n) => Math.atan2(n.y - p.y, n.x - p.x));
    let angle = 90;
    if (neighbours.length >= 2) {
      const [a1, a2] = neighbours;
      angle = (Math.atan2(Math.sin(a1) + Math.sin(a2), Math.cos(a1) + Math.cos(a2)) * 180) / Math.PI;
    } else if (neighbours.length === 1) {
      angle = (neighbours[0] * 180) / Math.PI;
    }
    return {
      lattice: p,
      angle,
      start: { x: 60 + random(`mx${i}`) * (BOX_W - 120), y: 60 + random(`my${i}`) * (BOX_H - 120) },
      phase: random(`mp${i}`) * Math.PI * 2,
      speed: 0.6 + random(`ms${i}`) * 0.8,
      spin: (random(`mr${i}`) - 0.5) * 8,
    };
  });

  return {
    molecules,
    edges,
    gaps: centers.map(shift),
  };
};

const LATTICE = buildLattice();
const CENTER = { x: BOX_W / 2, y: BOX_H / 2 };

const shortestAngle = (from: number, to: number) => {
  const diff = ((((to - from) % 360) + 540) % 360) - 180;
  return from + diff;
};

const LatticeView: React.FC = () => {
  const frame = useCurrentFrame();
  const expand = 1 + 0.12 * tween(frame, moreRoom, 24, easeInOut);
  const bonds = tween(frame, lock + 26, 24);
  const glow = tween(frame, emptySpace - 4, 14);
  const arrows = pop(frame, moreRoom + 4, 12);
  const scale = (p: Pt) => ({
    x: CENTER.x + (p.x - CENTER.x) * expand,
    y: CENTER.y + (p.y - CENTER.y) * expand,
  });

  return (
    <svg viewBox={`0 0 ${BOX_W} ${BOX_H}`} width={1000} height={680} style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="gap-glow">
          <stop offset="0%" stopColor={COLORS.gold} stopOpacity={0.85} />
          <stop offset="100%" stopColor={COLORS.gold} stopOpacity={0} />
        </radialGradient>
      </defs>
      {LATTICE.gaps.map((g, i) => {
        const p = scale(g);
        const pulse = 0.75 + 0.25 * Math.sin(frame / 7 + i);
        return (
          <circle key={i} cx={p.x} cy={p.y} r={62 * expand} fill="url(#gap-glow)" opacity={glow * pulse * 0.75} />
        );
      })}
      {LATTICE.edges.map((e, i) => {
        const a = scale(e.a);
        const b = scale(e.b);
        return (
          <line
            key={i}
            x1={a.x}
            y1={a.y}
            x2={lerp(a.x, b.x, bonds)}
            y2={lerp(a.y, b.y, bonds)}
            stroke={COLORS.gold}
            strokeWidth={5}
            strokeDasharray="10 9"
            opacity={0.7 * Math.min(bonds * 3, 1)}
          />
        );
      })}
      {LATTICE.molecules.map((m, i) => {
        const t = tween(frame, lock + (i % 12) * 2, 30, easeInOut);
        const wander = {
          x: m.start.x + Math.sin(frame * 0.05 * m.speed + m.phase) * 70,
          y: m.start.y + Math.cos(frame * 0.043 * m.speed + m.phase * 1.3) * 60,
        };
        const chaosAngle = m.phase * 57 + frame * m.spin;
        const target = scale(m.lattice);
        const jitter = t * Math.sin(frame / 3 + i) * 1.5;
        return (
          <Molecule
            key={i}
            x={lerp(wander.x, target.x, t) + jitter}
            y={lerp(wander.y, target.y, t)}
            angle={lerp(chaosAngle, shortestAngle(chaosAngle, m.angle), t)}
            scale={0.92}
          />
        );
      })}
      {/* "More room" arrows */}
      <g opacity={Math.min(arrows, 1)}>
        {[-1, 1].map((dir) => {
          const x = CENTER.x + dir * (470 + Math.sin(frame / 5) * 10);
          return (
            <g key={dir} transform={`translate(${x} ${CENTER.y}) scale(${dir} 1)`}>
              <path d="M -30 0 L 30 0 M 10 -24 L 34 0 L 10 24" stroke={COLORS.orange} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
          );
        })}
      </g>
    </svg>
  );
};

const DensityBox: React.FC<{
  x: number;
  label: string;
  density: string;
  color: string;
  kind: "ice" | "water";
  rise: number;
}> = ({ x, label, density, color, kind, rise }) => {
  const frame = useCurrentFrame();
  const size = 320;
  const molecules =
    kind === "ice"
      ? new Array(6).fill(0).map((_, k) => {
          const a = ((60 * k - 90) * Math.PI) / 180;
          return { x: size / 2 + Math.cos(a) * 95, y: size / 2 + Math.sin(a) * 95, angle: (60 * k - 90 + 180) };
        })
      : new Array(11).fill(0).map((_, k) => ({
          x: 50 + random(`wx${k}`) * (size - 100) + Math.sin(frame / 6 + k) * 8,
          y: 50 + random(`wy${k}`) * (size - 100) + Math.cos(frame / 7 + k) * 8,
          angle: random(`wa${k}`) * 360 + frame * 3,
        }));
  return (
    <g transform={`translate(${x} ${110 - rise * 90})`}>
      <rect width={size} height={size} rx={36} fill={COLORS.panel} stroke={color} strokeWidth={8} />
      {kind === "ice" ? (
        <>
          <circle cx={size / 2} cy={size / 2} r={60} fill="url(#gap-glow)" opacity={0.6} />
          <polygon
            points={molecules.map((m) => `${m.x},${m.y}`).join(" ")}
            fill="none"
            stroke={COLORS.gold}
            strokeWidth={5}
            strokeDasharray="10 9"
          />
        </>
      ) : null}
      {molecules.map((m, k) => (
        <Molecule key={k} x={m.x} y={m.y} angle={m.angle} scale={0.75} />
      ))}
      <text x={size / 2} y={size + 74} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={54} fill={COLORS.white}>
        {label}
      </text>
      <text x={size / 2} y={size + 134} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={44} fill={color}>
        {density}
      </text>
    </g>
  );
};

const Comparison: React.FC = () => {
  const frame = useCurrentFrame();
  const rise = pop(frame, floats, 11);
  const badge = pop(frame, floats + 6, 12);
  return (
    <svg viewBox={`0 0 ${BOX_W} ${BOX_H}`} width={1000} height={680} style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="gap-glow">
          <stop offset="0%" stopColor={COLORS.gold} stopOpacity={0.85} />
          <stop offset="100%" stopColor={COLORS.gold} stopOpacity={0} />
        </radialGradient>
      </defs>
      <DensityBox x={110} label="ICE" density="0.92 g/cm³" color={COLORS.gold} kind="ice" rise={rise} />
      <DensityBox x={570} label="WATER" density="1.00 g/cm³" color={COLORS.blueSoft} kind="water" rise={0} />
      <g opacity={Math.min(badge, 1)} transform={`translate(270 ${-25 - Math.sin(frame / 6) * 8}) scale(${badge})`}>
        <path d="M 0 30 L 0 -30 M -22 -8 L 0 -30 L 22 -8" stroke={COLORS.gold} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </g>
    </svg>
  );
};

/** 3. Why: molecules lock into a hexagonal network full of empty space. */
export const WhyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const latticeOut = tween(frame, lighter - 8, 10);
  const compIn = tween(frame, lighter - 2, 12);

  return (
    <AbsoluteFill>
      <Headline from={4} to={lock} size={76}>
        When water <Accent>freezes</Accent>…
      </Headline>
      <Headline from={lock} to={emptySpace} size={76}>
        Molecules lock into <Accent>hexagons</Accent>
      </Headline>
      <Headline from={emptySpace} to={moreRoom} size={76}>
        Full of <Accent>empty space</Accent>
      </Headline>
      <Headline from={moreRoom} to={lighter} size={76}>
        Ice takes up <Accent color={COLORS.orange}>more room</Accent>
      </Headline>
      <Headline from={lighter} to={floats} size={76}>
        So ice is <Accent>lighter</Accent> than water
      </Headline>
      <Headline from={floats} size={84}>
        That&apos;s why it <Accent>floats</Accent>
      </Headline>

      <div
        style={{
          position: "absolute",
          left: 40,
          top: 480,
          opacity: 1 - latticeOut,
          transform: `scale(${1 - latticeOut * 0.25})`,
        }}
      >
        <LatticeView />
      </div>
      {frame >= lighter - 2 ? (
        <div
          style={{
            position: "absolute",
            left: 40,
            top: 480,
            opacity: compIn,
            transform: `scale(${0.85 + compIn * 0.15})`,
          }}
        >
          <Comparison />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
