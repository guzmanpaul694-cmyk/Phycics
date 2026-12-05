import { loadFont } from "@remotion/fonts";
import { Easing, interpolate, spring, staticFile } from "remotion";

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const COLORS = {
  bg: "#10213A",
  bgDeep: "#0B172A",
  panel: "#16304F",
  blue: "#2B2FCF",
  blueSoft: "#5C6BFF",
  gold: "#E8C468",
  orange: "#F2A541",
  white: "#F4F7FB",
  ice: "#DCEFFF",
  iceEdge: "#9FD0FF",
  water: "#3A6FE8",
  danger: "#FF6B4A",
};

export const FONT = "Montserrat";

for (const weight of ["700", "800", "900"]) {
  loadFont({
    family: FONT,
    url: staticFile(`fonts/Montserrat-${weight}.woff2`),
    weight,
  });
}

/** Milliseconds of narration -> frame number. */
export const msToFrame = (ms: number) => Math.round((ms / 1000) * FPS);

export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** 0 -> 1 between `start` and `start + duration`, clamped. */
export const tween = (
  frame: number,
  start: number,
  duration: number,
  easing: (t: number) => number = easeOut,
) =>
  interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** Springy 0 -> 1 pop starting at `start`. */
export const pop = (frame: number, start: number, damping = 12) =>
  spring({
    frame: frame - start,
    fps: FPS,
    config: { damping, stiffness: 170, mass: 0.8 },
  });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
