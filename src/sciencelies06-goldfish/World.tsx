import { Text3D } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, lerp, tween } from "../hielo/theme";
import { CuteFace, Mood } from "../series/CuteFace";
import font from "../series/fonts/inter-black.typeface.json";
import { SERIES_COLORS } from "../series/layout";
import { RoomEnv, noiseTex, shadowTex } from "../series/look";
import { hookAppear, loopT } from "../series/loop";
import { punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { BODY_L, FishPose, Goldfish, toFishLocal, useFishMats } from "./Fish3D";
import { A, FLAKE_FALL, LOOP_LOCK, PICK, PRESS1, PRESS2, PUNCHES, S, TOTAL } from "./timings";

type V3 = [number, number, number];
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
const P = (pos: V3, look: V3, fov = 34): Pose => ({ pos, look, fov });
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */
/** Tank: x -4..4, y 0..5, z -2..2; the front glass faces the camera (+z). */
const TW = 8;
const TH = 5;
const TD = 4;
const GLASS_Z = TD / 2 + 0.05;
const WATER_Y = 4.65;
const SAND_Y = 0.36;
const FLOOR_Y = -1.6;

const LEVER: V3 = [2.4, SAND_Y, 0.3];
const FEEDER: V3 = [1.98, 5.5, 0.3];
const LAMP: V3 = [-2.75, SAND_Y, -0.9];
const LAMP_BULB: V3 = [-2.75, 2.85, -0.9];
const BELL: V3 = [2.75, 5.95, -0.35];
const CLOCK: V3 = [0, 7.45, -2.55];
const SHAKER: V3 = [-0.25, 5.55, 1.0];
const OWNER: V3 = [-0.78, FLOOR_Y, 4.1];
const STRANGER: V3 = [0.75, FLOOR_Y, 4.1];

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */
const FISH_HOME: V3 = [0.3, 2.2, 1.3];
const HOME_YAW = -0.85;

/** The frame-0 shot; `t` is continuous through negatives for the loop. */
export const hookPose = (t: number): Pose => ({
  pos: [0.8 + 0.05 * Math.sin(t * 0.03), 2.86 + 0.03 * Math.sin(t * 0.05), 6.95 - 0.0012 * t],
  look: [0.3, 2.78, 1.3],
  fov: 34,
});

const basePose = (f: number): Pose => {
  if (f < S.lever) {
    let p = hookPose(f);
    // LIE stamp: small push-in; "wait till you see": pull back for the happy roll
    p = lerpPose(p, P([0.72, 2.84, 6.4], [0.3, 2.76, 1.3]), ease(f, A.three - 6, 14) * (1 - ease(f, A.six, 16)));
    p = lerpPose(p, P([0.7, 3.2, 8.6], [0.3, 2.95, 0.9]), ease(f, S.wait, 16));
    p = lerpPose(p, P([0.6, 2.95, 7.4], [0.35, 2.8, 1.1]), ease(f, A.learn - 4, 20));
    return p;
  }
  if (f < S.light) {
    const wide = P([-0.55, 3.0, 8.2], [1.0, 2.2, 0.3]);
    const press = P([-0.1, 2.85, 8.0], [1.35, 2.15, 0.3]);
    const cal = P([0.2, 3.0, 8.6], [1.0, 2.3, 0.1]);
    const press2 = P([0.0, 2.8, 7.8], [1.4, 2.15, 0.3]);
    let p = lerpPose(P([-0.9, 3.2, 9.0], [0.6, 2.3, 0.3]), wide, ease(f, S.lever, 14));
    p = lerpPose(p, press, ease(f, PRESS1 - 18, 20));
    p = lerpPose(p, cal, ease(f, A.remembered - 4, 16));
    p = lerpPose(p, press2, ease(f, PRESS2 - 12, 14));
    return p;
  }
  if (f < S.bell) {
    const a = P([0.9, 3.2, 9.0], [-1.4, 2.6, -0.4]);
    const b = P([0.4, 3.1, 8.2], [-1.7, 2.7, -0.5]);
    return lerpPose(a, b, ease(f, S.light, S.bell - S.light));
  }
  if (f < S.clock) {
    const a = P([0.3, 3.4, 8.2], [2.0, 4.3, -0.2]);
    const b = P([0.6, 3.5, 7.4], [2.2, 4.5, -0.3]);
    return lerpPose(a, b, ease(f, S.bell, S.clock - S.bell));
  }
  if (f < S.rush) {
    const a = P([0.35, 6.5, 5.2], [0.0, 6.85, -2.5]);
    const b = P([0.15, 6.75, 3.9], [0.0, 7.1, -2.5]);
    return lerpPose(a, b, ease(f, S.clock, A.times - S.clock));
  }
  if (f < S.people) {
    const a = P([-0.3, 3.1, 9.6], [-0.1, 2.75, 0.4]);
    const b = P([-0.1, 2.95, 7.6], [-0.1, 2.85, 1.1]);
    const up = P([-0.1, 3.15, 7.6], [-0.1, 3.25, 1.1]);
    let p = lerpPose(a, b, ease(f, S.rush, 26));
    p = lerpPose(p, up, ease(f, A.dinner - 6, 16));
    return p;
  }
  if (f < S.outro) {
    // Fish POV: inside the tank, looking out through the front glass at the two people.
    const a = P([0.0, 3.65, -1.0], [0.05, 2.75, 3.5], 56);
    const b = P([0.05, 3.6, -0.85], [0.1, 2.75, 3.5], 55);
    return lerpPose(a, b, ease(f, S.people, S.outro - S.people));
  }
  const out = P([0.42, 2.6, 7.8], [0.25, 2.55, 0.9]);
  const p = lerpPose(P([0.6, 2.75, 8.6], [0.25, 2.6, 0.9]), out, ease(f, S.outro, 14));
  return lerpPose(p, hookPose(f - TOTAL), ease(f, S.home, LOOP_LOCK - S.home));
};

export const poseAt = (f: number): Pose => {
  const p = f >= LOOP_LOCK ? hookPose(f - TOTAL) : basePose(f);
  return { ...p, fov: p.fov * (1 - 0.06 * punchAt(f, PUNCHES)) };
};

/** Screen position (px) of a world point for a pose: lets 2D stickers follow 3D things. */
export const project = (pt: V3, pose: Pose): [number, number] => {
  const cam = new THREE.PerspectiveCamera(pose.fov, 1080 / 1920, 0.1, 300);
  cam.position.set(...pose.pos);
  cam.lookAt(...pose.look);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3(...pt).project(cam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};

/* ------------------------------------------------------------------ */
/* Fish timeline                                                       */
/* ------------------------------------------------------------------ */
type FishState = {
  pos: V3;
  yaw: number;
  pitch: number;
  roll: number;
  swim: number;
  speed: number;
  mouth: number;
  wink: number;
  happy: number;
  /** world point the eyes look at (default: the camera) */
  look?: V3;
};

const heading = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)];
/** Nose (mouth) position of the fish in the world. */
export const mouthOf = (s: FishState): V3 => {
  const h = heading(s.yaw);
  const c = Math.cos(s.pitch);
  return [s.pos[0] + h[0] * c * (BODY_L / 2 + 0.06), s.pos[1] + Math.sin(s.pitch) * (BODY_L / 2), s.pos[2] + h[2] * c * (BODY_L / 2 + 0.06)];
};

type Key = { f: number; pos: V3; yaw: number; pitch?: number };
/** Eased motion through keyframes; swim strength follows the speed. */
const path = (f: number, keys: Key[]) => {
  const at = (x: number) => {
    if (x <= keys[0].f) return keys[0];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i];
      const b = keys[i + 1];
      if (x < b.f) {
        const k = ease(x, a.f, b.f - a.f);
        return { f: x, pos: mix3(a.pos, b.pos, k), yaw: lerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, k) };
      }
    }
    return keys[keys.length - 1];
  };
  const c = at(f);
  const n = at(f + 1);
  const v = Math.hypot(n.pos[0] - c.pos[0], n.pos[1] - c.pos[1], n.pos[2] - c.pos[2]);
  return { pos: c.pos, yaw: c.yaw, pitch: c.pitch ?? 0, v };
};

/** Frame-0 pose: nose against the glass, looking at you. */
const hookFish = (t: number): FishState => ({
  pos: [FISH_HOME[0] + 0.03 * Math.sin(t * 0.07), FISH_HOME[1] + 0.05 * Math.sin(t * 0.09), FISH_HOME[2] + 0.012 * Math.sin(t * 0.11)],
  yaw: HOME_YAW + 0.04 * Math.sin(t * 0.05),
  pitch: 0.03 * Math.sin(t * 0.08),
  roll: 0.03 * Math.sin(t * 0.06),
  swim: 0.6,
  speed: 1,
  mouth: 0,
  wink: 0,
  happy: 0,
});

