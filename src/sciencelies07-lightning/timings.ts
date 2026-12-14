import { msToFrame } from "../hielo/theme";

/** Narration cues (whisper word starts), in frames. Total 22.28 s = 669 frames. */
export const A = {
  never: msToFrame(520),
  strikes: msToFrame(860),
  same: msToFrame(1460),
  twice: msToFrame(1940),
  science: msToFrame(3000),
  seven: msToFrame(3840),
  wait: msToFrame(4880),
  number: msToFrame(5340),
  lightning: msToFrame(6160),
  easiest: msToFrame(7300),
  path: msToFrame(7640),
  ground: msToFrame(8320),
  tallest: msToFrame(9160),
  pointiest: msToFrame(9780),
  around: msToFrame(10420),
  so: msToFrame(11200),
  spot: msToFrame(11680),
  hit: msToFrame(12180),
  once: msToFrame(12340),
  perfect: msToFrame(13520),
  target: msToFrame(13960),
  again: msToFrame(14320),
  the: msToFrame(15140),
  empire: msToFrame(15320),
  building: msToFrame(16040),
  gets: msToFrame(16340),
  twenty: msToFrame(17000),
  times: msToFrame(17420),
  year: msToFrame(18040),
  follow: msToFrame(18760),
  miss: msToFrame(19900),
  eight: msToFrame(20560),
  andR: msToFrame(21360),
  remember: msToFrame(21540),
};

export const TOTAL = 669;

/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  path: A.lightning - 3,
  again: A.so - 3,
  count: A.the - 3,
  outro: A.follow - 3,
  /** The storm wakes up again and the camera returns to the frame-0 shot. */
  home: A.eight + 4,
};

/** Strikes on the spire (frame each bolt connects). Frame 0 is the hook strike. */
export const CONNECT = A.around + 2;
export const AGAIN = [A.hit + 1, A.perfect + 1, A.again + 2];
/** Counter: ticks from 0 to 20; a bolt on every tick. */
export const COUNT_FROM = A.gets - 2;
export const COUNT_TO = A.times + 2;
export const tickFrames = (): number[] => {
  const out: number[] = [];
  for (let i = 1; i <= 20; i++) {
    const k = i / 20;
    out.push(Math.round(COUNT_FROM + (COUNT_TO - COUNT_FROM) * Math.pow(k, 0.75)));
  }
  return out;
};
export const TICKS = tickFrames();

/** The "wait for it" tag bursts when the counter lands on 20. */
export const PAYOFF = COUNT_TO;

/** Follow button: ~70 % of the video, during scene 4. */
export const FOLLOW = { in: A.empire, pulse: A.empire + 12, tap: A.empire + 38, out: A.empire + 60, gone: A.empire + 70 };

/** From here every layer is exactly in its frame-0 state. */
export const LOOP_LOCK = TOTAL - 8;

/** Every frame a bolt connects with the spire (thunder + flash). */
export const STRIKES = [CONNECT, ...AGAIN];

export const PUNCHES = [A.strikes, A.twice, A.seven, A.number, A.tallest, A.pointiest, CONNECT, ...AGAIN, A.twenty, A.year, A.eight];
export const IMPACTS: [number, number][] = [
  [A.twice + 8, 10], [A.seven, 7], [CONNECT, 10], [AGAIN[0], 9], [AGAIN[1], 9], [AGAIN[2], 10], [PAYOFF, 9],
];
