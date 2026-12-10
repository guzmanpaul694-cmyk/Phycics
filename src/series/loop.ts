/**
 * Loop-ending helpers. Every episode's last frame must flow into frame 0, so
 * the "hook" animations run on a clock `t` that is continuous across the
 * loop seam: t = f for the start, and t = f - total (negative, ending at -1)
 * once the final shot begins.
 */
export const loopT = (f: number, total: number, finalShotStart: number) =>
  f >= finalShotStart ? f - total : f;

/**
 * Pop-in value for the 3D hook title in the last `frames` frames, growing to
 * the exact size it has on frame 0 (ImpactText3D's frame-0 punch is 1.08).
 * Pass the result as ImpactText3D `appear`. Undefined outside that window.
 */
export const hookAppear = (f: number, total: number, frames = 20) => {
  if (f < total - frames) return undefined;
  const k = Math.min(1, (f - (total - frames)) / (frames - 1));
  return 1.093 * (1 - (1 - k) ** 3);
};
