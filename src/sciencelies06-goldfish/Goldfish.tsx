import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Composition, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FONT, FPS, HEIGHT, WIDTH, easeInOut, tween } from "../hielo/theme";
import { CutFlash } from "../series/CutFlash";
import { FilmLook } from "../series/FilmLook";
import { ImpactEmoji } from "../series/ImpactEmoji";
import { SERIES_COLORS } from "../series/layout";
import { bounceIn, shakeAt } from "../series/motion";
import { SeriesBadge } from "../series/SeriesBadge";
import { SeriesMusic, SeriesSfx } from "../series/Sfx";
import { FontGate } from "../series/three";
import { WordCaptions, WordColor, keywordFrames } from "../series/WordCaptions";
import { A, FLAKE_FALL, FOLLOW, IMPACTS, LOOP_LOCK, PICK, PRESS1, PRESS2, S, TOTAL } from "./timings";
import { TOKENS } from "./transcript";
import { World, STAMP } from "./World";

const NARRATION = "goldfish.mp3";
type Props = Record<string, unknown>;

const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "sciencelies06-goldfish" };
};

export const GoldfishComposition = () => (
  <Composition
    id="ScienceLies06Goldfish"
    component={GoldfishVideo}
    durationInFrames={TOTAL}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const wordColor: WordColor = (w) =>
  /^(lie|forget|three|seconds)$/.test(w)
    ? SERIES_COLORS.red
    : /^(remembered|months|learn|smart)$/.test(w)
      ? "#7CFFB2"
      : /^(colors|sounds|times|dinner's)$/.test(w)
        ? SERIES_COLORS.orange
        : null;
const KEYS = new Set([
  "goldfish", "everything", "science", "six", "wait", "scientists", "trained", "levers", "food", "trick",
  "front", "tank", "different", "people", "apart", "follow", "seven", "remember",
]);
const POPS = keywordFrames(TOKENS, wordColor, KEYS);
const WHOOSHES = [S.wait, S.lever, S.light, S.bell, S.clock, S.rush, S.people, S.outro, S.home, FOLLOW.in, PICK - 10];

const bold: React.CSSProperties = { fontFamily: FONT, fontWeight: 900 };
const outlined = (px: number, color = "#FFFFFF"): React.CSSProperties => ({
  color,
  WebkitTextStroke: `${px}px #000`,
  paintOrder: "stroke fill",
});

/** "⏱️ 3 sec memory?" thought bubble above the fish's head; gets a LIE stamp. Back on the last frames for the loop. */
const MemoryBubble: React.FC = () => {
  const f = useCurrentFrame();
  const LOOP_IN = TOTAL - 20;
  let scale: number;
  let t = f;
  if (f >= LOOP_IN) {
    const k = Math.min(1, (f - LOOP_IN) / 19);
    scale = 1 - (1 - k) ** 3;
    t = f - TOTAL;
  } else if (f < S.wait) scale = 1;
  else if (f < S.wait + 6) scale = 1 - (f - S.wait) / 6;
  else return null;
  const s = f >= STAMP && f < LOOP_IN ? f - STAMP : -1;
  const stampScale = s < 0 ? 0 : s < 5 ? 2.4 - 1.4 * (s / 5) ** 2 : 1 + 0.06 * Math.sin(s * 0.9) * Math.exp(-s / 5);
  const ring = s >= 0 && s < 14 ? s / 14 : -1;
  const wob = Math.sin(t * 0.12) * 1.5;
  return (
    <div style={{ position: "absolute", left: 350, top: 905, transformOrigin: "60% 100%", transform: `scale(${scale}) rotate(${-3 + wob}deg)` }}>
      {/* thought trail toward the fish head */}
      {[
        [400, 175, 34],
        [440, 222, 22],
        [470, 258, 14],
      ].map(([x, y, r], i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x - r,
            top: y - r + 3 * Math.sin(t * 0.2 + i),
            width: r * 2,
            height: r * 2,
            borderRadius: "50%",
            background: "#FFFFFF",
            border: "6px solid #000",
          }}
        />
      ))}
      <div
        style={{
          padding: "22px 34px",
          background: "#FFFFFF",
          border: "8px solid #000",
          borderRadius: 60,
          boxShadow: "0 12px 0 rgba(0,40,60,0.3)",
          ...bold,
          fontSize: 66,
          color: "#10253A",
          whiteSpace: "nowrap",
        }}
      >
        ⏱️ 3 sec memory?
      </div>
      {s >= 0 && (
        <div style={{ position: "absolute", left: 120, right: -40, top: 20, display: "flex", justifyContent: "center" }}>
          {ring >= 0 && (
            <div
              style={{
                position: "absolute",
                width: 380 + 240 * ring,
                height: 150 + 110 * ring,
                top: -ring * 55,
                border: `${12 * (1 - ring)}px solid ${SERIES_COLORS.red}`,
                borderRadius: 30,
                opacity: 0.8 * (1 - ring),
              }}
            />
          )}
          <div
            style={{
              padding: "4px 42px 0",
              border: `14px solid ${SERIES_COLORS.red}`,
              borderRadius: 26,
              ...bold,
              fontSize: 132,
              lineHeight: 1,
              letterSpacing: 8,
              color: SERIES_COLORS.red,
              transform: `scale(${stampScale}) rotate(-12deg)`,
              background: "rgba(255,255,255,0.35)",
              backgroundImage: "repeating-linear-gradient(-35deg, rgba(255,255,255,0.25) 0 3px, transparent 3px 12px)",
              textShadow: "0 4px 0 rgba(110,0,10,0.35)",
            }}
          >
            LIE
          </div>
        </div>
      )}
    </div>
  );
};

