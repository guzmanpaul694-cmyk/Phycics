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
  spring({ frame: frame - from, fps, config: { damping: 9, stiffness: 260, mass: 0.6 } });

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
}> = ({ from, to = Infinity, top, size, children, left = SAFE.left, width = 1080 - SAFE.left - SAFE.right, color, rotate = 0 }) => {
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

/** Spoken captions: short phrases, middle-upper area, white with black outline. */
export const BoldCaptions: React.FC<{
  tokens: Token[];
  hide: ReadonlyArray<readonly [number, number]>;
}> = ({ tokens, hide }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = useMemo(() => buildPages(buildWords(tokens)), [tokens]);
  if (hide.some(([a, b]) => frame >= a && frame < b)) return null;
  const ms = (frame / fps) * 1000;
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page) return null;
  const p = bounce(frame, Math.round((page.startMs / 1000) * fps), fps);

  return (
    <div
      style={{
        position: "absolute",
        top: 470,
        height: 230,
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
          fontSize: 92,
          lineHeight: 1.08,
          textAlign: "center",
          ...outline(16),
          transform: `scale(${0.4 + 0.6 * p})`,
        }}
      >
        {page.words.map((w, i) => {
          const active = ms >= w.startMs && (i === page.words.length - 1 || ms < page.words[i + 1].startMs);
          return (
            <React.Fragment key={`${w.startMs}${w.text}`}>
              {i > 0 ? " " : null}
              <span style={{ display: "inline-block", margin: "0 6px", transform: `scale(${active ? 1.1 : 1})` }}>
                {w.text.replace(/[.,]+$/, "")}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
