import React from "react";
import { AbsoluteFill, interpolateColors, random, useCurrentFrame } from "remotion";
import { Accent, Fish, Headline } from "../parts";
import { BEATS } from "../timings";
import { COLORS, easeInOut, FONT, pop, tween } from "../theme";

const { freezeTop, fish, ifIceSank, sank, solid, life, trouble } = BEATS.matters;

const SURFACE = 200;
const BOTTOM = 660;
const LAKE = `M 50 ${SURFACE} L 950 ${SURFACE} Q 910 640 500 ${BOTTOM} Q 90 640 50 ${SURFACE} Z`;
const LAYERS = 5;
const LAYER_H = (BOTTOM - SURFACE) / LAYERS;

const FISH = [
  { y: 320, amp: 300, speed: 34, phase: 0, color: COLORS.orange },
  { y: 420, amp: 250, speed: 40, phase: 2, color: COLORS.gold },
  { y: 520, amp: 170, speed: 30, phase: 4, color: COLORS.orange },
];

/** Lake cross-section; `variant` decides what the ice does. */
const Lake: React.FC<{ variant: "floats" | "sinks"; id: string }> = ({
  variant,
  id,
}) => {
  const frame = useCurrentFrame();

  const iceThickness = variant === "floats" ? 64 * tween(frame, freezeTop - 6, 26) : 0;
  const fishIn = variant === "floats" ? pop(frame, fish - 4, 13) : 1;

  // Sinking variant: fish freeze in place, turn icy, then vanish.
  const frozen = variant === "sinks" ? tween(frame, solid - 4, 10) : 0;
  const fishGone = variant === "sinks" ? tween(frame, life, 22) : 0;
  const fishTime = variant === "sinks" ? Math.min(frame, solid) : frame;
  const danger = variant === "sinks" ? tween(frame, trouble - 4, 8) : 0;

  return (
    <svg viewBox="0 0 1000 720" width={1000} height={720} style={{ overflow: "visible" }}>
      <defs>
        <clipPath id={`lake-${id}`}>
          <path d={LAKE} />
        </clipPath>
        <linearGradient id={`water-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3E78F0" />
          <stop offset="100%" stopColor={COLORS.blue} />
        </linearGradient>
      </defs>
      {/* Ground and snowy banks */}
      <path d={`M 0 ${SURFACE} L 1000 ${SURFACE} L 1000 720 L 0 720 Z`} fill="#1C3760" />
      <rect x={0} y={SURFACE - 14} width={1000} height={16} rx={8} fill={COLORS.white} opacity={0.85} />
      <path d={LAKE} fill={`url(#water-${id})`} />

      <g clipPath={`url(#lake-${id})`}>
        {/* Light rays */}
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M ${250 + i * 220} ${SURFACE} l 70 0 l -60 460 l -50 0 Z`}
            fill={COLORS.white}
            opacity={0.05 + 0.03 * Math.sin(frame / 15 + i)}
          />
        ))}

        {FISH.map((f, i) => {
          const t = fishTime / f.speed + f.phase;
          const dx = Math.cos(t);
          return (
            <Fish
              key={i}
              x={500 + Math.sin(t) * f.amp}
              y={f.y + Math.sin(t * 2) * 10}
              flip={dx < 0}
              color={interpolateColors(frozen, [0, 1], [f.color, COLORS.iceEdge])}
              wiggle={frozen > 0.5 ? 0 : Math.sin(frame / 2.5 + i) * 7}
              scale={Math.max(fishIn, 0) * (1 - fishGone * 0.4)}
              opacity={Math.min(fishIn, 1) * (1 - fishGone)}
            />
          );
        })}

        {/* Bubbles */}
        {variant === "floats" &&
          new Array(8).fill(0).map((_, i) => {
            const y = BOTTOM - ((frame * (1.5 + random(`b${i}`)) + random(`by${i}`) * 400) % 420);
            return (
              <circle
                key={i}
                cx={200 + random(`bx${i}`) * 600 + Math.sin(frame / 8 + i) * 8}
                cy={y}
                r={5 + random(`br${i}`) * 6}
                fill="none"
                stroke={COLORS.white}
                strokeWidth={3}
                opacity={0.35}
              />
            );
          })}

        {/* Floating ice sheet */}
        {variant === "floats" && iceThickness > 0 ? (
          <g>
            <rect x={0} y={SURFACE} width={1000} height={iceThickness} fill={COLORS.ice} />
            <path
              d={`M 300 ${SURFACE} l 24 ${iceThickness * 0.6} l -14 ${iceThickness * 0.4} M 640 ${SURFACE} l -18 ${iceThickness * 0.5} l 20 ${iceThickness * 0.5}`}
              stroke={COLORS.iceEdge}
              strokeWidth={5}
              fill="none"
            />
          </g>
        ) : null}

        {/* Sinking ice: slabs form at the surface and stack from the bottom up */}
        {variant === "sinks" &&
          new Array(LAYERS).fill(0).map((_, k) => {
            const formAt = sank + k * 11;
            if (frame < formAt) return null;
            const target = BOTTOM - (k + 1) * LAYER_H;
            const fall = tween(frame, formAt + 4, 9, (t) => t * t);
            const y = SURFACE + (target - SURFACE) * fall;
            return (
              <g key={k} opacity={0.78 * tween(frame, formAt, 4)}>
                <rect x={0} y={y} width={1000} height={LAYER_H + 1} fill={COLORS.ice} />
                <line x1={0} x2={1000} y1={y + 2} y2={y + 2} stroke={COLORS.white} strokeWidth={4} />
              </g>
            );
          })}

        {/* Danger tint */}
        <rect
          x={0}
          y={0}
          width={1000}
          height={720}
          fill={COLORS.danger}
          opacity={danger * (0.18 + 0.12 * Math.sin(frame / 3))}
        />
      </g>

      <path d={LAKE} fill="none" stroke={COLORS.white} strokeWidth={6} opacity={0.35} />

      {variant === "floats" && iceThickness > 30 ? (
        <text
          x={500}
          y={SURFACE + iceThickness / 2 + 15}
          textAnchor="middle"
          fontFamily={FONT}
          fontWeight={900}
          fontSize={40}
          fill={COLORS.bg}
          letterSpacing={6}
          opacity={tween(frame, freezeTop + 10, 8)}
        >
          ICE
        </text>
      ) : null}
      {variant === "floats" ? (
        <text
          x={500}
          y={612}
          textAnchor="middle"
          fontFamily={FONT}
          fontWeight={800}
          fontSize={38}
          fill={COLORS.gold}
          opacity={tween(frame, fish + 24, 10)}
        >
          liquid water ≈ 4 °C
        </text>
      ) : null}
    </svg>
  );
};

const Snow: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 460 }}>
      {new Array(22).fill(0).map((_, i) => {
        const y = (random(`sy${i}`) * 220 + frame * (1.2 + random(`ss${i}`))) % 220;
        return (
          <circle
            key={i}
            cx={random(`sx${i}`) * 1080 + Math.sin(frame / 12 + i) * 14}
            cy={y}
            r={3 + random(`sr${i}`) * 4}
            fill={COLORS.white}
            opacity={0.6}
          />
        );
      })}
    </svg>
  );
};

/** 4. Why it matters: ice on top protects lake life; sinking ice would not. */
export const MattersScene: React.FC = () => {
  const frame = useCurrentFrame();
  const swap = tween(frame, ifIceSank - 2, 12, easeInOut);
  const shake = frame >= trouble ? Math.sin(frame * 1.9) * 10 * Math.exp(-(frame - trouble) / 18) : 0;
  const whatIf = pop(frame, ifIceSank, 12);

  return (
    <AbsoluteFill>
      <Headline from={4} to={freezeTop} size={76}>
        Because ice <Accent>floats</Accent>…
      </Headline>
      <Headline from={freezeTop} to={fish} size={76}>
        Lakes freeze only on <Accent>top</Accent>
      </Headline>
      <Headline from={fish} to={ifIceSank} size={76}>
        Fish survive <Accent>underneath</Accent>
      </Headline>
      <Headline from={ifIceSank} to={solid} size={80}>
        What if ice <Accent color={COLORS.orange}>sank</Accent>?
      </Headline>
      <Headline from={solid} to={trouble} size={76}>
        The lake freezes <Accent color={COLORS.orange}>solid</Accent>
      </Headline>
      <Headline from={trouble} size={76}>
        Life in <Accent color={COLORS.danger}>serious trouble</Accent>
      </Headline>

      <Snow />

      {swap < 1 ? (
        <div style={{ position: "absolute", left: 40, top: 470, transform: `translateX(${-swap * 1100}px)` }}>
          <Lake variant="floats" id="real" />
        </div>
      ) : null}
      {frame >= ifIceSank - 2 ? (
        <div
          style={{
            position: "absolute",
            left: 40,
            top: 470,
            transform: `translateX(${(1 - swap) * 1100 + shake}px)`,
          }}
        >
          <Lake variant="sinks" id="whatif" />
        </div>
      ) : null}

      {frame >= ifIceSank ? (
        <div
          style={{
            position: "absolute",
            top: 520,
            right: 70,
            transform: `scale(${whatIf}) rotate(-6deg)`,
            opacity: Math.min(whatIf, 1),
            backgroundColor: COLORS.orange,
            color: COLORS.bg,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 40,
            padding: "8px 22px",
            borderRadius: 30,
          }}
        >
          WHAT IF…
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