const TAG_SHRINK = A.what + 40;
const TAG_FLY = PICK - 12;

/** "🧠 wait for it ↓": pops up on "what they can learn", waits in a corner, then bursts when the fish picks its person. */
const WaitTag: React.FC = () => {
  const f = useCurrentFrame();
  if (f < A.what) return null;
  const big = { x: 250, y: 1000, s: 1 };
  const corner = { x: 66, y: 262, s: 0.52 };
  const center = { x: 270, y: 1330, s: 1.2 };
  if (f >= PICK) {
    const k = (f - PICK) / 24;
    if (k >= 1) return null;
    const pop = Math.max(0, 1 - (f - PICK) / 6);
    return (
      <>
        {pop > 0 && (
          <div style={{ position: "absolute", left: center.x, top: center.y, transform: `scale(${center.s * (1 + 0.8 * (1 - pop))})`, opacity: pop }}>
            <Pill />
          </div>
        )}
        <div style={{ position: "absolute", left: 500, top: 1380 }}>
          {Array.from({ length: 14 }, (_, i) => {
            const ang = (i / 14) * Math.PI * 2 + 0.3;
            const d = 60 + 380 * (1 - (1 - k) ** 2);
            const size = i % 2 ? 70 : 54;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: Math.cos(ang) * d - size / 2,
                  top: Math.sin(ang) * d - size / 2,
                  fontSize: size,
                  lineHeight: 1,
                  opacity: 1 - k,
                  transform: `scale(${1.3 - 0.8 * k}) rotate(${i * 40 + k * 180}deg)`,
                }}
              >
                {i % 3 === 0 ? "✨" : i % 3 === 1 ? "💖" : "⭐"}
              </div>
            );
          })}
        </div>
      </>
    );
  }
  let x: number;
  let y: number;
  let s: number;
  if (f < TAG_SHRINK) {
    const p = bounceIn(f, A.what);
    ({ x, y } = big);
    s = 0.2 + 0.8 * p;
  } else if (f < TAG_FLY) {
    const k = tween(f, TAG_SHRINK, 12, easeInOut);
    x = big.x + (corner.x - big.x) * k;
    y = big.y + (corner.y - big.y) * k;
    s = big.s + (corner.s - big.s) * k;
  } else {
    const k = tween(f, TAG_FLY, 10, easeInOut);
    x = corner.x + (center.x - corner.x) * k;
    y = corner.y + (center.y - corner.y) * k;
    s = corner.s + (center.s - corner.s) * k;
  }
  const wob = Math.sin(f * 0.2) * 3;
  return (
    <div style={{ position: "absolute", left: x, top: y, transformOrigin: "0 0", transform: `scale(${s}) rotate(${-4 + wob}deg)` }}>
      <Pill arrowBob={Math.sin(f * 0.3) * 6} />
    </div>
  );
};

