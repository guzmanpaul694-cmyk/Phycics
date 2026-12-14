import { msToFrame } from "../hielo/theme";

/** Narration cues (whisper word starts), in frames. Total 32.84 s = 986 frames. */
export const A = {
  ten: msToFrame(940),
  brain: msToFrame(2040),
  true: msToFrame(3060),
  false: msToFrame(4059),
  three: msToFrame(5120),
  decide: msToFrame(6280),
  answer: msToFrame(7200),
  clue1: msToFrame(8039),
  your: msToFrame(9000),
  two: msToFrame(9960),
  body: msToFrame(10920),
  but: msToFrame(11480),
  burns: msToFrame(11840),
  twenty: msToFrame(12040),
  energy: msToFrame(13220),
  clue2: msToFrame(14180),
  damage: msToFrame(15160),
  any: msToFrame(15880),
  part: msToFrame(16320),
  something: msToFrame(17360),
  stops: msToFrame(17800),
  working: msToFrame(18200),
  clue3: msToFrame(19280),
  scans: msToFrame(20360),
  every: msToFrame(21540),
  lighting: msToFrame(22360),
  normal: msToFrame(23340),
  day: msToFrame(23580),
  so: msToFrame(24240),
  FALSE: msToFrame(25340),
  use: msToFrame(26260),
  almost: msToFrame(26520),
  all: msToFrame(26940),
  even: msToFrame(27840),
  sleep: msToFrame(28580),
  did: msToFrame(28940),
  right: msToFrame(29800),
  follow: msToFrame(30460),
  next: msToFrame(30960),
  andR: msToFrame(31840),
  remember: msToFrame(31980),
};

export const TOTAL = 986;

/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  clue1: A.clue1 - 2,
  clue2: A.clue2 - 2,
  clue3: A.clue3 - 2,
  so: A.so,
  reveal: A.FALSE,
  outro: A.did,
};

/** The answer: nothing before this frame may hint at it. */
export const REVEAL = A.FALSE;
/** Clue stamps ("CLUE n/3"). */
export const CLUES = [A.clue1, A.clue2, A.clue3];
/** Heartbeat from clue 1, speeding up, stopping dead just before the reveal. */
export const HEART = { from: A.clue1 + 4, to: REVEAL - 10 };

/** Clue 1: the energy chunk flows into the head. */
export const ENERGY = { from: A.but, flow: A.burns, full: A.energy + 6 };
/** Clue 2: regions flash red one by one; an icon greys out each time. */
export const DAMAGE = [A.damage + 2, A.any + 1, A.part + 4, A.something + 2];
/** Clue 3: the scanner sweep, front to back. */
export const SCAN = { from: A.scans + 2, to: A.normal + 4 };

/** Follow button in the last scene. */
export const FOLLOW = { in: A.right + 4, pulse: A.right + 16, tap: A.right + 36, out: A.right + 58, gone: A.right + 68 };

/** Back home: the glow shrinks to the 10 % region, the scale re-centres, the camera returns. */
export const HOME = { from: A.next - 2, to: TOTAL - 12 };
/** From here every layer is exactly in its frame-0 state. */
export const LOOP_LOCK = TOTAL - 8;

export const PUNCHES = [A.ten, A.true, A.false, A.decide, A.clue1, A.twenty, A.energy, A.clue2, ...[A.damage, A.something], A.clue3, A.every, REVEAL, A.all, A.sleep];
export const IMPACTS: [number, number][] = [
  [A.clue1, 5], [A.clue2, 5], [A.clue3, 5], [DAMAGE[0], 4], [DAMAGE[3], 4], [REVEAL, 16], [A.all, 6],
];
