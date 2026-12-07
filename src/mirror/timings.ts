import { msToFrame } from "../hielo/theme";

/**
 * Scene starts and beats for public/mirror.mp3, from the whisper.cpp word
 * timestamps in transcript.ts. Scene starts are absolute frames; beats are
 * relative to their scene's start.
 */
export const SCENES = {
  myth: 0, // "Mirrors don't flip left and right. You've believed that your whole life, right?"
  raise: msToFrame(4800), // "Raise your right hand. Your reflection raises the hand on the same side. Same side!"
  what: msToFrame(10080), // "So what does a mirror actually flip?"
  front: msToFrame(12600), // "Front and back! Your nose points at the mirror... right back at you."
  imagine: msToFrame(18480), // "We call it left and right because we imagine walking around and turning..."
  brain: msToFrame(23680), // "But the mirror never did that. Your brain did."
};

const rel = (ms: number, scene: number) => msToFrame(ms) - scene;

export const BEATS = {
  myth: {
    wait: rel(2440, SCENES.myth),
    right: rel(4320, SCENES.myth),
  },
  raise: {
    right: rel(5320, SCENES.raise),
    reflection: rel(6810, SCENES.raise),
    same: rel(7910, SCENES.raise),
    sameSide: rel(8760, SCENES.raise),
  },
  what: {
    mirror: rel(10920, SCENES.what),
    flip: rel(12000, SCENES.what),
  },
  front: {
    nose: rel(14290, SCENES.front),
    reflNose: rel(16740, SCENES.front),
  },
  imagine: {
    imagine: rel(20550, SCENES.imagine),
    walking: rel(20950, SCENES.imagine),
    turning: rel(21910, SCENES.imagine),
  },
  brain: {
    brain: rel(25800, SCENES.brain),
    did: rel(26420, SCENES.brain),
  },
};

/** "Your BRAIN did it" is said on screen, so captions hide from there. */
export const FINAL_TEXT = [SCENES.brain + BEATS.brain.brain, 99999] as const;

/** Screen shakes: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [SCENES.raise + BEATS.raise.sameSide, 16],
  [SCENES.what + BEATS.what.flip, 12],
  [SCENES.brain + BEATS.brain.brain, 18],
];