const STAMP = A.seconds + 8;

const fishAt = (f: number): FishState => {
  if (f >= LOOP_LOCK) return hookFish(f - TOTAL);
  if (f < S.lever) {
    const s = hookFish(f);
    // offended "no!" head shake when LIE is stamped
    const k = f - STAMP;
    if (k >= 0 && k < 26) s.yaw += 0.2 * Math.sin(k * 0.85) * Math.exp(-k / 9);
    if (f >= A.three && f < A.three + 14) s.mouth = 0.9;
    // "wait till you see": back off, do a happy barrel roll, come back
    const back = ease(f, S.wait, 12) * (1 - ease(f, A.learn - 2, 18));
    s.pos = [s.pos[0] - 0.25 * back, s.pos[1] + 0.35 * back, s.pos[2] - 0.75 * back];
    s.roll += Math.PI * 2 * ease(f, S.wait + 10, 24);
    s.swim += 0.7 * back;
    s.speed += 0.6 * back;
    if (f >= A.learn - 2 && f < A.learn + 24) s.happy = 1;
    // leaving to the lever
    const go = ease(f, S.lever - 14, 14);
    s.yaw = lerp(s.yaw, -0.1, go);
    s.pos = mix3(s.pos, [1.4, 2.3, 1.0], go);
    return s;
  }
  if (f < S.light) {
    const keys: Key[] = [
      { f: S.lever, pos: [-0.9, 2.2, 0.25], yaw: -0.3 },
      { f: PRESS1 - 10, pos: [0.85, 2.05, 0.3], yaw: -0.05 },
      { f: PRESS1, pos: [1.2, 2.06, 0.3], yaw: 0 },
      { f: PRESS1 + 10, pos: [1.0, 2.1, 0.3], yaw: 0, pitch: 0.1 },
      { f: PRESS1 + FLAKE_FALL + 22, pos: [1.0, 2.1, 0.3], yaw: 0, pitch: 0.3 },
      { f: A.remembered + 2, pos: [1.0, 2.12, 0.3], yaw: 0 },
      { f: A.remembered + 12, pos: [0.3, 2.1, -0.5], yaw: 1.6 },
      { f: A.remembered + 20, pos: [-0.5, 2.2, 0.0], yaw: 3.1 },
      { f: A.trick + 6, pos: [0.0, 2.3, 0.9], yaw: 4.6 },
      { f: PRESS2 - 8, pos: [0.85, 2.05, 0.3], yaw: Math.PI * 2 - 0.05 },
      { f: PRESS2, pos: [1.2, 2.06, 0.3], yaw: Math.PI * 2 },
      { f: PRESS2 + 10, pos: [1.0, 2.1, 0.3], yaw: Math.PI * 2, pitch: 0.12 },
      { f: PRESS2 + FLAKE_FALL + 4, pos: [1.0, 2.1, 0.3], yaw: Math.PI * 2, pitch: 0.3 },
      { f: S.light, pos: [1.0, 2.12, 0.3], yaw: Math.PI * 2, pitch: 0.1 },
    ];
    const p = path(f, keys);
    const gob1 = f - (PRESS1 + 2 + FLAKE_FALL);
    const gob2 = f - (PRESS2 + 2 + FLAKE_FALL);
    const gob = (k: number) => (k >= -4 && k < 10 ? Math.sin(((k + 4) / 14) * Math.PI) : 0);
    const proud = f >= PRESS2 - 2 && f < S.light;
    return {
      pos: p.pos,
      yaw: p.yaw,
      pitch: p.pitch,
      roll: 0.05 * Math.sin(f * 0.1),
      swim: 0.55 + Math.min(1.3, p.v * 14),
      speed: 1 + Math.min(1, p.v * 8),
      mouth: Math.max(gob(gob1), gob(gob2)),
      wink: 0,
      happy: proud || (gob1 > 8 && gob1 < 26) ? 1 : 0,
    };
  }
  if (f < S.bell) {
    const p = path(f, [
      { f: S.light, pos: [-0.25, 2.0, 0.55], yaw: Math.PI + 0.35 },
      { f: A.colors + 4, pos: [-0.35, 2.05, 0.5], yaw: Math.PI + 0.25 },
      { f: S.bell - 2, pos: [-1.75, 2.7, -0.5], yaw: 2.85, pitch: 0.12 },
    ]);
    return { pos: p.pos, yaw: p.yaw, pitch: p.pitch, roll: 0, swim: 0.6 + Math.min(1.3, p.v * 14), speed: 1 + Math.min(1, p.v * 8), mouth: 0, wink: 0, happy: f > S.bell - 8 ? 1 : 0, look: LAMP_BULB };
  }
  if (f < S.clock) {
    const p = path(f, [
      { f: S.bell, pos: [0.85, 3.1, 0.6], yaw: -0.25 },
      { f: A.sounds + 3, pos: [0.9, 3.15, 0.55], yaw: -0.2 },
      { f: S.clock - 2, pos: [2.0, 4.05, -0.1], yaw: 0.15, pitch: 0.4 },
    ]);
    return { pos: p.pos, yaw: p.yaw, pitch: p.pitch, roll: 0, swim: 0.6 + Math.min(1.3, p.v * 14), speed: 1 + Math.min(1, p.v * 8), mouth: 0.3, wink: 0, happy: 0, look: BELL };
  }
  if (f < S.rush) {
    const wig = f >= A.times ? 1 : 0;
    return {
      pos: [0.0 + 0.05 * Math.sin(f * 0.3) * wig, 4.0 + 0.04 * Math.sin(f * 0.1), 0.6],
      yaw: -1.25 + 0.15 * Math.sin(f * 0.35) * wig,
      pitch: 0.35,
      roll: 0,
      swim: 0.8 + 0.8 * wig,
      speed: 1 + wig,
      mouth: wig ? 0.6 + 0.4 * Math.sin(f * 0.7) : 0,
      wink: 0,
      happy: 0,
      look: CLOCK,
    };
  }
  if (f < S.people) {
    const front: V3 = [-0.15, 2.45, 1.08];
    const p = path(f, [
      { f: S.rush, pos: [0.7, 2.95, -1.4], yaw: -1.9 },
      { f: A.swim + 2, pos: [0.65, 2.9, -1.3], yaw: -1.9 },
      { f: A.tank, pos: front, yaw: -1.25 },
    ]);
    const k = f - A.tank;
    const boing = k >= 0 && k < 14 ? -0.08 * Math.sin((k / 14) * Math.PI) : 0;
    const excited = f >= A.tank ? 1 : 0;
    const feed = ease(f, A.dinner, 10);
    return {
      pos: [p.pos[0] + 0.04 * Math.sin(f * 0.5) * excited, p.pos[1] + 0.06 * Math.sin(f * 0.45) * excited + 0.25 * feed, p.pos[2] + boing],
      yaw: p.yaw + 0.12 * Math.sin(f * 0.6) * excited,
      pitch: 0.38 * feed,
      roll: 0.05 * Math.sin(f * 0.4),
      swim: 0.7 + Math.min(1.4, p.v * 12) + 0.6 * excited,
      speed: 1 + Math.min(1.2, p.v * 8) + 0.8 * excited,
      mouth: excited ? 0.5 + 0.5 * Math.sin(f * 0.8) : 0,
      wink: 0,
      happy: f >= A.tank + 4 && f < A.dinner ? 1 : 0,
      look: f >= A.dinner ? [SHAKER[0], SHAKER[1], SHAKER[2]] : undefined,
    };
  }
  if (f < S.outro) {
    const p = path(f, [
      { f: S.people, pos: [0.3, 2.3, 0.9], yaw: -1.57 },
      { f: A.tell, pos: [0.2, 2.35, 1.05], yaw: -1.64 },
      { f: A.people, pos: [-0.45, 2.45, 1.55], yaw: -1.94 },
    ]);
    const love = f >= A.people ? 1 : 0;
    return {
      pos: [p.pos[0], p.pos[1] + 0.05 * Math.sin(f * 0.35) * love, p.pos[2]],
      yaw: p.yaw + 0.08 * Math.sin(f * 0.5) * love,
      pitch: 0.05,
      roll: 0.06 * Math.sin(f * 0.3) * love,
      swim: 0.6 + Math.min(1.3, p.v * 14) + 0.5 * love,
      speed: 1 + Math.min(1, p.v * 8) + 0.6 * love,
      mouth: 0,
      wink: 0,
      happy: love,
      look: [OWNER[0], 2.3, OWNER[2]],
    };
  }
  // Outro: wink at you, then swim back to the frame-0 pose.
  const stay: FishState = {
    pos: [0.12, 2.3 + 0.05 * Math.sin(f * 0.1), 0.72],
    yaw: -1.1 + 0.05 * Math.sin(f * 0.07),
    pitch: 0.02,
    roll: 0.04 * Math.sin(f * 0.08),
    swim: 0.6,
    speed: 1,
    mouth: 0,
    wink: f >= A.follow && f < A.follow + 22 ? 1 : 0,
    happy: f >= A.miss && f < A.seven ? 1 : 0,
  };
  const k = ease(f, S.home, LOOP_LOCK - S.home);
  if (k <= 0) return stay;
  const home = hookFish(f - TOTAL);
  const pos = mix3(stay.pos, home.pos, k);
  pos[1] += 0.25 * Math.sin(k * Math.PI);
  return {
    ...home,
    pos,
    yaw: lerp(stay.yaw, home.yaw, k),
    pitch: lerp(stay.pitch, home.pitch, k) - 0.12 * Math.sin(k * Math.PI),
    roll: lerp(stay.roll, home.roll, k),
    swim: lerp(1.4, home.swim, k),
    speed: lerp(1.8, home.speed, k),
  };
};

