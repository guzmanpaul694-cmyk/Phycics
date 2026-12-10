/** Narration cues (whisper word starts) in frames. Total 27.09 s = 813 frames. */
export const A = {
  mentos: 3, soda: 21, isnt: 30, chemical: 44, reaction: 62, science: 87, lie: 105, number: 113,
  four: 128, wait: 147, it: 168,
  soda2: 183, packed: 202, gas: 233, waiting: 251, excuse: 275, escape: 292,
  and2: 312, mentos2: 323, looks: 339, smooth: 353, but: 369, up: 377, close: 383, covered: 404,
  thousands: 424, tiny: 448, pits: 457,
  every: 474, pit: 485, becomes: 492, bubble: 511, factory: 523, millions: 546, bubbles: 567,
  form: 590, once: 594,
  boom: 609, nothing: 648, new: 663, created: 674, the: 696, gas2: 703, escapes: 732, all: 738,
  same: 755, time: 764, so: 780, remember: 785,
};
export const TOTAL = 813;

/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  gas: A.soda2 - 3,
  candy: A.and2 - 3,
  /** zoom punch from the smooth candy into its pitted surface */
  surface: A.close - 2,
  factory: A.every - 3,
  boom: A.boom - 3,
  loop: A.so - 3,
};
/** The Mentos hits the soda and the geyser erupts. */
export const ERUPT = A.boom + 2;
/** From here the camera is exactly on the frame-0 shot. */
export const LOOP_LOCK = TOTAL - 6;

export const PUNCHES = [
  A.chemical, A.lie, A.wait, A.packed, A.escape, A.smooth, A.close, A.tiny, A.pits,
  A.bubble, A.factory, A.millions, A.once, A.nothing, A.escapes,
];
export const IMPACTS: [number, number][] = [
  [A.lie, 8], [A.escape, 6], [A.close, 10], [A.pits, 6], [A.factory, 6], [ERUPT, 22], [ERUPT + 8, 12],
];
