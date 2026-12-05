import { msToFrame } from "./theme";

/**
 * Scene boundaries and story beats, taken from the whisper.cpp word timestamps
 * of public/hielo.mp3 (see transcript.ts). All values are absolute frames.
 */
export const SCENES = {
  hook: msToFrame(0), // "This ice cube shouldn't be floating."
  weird: msToFrame(3070), // "Almost everything in the universe..."
  why: msToFrame(9920), // "When water freezes..."
  matters: msToFrame(20880), // "Because of this, lakes freeze..."
  outro: msToFrame(31200), // "Everyday things are never..."
};

/** Beats inside each scene, relative to that scene's first frame. */
const rel = (absMs: number, sceneStart: number) =>
  msToFrame(absMs) - sceneStart;

export const BEATS = {
  weird: {
    sinks: rel(4630, SCENES.weird),
    waterOpposite: rel(7600, SCENES.weird),
  },
  why: {
    lock: rel(12080, SCENES.why),
    emptySpace: rel(14780, SCENES.why),
    moreRoom: rel(15770, SCENES.why),
    lighter: rel(17580, SCENES.why),
    floats: rel(19340, SCENES.why),
  },
  matters: {
    freezeTop: rel(22430, SCENES.matters),
    fish: rel(23970, SCENES.matters),
    ifIceSank: rel(25980, SCENES.matters),
    sank: rel(26380, SCENES.matters),
    solid: rel(28120, SCENES.matters),
    life: rel(28840, SCENES.matters),
    trouble: rel(29800, SCENES.matters),
  },
  outro: {
    follow: rel(33630, SCENES.outro),
  },
};
