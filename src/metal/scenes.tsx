import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { easeInOut, lerp, pop, tween } from "../hielo/theme";
import {
  C,
  Hand,
  HeatArrow,
  INDEX_TIP,
  MetalBlock,
  MetalPanel,
  Snowflake,
  Sun,
  Thermometer,
  WoodBlock,
  WoodPanel,
} from "./art";
import { Emoji, PopText } from "./text";
import { BEATS } from "./timings";

const Full: React.FC<{ children: React.ReactNode; bg?: string }> = ({
  children,
  bg,
}) => (
  <svg
    width={1080}
    height={1920}
    style={{ position: "absolute", backgroundColor: bg }}
  >
    {children}
  </svg>
);

/* 1. Same temperature? A big steel block vs a big wooden block. 0–6.2 s */
const BLOCK = { y: 820, h: 400, w: 400, metalX: 70, woodX: 560 };

export const SameScene: React.FC = () => {
  const f = useCurrentFrame();
  const { wood, same, why, freezing } = BEATS.same;
  const press = (start: number) =>
    1 +
    0.05 *
      Math.sin(Math.max(0, f - start) / 3) *
      Math.exp(-Math.max(0, f - start) / 12);
  const level = 0.45 + 0.1 * Math.exp(-f / 10) * Math.cos(f / 2.5);
  const equals =
    f >= same && f < freezing
      ? pop(f, same, 10) * (1 - tween(f, freezing - 6, 6))
      : 0;
  const pushMetal = tween(f, why, 14, easeInOut);
  const frost = tween(f, freezing - 4, 14);
  const shiver = f >= freezing ? Math.sin(f * 2.2) * 6 : 0;
  const midY = BLOCK.y + BLOCK.h / 2;

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `scale(${1 + 0.08 * pushMetal})`,
          transformOrigin: `300px ${midY}px`,
        }}
      >
        <Full bg="#4FD8E0">
          {new Array(9).fill(0).map((_, i) => (
            <rect
              key={i}
              x={-300}
              y={i * 260 - ((f * 2) % 260)}
              width={1680}
              height={100}
              fill="#7FE6EC"
              transform="rotate(-14 540 960)"
            />
          ))}
          <g transform={`translate(${shiver} 0)`}>
            <MetalBlock
              x={BLOCK.metalX}
              y={BLOCK.y}
              w={BLOCK.w}
              h={BLOCK.h}
              frost={frost}
            />
            <Hand
              x={-50}
              y={midY + 60}
              scale={0.5 * press(0)}
              rotate={90}
              tintAmount={frost * 0.75}
            />
          </g>
          <WoodBlock x={BLOCK.woodX} y={BLOCK.y} w={BLOCK.w} h={BLOCK.h} />
          <Hand x={1150} y={midY + 60} scale={0.5 * press(wood)} rotate={-90} />
          <Thermometer
            x={BLOCK.metalX + 330}
            y={BLOCK.y + 150}
            level={level}
            label="20°C"
            scale={0.6}
          />
          <Thermometer
            x={BLOCK.woodX + 330}
            y={BLOCK.y + 150}
            level={level}
            label="20°C"
            scale={0.6}
          />
          {equals > 0 ? (
            <g
              transform={`translate(${(BLOCK.metalX + BLOCK.w + BLOCK.woodX) / 2 + 20} ${midY}) scale(${equals})`}
            >
              <circle r={58} fill="#FFE600" stroke={C.ink} strokeWidth={8} />
              <text
                y={30}
                textAnchor="middle"
                fontFamily="Montserrat"
                fontWeight={900}
                fontSize={96}
                fill={C.ink}
              >
                =
              </text>
            </g>
          ) : null}
          {frost > 0
            ? new Array(8).fill(0).map((_, i) => (
                <g key={i} opacity={frost}>
                  <Snowflake
                    x={BLOCK.metalX + 30 + random(`sf${i}`) * 360}
                    y={BLOCK.y - 40 + random(`sfy${i}`) * 460}
                    r={
                      (24 + random(`sfr${i}`) * 22) *
                      Math.min(pop(f, freezing + i * 2, 10), 1.2)
                    }
                    rotate={f * 3}
                  />
                </g>
              ))
            : null}
        </Full>
      </AbsoluteFill>
      <PopText from={0} top={170} size={80}>
        <span style={{ color: "#FFE600" }}>SAME</span>
        <br />
        TEMPERATURE?
      </PopText>
      <PopText
        from={0}
        top={1255}
        size={104}
        left={BLOCK.metalX - 40}
        width={BLOCK.w + 80}
        color="#DCE6F2"
      >
        METAL
      </PopText>
      <PopText
        from={0}
        top={1255}
        size={104}
        left={BLOCK.woodX - 30}
        width={BLOCK.w + 40}
        color="#FFB061"
      >
        WOOD
      </PopText>
    </AbsoluteFill>
  );
};

