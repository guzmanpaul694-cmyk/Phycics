/** Narration cues (whisper word starts) in frames. Total 25.55 s = 767 frames. */
export const A = {
  microwave: 8, cook: 42, inside: 71, science: 85, lie: 104, two: 127, stay: 140, trick: 163,
  microwaves: 181, only: 202, reach: 211, two2: 230, centimeters: 237, into: 260,
  they: 290, water: 307, surface: 326, shake: 337, crazy: 362, and: 380, shaking: 398, heat: 422,
  the: 439, middle: 446, warms: 476, heat2: 506, slowly: 514, creeps: 527, inward: 542,
  thats: 563, center: 590, stays: 605, ice: 616, cold: 621, trick2: 646, stir: 665, or: 685,
  rest: 701, minute: 726, andR: 742, remember: 748,
};
export const TOTAL = 767;

/** Scene starts (each gets a whoosh). */
export const S = {
  hook: 0,
  cutaway: A.microwaves - 3,
  molecules: A.they - 3,
  creep: A.the - 3,
  thermal: A.thats - 3,
  loop: A.andR - 3,
};
/** From here the camera is exactly on the frame-0 shot. */
export const LOOP_LOCK = TOTAL - 6;

export const PUNCHES = [
  A.inside, A.lie, A.trick, A.only, A.two2, A.water, A.shake, A.heat,
  A.middle, A.slowly, A.center, A.ice, A.stir, A.minute,
];
export const IMPACTS: [number, number][] = [
  [A.lie, 9], [A.shake, 10], [A.crazy, 8], [A.heat, 8], [A.cold, 12], [A.stir, 6],
];
