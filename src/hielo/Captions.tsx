import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT, pop } from "./theme";
import type { Token } from "./transcript";

export type Word = { text: string; startMs: number; endMs: number };
export type Page = { words: Word[]; startMs: number; endMs: number };

/** Whisper splits "shouldn't" into "shouldn" + "'t": glue such tokens back on. */
export const buildWords = (tokens: Token[]): Word[] => {
  const words: Word[] = [];
  for (const token of tokens) {
    const last = words[words.length - 1];
    if (last && !token.text.startsWith(" ")) {
      last.text += token.text;
      last.endMs = token.endMs;
    } else {
      words.push({ ...token, text: token.text.trim() });
    }
  }
  return words;
};

const MAX_WORDS = 3;
const MAX_CHARS = 17;

/** Short phrases: at most 3 words, broken at punctuation. */
export const buildPages = (words: Word[]): Page[] => {
  const pages: Page[] = [];
  let current: Word[] = [];
  const flush = () => {
    if (current.length === 0) return;
    pages.push({
      words: current,
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
    });
    current = [];
  };
  for (const word of words) {
    const chars = current.reduce((n, w) => n + w.text.length + 1, 0);
    if (current.length > 0 && chars + word.text.length > MAX_CHARS) flush();
    current.push(word);
    if (current.length >= MAX_WORDS || /[.,!?]$/.test(word.text)) flush();
  }
  flush();
  // Keep each phrase on screen until the next one starts.
  return pages.map((page, i) => ({
    ...page,
    endMs: pages[i + 1]?.startMs ?? page.endMs + 600,
  }));
};

const display = (text: string) => text.replace(/[.,]+$/, "");

/** Shared TikTok-style captions: short phrases, current word in gold. */
export const Captions: React.FC<{
  tokens: Token[];
  hideAfterFrame?: number;
}> = ({ tokens, hideAfterFrame = Infinity }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pages = useMemo(() => buildPages(buildWords(tokens)), [tokens]);
  const ms = (frame / fps) * 1000;

  if (frame >= hideAfterFrame) return null;
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page) return null;

  const pageFrame = Math.round((page.startMs / 1000) * fps);
  const enter = pop(frame, pageFrame, 14);

  return (
    <AbsoluteFill
      style={{
        top: 1190,
        height: 250,
        bottom: "auto",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 130px",
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 84,
          lineHeight: 1.12,
          textAlign: "center",
          color: COLORS.white,
          letterSpacing: -1,
          transform: `translateY(${(1 - enter) * 30}px) scale(${0.88 + enter * 0.12})`,
          opacity: enter,
          textShadow:
            "0 6px 0 rgba(5,12,25,0.55), 0 0 28px rgba(5,12,25,0.9), 0 0 6px rgba(5,12,25,0.9)",
        }}
      >
        {page.words.map((word, i) => {
          const active =
            ms >= word.startMs &&
            (i === page.words.length - 1 || ms < page.words[i + 1].startMs);
          const wordFrame = Math.round((word.startMs / 1000) * fps);
          const bump = active ? pop(frame, wordFrame, 10) : 1;
          return (
            <React.Fragment key={`${word.startMs}-${word.text}`}>
              {i > 0 ? " " : null}
              <span
                style={{
                  display: "inline-block",
                  margin: "0 10px",
                  color: active ? COLORS.gold : COLORS.white,
                  transform: `scale(${active ? 1 + 0.07 * Math.min(bump, 1.1) : 1})`,
                }}
              >
                {display(word.text)}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