/* 2. Zoom into the fingertip: nerve endings. "Your skin lies" */
const NERVES = new Array(6).fill(0).map((_, i) => {
  const x0 = 140 + i * 160;
  const pts: [number, number][] = [[x0, 1920]];
  for (let k = 1; k <= 4; k++) {
    pts.push([x0 + (random(`nx${i}${k}`) - 0.5) * 160, 1920 - k * 210]);
  }
  return pts;
});

export const SkinScene: React.FC = () => {
  const f = useCurrentFrame();
  const { your, measure } = BEATS.skin;
  const iris = tween(f, 0, 10);
  const zoom = 1 + 0.08 * tween(f, 0, 100);
  const xMark = f >= measure ? pop(f, measure, 10) : 0;

  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
      <Full bg={C.metalLight}>
        <defs>
          <clipPath id="iris">
            <circle cx={300} cy={1150} r={80 + iris * 1500} />
          </clipPath>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={10} result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g clipPath="url(#iris)">
          <rect width={1080} height={1920} fill="#FFB8A0" />
          {new Array(16).fill(0).map((_, i) => (
            <ellipse
              key={i}
              cx={540}
              cy={1500}
              rx={120 + i * 70}
              ry={80 + i * 62}
              fill="none"
              stroke="#F08E78"
              strokeWidth={14}
              opacity={0.55}
            />
          ))}
          <g filter="url(#glow)">
            {NERVES.map((pts, i) => {
              const d = pts
                .map((p, k) => `${k ? "L" : "M"} ${p[0]} ${p[1]}`)
                .join(" ");
              const end = pts[pts.length - 1];
              const pulse = 1 + 0.25 * Math.sin(f / 4 + i);
              const t = (((f / 18 + i * 0.17) % 1) + 1) % 1;
              const seg = Math.min(Math.floor(t * 4), 3);
              const lt = t * 4 - seg;
              const sig = [
                lerp(pts[seg][0], pts[seg + 1][0], lt),
                lerp(pts[seg][1], pts[seg + 1][1], lt),
              ];
              return (
                <g key={i}>
                  <path
                    d={d}
                    stroke="#FFE45C"
                    strokeWidth={14}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={`M ${end[0]} ${end[1]} l -40 -60 M ${end[0]} ${end[1]} l 45 -55 M ${end[0]} ${end[1]} l 5 -75`}
                    stroke="#FFE45C"
                    strokeWidth={10}
                    strokeLinecap="round"
                  />
                  <circle
                    cx={end[0]}
                    cy={end[1]}
                    r={22 * pulse}
                    fill="#FFF7B0"
                  />
                  <circle cx={sig[0]} cy={sig[1]} r={16} fill="#FFFFFF" />
                </g>
              );
            })}
          </g>
        </g>
        {xMark > 0 ? (
          <g
            transform={`translate(810 1050) scale(${xMark}) rotate(${Math.sin(f / 4) * 6})`}
          >
            <Thermometer x={0} y={0} level={0.5} label="°C?" scale={1.1} />
            <path
              d="M -110 -230 L 110 160 M 110 -230 L -110 160"
              stroke="#FF1F1F"
              strokeWidth={30}
              strokeLinecap="round"
            />
          </g>
        ) : null}
      </Full>
      <PopText from={your} top={200} size={110}>
        Your skin lies <Emoji>🤯</Emoji>
      </PopText>
    </AbsoluteFill>
  );
};

/* 3. Heat arrows leave the hand. */
export const FeelsScene: React.FC = () => {
  const f = useCurrentFrame();
  const { fast, leaves } = BEATS.feels;
  const speed = lerp(4, 11, tween(f, fast, 10));
  const count = f >= leaves ? 22 : 14;
  const zoom = 1.05 + 0.08 * tween(f, 0, 80);
  const cx = 540;
  const cy = 1250;

  return (
    <AbsoluteFill
      style={{ transform: `scale(${zoom})`, transformOrigin: "540px 1150px" }}
    >
      <Full bg={C.yellow}>
        {new Array(8).fill(0).map((_, i) => (
          <rect
            key={i}
            x={-200}
            y={i * 260 - ((f * 3) % 260)}
            width={1480}
            height={110}
            fill="#FFE680"
            transform="rotate(-12 540 960)"
          />
        ))}
        {new Array(count).fill(0).map((_, i) => {
          const a = (i / count) * Math.PI * 2 + 0.2;
          const dist = ((f * speed + i * 47) % 360) + 30;
          const rx = 330 + dist;
          const ry = 400 + dist;
          return (
            <HeatArrow
              key={i}
              x={cx + Math.cos(a) * rx}
              y={cy - 120 + Math.sin(a) * ry}
              angle={(a * 180) / Math.PI + 90}
              size={1.15}
              opacity={Math.min(1, (400 - dist) / 120)}
            />
          );
        })}
        <Hand x={cx} y={cy + 120} scale={1.25 * (1 + 0.02 * Math.sin(f / 3))} />
      </Full>
      <PopText from={4} top={200} size={96}>
        It feels heat <span style={{ color: C.heat }}>LEAVING</span>
      </PopText>
    </AbsoluteFill>
  );
};