/* ------------------------------------------------------------------ */
/* Textures & materials                                                */
/* ------------------------------------------------------------------ */
const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
};

/** Tileable caustic web (Voronoi cell edges). */
const causticCanvas = (seed: number) => {
  const N = 256;
  const G = 6;
  const pts: [number, number][] = [];
  for (let i = 0; i < G * G; i++) pts.push([(i % G) + rand(i, seed), Math.floor(i / G) + rand(i, seed + 1)]);
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const px = (x / N) * G;
      const py = (y / N) * G;
      let d1 = 9;
      let d2 = 9;
      for (const [qx, qy] of pts)
        for (let ox = -1; ox <= 1; ox++)
          for (let oy = -1; oy <= 1; oy++) {
            const d = Math.hypot(px - (qx + ox * G), py - (qy + oy * G));
            if (d < d1) {
              d2 = d1;
              d1 = d;
            } else if (d < d2) d2 = d;
          }
      const e = Math.exp(-(d2 - d1) * 9);
      const v = Math.min(255, 255 * e * 1.1);
      const k = (y * N + x) * 4;
      img.data[k] = v;
      img.data[k + 1] = v;
      img.data[k + 2] = v;
      img.data[k + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const useMats = () =>
  useMemo(() => {
    const noise = noiseTex(50, 6);
    const sand = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = "#FFF1D2";
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) {
        const r = rand(i, 3);
        ctx.fillStyle = r < 0.5 ? `rgba(220,190,140,${0.5 * rand(i, 4)})` : r < 0.85 ? `rgba(255,255,255,${0.7 * rand(i, 5)})` : `rgba(190,150,110,${0.5 * rand(i, 6)})`;
        ctx.fillRect(rand(i, 1) * 512, rand(i, 2) * 512, 1 + 2 * rand(i, 7), 1 + 2 * rand(i, 8));
      }
    }, [5, 3]);
    const backdrop = canvasTex(1024, 640, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 640);
      g.addColorStop(0, "#A8F7FF");
      g.addColorStop(0.35, "#3FD4E6");
      g.addColorStop(1, "#18B2CC");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1024, 640);
      // soft distant plants
      for (let i = 0; i < 46; i++) {
        const x = rand(i, 11) * 1024;
        const h = 160 + rand(i, 12) * 300;
        ctx.strokeStyle = `rgba(40,170,150,${0.25 + 0.25 * rand(i, 13)})`;
        ctx.lineWidth = 10 + 12 * rand(i, 14);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, 640);
        ctx.quadraticCurveTo(x + (rand(i, 15) - 0.5) * 80, 640 - h * 0.5, x + (rand(i, 16) - 0.5) * 120, 640 - h);
        ctx.stroke();
      }
      // painted light shafts
      for (let i = 0; i < 6; i++) {
        const x = 80 + i * 170 + rand(i, 17) * 60;
        const gg = ctx.createLinearGradient(0, 0, 0, 640);
        gg.addColorStop(0, "rgba(255,255,255,0.45)");
        gg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 60, 0);
        ctx.lineTo(x + 160, 640);
        ctx.lineTo(x + 40, 640);
        ctx.fill();
      }
    });
    const ray = canvasTex(64, 256, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "rgba(255,255,240,1)");
      g.addColorStop(0.6, "rgba(255,255,240,0.35)");
      g.addColorStop(1, "rgba(255,255,240,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 256);
      const h = ctx.createLinearGradient(0, 0, 64, 0);
      h.addColorStop(0, "rgba(0,0,0,1)");
      h.addColorStop(0.5, "rgba(0,0,0,0)");
      h.addColorStop(1, "rgba(0,0,0,1)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = h;
      ctx.fillRect(0, 0, 64, 256);
    });
    const glow = canvasTex(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.3, "rgba(255,255,255,0.4)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    const streak = canvasTex(128, 32, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 32);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,1)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 32);
    });
    const wall = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = "#FFF3DA";
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 ? "#FFD9A8" : "#BFF0E8";
          ctx.beginPath();
          ctx.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 9, 0, Math.PI * 2);
          ctx.fill();
        }
    }, [6, 4]);
    const frontWall = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = "#D9F7EC";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "#C2EEDD";
      for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 28, 512);
    }, [5, 3]);
    const wood = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = "#E9B57A";
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 64) {
        ctx.fillStyle = "#D99E62";
        ctx.fillRect(0, y, 512, 3);
        for (let k = 0; k < 14; k++) {
          ctx.strokeStyle = `rgba(170,110,60,${0.15 + 0.2 * rand(y, k)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          const yy = y + 6 + rand(y, k + 20) * 54;
          ctx.moveTo(0, yy);
          ctx.bezierCurveTo(170, yy + 6, 340, yy - 6, 512, yy + 2);
          ctx.stroke();
        }
      }
    }, [4, 4]);
    const leaf = canvasTex(64, 256, (ctx) => {
      const g = ctx.createLinearGradient(0, 256, 0, 0);
      g.addColorStop(0, "#1E9E4A");
      g.addColorStop(0.6, "#45CC5A");
      g.addColorStop(1, "#A6F07A");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 256);
      ctx.strokeStyle = "rgba(220,255,190,0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(32, 256);
      ctx.lineTo(32, 0);
      ctx.stroke();
      for (let y = 20; y < 256; y += 22) {
        ctx.strokeStyle = "rgba(20,110,50,0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(32, y + 10);
        ctx.lineTo(4, y);
        ctx.moveTo(32, y + 10);
        ctx.lineTo(60, y);
        ctx.stroke();
      }
    });
    const clockFace = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = "#FFFDF6";
      ctx.fillRect(0, 0, 512, 512);
      ctx.translate(256, 256);
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const big = i % 5 === 0;
        ctx.strokeStyle = big ? "#1A1A2E" : "#8890A8";
        ctx.lineWidth = big ? 9 : 3;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * (big ? 200 : 212), -Math.cos(a) * (big ? 200 : 212));
        ctx.lineTo(Math.sin(a) * 232, -Math.cos(a) * 232);
        ctx.stroke();
      }
      ctx.fillStyle = "#1A1A2E";
      ctx.font = "900 64px Montserrat, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const [n, a] of [["12", 0], ["3", 90], ["9", 270]] as const) {
        const r = (a * Math.PI) / 180;
        ctx.fillText(n, Math.sin(r) * 158, -Math.cos(r) * 158);
      }
      // dinner wedge at 6
      ctx.fillStyle = "rgba(255,90,60,0.22)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 196, Math.PI / 2 - 0.42, Math.PI / 2 + 0.42);
      ctx.fill();
      ctx.fillStyle = "#FF3D2E";
      ctx.font = "900 50px Montserrat, sans-serif";
      ctx.fillText("DINNER", 0, 150);
      ctx.fillText("6", 0, 92);
    });
    const shakerLabel = canvasTex(512, 256, (ctx) => {
      ctx.fillStyle = "#FFE14A";
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#FF5A1F";
      ctx.fillRect(0, 0, 512, 34);
      ctx.fillRect(0, 222, 512, 34);
      ctx.fillStyle = "#1A3A8A";
      ctx.font = "900 58px Montserrat, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("FISH", 150, 118);
      ctx.fillText("FOOD", 150, 180);
      // little goldfish icon
      ctx.fillStyle = "#FF7A10";
      ctx.beginPath();
      ctx.ellipse(370, 128, 58, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(310, 128);
      ctx.lineTo(262, 92);
      ctx.lineTo(262, 164);
      ctx.fill();
      ctx.fillStyle = "#FFF";
      ctx.beginPath();
      ctx.arc(392, 118, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(395, 118, 6, 0, Math.PI * 2);
      ctx.fill();
    }, [1, 1]);
    const caustA = causticCanvas(3);
    const caustB = causticCanvas(9);
    const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
    const phys = (color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
      new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, ...o });
    return {
      sand: std("#FFFFFF", { map: sand, bumpMap: noise, bumpScale: 3, roughness: 0.95 }),
      caustA: new THREE.MeshBasicMaterial({ map: caustA, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: "#DFFFF8" }),
      caustB: new THREE.MeshBasicMaterial({ map: caustB, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: "#FFFFE8" }),
      backdrop: new THREE.MeshBasicMaterial({ map: backdrop, toneMapped: false }),
      ray: new THREE.MeshBasicMaterial({ map: ray, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
      glow: new THREE.MeshBasicMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      streak: new THREE.MeshBasicMaterial({ map: streak, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#D8FFFF", transparent: true, opacity: 0.05, roughness: 0.05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }),
      water: new THREE.MeshBasicMaterial({ color: "#3FD6E6", transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
      surface: new THREE.MeshPhysicalMaterial({ color: "#C8FFFF", transparent: true, opacity: 0.55, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, emissive: "#9FF5FF", emissiveIntensity: 0.3 }),
      rim: phys("#F4FFFE", { roughness: 0.25, emissive: "#9FE8E8", emissiveIntensity: 0.1 }),
      rimTeal: phys("#28C7C7", { roughness: 0.3 }),
      wall: std("#FFFFFF", { map: wall, roughness: 0.9 }),
      frontWall: std("#FFFFFF", { map: frontWall, roughness: 0.9 }),
      floor: std("#FFFFFF", { map: wood, roughness: 0.7 }),
      cabinet: phys("#FFFFFF", { roughness: 0.35 }),
      cabinetTop: std("#FFFFFF", { map: wood, roughness: 0.5 }),
      leaf: std("#FFFFFF", { map: leaf, side: THREE.DoubleSide, roughness: 0.55, emissive: "#0E5A20", emissiveIntensity: 0.25 }),
      leafDark: std("#7ED67A", { map: leaf, side: THREE.DoubleSide, roughness: 0.55, emissive: "#0A4A1A", emissiveIntensity: 0.2 }),
      rockA: std("#9BB7C9", { roughness: 0.85, bumpMap: noise, bumpScale: 2 }),
      rockB: std("#E7C9A2", { roughness: 0.85, bumpMap: noise, bumpScale: 2 }),
      bubble: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.4, roughness: 0.02, clearcoat: 1, emissive: "#BFFFFF", emissiveIntensity: 0.25, depthWrite: false }),
      shine: new THREE.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
      red: phys("#FF3346", { emissive: "#A0101E", emissiveIntensity: 0.25 }),
      white: phys("#FFFFFF"),
      metal: new THREE.MeshPhysicalMaterial({ color: "#D8DEE6", metalness: 1, roughness: 0.22 }),
      gold: new THREE.MeshPhysicalMaterial({ color: "#FFC93C", metalness: 1, roughness: 0.18, emissive: "#7A5200", emissiveIntensity: 0.25 }),
      bulbOff: phys("#FFE6EA", { transparent: true, opacity: 0.85, emissive: "#FFB0B8", emissiveIntensity: 0.2 }),
      bulbOn: new THREE.MeshBasicMaterial({ color: "#E8000F", toneMapped: false, fog: false }),
      clockFace: new THREE.MeshStandardMaterial({ map: clockFace, roughness: 0.4 }),
      dark: std("#1A1A2E", { roughness: 0.4 }),
      shakerBody: phys("#FFFFFF", { map: shakerLabel }),
      shakerCap: phys("#FF3D2E"),
      flakes: ["#FF5A3A", "#FFB21F", "#7BD84A", "#FF8A3D", "#E8452F"].map((c) => std(c, { side: THREE.DoubleSide, roughness: 0.5, emissive: c, emissiveIntensity: 0.25 })),
      skin: phys("#FFD2B0", { roughness: 0.5, clearcoat: 0.3, emissive: "#E09070", emissiveIntensity: 0.12 }),
      shirtY: phys("#FFD23F", { roughness: 0.6, clearcoat: 0.2 }),
      shirtB: phys("#3FA9FF", { roughness: 0.6, clearcoat: 0.2 }),
      pantsA: std("#2E7DCC", { roughness: 0.8 }),
      pantsB: std("#5A5A7A", { roughness: 0.8 }),
      hairBrown: phys("#7A3E1E", { roughness: 0.45 }),
      hairBlack: phys("#2A1E2E", { roughness: 0.45 }),
      cap: phys("#FF4A3A", { roughness: 0.5 }),
      shoe: phys("#FFFFFF", { roughness: 0.4 }),
      heart: phys("#FF3F7A", { emissive: "#C0104A", emissiveIntensity: 0.4 }),
      ring: new THREE.MeshBasicMaterial({ color: "#FFF6B0", transparent: true, depthWrite: false, toneMapped: false }),
      sky: new THREE.MeshBasicMaterial({ color: "#BFEFFF", toneMapped: false }),
      frame: phys("#FF8A5A"),
      art: new THREE.MeshBasicMaterial({ color: "#FFE680", toneMapped: false }),
    };
  }, []);
type Mats = ReturnType<typeof useMats>;

/* ------------------------------------------------------------------ */
/* Aquarium pieces                                                     */
/* ------------------------------------------------------------------ */
const SandBed: React.FC<{ mats: Mats; t: number }> = ({ mats, t }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(TW - 0.06, TD - 0.06, 48, 24);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const h = 0.06 * Math.sin(x * 1.7 + y * 0.6) + 0.04 * Math.sin(x * 3.1 - y * 2.3) + 0.12 * (1 - (y + TD / 2) / TD);
      p.setZ(i, h);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  // animated caustics: two webs drifting in different directions
  mats.caustA.map!.offset.set(t * 0.0021, t * 0.0013);
  mats.caustA.map!.repeat.set(3.2, 1.6);
  mats.caustB.map!.offset.set(-t * 0.0017, t * 0.0019);
  mats.caustB.map!.repeat.set(2.3, 1.15);
  return (
    <group position={[0, SAND_Y - 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={geo} material={mats.sand} />
      <mesh geometry={geo} material={mats.caustA} position={[0, 0, 0.012]} />
      <mesh geometry={geo} material={mats.caustB} position={[0, 0, 0.02]} />
    </group>
  );
};

/** Ribbon plant blades that sway (vertices bent every frame). */
const Blades: React.FC<{ at: V3; n: number; h: number; mats: Mats; t: number; seed: number; mat?: THREE.Material }> = ({ at, n, h, mats, t, seed, mat }) => {
  const geos = useMemo(() => Array.from({ length: n }, () => new THREE.PlaneGeometry(1, 1, 1, 12)), [n]);
  return (
    <group position={at}>
      {geos.map((g, i) => {
        const hh = h * (0.65 + 0.5 * rand(i, seed));
        const w = 0.13 + 0.07 * rand(i, seed + 1);
        const ox = (rand(i, seed + 2) - 0.5) * 0.7;
        const oz = (rand(i, seed + 3) - 0.5) * 0.5;
        const ph = rand(i, seed + 4) * 6.28;
        const lean = (rand(i, seed + 5) - 0.5) * 0.5;
        const pos = g.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < pos.count; k++) {
          const v = Math.round((pos.getY(k) + 0.5) * 12) / 12; // 0 bottom .. 1 top
          const side = pos.getX(k) < 0 ? -1 : 1;
          const sway = (0.28 * Math.sin(t * 0.06 + ph + v * 1.8) + 0.08 * Math.sin(t * 0.13 + ph * 2)) * v * v + lean * v;
          const width = w * (1 - 0.65 * v * v);
          pos.setXYZ(k, ox + sway + side * width * 0.5, v * hh, oz + 0.12 * Math.sin(t * 0.05 + ph + v * 2) * v);
        }
        pos.needsUpdate = true;
        g.computeVertexNormals();
        return <mesh key={i} geometry={g} material={mat ?? (i % 3 ? mats.leaf : mats.leafDark)} />;
      })}
    </group>
  );
};

/** Broad-leaf (sword) plant: leaves fanning out, swaying. */
const leafGeo = (() => {
  let g: THREE.ShapeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.22, 0.25, 0.26, 0.9, 0, 1.45);
    s.bezierCurveTo(-0.26, 0.9, -0.22, 0.25, 0, 0);
    g = new THREE.ShapeGeometry(s, 12);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 1.8 + 0.5, p.getY(i) / 1.45);
    return g;
  };
})();
const SwordPlant: React.FC<{ at: V3; mats: Mats; t: number; seed: number; scale?: number }> = ({ at, mats, t, seed, scale = 1 }) => (
  <group position={at} scale={scale}>
    {Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + seed;
      const tilt = 0.35 + 0.35 * rand(i, seed);
      const sw = 0.07 * Math.sin(t * 0.07 + i + seed);
      return (
        <group key={i} rotation={[0, a, 0]}>
          <mesh geometry={leafGeo()} material={i % 2 ? mats.leaf : mats.leafDark} rotation={[tilt + sw, 0, 0.05 * Math.sin(t * 0.05 + i)]} scale={0.8 + 0.4 * rand(i, seed + 1)} />
        </group>
      );
    })}
  </group>
);

const Rock: React.FC<{ at: V3; s: V3; mat: THREE.Material; rot?: number }> = ({ at, s, mat, rot = 0 }) => (
  <mesh position={at} scale={s} rotation={[0, rot, 0.1]} material={mat}>
    <icosahedronGeometry args={[1, 3]} />
  </mesh>
);

const PEBBLE_COLORS = ["#FF8FB0", "#7FD6FF", "#FFE066", "#FFFFFF", "#B7F27F", "#FFB27A"];
const Pebbles: React.FC = () => {
  const mesh = useMemo(() => {
    const n = 140;
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1 }),
      n,
    );
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const x = (rand(i, 31) - 0.5) * (TW - 0.4);
      const z = (rand(i, 32) - 0.5) * (TD - 0.4);
      const r = 0.05 + 0.06 * rand(i, 33);
      o.position.set(x, SAND_Y + 0.02 + 0.08 * (1 - (z + TD / 2) / TD), z);
      o.scale.set(r * 1.3, r * 0.7, r);
      o.rotation.set(0, rand(i, 34) * 6, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(PEBBLE_COLORS[i % PEBBLE_COLORS.length]));
    }
    return m;
  }, []);
  return <primitive object={mesh} />;
};

/** Rising bubbles: an air-stone column plus scattered ones. Loop-safe (period divides the clock). */
const Bubbles: React.FC<{ t: number }> = ({ t }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 14, 10),
      new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.42, roughness: 0.02, clearcoat: 1, emissive: "#CFFFFF", emissiveIntensity: 0.35, depthWrite: false }),
      70,
    );
    m.frustumCulled = false;
    return m;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < 70; i++) {
    const column = i < 34;
    const period = column ? 90 : 140 + 40 * Math.floor(rand(i, 41) * 3);
    const k = ((((t + rand(i, 42) * period) % period) + period) % period) / period; // 0..1
    const x0 = column ? -2.55 : (rand(i, 43) - 0.5) * 7;
    const z0 = column ? -1.15 : (rand(i, 44) - 0.5) * 3.4;
    const y = SAND_Y + 0.2 + k * (WATER_Y - SAND_Y - 0.25);
    const wob = column ? 0.06 : 0.12;
    const r = (column ? 0.04 + 0.05 * rand(i, 45) : 0.03 + 0.06 * rand(i, 46)) * (1 + 0.6 * k);
    o.position.set(x0 + wob * Math.sin(t * 0.25 + i * 2 + k * 9), y, z0 + wob * Math.cos(t * 0.21 + i));
    o.scale.set(r * (1 + 0.1 * Math.sin(t * 0.6 + i)), r, r);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const LightRays: React.FC<{ mats: Mats; t: number }> = ({ mats, t }) => (
  <group>
    {Array.from({ length: 9 }, (_, i) => {
      const x = -3.6 + i * 0.9 + 0.25 * Math.sin(t * 0.02 + i);
      const z = -1.6 + rand(i, 51) * 2.6;
      const w = 0.35 + 0.6 * rand(i, 52);
      const op = (0.06 + 0.07 * rand(i, 53)) * (0.7 + 0.3 * Math.sin(t * 0.09 + i * 1.7));
      return (
        <mesh key={i} position={[x + 0.6, WATER_Y - 2.3, z]} rotation={[0, 0, -0.32 + 0.05 * Math.sin(t * 0.03 + i)]}>
          <planeGeometry args={[w, 5.2]} />
          <meshBasicMaterial map={mats.ray.map} transparent opacity={op} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      );
    })}
  </group>
);

const WaterSurface: React.FC<{ mats: Mats; t: number }> = ({ mats, t }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(TW - 0.04, TD - 0.04, 32, 16), []);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setZ(i, 0.035 * Math.sin(x * 2.2 + t * 0.12) + 0.03 * Math.sin(y * 2.9 - t * 0.1 + x));
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return <mesh geometry={g} material={mats.surface} position={[0, WATER_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} />;
};

const TankFrame: React.FC<{ mats: Mats }> = ({ mats }) => {
  const rimH = 0.16;
  const bars: [V3, V3][] = [];
  for (const y of [rimH / 2, TH - rimH / 2]) {
    bars.push([[0, y, TD / 2 + 0.05], [TW + 0.2, rimH, 0.12]]);
    bars.push([[0, y, -TD / 2 - 0.05], [TW + 0.2, rimH, 0.12]]);
    bars.push([[TW / 2 + 0.05, y, 0], [0.12, rimH, TD + 0.2]]);
    bars.push([[-TW / 2 - 0.05, y, 0], [0.12, rimH, TD + 0.2]]);
  }
  return (
    <group>
      {bars.map(([p, s], i) => (
        <mesh key={i} position={p} material={i < 4 ? mats.rimTeal : mats.rim}>
          <boxGeometry args={s} />
        </mesh>
      ))}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (TW / 2 + 0.05), TH / 2, sz * (TD / 2 + 0.05)]} material={mats.glass}>
            <boxGeometry args={[0.1, TH, 0.1]} />
          </mesh>
        )),
      )}
      {/* back and side panes (front pane drawn separately) */}
      <mesh position={[TW / 2 + 0.05, TH / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.glass}>
        <planeGeometry args={[TD, TH]} />
      </mesh>
      <mesh position={[-TW / 2 - 0.05, TH / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.glass}>
        <planeGeometry args={[TD, TH]} />
      </mesh>
    </group>
  );
};

/** Front glass: faint tint, two soft reflection streaks, a nose smudge. */
const FrontGlass: React.FC<{ mats: Mats; t: number; smudge: number; smudgeAt: V3 }> = ({ mats, t, smudge, smudgeAt }) => (
  <group>
    <mesh position={[0, TH / 2, GLASS_Z]} material={mats.glass} renderOrder={5}>
      <planeGeometry args={[TW, TH]} />
    </mesh>
    <mesh position={[0, WATER_Y / 2, GLASS_Z - 0.01]} material={mats.water} renderOrder={4}>
      <planeGeometry args={[TW, WATER_Y]} />
    </mesh>
    {[
      [1.6, 3.4, 0.55, 5.5],
      [2.25, 3.0, 0.22, 4.5],
      [-2.4, 2.2, 0.35, 4.2],
    ].map(([x, y, w, l], i) => (
      <mesh key={i} position={[x + 0.08 * Math.sin(t * 0.02), y, GLASS_Z + 0.01]} rotation={[0, 0, 0.9]} material={mats.streak} renderOrder={6}>
        <planeGeometry args={[l, w]} />
      </mesh>
    ))}
    {smudge > 0 && (
      <mesh position={[smudgeAt[0], smudgeAt[1], GLASS_Z + 0.005]} scale={0.5 * smudge} renderOrder={6}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={mats.glow.map} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    )}
  </group>
);

/* ------------------------------------------------------------------ */
/* Props                                                               */
/* ------------------------------------------------------------------ */
const Lever: React.FC<{ mats: Mats; f: number }> = ({ mats, f }) => {
  const push = (at: number) => {
    const k = f - at;
    if (k < 0) return 0;
    if (k < 4) return k / 4;
    return Math.max(0, 1 - (k - 4) / 12) * (1 + 0.15 * Math.sin((k - 4) * 1.2));
  };
  const tilt = -0.45 * Math.max(push(PRESS1), push(PRESS2));
  return (
    <group position={LEVER} scale={1.5}>
      <mesh position={[0, 0.1, 0]} material={mats.white}>
        <cylinderGeometry args={[0.22, 0.28, 0.2, 28]} />
      </mesh>
      <mesh position={[0, 0.1, 0]} material={mats.red}>
        <torusGeometry args={[0.255, 0.03, 8, 28]} />
      </mesh>
      <group position={[0, 0.24, 0]} rotation={[0, 0, tilt]}>
        <mesh position={[0, 0.42, 0]} material={mats.metal}>
          <cylinderGeometry args={[0.045, 0.045, 0.84, 14]} />
        </mesh>
        <mesh position={[0, 0.9, 0]} material={mats.red}>
          <sphereGeometry args={[0.14, 24, 18]} />
        </mesh>
      </group>
    </group>
  );
};

const Shaker: React.FC<{ mats: Mats; pos: V3; rot: [number, number, number] }> = ({ mats, pos, rot }) => (
  <group position={pos} rotation={rot}>
    <mesh material={mats.shakerBody}>
      <cylinderGeometry args={[0.28, 0.28, 0.72, 32]} />
    </mesh>
    <mesh position={[0, -0.42, 0]} material={mats.shakerCap}>
      <cylinderGeometry args={[0.3, 0.3, 0.14, 32]} />
    </mesh>
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={i} position={[i === 0 ? 0 : 0.15 * Math.cos(i), -0.495, i === 0 ? 0 : 0.15 * Math.sin(i)]} material={mats.dark}>
        <cylinderGeometry args={[0.03, 0.03, 0.01, 8]} />
      </mesh>
    ))}
    <mesh position={[0, 0.39, 0]} material={mats.white}>
      <cylinderGeometry args={[0.26, 0.28, 0.06, 32]} />
    </mesh>
  </group>
);

type Flake = { from: number; x: number; z: number; y0: number; seed: number };
const flakeAt = (fl: Flake, f: number, mouth?: V3, eatAt?: number): V3 | null => {
  const k = f - fl.from;
  if (k < 0) return null;
  if (eatAt !== undefined && f >= eatAt) return null;
  const y = fl.y0 - (k < 8 ? 0.11 * k : 0.88 + 0.035 * (k - 8));
  if (y < SAND_Y + 0.05) return null;
  const p: V3 = [fl.x + 0.06 * Math.sin(k * 0.3 + fl.seed), y, fl.z + 0.05 * Math.cos(k * 0.25 + fl.seed)];
  if (mouth && eatAt !== undefined) return mix3(p, mouth, ease(f, eatAt - 6, 6));
  return p;
};

const FlakeMesh: React.FC<{ mats: Mats; p: V3; seed: number; f: number; size?: number }> = ({ mats, p, seed, f, size = 1 }) => (
  <mesh position={p} rotation={[f * 0.2 + seed, seed * 3, f * 0.15]} material={mats.flakes[seed % mats.flakes.length]} scale={size}>
    <boxGeometry args={[0.09, 0.012, 0.07]} />
  </mesh>
);

const Lamp: React.FC<{ mats: Mats; on: number; t: number }> = ({ mats, on, t }) => (
  <group>
    <group position={LAMP}>
      <mesh position={[0, 0.08, 0]} material={mats.white}>
        <cylinderGeometry args={[0.32, 0.38, 0.16, 28]} />
      </mesh>
      <mesh position={[0, 1.15, 0]} material={mats.metal}>
        <cylinderGeometry args={[0.05, 0.05, 2.1, 12]} />
      </mesh>
    </group>
    <group position={LAMP_BULB}>
      <mesh position={[0, -0.36, 0]} material={mats.metal}>
        <cylinderGeometry args={[0.18, 0.2, 0.18, 20]} />
      </mesh>
      <mesh material={on > 0.5 ? mats.bulbOn : mats.bulbOff}>
        <sphereGeometry args={[0.36, 32, 24]} />
      </mesh>
      {on > 0 && (
        <>
          <mesh scale={(3.6 + 0.3 * Math.sin(t * 0.5)) * on} position={[0, 0, 0.4]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={mats.glow.map} color="#FF2030" transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
          </mesh>
          <pointLight color="#FF3040" intensity={7 * on} distance={4.5} decay={1.5} />
        </>
      )}
    </group>
  </group>
);

const bellGeo = (() => {
  let g: THREE.LatheGeometry | null = null;
  return () => {
    if (g) return g;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const v = i / 24; // 0 top .. 1 rim
      const r = 0.06 + 0.2 * Math.sin(v * 1.35) + 0.2 * Math.pow(v, 5);
      pts.push(new THREE.Vector2(r, -v * 0.62));
    }
    g = new THREE.LatheGeometry(pts, 40);
    return g;
  };
})();

const Bell: React.FC<{ mats: Mats; f: number }> = ({ mats, f }) => {
  const k = f - (A.sounds + 1);
  const swing = k >= 0 && k < 40 ? 0.5 * Math.sin(k * 0.8) * Math.exp(-k / 14) : 0.03 * Math.sin(f * 0.05);
  return (
    <group>
      {/* bracket from the back rim */}
      <mesh position={[BELL[0], BELL[1] + 0.35, BELL[2] - 0.8]} material={mats.white}>
        <boxGeometry args={[0.08, 0.08, 1.7]} />
      </mesh>
      <mesh position={[BELL[0], (BELL[1] + 0.35 + TH) / 2, -TD / 2 - 0.05]} material={mats.white}>
        <boxGeometry args={[0.08, BELL[1] + 0.35 - TH, 0.08]} />
      </mesh>
      <group position={[BELL[0], BELL[1] + 0.35, BELL[2]]} rotation={[0, 0, swing]}>
        <mesh position={[0, -0.12, 0]} material={mats.gold}>
          <torusGeometry args={[0.07, 0.025, 8, 16]} />
        </mesh>
        <mesh position={[0, -0.2, 0]} geometry={bellGeo()} material={mats.gold} />
        <mesh position={[0, -0.2, 0]} geometry={bellGeo()} scale={[0.96, 1, 0.96]}>
          <meshStandardMaterial color="#B57A10" side={THREE.BackSide} />
        </mesh>
        <mesh position={[0.06 * Math.sin(-swing * 2), -0.84, 0]} material={mats.red}>
          <sphereGeometry args={[0.07, 14, 10]} />
        </mesh>
      </group>
      {/* sound rings */}
      {k >= 0 &&
        [0, 7, 14].map((d) => {
          const a = k - d;
          if (a < 0 || a > 18) return null;
          return (
            <mesh key={d} position={[BELL[0], BELL[1] - 0.15, BELL[2] + 0.1]} scale={0.4 + a * 0.09}>
              <torusGeometry args={[1, 0.035, 6, 40]} />
              <meshBasicMaterial color="#FFF2A0" transparent opacity={1 - a / 18} depthWrite={false} toneMapped={false} />
            </mesh>
          );
        })}
    </group>
  );
};

const Clock: React.FC<{ mats: Mats; f: number }> = ({ mats, f }) => {
  // 4:10 -> 6:00 while "even feeding times" plays, then the alarm rings.
  const k = ease(f, S.clock + 2, A.times - S.clock);
  const minutes = lerp(250, 360, k); // minutes after midnight-ish
  const hourA = -((minutes / 60) % 12) / 12 * Math.PI * 2;
  const minA = -((minutes % 60) / 60) * Math.PI * 2 - (k > 0 && k < 1 ? 0 : 0);
  const ring = f >= A.times ? f - A.times : -1;
  const shake = ring >= 0 ? 0.06 * Math.sin(ring * 2.4) : 0;
  return (
    <group position={CLOCK} rotation={[0, 0, shake]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.red}>
        <cylinderGeometry args={[0.95, 0.95, 0.2, 48]} />
      </mesh>
      <mesh position={[0, 0, 0.105]} material={mats.clockFace}>
        <circleGeometry args={[0.84, 48]} />
      </mesh>
      <mesh position={[0, 0, 0.12]} rotation={[0, 0, 0]} material={mats.red}>
        <torusGeometry args={[0.86, 0.05, 10, 48]} />
      </mesh>
      <group position={[0, 0, 0.13]} rotation={[0, 0, hourA]}>
        <mesh position={[0, 0.22, 0]} material={mats.dark}>
          <boxGeometry args={[0.075, 0.46, 0.02]} />
        </mesh>
      </group>
      <group position={[0, 0, 0.15]} rotation={[0, 0, minA]}>
        <mesh position={[0, 0.32, 0]} material={mats.dark}>
          <boxGeometry args={[0.05, 0.66, 0.02]} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.17]} material={mats.red}>
        <sphereGeometry args={[0.06, 12, 10]} />
      </mesh>
      {/* alarm bells on top */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.55, 0.9, 0]} rotation={[0, 0, s * -0.5 + (ring >= 0 ? 0.12 * Math.sin(ring * 3 + s) : 0)]}>
          <mesh material={mats.gold} scale={[1, 0.8, 1]}>
            <sphereGeometry args={[0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.62, -0.95, 0]} rotation={[0, 0, s * 0.4]} material={mats.dark}>
          <cylinderGeometry args={[0.04, 0.06, 0.25, 8]} />
        </mesh>
      ))}
      {ring >= 0 &&
        [0, 6, 12].map((d) => {
          const a = ring - d;
          if (a < 0 || a > 16) return null;
          return (
            <mesh key={d} position={[0, 0.2, 0.05]} scale={1.1 + a * 0.08}>
              <torusGeometry args={[1, 0.03, 6, 48]} />
              <meshBasicMaterial color="#FFF2A0" transparent opacity={1 - a / 16} depthWrite={false} toneMapped={false} />
            </mesh>
          );
        })}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */
const Person: React.FC<{
  at: V3;
  yaw: number;
  f: number;
  mats: Mats;
  shirt: THREE.Material;
  pants: THREE.Material;
  girl: boolean;
  mood: Mood;
  wave: number;
  seed: number;
}> = ({ at, yaw, f, mats, shirt, pants, girl, mood, wave, seed }) => {
  const bob = 0.03 * Math.sin(f * 0.12 + seed);
  const waveA = wave > 0 ? 2.5 + 0.35 * Math.sin(f * 0.6) : 0.25;
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {/* legs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.2, 0.85, 0]} material={pants}>
            <capsuleGeometry args={[0.17, 1.1, 6, 14]} />
          </mesh>
          <mesh position={[s * 0.2, 0.12, 0.08]} scale={[1, 0.7, 1.4]} material={mats.shoe}>
            <sphereGeometry args={[0.2, 14, 10]} />
          </mesh>
        </group>
      ))}
      <group position={[0, bob, 0]}>
        {/* torso */}
        <mesh position={[0, 2.2, 0]} material={shirt}>
          <capsuleGeometry args={[0.5, 0.65, 8, 18]} />
        </mesh>
        {/* arms */}
        <group position={[-0.55, 2.65, 0]} rotation={[0, 0, -0.25]}>
          <mesh position={[0, -0.45, 0]} material={shirt}>
            <capsuleGeometry args={[0.14, 0.7, 6, 12]} />
          </mesh>
          <mesh position={[0, -0.92, 0]} material={mats.skin}>
            <sphereGeometry args={[0.15, 12, 10]} />
          </mesh>
        </group>
        <group position={[0.55, 2.65, 0]} rotation={[0, 0, waveA * (wave > 0 ? wave : 1)]}>
          <mesh position={[0, -0.45, 0]} material={shirt}>
            <capsuleGeometry args={[0.14, 0.7, 6, 12]} />
          </mesh>
          <mesh position={[0, -0.92, 0]} material={mats.skin}>
            <sphereGeometry args={[0.15, 12, 10]} />
          </mesh>
        </group>
        {/* head */}
        <group position={[0, 3.85, 0]} rotation={[0.08 * Math.sin(f * 0.07 + seed), 0, 0.05 * Math.sin(f * 0.09 + seed)]}>
          <mesh material={mats.skin}>
            <sphereGeometry args={[0.66, 32, 24]} />
          </mesh>
          <CuteFace r={0.66} f={f} seed={seed} mood={mood} sclera />
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.64, 0, 0]} material={mats.skin} scale={[0.5, 1, 0.8]}>
              <sphereGeometry args={[0.14, 12, 10]} />
            </mesh>
          ))}
          {girl ? (
            <>
              <mesh material={mats.hairBrown} position={[0, 0.14, -0.08]} scale={[1.07, 0.95, 1.05]}>
                <sphereGeometry args={[0.66, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
              </mesh>
              <mesh material={mats.hairBrown} position={[0, 0.82, -0.2]}>
                <sphereGeometry args={[0.3, 20, 16]} />
              </mesh>
              <mesh material={mats.cap} position={[0, 0.62, -0.12]} rotation={[0.5, 0, 0]}>
                <torusGeometry args={[0.2, 0.06, 8, 18]} />
              </mesh>
            </>
          ) : (
            <>
              <mesh material={mats.hairBlack} position={[0, 0.06, -0.06]} scale={[1.05, 0.9, 1.04]}>
                <sphereGeometry args={[0.66, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
              </mesh>
              <mesh material={mats.cap} position={[0, 0.2, 0]} scale={[1.08, 0.92, 1.08]}>
                <sphereGeometry args={[0.66, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
              </mesh>
              <mesh material={mats.cap} position={[0, 0.46, 0.62]} rotation={[0.25, 0, 0]} scale={[1, 0.25, 1]}>
                <cylinderGeometry args={[0.42, 0.42, 0.12, 24, 1, false, -Math.PI / 2, Math.PI]} />
              </mesh>
            </>
          )}
        </group>
      </group>
    </group>
  );
};

const heartGeo = (() => {
  let g: THREE.ExtrudeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(0, -0.35);
    s.bezierCurveTo(-0.1, -0.22, -0.5, 0.0, -0.4, 0.25);
    s.bezierCurveTo(-0.3, 0.48, -0.05, 0.42, 0, 0.22);
    s.bezierCurveTo(0.05, 0.42, 0.3, 0.48, 0.4, 0.25);
    s.bezierCurveTo(0.5, 0.0, 0.1, -0.22, 0, -0.35);
    g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 12 });
    g.center();
    return g;
  };
})();

const Hearts: React.FC<{ mats: Mats; f: number; from: V3; start: number }> = ({ mats, f, from, start }) => (
  <group>
    {Array.from({ length: 6 }, (_, i) => {
      const k = f - (start + i * 6);
      if (k < 0 || k > 26) return null;
      const p = k / 26;
      const s = 0.35 * Math.min(1, k / 5) * (1 - Math.max(0, (p - 0.75) / 0.25));
      return (
        <mesh
          key={i}
          geometry={heartGeo()}
          material={mats.heart}
          position={[from[0] + (i % 2 ? 0.25 : -0.2) + 0.12 * Math.sin(k * 0.3 + i), from[1] + 0.3 + p * 1.4, from[2] + 0.1]}
          rotation={[0, Math.PI + 0.3 * Math.sin(k * 0.2 + i), 0.2 * Math.sin(k * 0.25)]}
          scale={s}
        />
      );
    })}
  </group>
);

/* ------------------------------------------------------------------ */
/* Room                                                                */
/* ------------------------------------------------------------------ */
const Room: React.FC<{ mats: Mats; t: number }> = ({ mats, t }) => (
  <group>
    {/* back wall + floor */}
    <mesh position={[0, 4, -2.7]} material={mats.wall}>
      <planeGeometry args={[30, 16]} />
    </mesh>
    <mesh position={[0, FLOOR_Y, 4]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor}>
      <planeGeometry args={[30, 16]} />
    </mesh>
    {/* front wall (seen from inside the tank) with a sunny window */}
    <mesh position={[0, 4, 10]} rotation={[0, Math.PI, 0]} material={mats.frontWall}>
      <planeGeometry args={[30, 16]} />
    </mesh>
    <group position={[2.3, 3.2, 9.95]} rotation={[0, Math.PI, 0]}>
      <mesh material={mats.white}>
        <boxGeometry args={[3.0, 2.6, 0.1]} />
      </mesh>
      <mesh position={[0, 0, -0.06]} material={mats.sky}>
        <planeGeometry args={[2.7, 2.3]} />
      </mesh>
      <mesh position={[0.5, 0.4, -0.07]} material={mats.glow} scale={1.6 + 0.05 * Math.sin(t * 0.05)}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
    <group position={[-2.4, 3.6, 9.95]} rotation={[0, Math.PI, 0]}>
      <mesh material={mats.frame}>
        <boxGeometry args={[1.6, 1.2, 0.08]} />
      </mesh>
      <mesh position={[0, 0, -0.05]} material={mats.art}>
        <planeGeometry args={[1.3, 0.9]} />
      </mesh>
    </group>
    {/* cabinet */}
    <mesh position={[0, (FLOOR_Y - 0.04) / 2, 0]} material={mats.cabinet}>
      <boxGeometry args={[TW + 0.6, -FLOOR_Y - 0.04, TD + 0.6]} />
    </mesh>
    <mesh position={[0, -0.02, 0]} material={mats.cabinetTop}>
      <boxGeometry args={[TW + 0.8, 0.08, TD + 0.8]} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 2.1, -0.8, TD / 2 + 0.31]} material={mats.rimTeal}>
        <boxGeometry args={[0.8, 0.12, 0.06]} />
      </mesh>
    ))}
  </group>
);

const Shadow: React.FC<{ at: V3; size: [number, number]; opacity?: number }> = ({ at, size, opacity = 1 }) => (
  <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={shadowTex()} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
  </mesh>
);

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */
const LEVER_FLAKES: Flake[] = [
  { from: PRESS1 + 2, x: 2.0, z: 0.3, y0: 5.1, seed: 1 },
  { from: PRESS2 + 2, x: 2.0, z: 0.3, y0: 5.1, seed: 3 },
];
const DINNER_FLAKES: Flake[] = Array.from({ length: 26 }, (_, i) => ({
  from: A.dinner + Math.floor(i * 1.2),
  x: SHAKER[0] + (rand(i, 61) - 0.5) * 1.3,
  z: 0.6 + (rand(i, 62) - 0.5) * 0.8,
  y0: 5.1,
  seed: i,
}));

export const World: React.FC<{ f: number }> = ({ f }) => {
  const mats = useMats();
  const fishMats = useFishMats();
  const pose = poseAt(f);
  const t = loopT(f, TOTAL, S.outro);
  const fish = fishAt(f);
  const ft = f >= LOOP_LOCK ? f - TOTAL : t;
  const appear = hookAppear(f, TOTAL, 22);
  // In the fish-POV people shot the fish is drawn smaller so the people fit (hidden by the cuts).
  const fishScale = f >= S.people && f < S.outro ? 0.45 : 1;
  const euler = new THREE.Euler(fish.roll, fish.yaw, fish.pitch, "YZX");
  const lookW = fish.look ?? pose.pos;
  const fp: FishPose = {
    t: ft,
    swim: fish.swim,
    speed: fish.speed,
    mouth: fish.mouth,
    look: toFishLocal(lookW, fish.pos, fish.yaw, fish.pitch, fish.roll, fishScale),
    wink: fish.wink,
    happy: fish.happy,
    seed: 1,
  };
  const mouth = mouthOf(fish);
  const inHook = f < S.lever || f >= S.outro;
  const smudge = inHook ? Math.min(1, Math.max(0, (mouth[2] - (GLASS_Z - 0.3)) / 0.2)) : 0;
  const lampOn = f >= A.colors && f < S.bell ? Math.min(1, (f - A.colors) / 3) * (f - A.colors < 6 ? 0.6 + 0.4 * ((f - A.colors) % 2) : 1) : 0;
  const shakeT = f - A.dinner;
  const shakerRot: [number, number, number] =
    f >= S.rush && f < S.people
      ? [0.2, 0, Math.PI * 0.62 + (shakeT >= 0 ? 0.22 * Math.sin(shakeT * 1.1) : 0)]
      : [0.1, 0, Math.PI * 0.55];
  const feederRot: [number, number, number] = [0, 0, Math.PI + 0.25];
  const leverFeederShake = [PRESS1, PRESS2].some((p) => f >= p && f < p + 8) ? 0.15 * Math.sin(f * 2) : 0;
  const fogNear = f >= S.people && f < S.outro ? 6 : 13;

  return (
    <>
      <CameraRig pose={pose} />
      <fog attach="fog" args={["#6FDDE8", fogNear, 70]} />
      <RoomEnv intensity={0.55} />
      <hemisphereLight args={["#E6FFFF", "#FFE2B0", 0.8]} />
      <directionalLight position={[2, 9, 4]} intensity={1.55 * (1 + 0.06 * Math.sin(t * 0.21))} color="#FFF7E2" />
      <directionalLight position={[-5, 3, 6]} intensity={0.55} color="#BFF6FF" />
      <directionalLight position={[3, 2, -6]} intensity={0.7} color="#FFFFFF" />

      <Room mats={mats} t={t} />
      {/* tank interior */}
      <mesh position={[0, TH / 2 + 0.3, -TD / 2 + 0.02]} material={mats.backdrop}>
        <planeGeometry args={[TW, TH + 0.6]} />
      </mesh>
      <SandBed mats={mats} t={t} />
      <Pebbles />
      <Rock at={[-1.6, SAND_Y + 0.1, -1.3]} s={[0.75, 0.5, 0.5]} mat={mats.rockA} rot={0.4} />
      <Rock at={[-1.0, SAND_Y + 0.05, -1.45]} s={[0.4, 0.3, 0.35]} mat={mats.rockB} />
      <Rock at={[1.3, SAND_Y + 0.08, -1.4]} s={[0.6, 0.45, 0.4]} mat={mats.rockB} rot={1.2} />
      <Rock at={[3.3, SAND_Y + 0.05, 1.2]} s={[0.4, 0.28, 0.35]} mat={mats.rockA} />
      <Blades at={[-3.3, SAND_Y, -1.2]} n={9} h={3.6} mats={mats} t={t} seed={1} />
      <Blades at={[-2.0, SAND_Y, -1.55]} n={7} h={2.6} mats={mats} t={t} seed={2} />
      <Blades at={[0.2, SAND_Y, -1.6]} n={8} h={3.0} mats={mats} t={t} seed={3} />
      <Blades at={[3.4, SAND_Y, -1.2]} n={9} h={4.0} mats={mats} t={t} seed={4} />
      <Blades at={[-3.5, SAND_Y, 1.2]} n={6} h={2.4} mats={mats} t={t} seed={5} />
      <Blades at={[1.4, SAND_Y, -0.9]} n={5} h={2.0} mats={mats} t={t} seed={6} />
      <SwordPlant at={[-2.3, SAND_Y, 0.4]} mats={mats} t={t} seed={1} scale={0.95} />
      <SwordPlant at={[2.6, SAND_Y, -1.3]} mats={mats} t={t} seed={2} scale={1.2} />
      <SwordPlant at={[-0.6, SAND_Y, -1.2]} mats={mats} t={t} seed={3} scale={0.8} />
      <Bubbles t={t} />
      <LightRays mats={mats} t={t} />
      <WaterSurface mats={mats} t={t} />

      <Lever mats={mats} f={f} />
      <Shadow at={[LEVER[0], SAND_Y + 0.02, LEVER[2]]} size={[1.1, 0.9]} opacity={0.6} />
      <Lamp mats={mats} on={lampOn} t={t} />
      <Bell mats={mats} f={f} />
      <Clock mats={mats} f={f} />
      {f >= S.lever && f < S.light && <Shaker mats={mats} pos={[FEEDER[0], FEEDER[1], FEEDER[2]]} rot={[feederRot[0], feederRot[1], feederRot[2] + leverFeederShake]} />}
      <Shaker mats={mats} pos={SHAKER} rot={shakerRot} />

      {/* flakes */}
      {f >= S.lever && f < S.light &&
        LEVER_FLAKES.map((fl, i) => {
          const eat = fl.from + FLAKE_FALL;
          const p = flakeAt(fl, f, mouth, eat);
          return p && <FlakeMesh key={i} mats={mats} p={p} seed={fl.seed} f={f} size={1.5} />;
        })}
      {f >= S.rush && f < S.people &&
        DINNER_FLAKES.map((fl, i) => {
          const p = flakeAt(fl, f);
          return p && <FlakeMesh key={i} mats={mats} p={p} seed={fl.seed} f={f} />;
        })}

      {/* people outside the tank (only in their scene) */}
      {f >= S.people && f < S.outro && (<>
      <Person at={OWNER} yaw={Math.PI - 0.12} f={f} mats={mats} shirt={mats.shirtY} pants={mats.pantsA} girl mood={f >= A.people ? "happy" : "smile"} wave={0} seed={3} />
      <Person
        at={STRANGER}
        yaw={Math.PI + 0.12}
        f={f}
        mats={mats}
        shirt={mats.shirtB}
        pants={mats.pantsB}
        girl={false}
        mood={f >= PICK - 2 ? "surprised" : "smile"}
        wave={f >= A.different && f < PICK + 8 ? 1 : 0}
        seed={7}
      />
      </>)}
      {f >= S.people && f < S.outro && <Hearts mats={mats} f={f} from={[mouth[0], mouth[1] + 0.2, mouth[2]]} start={A.people - 2} />}
      {f >= PICK && f < S.outro && (
        <group position={[STRANGER[0] - 0.05, 3.3 + 0.05 * Math.sin(f * 0.3), STRANGER[2] - 0.3]} rotation={[0, Math.PI, 0.15 * Math.sin(f * 0.2)]} scale={Math.min(1, (f - PICK) / 5) * 0.0011}>
          <Text3D font={font as never} size={500} height={120} bevelEnabled bevelSize={20} bevelThickness={20} material={mats.white}>
            ?
          </Text3D>
        </group>
      )}

      {/* the goldfish */}
      <group position={fish.pos} rotation={euler} scale={fishScale}>
        <Goldfish p={fp} mats={fishMats} />
      </group>
      <Shadow at={[fish.pos[0], SAND_Y + 0.03, fish.pos[2]]} size={[2.2, 1.3]} opacity={Math.max(0, 0.55 - (fish.pos[1] - SAND_Y) * 0.08)} />

      <FrontGlass mats={mats} t={t} smudge={smudge} smudgeAt={[mouth[0], mouth[1], 0]} />
      <TankFrame mats={mats} />

      <Hud pose={pose} lights={false}>
        <ImpactText3D
          lines={["NOT 3", "SECONDS"]}
          frame={appear !== undefined ? f - TOTAL : f}
          from={0}
          to={appear !== undefined ? Infinity : S.wait}
          color={SERIES_COLORS.yellow}
          side="#B84A00"
          maxWidth={700}
          appear={appear}
        />
        <ImpactText3D lines={["MONTHS"]} frame={f} from={A.months} to={S.light} color={SERIES_COLORS.orange} side="#7A2C00" maxWidth={620} />
        <ImpactText3D lines={["COLORS"]} frame={f} from={A.colors} to={S.bell} color={SERIES_COLORS.red} side="#7A0010" maxWidth={600} />
        <ImpactText3D lines={["SOUNDS"]} frame={f} from={A.sounds} to={S.clock} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={600} />
        <ImpactText3D lines={["TIME"]} frame={f} from={A.feeding} to={S.rush} color="#FF7FD8" side="#7A1458" maxWidth={420} />
        <ImpactText3D lines={["SMART", "FISH"]} frame={f} from={A.some} to={S.outro} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={560} />
      </Hud>
    </>
  );
};

export { fishAt, STAMP };
