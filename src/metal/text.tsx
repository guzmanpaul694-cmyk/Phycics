import React, { useMemo } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { buildPages, buildWords } from "../hielo/Captions";
import { FONT } from "../hielo/theme";
import type { Token } from "../hielo/transcript";

/** Safe zone: keep text off the right-hand buttons and the bottom 20%. */
export const SAFE = { left: 60, right: 140 };

const outline = (px: number): React.CSSProperties => ({
  color: "#FFFFFF",
  WebkitTextStroke: `${px}px #000000`,
  paintOrder: "stroke fill",
});

/** Emoji keep their own colours: no outline. */
export const Emoji: React.FC<{ children: string }> = ({ children }) => (
  <span style={{ WebkitTextStroke: 0 }}>{children}</span>
);

const bounce = (frame: number, from: number, fps: number) =>
  spring({
    frame: frame - from,
    fps,
    config: { damping: 9, stiffness: 260, mass: 0.6 },
  });

/**
 * Big outlined text that pops in with a quick scale bounce. When `from` is 0
 * it is fully visible on frame 0 and only bounces (no fade-in).
 */
export const PopText: React.FC<{
  from: number;
  to?: number;
  top: number;
  size: number;
  children: React.ReactNode;
  left?: number;
  width?: number;
  color?: string;
  rotate?: number;
}> = ({
  from,
  to = Infinity,
  top,
  size,
  children,
  left = SAFE.left,
  width = 1080 - SAFE.left - SAFE.right,
  color,
  rotate = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < from || frame >= to) return null;
  const p = bounce(frame, from, fps);
  const scale = from <= 0 ? 1.08 - 0.08 * p : 0.35 + 0.65 * p;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left,
        width,
        textAlign: "center",
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.05,
        letterSpacing: -1,
        ...outline(Math.max(10, size * 0.16)),
        ...(color ? { color } : {}),
        transform: `scale(${scale}) rotate(${rotate}deg)`,
      }}
    >
      {children}
    </div>
  );
};

export const ACCENT = { main: "#FFE600", cold: "#5CE1FF", hot: "#FF7A1A" };

const COLD_WORDS = /^(freez|cold)/i;
const HOT_WORDS = /^(hot|day|burn|sun)/i;
const KEY_WORDS = new Set([
  "same",
  "temperature",
  "metal",
  "wood",
  "why",
  "trick",
  "skin",
  "measure",
  "feels",
  "heat",
  "leaves",
  "highway",
  "pulls",
  "warmth",
  "super",
  "fast",
  "traffic",
  "jam",
  "nerves",
  "scream",
  "backwards",
]);

export const clean = (t: string) => t.replace(/[^a-zA-Z']/g, "").toLowerCase();

/** Fixed colour for a (cleaned) word, or null. Default: Metal's cold/hot rules. */
export type ColorFor = (word: string) => string | null;
const metalColorFor: ColorFor = (w) =>
  COLD_WORDS.test(w) ? ACCENT.cold : HOT_WORDS.test(w) ? ACCENT.hot : null;

/** Colour for every word of a phrase: themed words always, plus one yellow key word. */
const phraseColors = (
  words: { text: string }[],
  colorFor: ColorFor,
  keyWords: ReadonlySet<string>,
) => {
  const colors: (string | null)[] = words.map((w) => colorFor(clean(w.text)));
  if (colors.filter(Boolean).length === 0) {
    let key = words.findIndex((w) => keyWords.has(clean(w.text)));
    if (key < 0) {
      key = words.reduce(
        (best, w, i) =>
          clean(w.text).length > clean(words[best].text).length ? i : best,
        0,
      );
    }
    colors[key] = ACCENT.main;
  }
  return colors;
};

/** Spoken captions: big, black-weight, colour-accented, middle-upper area. */
export const BoldCaptions: React.FC<{
  tokens: Token[];
  hide: ReadonlyArray<readonly [number, number]>;
  colorFor?: ColorFor;
  keyWords?: ReadonlySet<string>;
}> = ({ tokens, hide, colorFor = metalColorFor, keyWords = KEY_WORDS }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = useMemo(() => buildPages(buildWords(tokens)), [tokens]);
  if (hide.some(([a, b]) => frame >= a && frame < b)) return null;
  const ms = (frame / fps) * 1000;
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page) return null;
  const p = bounce(frame, Math.round((page.startMs / 1000) * fps), fps);
  const colors = phraseColors(page.words, colorFor, keyWords);

  return (
    <div
      style={{
        position: "absolute",
        top: 450,
        height: 270,
        left: SAFE.left,
        width: 1080 - SAFE.left - SAFE.right,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: Math.min(
            108,
            Math.floor(
              820 /
                (Math.max(...page.words.map((w) => w.text.trim().length)) *
                  0.7),
            ),
          ),
          lineHeight: 1.04,
          letterSpacing: -1,
          textAlign: "center",
          ...outline(18),
          filter:
            "drop-shadow(0 10px 0 rgba(0,0,0,0.35)) drop-shadow(0 14px 18px rgba(0,0,0,0.35))",
          transform: `scale(${0.4 + 0.6 * p})`,
        }}
      >
        {page.words.map((w, i) => {
          const start = Math.round((w.startMs / 1000) * fps);
          const active =
            ms >= w.startMs &&
            (i === page.words.length - 1 || ms < page.words[i + 1].startMs);
          const isKey = colors[i] !== null;
          const punch =
            isKey && frame >= start
              ? 1 +
                0.22 * Math.max(0, 1 - bounce(frame, start, fps) * 0.9) +
                0.06
              : 1;
          return (
            <React.Fragment key={`${w.startMs}${w.text}`}>
              {i > 0 ? " " : null}
              <span
                style={{
                  display: "inline-block",
                  margin: "0 6px",
                  color: colors[i] ?? "#FFFFFF",
                  transform: `scale(${punch * (active && !isKey ? 1.06 : 1)}) rotate(${isKey ? -3 : 0}deg)`,
                }}
              >
                {w.text.replace(/[.,]+$/, "")}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
