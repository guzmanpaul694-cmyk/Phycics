import { msToFrame } from "../hielo/theme";

/**
 * Scene starts and beats for public/gecko.mp3, from the whisper.cpp word
 * timestamps in transcript.ts. Scene starts are absolute frames; beats are
 * relative to their scene's start.
 */
export const SCENES = {
  glue: 0, // "This tiny gecko has zero glue on his feet, so how is he hanging from the ceiling?"
  toes: msToFrame(5680), // "Let's zoom in on his little toes."
  hairs: msToFrame(7920), // "Millions of tiny hairs, and each one splits into hundreds..."
  atoms: msToFrame(13520), // "They get so close... atoms start hugging... times billions."
  peel: msToFrame(19920), // "And when he wants to let go, he just peels his toes off, like a sticker."
  tape: msToFrame(24160), // "Scientists copied him to make super strong gecko tape."
  genius: msToFrame(27520), // "Nature did it first. Little guy's a genius."
};

const rel = (ms: number, scene: number) => msToFrame(ms) - scene;

export const BEATS = {
  glue: {
    zero: rel(1510, SCENES.glue),
    cross: rel(2100, SCENES.glue),
    how: rel(3290, SCENES.glue),
    hanging: rel(3870, SCENES.glue),
  },
  toes: {
    zoom: rel(6110, SCENES.toes),
    toes: rel(7350, SCENES.toes),
  },
  hairs: {
    tiny: rel(9040, SCENES.hairs),
    splits: rel(10890, SCENES.hairs),
    hundreds: rel(11560, SCENES.hairs),
  },
  atoms: {
    close: rel(14060, SCENES.atoms),
    hugging: rel(16110, SCENES.atoms),
    times: rel(18200, SCENES.atoms),
  },
  peel: {
    letGo: rel(20900, SCENES.peel),
    peels: rel(21760, SCENES.peel),
    sticker: rel(23210, SCENES.peel),
  },
  tape: {
    super: rel(25890, SCENES.tape),
    geckoTape: rel(26650, SCENES.tape),
  },
  genius: {
    first: rel(28150, SCENES.genius),
    little: rel(29620, SCENES.genius),
    follow: rel(30440, SCENES.genius),
  },
};

/** The final "Little guy's a genius" text says the words, so captions hide. */
export const FINAL_TEXT = [SCENES.genius + BEATS.genius.little, 99999] as const;

/** Screen shakes: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [BEATS.glue.cross, 14],
  [SCENES.atoms + BEATS.atoms.hugging, 12],
  [SCENES.atoms + BEATS.atoms.times, 18],
  [SCENES.tape + BEATS.tape.super, 26],
];
