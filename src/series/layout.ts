/**
 * SCIENCE LIES series layout. Everything stays inside the TikTok safe zone:
 * off the top status bar, off the right-hand buttons and out of the bottom 20%.
 */
export const SAFE = { top: 130, left: 60, right: 140, bottom: 1536 };
export const SAFE_WIDTH = 1080 - SAFE.left - SAFE.right; // 880
export const SAFE_CENTER_X = SAFE.left + SAFE_WIDTH / 2; // 500

/** Series badge, top-left. */
export const BADGE = { top: 150, left: 66 };
/** Centre line of the 3D impact text. */
export const IMPACT = { centerY: 505, maxWidth: 800, maxLineHeight: 128 };
/** Word-by-word captions band (middle-upper). */
export const CAPTION = { top: 660, height: 240 };

export const SERIES_COLORS = {
  yellow: "#FFE600",
  sky: "#3FC1FF",
  orange: "#FF8A1F",
  red: "#FF2E3A",
  badgeRed: "#E3122B",
};
