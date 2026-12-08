import { msToFrame } from "../hielo/theme";

/** Narration cues (whisper word starts), in frames. Total 26.75 s = 803 frames. */
export const A = {
  sky: msToFrame(220),
  blue: msToFrame(810),
  ocean: msToFrame(2010),
  science: msToFrame(2600),
  lie: msToFrame(3180),
  one: msToFrame(3930),
  real: msToFrame(4720),
  wilder: msToFrame(5940),
  sunlight: msToFrame(6860),
  has: msToFrame(7490),
  every: msToFrame(7730),
  color: msToFrame(8120),
  mixed: msToFrame(8520),
  when: msToFrame(9340),
  air: msToFrame(10150),
  molecules: msToFrame(10710),
  bounce: msToFrame(11280),
  blue2: msToFrame(11870),
  all: msToFrame(12460),
  sky2: msToFrame(13330),
  way: msToFrame(13800),
  red: msToFrame(14630),
  so: msToFrame(15040),
  look: msToFrame(15990),
  blue3: msToFrame(16510),
  flying: msToFrame(17280),
  straight: msToFrame(17700),
  you: msToFrame(18400),
  and: msToFrame(18880),
  sunset: msToFrame(19240),
  light: msToFrame(20040),
  crosses: msToFrame(20400),
  blue4: msToFrame(22060),
  scattered: msToFrame(22560),
  leaving: msToFrame(23560),
  reds: msToFrame(24320),
  oranges: msToFrame(24850),
  remember: msToFrame(25640),
};

export const TOTAL = 803;
/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  sun: A.sunlight - 4,
  air: A.when - 4,
  person: A.so - 3,
  sunset: A.and - 3,
  loop: A.remember - 2,
};
/** The loop is pure frame-0 state from here to the end. */
export const LOOP_LOCK = TOTAL - 10;

export const PUNCHES = [
  A.ocean, A.lie, A.wilder, A.color, A.molecules, A.bounce, A.red,
  A.blue3, A.straight, A.sunset, A.scattered, A.reds,
];
export const IMPACTS: [number, number][] = [
  [A.ocean, 12], [A.lie, 9], [A.wilder, 8], [A.bounce, 9],
  [A.straight, 12], [A.sunset, 9], [A.scattered, 10],
];
