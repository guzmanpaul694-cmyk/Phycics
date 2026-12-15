import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { buildPages, buildWords } from "../hielo/Captions";
import type { Token } from "../hielo/transcript";
import { FONT } from "../hielo/theme";
import { clean } from "../metal/text";
import { CAPTION, SAFE, SAFE_WIDTH, SERIES_COLORS } from "./layout";
import { bounceIn } from "./motion";

/** Fixed colour for a cleaned word, or null (white). */
export type WordColor = (word: string) => string | null;

/** A word is a keyword when it has a colour or is in the key set. */
const keyColor = (w: string, colorFor: WordColor, keys: ReadonlySet<string>) =>
  colorFor(w) ?? (keys.has(w) ? SERIES_COLORS.yellow : null);

/** Frames where a keyword is spoken: feed these to <SeriesSfx pops>. */
export const keywordFrames = (
  tokens: Token[],
  colorFor: WordColor,
  keys: ReadonlySet<string>,
  fps = 30,
  minGap = 8,
) => {
  const out: number[] = [];
  for (const w of buildWords(tokens)) {
    if (!keyColor(clean(w.text), colorFor, keys)) continue;
    const f = Math.round((w.startMs / 1000) * fps);
    if (out.length && f - out[out.length - 1] < minGap) continue;
    out.push(f);
  }
  return out;
};

/**
 * Narration captions that appear word by word (max 3 words on screen),
 * extra-bold with a thick black outline and drop shadow. Keywords get an
 * accent colour and an extra punch.
 */
export const WordCaptions: React.FC<{
  tokens: Token[];
  colorFor: WordColor;
  keys: ReadonlySet<string>;
  hide?: ReadonlyArray<readonly [number, number]>;
  top?: number;
  /** Scale of the text and outline (1 = series default). */
  size?: number;
  /** Band position (defaults: the series safe zone). */
  left?: number;
  width?: number;
  /** Outline width in px (default 20 × size). */
  stroke?: number;
}> = ({ tokens, colorFor, keys, hide = [], top = CAPTION.top, size = 1, left = SAFE.left, width = SAFE_WIDTH, stroke }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = useMemo(() => buildPages(buildWords(tokens)), [tokens]);
  if (hide.some(([a, b]) => frame >= a && frame < b)) return null;
  const ms = (frame / fps) * 1000;
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page) return null;
  const longest = Math.max(...page.words.map((w) => clean(w.text).length));
  const fontSize = Math.floor(size * Math.min(118, Math.floor(860 / (Math.max(longest, 6) * 0.72))));

  return (
    <div
      style={{
        position: "absolute",
        top,
        height: CAPTION.height,
        left,
        width,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize,
          lineHeight: 1.04,
          letterSpacing: -1,
          textAlign: "center",
          color: "#FFFFFF",
          WebkitTextStroke: `${stroke ?? Math.round(20 * size)}px #000000`,
          paintOrder: "stroke fill",
          filter:
            `drop-shadow(0 ${Math.round(10 * size)}px 0 rgba(0,0,0,0.4)) drop-shadow(0 ${Math.round(16 * size)}px ${Math.round(18 * size)}px rgba(0,0,0,0.35))`,
        }}
      >
        {page.words.map((w, i) => {
          const start = Math.round((w.startMs / 1000) * fps);
          if (frame < start) return null; // word by word
          const color = keyColor(clean(w.text), colorFor, keys);
          const b = bounceIn(frame, start, fps);
          const scale = color
            ? 0.3 + 0.7 * b + 0.28 * Math.max(0, 1 - b) + 0.06
            : 0.4 + 0.6 * b;
          return (
            <React.Fragment key={`${w.startMs}${w.text}`}>
              {i > 0 ? " " : null}
              <span
                style={{
                  display: "inline-block",
                  margin: `0 ${size >= 1 ? 14 : Math.round(10 + 16 * size)}px`,
                  color: color ?? "#FFFFFF",
                  transform: `scale(${scale}) rotate(${color ? -3 : 0}deg) translateY(${(1 - b) * 30}px)`,
                }}
              >
                {w.text.replace(/[.,!?]+$/, "")}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
