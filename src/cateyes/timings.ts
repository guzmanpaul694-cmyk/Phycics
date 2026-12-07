import { msToFrame } from "../hielo/theme";

/** Absolute frames for public/cateyes.mp3, from the whisper.cpp timestamps in transcript.ts. */
export const A = {
  // 1. "Cats' eyes don't glow in the dark, they're mirrors!"
  glow: 0,
  mirrors: msToFrame(2720),
  // 2. "Behind their eyes there's a shiny layer, like a tiny built-in mirror."
  behind: msToFrame(3880),
  shiny: msToFrame(5530),
  builtIn: msToFrame(7160),
  // 3. "Light goes in, hits the mirror, and bounces back through the eye for a second chance."
  light: msToFrame(8400),
  hits: msToFrame(9470),
  bounces: msToFrame(10640),
  chance: msToFrame(12580),
  // 4. "That's why cats can see with way less light than we can."
  night: msToFrame(13760),
  less: msToFrame(15530),
  // 5. "And that spooky glow in your photos? It's just your flash bouncing right back at you."
  spooky: msToFrame(17440),
  photos: msToFrame(19430),
  flash: msToFrame(21020),
  back: msToFrame(22210),
  // 6. "Not magic, just night vision mirrors."
  magic: msToFrame(23040),
  just: msToFrame(23860),
  wink: msToFrame(24190),
  follow: msToFrame(24600),
};

/** The final text says the words, so captions hide from "just". */
export const FINAL_TEXT = [A.just, 99999] as const;

/** Screen shakes: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [A.mirrors, 12],
  [A.hits, 10],
  [A.flash, 22],
];
