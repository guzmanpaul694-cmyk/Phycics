import { msToFrame } from "../hielo/theme";

/**
 * Scene starts and beats for public/ojos.mp3, from the whisper.cpp word
 * timestamps in transcript.ts. Scene starts are absolute frames; beats are
 * relative to their scene's start.
 */
export const SCENES = {
  hook: 0, // "You have three color cells. This shrimp has TWELVE."
  recap: msToFrame(3400), // "Same shrimp that punches as hot as the sun."
  eyes: msToFrame(6000), // "Now look at its eyes. Ultraviolet?..."
  build: msToFrame(12600), // "Twelve color cells. Millions of colors. Right?"
  wrong: msToFrame(16000), // "...Wrong."
  explain: msToFrame(17100), // "It's WORSE than you... Like a barcode. Beep."
  outro: msToFrame(23600), // "Its eyes or yours? Comment. Now."
};

const rel = (ms: number, scene: number) => msToFrame(ms) - scene;

export const BEATS = {
  hook: {
    cones: [550, 900, 1270].map((ms) => rel(ms, SCENES.hook)),
    shrimp: rel(1700, SCENES.hook),
    twelve: rel(2690, SCENES.hook),
  },
  recap: {
    punches: rel(4380, SCENES.recap),
    hot: rel(5210, SCENES.recap),
    sun: rel(5570, SCENES.recap),
  },
  eyes: {
    look: rel(6180, SCENES.eyes),
    uv: rel(7200, SCENES.eyes),
    seesUv: rel(8260, SCENES.eyes),
    polarized: rel(9000, SCENES.eyes),
    seesPol: rel(10000, SCENES.eyes),
    each: rel(10700, SCENES.eyes),
    moves: rel(11270, SCENES.eyes),
  },
  build: {
    millions: rel(14000, SCENES.build),
    right: rel(15290, SCENES.build),
  },
  explain: {
    worse: rel(17340, SCENES.explain),
    telling: rel(18220, SCENES.explain),
    doesnt: rel(19600, SCENES.explain),
    scans: rel(21140, SCENES.explain),
    barcode: rel(22320, SCENES.explain),
    beep: rel(23000, SCENES.explain),
  },
  outro: {
    question: rel(23800, SCENES.outro),
    comment: rel(24800, SCENES.outro),
    now: rel(25400, SCENES.outro),
  },
};

/** Monkey jumps at "sun" and at "Wrong". */
export const SURPRISES = [msToFrame(5570), SCENES.wrong];

/** Screen shakes: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [BEATS.hook.twelve, 28],
  [SCENES.recap + BEATS.recap.punches, 26],
  [SCENES.wrong + 2, 38],
  [SCENES.explain + BEATS.explain.beep, 18],
  [SCENES.outro + BEATS.outro.now, 14],
];

export const LOOP_FADE = 14;

/** 12 photoreceptor colours, ultraviolet to deep red. */
export const TWELVE = [
  "#8B5CF6", "#6366F1", "#3A8DFF", "#22B8E8", "#2DD4BF", "#3DBE6E",
  "#A3D93B", "#E8C468", "#F2A541", "#F47B3A", "#E0453A", "#B8233A",
];
