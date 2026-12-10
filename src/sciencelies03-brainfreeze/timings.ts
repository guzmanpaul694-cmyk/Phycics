/** Narration cues (whisper word starts) in frames. Total 27.56 s = 827 frames. */
export const A = {
  brain: 2, freeze: 12, your: 33, brain2: 40, isnt: 49, freezing: 58, at: 75, all: 78,
  science: 87, lie: 106, number: 122, three: 131, and: 146, there: 153, trick: 170, stop: 186, it: 196,
  when: 208, ice: 215, cream: 220, hits: 229, roof: 243, mouth: 258, blood: 277, vessels: 287,
  there2: 311, suddenly: 319, squeeze: 330, tight: 342,
  then: 354, burst: 364, wide: 377, open: 389, rushing: 403, blood2: 416, toward: 425, head: 444,
  that: 458, sudden: 466, rush: 479, sets: 492, pain: 502, nerves: 511, around: 525, brain3: 546,
  your4: 559, brain4: 567, itself: 577, cant: 595, even: 599, feel: 607, pain2: 617,
  the: 632, trick2: 638, press: 657, tongue: 668, against: 677, roof2: 692, mouth2: 708,
  warm: 723, up: 751, pain3: 761, gone: 773, so: 795, remember: 799,
};
export const TOTAL = 827;

/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  cutaway: A.when - 3,
  rush: A.then - 3,
  nerves: A.that - 3,
  trick: A.the - 3,
  loop: A.so - 3,
};
/** From here the camera is exactly on the frame-0 shot. */
export const LOOP_LOCK = TOTAL - 6;

export const PUNCHES = [
  A.freezing, A.lie, A.trick, A.roof, A.squeeze, A.burst, A.rushing, A.nerves,
  A.brain4, A.feel, A.press, A.roof2, A.warm, A.gone,
];
export const IMPACTS: [number, number][] = [
  [A.lie, 8], [A.squeeze, 6], [A.burst, 16], [A.open, 10], [A.rushing, 12], [A.head, 8],
  [A.nerves, 9], [A.roof2, 6],
];