/* 4. Metal = heat highway, wood = traffic jam. */
export const HighwayScene: React.FC = () => {
  const f = useCurrentFrame();
  const { highway, pulls, superFast, wood, jam } = BEATS.highway;
  const metalSpeed = f >= pulls ? 34 : 22;
  const cold = tween(f, pulls, 30);
  const focus =
    f < wood
      ? tween(f, superFast, 12, easeInOut)
      : 1 - tween(f, wood, 12, easeInOut);
  const woodFocus = tween(f, wood, 12, easeInOut);
  const honk = f >= jam ? Math.sin(f * 1.8) * 3 : 0;

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `scale(${1 + 0.06 * focus + 0.06 * woodFocus}) translateX(${focus * 30 - woodFocus * 30}px)`,
          transformOrigin: "540px 1100px",
        }}
      >
        <Full>
          <MetalPanel x={0} y={0} w={540} h={1920} />
          <WoodPanel x={540} y={0} w={540} h={1920} />
          <rect x={532} y={0} width={16} height={1920} fill={C.ink} />
          {/* Metal highway: lane lines rushing by */}
          {[180, 360].map((x) =>
            new Array(12)
              .fill(0)
              .map((_, k) => (
                <rect
                  key={`${x}${k}`}
                  x={x - 7}
                  y={((k * 180 + f * metalSpeed) % 2160) - 180}
                  width={14}
                  height={90}
                  rx={7}
                  fill="#FFFFFF"
                  opacity={0.85}
                />
              )),
          )}
          {[0, 1, 2].map((lane) =>
            new Array(4).fill(0).map((_, k) => {
              const y = 1350 - ((f * metalSpeed + k * 165 + lane * 70) % 640);
              return (
                <HeatArrow
                  key={`${lane}${k}`}
                  x={90 + lane * 180}
                  y={y}
                  angle={0}
                  size={1.2}
                  opacity={Math.min(1, (y - 700) / 90)}
                />
              );
            }),
          )}
          {/* Wood: bumper-to-bumper jam */}
          {[720, 900].map((x) =>
            new Array(9)
              .fill(0)
              .map((_, k) => (
                <rect
                  key={`${x}${k}`}
                  x={x - 7}
                  y={k * 220}
                  width={14}
                  height={90}
                  rx={7}
                  fill="#FFFFFF"
                  opacity={0.6}
                />
              )),
          )}
          {[0, 1, 2].map((lane) =>
            new Array(4).fill(0).map((_, k) => {
              const creep = (f * 0.6) % 40;
              const stop = Math.sin(f / 7 + lane + k) * 4;
              return (
                <HeatArrow
                  key={`${lane}${k}`}
                  x={630 + lane * 180 + (k % 2 ? honk : 0)}
                  y={1300 - k * 95 - creep + stop}
                  angle={0}
                  size={1.05}
                />
              );
            }),
          )}
          <Hand x={270} y={1640} scale={0.62} tintAmount={cold * 0.8} />
          <Hand x={810} y={1640} scale={0.62} />
        </Full>
      </AbsoluteFill>
      <PopText from={highway} top={200} size={72} left={30} width={480}>
        METAL =<br />
        highway <Emoji>🏎️</Emoji>
      </PopText>
      <PopText from={wood} top={200} size={66} left={560} width={400}>
        WOOD =<br />
        traffic jam
        <br />
        <Emoji>🚗🚗🚗</Emoji>
      </PopText>
    </AbsoluteFill>
  );
};