const Pill: React.FC<{ arrowBob?: number }> = ({ arrowBob = 0 }) => (
  <div
    style={{
      padding: "16px 32px",
      background: SERIES_COLORS.yellow,
      border: "7px solid #000",
      borderRadius: 60,
      fontSize: 62,
      color: "#000",
      ...bold,
      boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
      whiteSpace: "nowrap",
      display: "inline-block",
    }}
  >
    🧠 wait for it <span style={{ display: "inline-block", transform: `translateY(${arrowBob}px)` }}>↓</span>
  </div>
);

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN"];
const CAL_FROM = A.remembered;
const CAL_TO = S.light;
const PAGE = 7;

/** Tear-off calendar flipping fast: months pass, the fish still remembers. */
const Calendar: React.FC = () => {
  const f = useCurrentFrame();
  if (f < CAL_FROM || f >= CAL_TO) return null;
  const inP = bounceIn(f, CAL_FROM);
  const out = Math.min(1, (CAL_TO - f) / 5);
  const k = f - CAL_FROM - 6;
  const idx = Math.max(0, Math.min(MONTHS.length - 1, Math.floor(k / PAGE)));
  const flipK = k >= 0 && idx < MONTHS.length - 1 ? (k % PAGE) / PAGE : -1;
  const page = (m: string, day: number, style: React.CSSProperties = {}) => (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#FFFFFF",
        border: "7px solid #000",
        borderRadius: 26,
        overflow: "hidden",
        ...style,
      }}
    >
      <div style={{ background: SERIES_COLORS.red, height: 96, display: "flex", alignItems: "center", justifyContent: "center", ...bold, fontSize: 70, color: "#FFF", letterSpacing: 4 }}>
        {m}
      </div>
      <div style={{ textAlign: "center", ...bold, fontSize: 150, lineHeight: "200px", color: "#14243A" }}>{day}</div>
    </div>
  );
  const done = idx === MONTHS.length - 1;
  return (
    <div style={{ position: "absolute", left: 80, top: 960, width: 310, height: 330, transform: `scale(${(0.3 + 0.7 * inP) * out}) rotate(-5deg)` }}>
      {/* rings */}
      {page(MONTHS[Math.min(MONTHS.length - 1, idx + 1)], 12)}
      {page(MONTHS[idx], 12, flipK >= 0 ? { transformOrigin: "50% 0%", transform: `perspective(700px) rotateX(${flipK * 110}deg)`, opacity: 1 - flipK * 0.6 } : {})}
      {[70, 150, 230].map((x) => (
        <div key={x} style={{ position: "absolute", left: x, top: -22, width: 18, height: 50, borderRadius: 9, background: "#C9D3E0", border: "5px solid #000" }} />
      ))}
      <div
        style={{
          position: "absolute",
          left: -10,
          top: 345,
          whiteSpace: "nowrap",
          ...bold,
          fontSize: 50,
          ...outlined(9, done ? "#7CFFB2" : "#FFFFFF"),
          transform: `scale(${done ? 1 + 0.08 * Math.sin(f * 0.5) : 1})`,
        }}
      >
        {done ? "still remembers ✅" : `+${idx} month${idx === 1 ? "" : "s"}`}
      </div>
    </div>
  );
};

