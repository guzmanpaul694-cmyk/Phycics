import { msToFrame } from "../hielo/theme";

/**
 * Absolute frames for public/popcorn.mp3 (the spoken "[excited]" tag was
 * trimmed off the start), from the whisper.cpp timestamps in transcript.ts.
 */
export const A = {
  // 1. "Every popcorn kernel is a tiny pressure bomb. Want to see what's inside?"
  bomb: 0,
  want: msToFrame(3520),
  // 2. "A little drop of water, locked in a super tough shell."
  cut: msToFrame(4960),
  water: msToFrame(5950),
  tough: msToFrame(7500),
  // 3. "Heat it up and that water turns into steam. But it can't escape!"
  heat: msToFrame(8400),
  steam: msToFrame(10940),
  escape: msToFrame(12120),
  // 4. "The pressure builds and builds up to about nine times the air around you."
  pressure: msToFrame(12840),
  builds: msToFrame(13770),
  nine: msToFrame(16020),
  // 5. "Pop! The shell bursts and the soft starch inside puffs up into a fluffy foam..."
  pop: msToFrame(18120),
  bursts: msToFrame(19520),
  starch: msToFrame(20600),
  foam: msToFrame(22930),
  // 6. "And the kernels that never pop? Their shell had a tiny crack. The steam just snuck out."
  dud: msToFrame(25280),
  crack: msToFrame(28520),
  snuck: msToFrame(30010),
};

/** "POP!" fills the screen, so captions hide for a moment. */
export const POP_TEXT = [A.pop, A.pop + 26] as const;

/** Screen shakes: [absolute frame, strength in px]. */
export const IMPACTS: [number, number][] = [
  [A.tough + 6, 10],
  [A.nine, 12],
  [A.pop, 36],
];
