import { msToFrame } from "../hielo/theme";

/**
 * Scene starts and beats for public/gamba.mp3, taken from the whisper.cpp
 * word timestamps in transcript.ts. Scene starts are absolute frames; beats
 * are relative to the start of their scene.
 */
export const SCENES = {
  hook: 0, // "This little shrimp can break aquarium glass with one punch."
  intro: msToFrame(6340), // "It's called the mantis shrimp..."
  speed: msToFrame(13480), // "And it strikes in about three-thousandths..."
  bubbles: msToFrame(20880), // "The punch is so fast it rips the water apart..."
  double: msToFrame(34640), // "So every prey gets hit twice..."
  outro: msToFrame(39640), // "Now guess how many colors its eyes can see?"
};

const rel = (ms: number, scene: number) => msToFrame(ms) - scene;

export const BEATS = {
  hook: {
    firstCrack: 5,
    shrimp: rel(930, SCENES.hook),
    aquarium: rel(2300, SCENES.hook),
    glass: rel(3080, SCENES.hook),
    one: rel(4400, SCENES.hook),
    punch: rel(5240, SCENES.hook),
  },
  intro: {
    name: rel(7300, SCENES.intro),
    hunts: rel(8450, SCENES.intro),
    crabs: rel(8770, SCENES.intro),
    snails: rel(9370, SCENES.intro),
    smashing: rel(9990, SCENES.intro),
    clubs: rel(11440, SCENES.intro),
    clubsWord: rel(12180, SCENES.intro),
  },
  speed: {
    three: rel(15160, SCENES.speed),
    blink: rel(17520, SCENES.speed),
  },
  bubbles: {
    punch: rel(21220, SCENES.bubbles),
    rips: rel(22900, SCENES.bubbles),
    bubbles: rel(24820, SCENES.bubbles),
    collapse: rel(27250, SCENES.bubbles),
    almost: rel(29700, SCENES.bubbles),
    hot: rel(30560, SCENES.bubbles),
    sun: rel(31900, SCENES.bubbles),
    flash: rel(33080, SCENES.bubbles),
  },
  double: {
    prey: rel(35230, SCENES.double),
    hitTwice: rel(35890, SCENES.double),
    club: rel(37490, SCENES.double),
    bubble: rel(38860, SCENES.double),
  },
  outro: {
    guess: rel(39870, SCENES.outro),
    colors: rel(40770, SCENES.outro),
    eyes: rel(41470, SCENES.outro),
    comment: rel(42480, SCENES.outro),
  },
};

/** Absolute frame of the "sun" word: the narrator monkey jumps. */
export const SUN_FRAME = msToFrame(31900);

/** Slow-motion strikes in the speed scene (relative to its start). */
export const SLOWMO = { first: 10, cycle: 70, windup: 15, strike: 40 };
export const slowmoImpacts = [0, 1, 2].map(
  (i) => SLOWMO.first + i * SLOWMO.cycle + SLOWMO.windup + SLOWMO.strike,
);

/** Moments that shake the screen: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [BEATS.hook.firstCrack, 24],
  [BEATS.hook.punch, 36],
  ...slowmoImpacts.map((f): [number, number] => [SCENES.speed + f, 14]),
  [SCENES.bubbles + BEATS.bubbles.punch, 26],
  [SCENES.bubbles + BEATS.bubbles.collapse, 12],
  ...[0, 10, 20].map((d): [number, number] => [SCENES.bubbles + BEATS.bubbles.flash + d, 9]),
  [SCENES.double + BEATS.double.club, 32],
  [SCENES.double + BEATS.double.bubble, 32],
];

/** Last frames cross-fade back into the first frame so the video loops. */
export const LOOP_FADE = 14;
