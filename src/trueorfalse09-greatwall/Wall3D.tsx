import React, { useMemo } from "react";
import * as THREE from "three";
import { noise3, smoothstep } from "../trueorfalse08-brain/noise";

/*
 * The Great Wall on its mountains, built in code.
 * Defining features: crenellated parapets (merlons on the outer side, a low
 * parapet inside), square watchtowers with crenellated tops and dark windows,
 * stone-brick texture, the wall winding along the ridge crests, a mist layer.
 */

// ------------------------------------------------------------------ path
const CTRL: [number, number][] = [
  [-34, 8], [-26, 3], [-19, 6.5], [-13, 1], [-7, 3.5], [-2, -1.5], [3, 1.2], [8, -3], [13, -0.5], [19, -5], [25, -2], [34, -6],
];
const curve = new THREE.CatmullRomCurve3(CTRL.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
const SAMPLES = 1400;
export const PATH = curve.getSpacedPoints(SAMPLES);
const PATH_LEN = curve.getLength();
export const pathLength = () => PATH_LEN;

const dPath = (x: number, z: number) => {
  let best = 1e9;
  for (let i = 0; i < PATH.length; i += 4) {
    const dx = PATH[i].x - x;
    const dz = PATH[i].z - z;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
};

const ridged = (x: number, z: number) => {
  let a = 0;
  let amp = 1;
  let f = 1;
  for (let o = 0; o < 4; o++) {
    a += amp * (1 - Math.abs(noise3(x * f, 3.1 + o, z * f)));
    amp *= 0.5;
    f *= 2.1;
  }
  return a;
};

/** Terrain height without the ridge (fast), and with the crest the wall sits on. */
const baseH = (x: number, z: number) => 2.4 * ridged(x * 0.06, z * 0.06) + 0.6 * noise3(x * 0.25, 7, z * 0.25) - 2.2;
export const heightAt = (x: number, z: number, d = dPath(x, z)) => baseH(x, z) * (0.75 + 0.25 * smoothstep(0, 5, d)) + 3.1 * Math.exp(-((d / 3.2) ** 2));

// ------------------------------------------------------------------ textures
const canvasTex = (size: number, draw: (c: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  return t;
};
let s0 = 99;
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);

const bricks = (ctx: CanvasRenderingContext2D, bump: boolean, windows = false) => {
  const S = 256;
  ctx.fillStyle = bump ? "#303030" : "#5E574D";
  ctx.fillRect(0, 0, S, S);
  const bh = 11;
  for (let row = 0; row < S / bh; row++) {
    const off = row % 2 ? 0 : 14;
    for (let x = -off; x < S; x += 28) {
      const v = rnd();
      ctx.fillStyle = bump ? `rgb(${170 + v * 60},${170 + v * 60},${170 + v * 60})` : `rgb(${128 + v * 34},${120 + v * 30},${104 + v * 26})`;
      ctx.fillRect(x + 2, row * bh + 2, 25, bh - 3);
      if (!bump) {
        for (let k = 0; k < 6; k++) {
          const dk = rnd() > 0.5;
          ctx.fillStyle = dk ? "rgba(60,55,48,0.14)" : "rgba(215,205,185,0.12)";
          ctx.fillRect(x + 2 + rnd() * 30, row * bh + 2 + rnd() * 10, 3 + rnd() * 6, 2 + rnd() * 3);
        }
      }
    }
  }
  if (windows) {
    for (const wx of [70, 160]) {
      ctx.fillStyle = bump ? "#000" : "#2A221C";
      ctx.beginPath();
      ctx.moveTo(wx, 200);
      ctx.lineTo(wx, 130);
      ctx.arc(wx + 15, 130, 15, Math.PI, 0);
      ctx.lineTo(wx + 30, 200);
      ctx.closePath();
      ctx.fill();
    }
  }
};

let TEX: { brick: THREE.Texture; brickBump: THREE.Texture; tower: THREE.Texture; towerBump: THREE.Texture; mist: THREE.Texture; ground: THREE.Texture } | null = null;
const textures = () => {
  if (TEX) return TEX;
  TEX = {
    brick: canvasTex(256, (c) => bricks(c, false)),
    brickBump: canvasTex(256, (c) => bricks(c, true)),
    tower: canvasTex(256, (c) => bricks(c, false, true)),
    towerBump: canvasTex(256, (c) => bricks(c, true, true)),
    mist: canvasTex(512, (c) => {
      c.clearRect(0, 0, 512, 512);
      for (let k = 0; k < 90; k++) {
        const x = rnd() * 512;
        const y = rnd() * 512;
        const r = 40 + rnd() * 110;
        for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
          const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
          g.addColorStop(0, "rgba(255,255,255,0.22)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          c.fillStyle = g;
          c.fillRect(0, 0, 512, 512);
        }
      }
    }),
    ground: canvasTex(256, (c) => {
      const img = c.createImageData(256, 256);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = 200 + (rnd() - 0.5) * 90;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }, [24, 24]),
  };
  TEX.brick.colorSpace = TEX.tower.colorSpace = THREE.SRGBColorSpace;
  return TEX;
};

// ------------------------------------------------------------------ geometry
const GREEN = new THREE.Color("#4F7A2F");
const OLIVE = new THREE.Color("#7F8A44");
const BROWN = new THREE.Color("#8C6E47");
const ROCK = new THREE.Color("#9A9284");
/** Typical terrain colour on the crest (clue 3: the wall blends into this). */
export const CREST_COLOR = new THREE.Color("#7C7A4C");

const buildTerrain = (size: number, seg: number) => {
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position.array as Float32Array;
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const z = pos[i * 3 + 2];
    const d = dPath(x, z);
    const h = heightAt(x, z, d);
    pos[i * 3 + 1] = h;
    const v = noise3(x * 0.35, 1, z * 0.35) * 0.5 + 0.5;
    c.copy(GREEN).lerp(OLIVE, v);
    c.lerp(BROWN, smoothstep(1.2, 3.6, h) * (0.25 + 0.3 * smoothstep(0.3, 0.8, noise3(x * 0.18, 3, z * 0.18) * 0.5 + 0.5)));
    c.lerp(ROCK, smoothstep(0.55, 0.9, Math.abs(noise3(x * 0.9, 5, z * 0.9))) * 0.35);
    c.lerp(CREST_COLOR, Math.exp(-((d / 1.2) ** 2)) * 0.35);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

const W = 0.62; // wall width
const H = 0.55; // walkway height above the crest
const PROFILE: [number, number][] = [
  [-W / 2, -0.9], [-W / 2, H + 0.1], [-W / 2 + 0.07, H + 0.1], [-W / 2 + 0.07, H], [W / 2 - 0.07, H], [W / 2 - 0.07, H + 0.14], [W / 2, H + 0.14], [W / 2, -0.9],
];

type Frame = { p: THREE.Vector3; t: THREE.Vector3; r: THREE.Vector3; s: number };
const frames = (from: number, to: number): Frame[] => {
  const out: Frame[] = [];
  for (let i = from; i <= to; i++) {
    const a = PATH[Math.max(0, i - 1)];
    const b = PATH[Math.min(PATH.length - 1, i + 1)];
    const t = new THREE.Vector3().subVectors(b, a).setY(0).normalize();
    const r = new THREE.Vector3(-t.z, 0, t.x);
    const p = PATH[i].clone();
    p.y = heightAt(p.x, p.z, 0);
    out.push({ p, t, r, s: (i / SAMPLES) * PATH_LEN });
  }
  return out;
};

/** The path frame at sample i (crest point, tangent, right). */
export const wallFrame = (i: number) => frames(i, i)[0];
export const WALL_H = H;
export const PATH_SAMPLES = SAMPLES;

/** Sweeps the wall profile along the path. */
const buildBody = (fr: Frame[]) => {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const P = PROFILE.length;
  const perim: number[] = [0];
  for (let k = 1; k < P; k++) perim.push(perim[k - 1] + Math.hypot(PROFILE[k][0] - PROFILE[k - 1][0], PROFILE[k][1] - PROFILE[k - 1][1]));
  fr.forEach((f) => {
    for (let k = 0; k < P; k++) {
      const [ox, oy] = PROFILE[k];
      pos.push(f.p.x + f.r.x * ox, f.p.y + oy, f.p.z + f.r.z * ox);
      uv.push(f.s / 1.2, perim[k] / 1.2);
    }
  });
  for (let i = 0; i < fr.length - 1; i++) {
    for (let k = 0; k < P - 1; k++) {
      const a = i * P + k;
      const b = (i + 1) * P + k;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const placeBox = (m: THREE.Matrix4, p: THREE.Vector3, t: THREE.Vector3, sx: number, sy: number, sz: number) => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), t);
  m.compose(p, q, new THREE.Vector3(sx, sy, sz));
};

export type WallParts = {
  body: THREE.BufferGeometry;
  merlons: THREE.Matrix4[];
  towers: THREE.Matrix4[];
  towerMerlons: THREE.Matrix4[];
  /** positions of the towers (for labels) */
  towerPos: THREE.Vector3[];
};

/** Wall along samples [from, to] of the path. */
export const buildWall = (from = 0, to = SAMPLES, towerEvery = 70): WallParts => {
  const fr = frames(from, to);
  const merlons: THREE.Matrix4[] = [];
  const towers: THREE.Matrix4[] = [];
  const towerMerlons: THREE.Matrix4[] = [];
  const towerPos: THREE.Vector3[] = [];
  let next = 0;
  fr.forEach((f, i) => {
    if (i % 3 === 0) {
      const m = new THREE.Matrix4();
      const p = f.p.clone().addScaledVector(f.r, W / 2 - 0.035);
      p.y += H + 0.14 + 0.08;
      placeBox(m, p, f.t, 0.09, 0.16, 0.07);
      merlons.push(m);
    }
    if (f.s >= next && i > 4 && i < fr.length - 5) {
      next = f.s + (towerEvery / SAMPLES) * PATH_LEN;
      const tw = new THREE.Matrix4();
      const tp = f.p.clone();
      tp.y += -0.9 + (H + 1.75 + 0.9) / 2;
      placeBox(tw, tp, f.t, 1.05, H + 1.75 + 0.9, 1.05);
      towers.push(tw);
      towerPos.push(f.p.clone().setY(f.p.y + H + 1.75));
      const top = f.p.y + H + 1.75 + 0.1;
      for (let k = 0; k < 16; k++) {
        const side = Math.floor(k / 4);
        const u = ((k % 4) + 0.5) / 4 - 0.5;
        const local = [
          [u, 0.5],
          [0.5, u],
          [-u, -0.5],
          [-0.5, -u],
        ][side];
        const p = f.p.clone().addScaledVector(f.t, local[0] * 1.0).addScaledVector(f.r, local[1] * 1.0);
        p.y = top;
        const m = new THREE.Matrix4();
        placeBox(m, p, side % 2 ? f.r : f.t, 0.14, 0.2, 0.1);
        towerMerlons.push(m);
      }
    }
  });
  return { body: buildBody(fr), merlons, towers, towerMerlons, towerPos };
};

// ------------------------------------------------------------------ materials + components
export type WallMats = {
  wall: THREE.MeshStandardMaterial;
  tower: THREE.MeshStandardMaterial;
  ground: THREE.MeshStandardMaterial;
  mist: THREE.MeshBasicMaterial;
};
export const useWallMats = () =>
  useMemo<WallMats>(() => {
    const t = textures();
    return {
      wall: new THREE.MeshStandardMaterial({ map: t.brick, bumpMap: t.brickBump, bumpScale: 2.2, roughness: 0.92 }),
      tower: new THREE.MeshStandardMaterial({ map: t.tower, bumpMap: t.towerBump, bumpScale: 2.2, roughness: 0.92 }),
      ground: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, bumpMap: t.ground, bumpScale: 1.5 }),
      mist: new THREE.MeshBasicMaterial({ map: t.mist, transparent: true, depthWrite: false, opacity: 0.8, fog: false }),
    };
  }, []);

const BOX = new THREE.BoxGeometry(1, 1, 1);
let TERRAIN: THREE.BufferGeometry | null = null;
let WALL: WallParts | null = null;
export const wallWorld = () => {
  if (!TERRAIN) TERRAIN = buildTerrain(80, 260);
  if (!WALL) WALL = buildWall();
  return { terrain: TERRAIN, wall: WALL };
};

const Instanced: React.FC<{ mats: THREE.Matrix4[]; material: THREE.Material }> = ({ mats, material }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(BOX, material, mats.length);
    mats.forEach((x, i) => m.setMatrixAt(i, x));
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, [mats, material]);
  return <primitive object={mesh} />;
};