/* 5. Nerves scream: COLD! */
export const ColdScene: React.FC = () => {
  const f = useCurrentFrame();
  const { nerves, scream } = BEATS.cold;
  const shakeAmp = f >= scream ? 22 : f >= nerves ? 12 : 6;
  const frost = tween(f, 2, 40);

  return (
    <AbsoluteFill>
      <Full bg={C.sky}>
        <defs>
          <radialGradient id="frost-edge" cx="50%" cy="50%" r="70%">
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity={0} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0.95} />
          </radialGradient>
        </defs>
        <g
          transform={`translate(${Math.sin(f * 2.3) * shakeAmp} ${Math.cos(f * 2.9) * shakeAmp * 0.4})`}
        >
          <Hand x={540} y={1300} scale={1.3} tintAmount={0.35 + frost * 0.55} />
          {new Array(18).fill(0).map((_, i) => {
            const a = (i / 18) * Math.PI * 2;
            const r = Math.min(pop(f, 3 + i * 1.6, 10), 1.2);
            return (
              <Snowflake
                key={i}
                x={540 + Math.cos(a) * (220 + (i % 3) * 60)}
                y={1080 + Math.sin(a) * (360 + (i % 2) * 70)}
                r={34 * r}
                rotate={f * 4 + i * 20}
              />
            );
          })}
        </g>
        <rect
          width={1080}
          height={1920}
          fill="url(#frost-edge)"
          opacity={frost}
        />
      </Full>
      <PopText
        from={scream}
        top={560}
        size={250}
        left={20}
        width={920}
        rotate={-6}
      >
        <span style={{ color: C.cold }}>COLD!</span>
        <br />
        <Emoji>🥶</Emoji>
      </PopText>
    </AbsoluteFill>
  );
};

/* 6. Hot day: the metal burns. Same trick, backwards. */
export const HotScene: React.FC = () => {
  const f = useCurrentFrame();
  const { hotDay, burns, backwards } = BEATS.hot;
  const sun = f >= hotDay ? pop(f, hotDay, 11) : 0;
  const hot = tween(f, burns - 4, 12);
  const warm = tween(f, hotDay, 14);
  const fire = f >= burns ? pop(f, burns, 10) : 0;
  const zoom = 1 + 0.08 * tween(f, burns, 12) - 0.04 * tween(f, backwards, 12);

  return (
    <AbsoluteFill
      style={{ transform: `scale(${zoom})`, transformOrigin: "540px 1200px" }}
    >
      <Full>
        <defs>
          <linearGradient id="hot-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={warm > 0 ? "#FFE27A" : "#9BE7FF"} />
            <stop offset="100%" stopColor={warm > 0 ? "#FF9F1C" : "#FFD84D"} />
          </linearGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#hot-sky)" />
        {sun > 0 ? <Sun x={830} y={880} r={120 * sun} /> : null}
        {hot > 0
          ? new Array(5)
              .fill(0)
              .map((_, i) => (
                <path
                  key={i}
                  d={`M ${160 + i * 180} 1110 q 20 -40 0 -80 q -20 -40 0 -80`}
                  stroke="#FF5A1F"
                  strokeWidth={10}
                  fill="none"
                  strokeLinecap="round"
                  opacity={hot * (0.5 + 0.5 * Math.sin(f / 3 + i))}
                  transform={`translate(0 ${-((f * 2 + i * 10) % 30)})`}
                />
              ))
          : null}
        <g>
          <MetalPanel x={40} y={1120} w={1000} h={190} hot={hot} />
          <rect
            x={40}
            y={1120}
            width={1000}
            height={190}
            fill="none"
            stroke={C.ink}
            strokeWidth={8}
          />
        </g>
        {f >= backwards
          ? new Array(6).fill(0).map((_, i) => {
              const y = 1260 + ((f * 9 + i * 60) % 180);
              return (
                <HeatArrow
                  key={i}
                  x={430 + (i % 3) * 110}
                  y={y}
                  angle={180}
                  size={1}
                  opacity={Math.min(1, (1440 - y) / 60)}
                />
              );
            })
          : null}
        <Hand
          x={540}
          y={1600}
          scale={0.8}
          tint="#FF6B4A"
          tintAmount={hot * 0.6}
          rotate={f >= burns ? Math.sin(f * 2) * 4 : 0}
        />
        {fire > 0 ? (
          <text
            x={540 + INDEX_TIP.x * 0.8}
            y={1330}
            textAnchor="middle"
            fontSize={130 * fire}
          >
            🔥
          </text>
        ) : null}
      </Full>
      <PopText from={hotDay} to={burns} top={200} size={104}>
        HOT day? <Emoji>☀️</Emoji>
      </PopText>
      <PopText from={burns} to={backwards} top={200} size={104}>
        Metal <span style={{ color: C.hotMetal }}>BURNS</span> <Emoji>🔥</Emoji>
      </PopText>
      <PopText from={backwards} top={190} size={82}>
        Follow for more
        <br />
        everyday physics
      </PopText>
    </AbsoluteFill>
  );
};
