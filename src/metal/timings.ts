import { msToFrame } from "../hielo/theme";

/**
 * Scene starts and beats for public/metal.mp3, from the whisper.cpp word
 * timestamps in transcript.ts. Scene starts are absolute frames; beats are
 * relative to their scene's start.
 */
export const SCENES = {
  same: 0, // "This metal and this wood are the exact same temperature! So why...freezing?"
  skin: msToFrame(6160), // "Here's the trick. Your skin can't measure temperature."
  feels: msToFrame(9520), // "It feels how fast heat leaves your body."
  highway: msToFrame(12240), // "Metal is a heat highway... Wood is a traffic jam."
  cold: msToFrame(18960), // "So your nerves scream COLD!"
  hot: msToFrame(21280), // "And on a hot day, the metal burns. Same trick, backwards."
};

const rel = (ms: number, scene: number) => msToFrame(ms) - scene;

export const BEATS = {
  same: {
    wood: rel(1270, SCENES.same),
    same: rel(2450, SCENES.same),
    why: rel(3600, SCENES.same),
    freezing: rel(5270, SCENES.same),
  },
  skin: {
    your: rel(7280, SCENES.skin),
    measure: rel(8120, SCENES.skin),
  },
  feels: {
    fast: rel(10280, SCENES.feels),
    leaves: rel(10900, SCENES.feels),
  },
  highway: {
    highway: rel(13220, SCENES.highway),
    pulls: rel(14200, SCENES.highway),
    superFast: rel(15720, SCENES.highway),
    wood: rel(16480, SCENES.highway),
    jam: rel(17490, SCENES.highway),
  },
  cold: {
    nerves: rel(19590, SCENES.cold),
    scream: rel(20220, SCENES.cold),
  },
  hot: {
    hotDay: rel(21820, SCENES.hot),
    burns: rel(23310, SCENES.hot),
    backwards: rel(24080, SCENES.hot),
  },
};

/** The giant "COLD!" covers the screen, so captions hide while it shows. */
export const COLD_TEXT = [SCENES.cold + BEATS.cold.scream, SCENES.hot] as const;

/** Screen shakes: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [BEATS.same.freezing, 16],
  [COLD_TEXT[0], 34],
  [SCENES.hot + BEATS.hot.burns, 26],
];
