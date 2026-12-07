import { msToFrame } from "../hielo/theme";

/**
 * Scene starts and beats for public/curtain.mp3, from the whisper.cpp word
 * timestamps in transcript.ts. Scene starts are absolute frames; beats are
 * relative to their scene's start.
 */
export const SCENES = {
  attack: 0, // "Your shower curtain is attacking you, and there's a reason."
  heat: msToFrame(3520), // "Hot water heats the air... starts spinning like a tiny tornado."
  push: msToFrame(8320), // "The middle... has low pressure, so the air outside pushes the curtain in, right onto your legs."
  science: msToFrame(14960), // "Scientists actually simulated this on a supercomputer."
  hug: msToFrame(18240), // "Physics literally wants to hug you in the shower."
  comment: msToFrame(21040), // "Has this happened to you? Comment yes or no. I read every one."
};

const rel = (ms: number, scene: number) => msToFrame(ms) - scene;

export const BEATS = {
  attack: {
    attacking: rel(1390, SCENES.attack),
    reason: rel(2400, SCENES.attack),
  },
  heat: {
    heats: rel(4060, SCENES.heat),
    spinning: rel(6280, SCENES.heat),
    tornado: rel(7520, SCENES.heat),
  },
  push: {
    low: rel(10150, SCENES.push),
    outside: rel(11250, SCENES.push),
    pushes: rel(11990, SCENES.push),
    legs: rel(14540, SCENES.push),
  },
  science: {
    simulated: rel(16130, SCENES.science),
  },
  hug: {
    hug: rel(19710, SCENES.hug),
  },
  comment: {
    comment: rel(22400, SCENES.comment),
    yes: rel(23020, SCENES.comment),
    no: rel(23450, SCENES.comment),
    read: rel(23920, SCENES.comment),
  },
};

/** The YES / NO buttons say the words on screen, so captions hide there. */
export const FINAL_TEXT = [
  SCENES.comment + BEATS.comment.comment,
  99999,
] as const;

/** Screen shakes: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [BEATS.attack.attacking, 14],
  [SCENES.push + BEATS.push.legs, 22],
  [SCENES.hug + BEATS.hug.hug, 12],
];