/** TikTok-style "Follow +" pill at ~76 %: slides in, pulses twice, gets tapped, slides out. */
const FollowButton: React.FC = () => {
  const f = useCurrentFrame();
  if (f < FOLLOW.in || f >= FOLLOW.gone) return null;
  const slideIn = tween(f, FOLLOW.in, 9);
  const slideOut = tween(f, FOLLOW.out, 10, easeInOut);
  const x = -520 + 590 * slideIn - 600 * slideOut;
  let pulse = 1;
  const pk = f - FOLLOW.pulse;
  if (pk >= 0 && pk < 24) pulse = 1 + 0.13 * Math.abs(Math.sin((pk / 12) * Math.PI));
  const tk = f - FOLLOW.tap;
  const press = tk >= -4 && tk < 4 ? 1 - 0.1 * Math.sin(((tk + 4) / 8) * Math.PI) : 1;
  const tapped = tk >= 0;
  const finger = tk >= -10 && tk < 12;
  const fk = Math.min(1, (tk + 10) / 10);
  return (
    <div style={{ position: "absolute", left: x, top: 1000 }}>
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "20px 44px",
          borderRadius: 70,
          background: tapped ? "#FFFFFF" : "#FE2C55",
          border: "6px solid #000",
          boxShadow: "0 10px 0 rgba(0,0,0,0.35)",
          ...bold,
          fontSize: 66,
          color: tapped ? "#161823" : "#FFFFFF",
          transform: `scale(${pulse * press})`,
          transformOrigin: "30% 50%",
          whiteSpace: "nowrap",
        }}
      >
        {tapped ? "✅ Following" : "Follow +"}
      </div>
      {finger && (
        <div
          style={{
            position: "absolute",
            left: 200 + 120 * (1 - fk),
            top: 40 + 90 * (1 - fk),
            fontSize: 110,
            lineHeight: 1,
            opacity: tk > 6 ? 1 - (tk - 6) / 6 : 1,
            transform: `scale(${tk >= -2 && tk < 3 ? 0.88 : 1}) rotate(-15deg)`,
          }}
        >
          👆
        </div>
      )}
      {tk >= 0 && tk < 10 && (
        <div
          style={{
            position: "absolute",
            left: 200 - 40 * (tk / 10) * 3,
            top: 60 - 40 * (tk / 10) * 3,
            width: 80 + 240 * (tk / 10),
            height: 80 + 240 * (tk / 10),
            borderRadius: "50%",
            border: `${8 * (1 - tk / 10)}px solid #FFFFFF`,
            opacity: 1 - tk / 10,
          }}
        />
      )}
      <div style={{ marginTop: 26, marginLeft: 8, ...bold, fontSize: 48, ...outlined(9), whiteSpace: "nowrap" }}>
        Science Lies #7 coming <span style={{ WebkitTextStroke: 0 }}>👀</span>
      </div>
    </div>
  );
};

/** A tiny "#7 ⏳" bubble floats up from the fish in the outro. */
const SevenBubble: React.FC = () => {
  const f = useCurrentFrame();
  const from = A.miss - 4;
  const to = A.andR + 4;
  if (f < from || f >= to) return null;
  const k = (f - from) / (to - from);
  const inP = bounceIn(f, from);
  const out = Math.min(1, (to - f) / 6);
  return (
    <div
      style={{
        position: "absolute",
        left: 150 + 40 * Math.sin(f * 0.15),
        top: 1130 - 300 * k,
        width: 230,
        height: 230,
        borderRadius: "50%",
        background: "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0 12%, rgba(220,255,255,0.55) 30%, rgba(160,240,255,0.35) 70%)",
        border: "6px solid #FFFFFF",
        boxShadow: "0 0 0 5px rgba(0,0,0,0.85), 0 10px 0 rgba(0,40,60,0.25)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...bold,
        fontSize: 66,
        color: "#0E2A44",
        transform: `scale(${(0.3 + 0.7 * inP) * out}) rotate(${8 * Math.sin(f * 0.18)}deg)`,
        whiteSpace: "nowrap",
      }}
    >
      #7 ⏳
    </div>
  );
};

