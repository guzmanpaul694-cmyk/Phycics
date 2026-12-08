import { spring } from "remotion";

/** Decaying screen shake from a list of [frame, strength] impacts. */
export const shakeAt = (
  frame: number,
  impacts: ReadonlyArray<readonly [number, number]>,
) => {
  let x = 0;
  let y = 0;
  for (const [at, strength] of impacts) {
    const t = frame - at;
    if (t < 0 || t > 22) continue;
    const d = Math.exp(-t / 5);
    x += Math.sin(t * 2.7) * strength * d;
    y += Math.cos(t * 3.1) * strength * 0.6 * d;
  }
  return { x, y };
};

/**
 * Zoom punch amount (0..1) from a list of frames: a fast kick that settles
 * back over ~10 frames. Use it to narrow the camera fov or scale a layer.
 */
export const punchAt = (frame: number, punches: ReadonlyArray<number>) => {
  let p = 0;
  for (const at of punches) {
    const t = frame - at;
    if (t < 0 || t > 18) continue;
    p = Math.max(p, t < 3 ? t / 3 : Math.exp(-(t - 3) / 4));
  }
  return p;
};

/** Spring 0 -> 1 used for pop-ins across the series. */
export const bounceIn = (frame: number, start: number, fps = 30) =>
  spring({
    frame: frame - start,
    fps,
    config: { damping: 9, stiffness: 260, mass: 0.6 },
  });
