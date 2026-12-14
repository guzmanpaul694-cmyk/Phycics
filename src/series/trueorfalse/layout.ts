/**
 * TRUE OR FALSE? format layout (1080×1920, inside the TikTok safe zone:
 * x 60..940, y 130..1536). The tension meter sits low, the clue counter
 * top-right, the badge top-left (shared with SCIENCE LIES).
 */
export const TOF = {
  meter: { x: 500, y: 1236, width: 560 },
  clue: { right: 140, top: 156 },
  center: { x: 500, y: 1070 },
  green: "#1FCB5A",
  greenDark: "#0B7A33",
  red: "#FF2E3A",
  redDark: "#9A0A14",
  navy: "#1B1446",
};

/** Answer of an episode: which side the scale slams to at the reveal. */
export type Answer = "true" | "false";
