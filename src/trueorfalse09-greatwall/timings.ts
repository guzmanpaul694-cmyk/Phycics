import { msToFrame } from "../hielo/theme";

/** Narration cues (whisper word starts), in frames. Total 52.43 s = 1573 frames. */
export const A = {
  great: msToFrame(1560),
  wall: msToFrame(1800),
  only: msToFrame(2860),
  human: msToFrame(3320),
  see: msToFrame(4560),
  space: msToFrame(4960),
  clue1: msToFrame(6120),
  over: msToFrame(7300),
  n21: msToFrame(7520),
  km: msToFrame(8960),
  long: msToFrame(9300),
  huge: msToFrame(10420),
  keep: msToFrame(11720),
  clue2: msToFrame(13200),
  six: msToFrame(14860),
  wide: msToFrame(15540),
  thats: msToFrame(16480),
  spot: msToFrame(17220),
  hair: msToFrame(18460),
  across: msToFrame(19020),
  room: msToFrame(19560),
  clue3: msToFrame(20400),
  same: msToFrame(22600),
  color: msToFrame(22960),
  ground: msToFrame(23660),
  camouflage: msToFrame(25419),
  accident: msToFrame(27060),
  so: msToFrame(27580),
  answer: msToFrame(28700),
  because: msToFrame(29660),
  comes: msToFrame(30420),
  FALSE: msToFrame(31380),
  chinas: msToFrame(32320),
  astronaut: msToFrame(33020),
  yang: msToFrame(34040),
  flew: msToFrame(34680),
  y2003: msToFrame(35320),
  never: msToFrame(37080),
  saw: msToFrame(37480),
  but: msToFrame(38440),
  city: msToFrame(39420),
  night: msToFrame(40260),
  airports: msToFrame(40780),
  highways: msToFrame(41560),
  greenhouses: msToFrame(42940),
  spain: msToFrame(43900),
  sea: msToFrame(45580),
  follow: msToFrame(46860),
  physics: msToFrame(47400),
  tomorrow: msToFrame(48100),
  myth: msToFrame(49380),
  andNow: msToFrame(50060),
  what: msToFrame(50920),
  wrong: msToFrame(51720),
};

export const TOTAL = 1573;

/** Scenes (each start gets a whoosh). */
export const S = {
  hook: 0,
  /** cloud wipe from the Earth zoom down to the wall */
  dive: 70,
  clue1: A.clue1 - 2,
  clue2: A.clue2 - 2,
  clue3: A.clue3 - 2,
  tension: A.so - 2,
  reveal: A.FALSE,
  astronaut: A.chinas + 8,
  pov: A.never - 22,
  cansee: A.but - 2,
  follow: A.follow - 4,
  /** the last 2 s: zoom back out to the frame-0 framing */
  out: TOTAL - 60,
};

export const REVEAL = A.FALSE;
export const CLUES = [A.clue1, A.clue2, A.clue3];
/** Heartbeat speeds up through the tension beat and stops dead before "False!". */
export const HEART = { from: S.tension + 2, to: REVEAL - 6 };

/** Clue 1 counter: 0 -> 21,000 km while "21,000 kilometers" is said. */
export const COUNT = { from: A.n21 - 6, to: A.long + 4 };
/** Clue 3: the wall's colour blends into the mountain. */
export const BLEND = { from: A.same - 10, to: A.camouflage + 6 };

/** "What you can see" labels (each with a ding). */
export const SEE = { city: A.city, airports: A.airports, highways: A.highways, greenhouses: A.greenhouses };

/** Follow button. */
export const FOLLOW = { in: A.follow - 2, pulse: A.follow + 10, tap: A.physics + 6, out: A.myth + 4, gone: A.myth + 14 };
/** Small closing line. */
export const ASK = { from: A.what - 2, to: TOTAL - 4 };

export const LOOP_LOCK = TOTAL - 3;