/** The wall (body, merlons, towers). `blend` (0..1) tints it to the terrain's colour (camouflage). */
export const GreatWall: React.FC<{ parts: WallParts; mats: WallMats; blend?: number; silhouette?: THREE.Material }> = ({ parts, mats, blend = 0, silhouette }) => {
  const tint = new THREE.Color("#FFFFFF").lerp(new THREE.Color("#8E9A55"), blend);
  mats.wall.color.copy(tint);
  mats.tower.color.copy(tint);
  mats.wall.bumpScale = 2.2 * (1 - 0.8 * blend);
  mats.tower.bumpScale = 2.2 * (1 - 0.8 * blend);
  const wm = silhouette ?? mats.wall;
  const tm = silhouette ?? mats.tower;
  return (
    <group>
      <mesh geometry={parts.body} material={wm} />
      <Instanced mats={parts.merlons} material={wm} />
      <Instanced mats={parts.towers} material={tm} />
      <Instanced mats={parts.towerMerlons} material={wm} />
    </group>
  );
};

/** Terrain + wall + drifting mist. */
export const WallWorld: React.FC<{ t: number; blend?: number; mist?: number; mats: WallMats }> = ({ t, blend = 0, mist = 1, mats }) => {
  const { terrain, wall } = wallWorld();
  const ground = CREST_COLOR;
  void ground;
  mats.mist.opacity = 0.4 * mist;
  mats.mist.map!.offset.set(t * 0.0006, t * 0.0002);
  return (
    <group>
      <mesh geometry={terrain} material={mats.ground} />
      <GreatWall parts={wall} mats={mats} blend={blend} />
      {mist > 0.01 &&
        [0.6, 1.4, 2.3].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, i * 0.7]} material={mats.mist}>
            <planeGeometry args={[80, 80]} />
          </mesh>
        ))}
    </group>
  );
};
