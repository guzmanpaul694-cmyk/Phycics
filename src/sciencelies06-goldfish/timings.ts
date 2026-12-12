import { msToFrame } from "../hielo/theme";

/** Narration cues (whisper word starts), in frames. Total 24.35 s = 731 frames. */
export const A = {
  goldfish: msToFrame(380),
  forget: msToFrame(860),
  three: msToFrame(1960),
  seconds: msToFrame(2140),
  science: msToFrame(3080),
  six: msToFrame(3940),
  wait: msToFrame(4960),
  what: msToFrame(5680),
  learn: msToFrame(6180),
  scientists: msToFrame(7100),
  trained: msToFrame(7440),
  push: msToFrame(8620),
  levers: msToFrame(8820),
  food: msToFrame(9500),
  and: msToFrame(9980),
  remembered: msToFrame(10520),
  trick: msToFrame(11200),
  months: msToFrame(11680),
  they: msToFrame(12560),
  colors: msToFrame(12900),
  sounds: msToFrame(13680),
  even: msToFrame(14300),
  feeding: msToFrame(14500),
  times: msToFrame(14920),
  theyll: msToFrame(15720),
  swim: msToFrame(15960),
  front: msToFrame(16440),
  tank: msToFrame(16900),
  know: msToFrame(17360),
  dinner: msToFrame(17520),
  some: msToFrame(18540),
  tell: msToFrame(19240),
  different: msToFrame(19440),
  people: msToFrame(19820),
  apart: msToFrame(20180),
  follow: msToFrame(21020),
  miss: msToFrame(22060),
  seven: msToFrame(22760),
  andR: msToFrame(23500),
  remember: msToFrame(23700),
};

export const TOTAL = 731;

/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  /** "Wait till you see": the fish leaves the glass and does a happy loop. */
  wait: A.wait - 2,
  lever: A.scientists - 3,
  /** Quick cuts: red light, bell, clock, rush to the front. */
  light: A.they - 3,
  bell: A.sounds - 3,
  clock: A.even - 2,
  rush: A.theyll - 3,
  people: A.some - 3,
  outro: A.follow - 3,
  /** The fish swims back to the frame-0 pose, nose on the glass. */
  home: A.seven + 4,
};

/** Lever presses (nose touches the lever) and the flakes they drop. */
export const PRESS1 = A.push + 4;
export const PRESS2 = A.months - 2;
export const FLAKE_FALL = 16;

/** The "wait for it" tag bursts here: the fish picks its person. */
export const PICK = A.apart;

/** Follow button: ~76 % of the video, during scene 4 ("Some can even tell different people apart"). */
export const FOLLOW = { in: A.some, pulse: A.some + 12, tap: A.some + 38, out: A.some + 60, gone: A.some + 70 };

/** From here every layer is exactly in its frame-0 state. */
export const LOOP_LOCK = TOTAL - 8;

export const PUNCHES = [
  A.goldfish, A.three, A.six, A.learn, A.push, A.food, A.months, A.colors, A.sounds, A.times,
  A.front, A.dinner, A.some, A.apart, A.seven,
];
export const IMPACTS: [number, number][] = [
  [A.seconds + 8, 12], [A.six, 8], [PRESS1, 7], [A.months, 9], [A.colors, 6], [A.sounds, 6], [A.times, 7], [PICK, 10],
];
