import { msToFrame } from "../hielo/theme";

/** Narration cues (whisper word starts), in frames. Total 30.51 s = 916 frames. */
export const A = {
  insulting: msToFrame(420),
  bats: msToFrame(900),
  life: msToFrame(1760),
  blind: msToFrame(2680),
  bat: msToFrame(3300),
  science: msToFrame(4000),
  five: msToFrame(4860),
  and: msToFrame(5880),
  last: msToFrame(6080),
  insane: msToFrame(7100),
  every: msToFrame(8380),
  working: msToFrame(9700 - 440),
  eyes: msToFrame(9700),
  fruit: msToFrame(10780),
  see: msToFrame(11500),
  dark: msToFrame(12600),
  but: msToFrame(13280),
  superpower: msToFrame(13980),
  many: msToFrame(14920),
  hunt: msToFrame(15500),
  sound: msToFrame(15980),
  they: msToFrame(16860),
  scream: msToFrame(16960),
  calls: msToFrame(17300),
  high: msToFrame(18020),
  cant: msToFrame(19040),
  hear: msToFrame(19480),
  echoes: msToFrame(20360),
  bounce: msToFrame(20860),
  back: msToFrame(21280),
  map3d: msToFrame(22160),
  world: msToFrame(23200),
  they2: msToFrame(23880),
  catch: msToFrame(24140),
  moth: msToFrame(24600),
  inTotal: msToFrame(24800),
  total: msToFrame(25500),
  darkness: msToFrame(25820),
  follow: msToFrame(26960),
  miss: msToFrame(28080),
  six: msToFrame(28780),
  andR: msToFrame(29180),
  remember: msToFrame(29740),
};

export const TOTAL = 916;

/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  eyes: A.every - 3,
  split: A.see - 2,
  superpower: A.but - 3,
  scream: A.they - 3,
  echo: A.echoes - 3,
  outro: A.follow - 3,
  /** Bat takes off and flies back to the frame-0 pose in front of the moon. */
  flyHome: A.andR - 4,
};

/** The moth is caught here; the "last fact" tag bursts. */
export const CATCH = A.inTotal + 1;

/** Follow button: ~70 % of the video (641 / 916). */
export const FOLLOW = { in: A.back, pulse: A.back + 12, tap: A.back + 40, out: A.back + 60, gone: A.back + 70 };

/** From here every layer is exactly in its frame-0 state. */
export const LOOP_LOCK = TOTAL - 8;

export const PUNCHES = [
  A.bats, A.bat, A.five, A.insane, A.eyes, A.superpower, A.sound, A.scream,
  A.cant, A.bounce, A.map3d, A.moth, A.darkness, A.six,
];
export const IMPACTS: [number, number][] = [
  [A.bat + 6, 12], [A.five, 8], [A.insane, 8], [A.superpower, 9], [A.scream, 10], [CATCH, 12], [A.darkness, 8],
];