const GoldfishVideo: React.FC<Props> = () => {
  const f = useCurrentFrame();
  const { x, y } = shakeAt(f, IMPACTS);
  return (
    <AbsoluteFill style={{ background: "#6FE3EC" }}>
      <FilmLook grade={false} grain={0.04}>
        <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(1.02)` }}>
          <FontGate>
            <ThreeCanvas width={WIDTH} height={HEIGHT} flat dpr={0.8} camera={{ fov: 34, position: [0, 3, 8], near: 0.1, far: 300 }}>
              <World f={f} />
            </ThreeCanvas>
          </FontGate>
          <MemoryBubble />
          <Calendar />
          <ImpactEmoji emoji="🕹️" from={A.push} to={A.food} left={760} top={1000} />
          <ImpactEmoji emoji="😋" from={A.food} to={A.remembered} left={760} top={1000} />
          <ImpactEmoji emoji="📅" from={A.months} to={S.light} />
          <ImpactEmoji emoji="🔴" from={A.colors} to={S.bell} />
          <ImpactEmoji emoji="🔔" from={A.sounds} to={S.clock} />
          <ImpactEmoji emoji="⏰" from={A.feeding} to={S.rush} left={720} />
          <ImpactEmoji emoji="🍽️" from={A.dinner} to={S.people} left={90} top={1050} />
          <ImpactEmoji emoji="🧠" from={A.some} to={S.outro} left={800} />
          <CutFlash at={[S.lever, S.light, S.bell, S.clock, S.rush, S.people, S.outro]} />
        </AbsoluteFill>
      </FilmLook>
      <WordCaptions tokens={TOKENS} colorFor={wordColor} keys={KEYS} hide={[[LOOP_LOCK, 99999]]} />
      <FollowButton />
      <SevenBubble />
      <WaitTag />
      <SeriesBadge episode={6} stampAt={A.science} />
      <Audio src={staticFile(NARRATION)} />
      <SeriesSfx whooshes={WHOOSHES} pops={[...POPS, STAMP, FOLLOW.tap, PICK]} />
      <Sequence name="Stamp" from={STAMP} durationInFrames={6}>
        <Audio src={staticFile("sfx/pop.wav")} volume={0.35} />
      </Sequence>
      {[PRESS1, PRESS2].map((p) => (
        <Sequence key={p} name="Click" from={p} durationInFrames={8}>
          <Audio src={staticFile("sfx/click.wav")} volume={0.3} />
        </Sequence>
      ))}
      {[PRESS1 + 2 + FLAKE_FALL, PRESS2 + 2 + FLAKE_FALL, A.tank].map((p) => (
        <Sequence key={`b${p}`} name="Gulp" from={p - 2} durationInFrames={10}>
          <Audio src={staticFile("sfx/blub.wav")} volume={0.3} />
        </Sequence>
      ))}
      <Sequence name="Light on" from={A.colors} durationInFrames={10}>
        <Audio src={staticFile("sfx/click.wav")} volume={0.25} />
      </Sequence>
      <Sequence name="Bell" from={A.sounds + 1} durationInFrames={40}>
        <Audio src={staticFile("sfx/ding.wav")} volume={0.28} />
      </Sequence>
      <Sequence name="Alarm" from={A.times} durationInFrames={24}>
        <Audio src={staticFile("sfx/ring.wav")} volume={0.18} />
      </Sequence>
      {Array.from({ length: MONTHS.length - 1 }, (_, i) => CAL_FROM + 6 + i * PAGE).map((p) => (
        <Sequence key={`f${p}`} name="Flip" from={p} durationInFrames={6}>
          <Audio src={staticFile("sfx/flip.wav")} volume={0.2} />
        </Sequence>
      ))}
      <Sequence name="Sparkle" from={PICK} durationInFrames={30}>
        <Audio src={staticFile("sfx/sparkle.wav")} volume={0.22} />
      </Sequence>
      <SeriesMusic src="music/goldfish-bgm.wav" />
    </AbsoluteFill>
  );
};
