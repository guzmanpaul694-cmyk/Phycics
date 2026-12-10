import { RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { easeInOut, tween } from "../hielo/theme";
import { CuteFace, Mood, blinkAt } from "../series/CuteFace";
import { SERIES_COLORS } from "../series/layout";
import { RoomEnv, SoftShadow, StudioLights, noiseTex } from "../series/look";
import { hookAppear, loopT } from "../series/loop";
import { bounceIn, punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { A, LOOP_LOCK, PUNCHES, S, TOTAL } from "./timings";

type V3 = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
const P = (pos: V3, look: V3, fov = 34): Pose => ({ pos, look, fov });
const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};
const wrap = (x: number) => ((x % 1) + 1) % 1;

/**
 * Camera that keeps `target` in the lower-middle of the frame (under the
 * impact text and captions): it looks a little above the target.
 */
const aim = (target: V3, d: number, side = 0, up = 0, fov = 34): Pose => {
  const look: V3 = [target[0], target[1] + 0.085 * d, target[2]];
  return { pos: [look[0] + side, look[1] + up, look[2] + d], look, fov };
};

/* ------------------------------------------------------------------ */
/* Stages                                                              */
/* ------------------------------------------------------------------ */
const CUT = 40; // head cutaway
const NERVE = 80; // brain + nerves close-up

/* ------------------------------------------------------------------ */
/* Procedural textures                                                 */
/* ------------------------------------------------------------------ */
const texCache = new Map<string, THREE.CanvasTexture>();
const canvasTex = (key: string, size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void, repeat: [number, number] = [1, 1]) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
};

/** Waffle-cone grid. */
const waffleTex = () =>
  canvasTex(
    "waffle",
    256,
    (ctx, s) => {
      ctx.fillStyle = "#F2B866";
      ctx.fillRect(0, 0, s, s);
      for (let k = 0; k < 900; k++) {
        ctx.fillStyle = `rgba(${180 + rand(k, 1) * 60},${110 + rand(k, 2) * 40},40,0.25)`;
        ctx.fillRect(rand(k, 3) * s, rand(k, 4) * s, 3, 3);
      }
      ctx.strokeStyle = "#C57A2E";
      ctx.lineWidth = 9;
      for (let i = -s; i <= s * 2; i += 42) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + s, s);
        ctx.moveTo(i, s);
        ctx.lineTo(i + s, 0);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,230,170,0.6)";
      ctx.lineWidth = 2;
      for (let i = -s; i <= s * 2; i += 42) {
        ctx.beginPath();
        ctx.moveTo(i + 5, 0);
        ctx.lineTo(i + 5 + s, s);
        ctx.stroke();
      }
    },
    [3, 2],
  );

/** Brain folds: wiggly darker lines on pink. */
const brainTex = (key: string, base: string, line: string, repeat: [number, number]) =>
  canvasTex(
    key,
    512,
    (ctx, s) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = line;
      ctx.lineCap = "round";
      for (let k = 0; k < 46; k++) {
        ctx.lineWidth = 7 + rand(k, 9) * 5;
        let x = rand(k, 1) * s;
        let y = rand(k, 2) * s;
        let a = rand(k, 3) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let j = 0; j < 14; j++) {
          a += (rand(k, j + 10) - 0.5) * 2.2;
          x += Math.cos(a) * 16;
          y += Math.sin(a) * 16;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // soft highlights
      for (let k = 0; k < 30; k++) {
        const g = ctx.createRadialGradient(rand(k, 5) * s, rand(k, 6) * s, 0, rand(k, 5) * s, rand(k, 6) * s, 40);
        g.addColorStop(0, "rgba(255,255,255,0.18)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
      }
    },
    repeat,
  );

/** Pastel gradient backdrop with soft dots and snowflake sparkles. */
const backdropTex = (key: string, top: string, mid: string, bottom: string, dot: string) =>
  canvasTex(key, 512, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, top);
    g.addColorStop(0.5, mid);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    for (let k = 0; k < 60; k++) {
      const x = rand(k, 1) * s;
      const y = rand(k, 2) * s;
      const r = 6 + rand(k, 3) * 22;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, dot);
      rg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    for (let k = 0; k < 14; k++) {
      const x = rand(k, 7) * s;
      const y = rand(k, 8) * s;
      const r = 8 + rand(k, 9) * 10;
      for (let j = 0; j < 3; j++) {
        const a = (j * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.stroke();
      }
    }
    for (let k = 0; k < 2500; k++) {
      ctx.fillStyle = `rgba(255,255,255,${rand(k, 11) * 0.12})`;
      ctx.fillRect(rand(k, 12) * s, rand(k, 13) * s, 2, 2);
    }
  });

/** Soft horizontal stripes for the shirt. */
const stripeTex = () =>
  canvasTex(
    "stripes",
    128,
    (ctx, s) => {
      ctx.fillStyle = "#6CC4FF";
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = "#F4FBFF";
      for (let y = 0; y < s; y += 32) ctx.fillRect(0, y, s, 12);
    },
    [1, 3],
  );

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
const glossy = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    roughnessMap: noiseTex(36, 3),
    clearcoat: 0.8,
    clearcoatRoughness: 0.12,
    ...extra,
  });

const useMats = () =>
  useMemo(() => {
    const noise = noiseTex(40, 3);
    return {
      skin: glossy("#FFCFAE", { clearcoat: 0.25, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color("#FFB3A0") }),
      hair: glossy("#C27A45", { roughness: 0.4, clearcoat: 0.6 }),
      shirt: new THREE.MeshPhysicalMaterial({ map: stripeTex(), roughness: 0.65, sheen: 1, sheenColor: new THREE.Color("#FFFFFF") }),
      strawberry: glossy("#FF9EC7", { bumpMap: noise, bumpScale: 0.6 }),
      mint: glossy("#93F0CF", { bumpMap: noise, bumpScale: 0.6 }),
      vanilla: glossy("#FFF1C9", { bumpMap: noise, bumpScale: 0.6 }),
      cone: new THREE.MeshPhysicalMaterial({
        map: waffleTex(),
        bumpMap: waffleTex(),
        bumpScale: 2.2,
        roughness: 0.6,
        clearcoat: 0.25,
        side: THREE.DoubleSide,
      }),
      coneRim: glossy("#E8A04C", { roughness: 0.5 }),
      brain: glossy("#FFA3C3", {
        map: brainTex("brainA", "#FFB3CF", "#F57AA6", [2, 1]),
        bumpMap: brainTex("brainA", "#FFB3CF", "#F57AA6", [2, 1]),
        bumpScale: 3,
        roughness: 0.35,
        clearcoat: 0.9,
      }),
      fissure: glossy("#E8668F"),
      ice: new THREE.MeshPhysicalMaterial({
        color: "#CFF3FF",
        transparent: true,
        opacity: 0.62,
        roughness: 0.04,
        clearcoat: 1,
        emissive: "#9FE3FF",
        emissiveIntensity: 0.25,
      }),
      red: glossy(SERIES_COLORS.red, { emissive: SERIES_COLORS.red, emissiveIntensity: 0.3, clearcoat: 1, roughness: 0.2 }),
      white: glossy("#FFFFFF", { roughness: 0.25 }),
      cloud: glossy("#FFFFFF", { roughness: 0.3, emissive: "#FFFFFF", emissiveIntensity: 0.15 }),
      flesh: glossy("#FFC2B4", { roughness: 0.45, clearcoat: 0.5 }),
      bone: glossy("#FFF2DD", { roughness: 0.4 }),
      membrane: glossy("#FFC9E0", { roughness: 0.3 }),
      cavity: glossy("#F0648C", { roughness: 0.25, clearcoat: 1 }),
      tongue: glossy("#FF8FB2", { roughness: 0.2, clearcoat: 1, bumpMap: noise, bumpScale: 1.2 }),
      palate: glossy("#FFA9BE", { roughness: 0.25, clearcoat: 1 }),
      vessel: glossy("#FF3550", { roughness: 0.18, clearcoat: 1, emissive: "#FF2040", emissiveIntensity: 0.25 }),
      rbc: glossy("#FF2F45", { roughness: 0.2, clearcoat: 1, emissive: "#FF1030", emissiveIntensity: 0.3 }),
      frost: new THREE.MeshPhysicalMaterial({ color: "#DDF6FF", roughness: 0.05, clearcoat: 1, emissive: "#7FD8FF", emissiveIntensity: 0.45 }),
      nerve: glossy("#FFE66B", { emissive: "#FFD23A", emissiveIntensity: 0.15 }),
      dendrite: glossy("#FFD84D"),
      eyeWhite: new THREE.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
      ink: new THREE.MeshStandardMaterial({ color: "#2A1830", roughness: 0.25 }),
      mouthIn: glossy("#D8406A", { roughness: 0.3 }),
      mist: new THREE.MeshStandardMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.35, depthWrite: false, roughness: 1 }),
      sprinkle: ["#FF5FA2", "#5CC8FF", "#FFE45C", "#9C7BFF", "#5CE6A0", "#FF8A3D"].map((c) => glossy(c, { roughness: 0.2 })),
    };
  }, []);
type Mats = ReturnType<typeof useMats>;

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
const geoCache = new Map<string, THREE.BufferGeometry>();
const cachedGeo = (key: string, make: () => THREE.BufferGeometry) => {
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = make();
  geoCache.set(key, g);
  return g;
};

/** A lumpy ice-cream scoop: displaced sphere, flatter underneath. */
const scoopGeo = (seed: number) =>
  cachedGeo(`scoop${seed}`, () => {
    const g = mergeVertices(new THREE.IcosahedronGeometry(1, 4));
    const p = g.attributes.position as THREE.BufferAttribute;
    const q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).normalize();
      const n =
        0.05 * Math.sin(5 * q.x + seed) * Math.cos(4 * q.z + seed * 2) +
        0.035 * Math.sin(9 * q.y + 3 * q.x + seed * 3) +
        0.02 * Math.sin(17 * q.z + 11 * q.y);
      q.multiplyScalar(1 + n);
      if (q.y < -0.2) q.y = -0.2 + (q.y + 0.2) * 0.45;
      p.setXYZ(i, q.x, q.y, q.z);
    }
    g.computeVertexNormals();
    return g;
  });

/** Lumpy ring under a scoop (the "skirt" of melting ice cream). */
const skirtGeo = (seed: number) =>
  cachedGeo(`skirt${seed}`, () => {
    const g = new THREE.TorusGeometry(0.86, 0.17, 10, 40);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const a = Math.atan2(y, x);
      const s = 1 + 0.05 * Math.sin(a * 9 + seed) + 0.03 * Math.sin(a * 17 + seed * 2);
      p.setXYZ(i, x * s, y * s, p.getZ(i) * (1 + 0.25 * Math.sin(a * 7 + seed)));
    }
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  });

/** Closed smooth 2D shape through points. */
const smoothShape = (pts: [number, number][], n = 120) => {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => v(x, y, 0)), true, "centripetal");
  return new THREE.Shape(c.getPoints(n).map((p) => new THREE.Vector2(p.x, p.y)));
};
const ellipseShape = (cx: number, cy: number, rx: number, ry: number, bumps = 0, amp = 0) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const k = 1 + amp * Math.sin(a * bumps);
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smoothShape(pts, 160);
};
const slab = (key: string, shape: () => THREE.Shape, depth: number, bevel: number) =>
  cachedGeo(key, () =>
    new THREE.ExtrudeGeometry(shape(), {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.8,
      bevelSegments: 4,
      curveSegments: 48,
    }),
  );

/** Tube with a per-point radius; positions are rewritten in place each frame. */
const useVarTube = (curve: THREE.Curve<THREE.Vector3>, seg = 56, radial = 10) =>
  useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array((seg + 1) * (radial + 1) * 3);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const idx: number[] = [];
    for (let i = 0; i < seg; i++)
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = (i + 1) * (radial + 1) + j;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    g.setIndex(idx);
    const frames = curve.computeFrenetFrames(seg, false);
    const pts = Array.from({ length: seg + 1 }, (_, i) => curve.getPointAt(i / seg));
    const update = (rad: (u: number) => number) => {
      for (let i = 0; i <= seg; i++) {
        const p = pts[i];
        const N = frames.normals[i];
        const B = frames.binormals[i];
        const r = rad(i / seg);
        for (let j = 0; j <= radial; j++) {
          const a = (j / radial) * Math.PI * 2;
          const c = Math.cos(a);
          const s = Math.sin(a);
          const o = (i * (radial + 1) + j) * 3;
          pos[o] = p.x + r * (c * N.x + s * B.x);
          pos[o + 1] = p.y + r * (c * N.y + s * B.y);
          pos[o + 2] = p.z + r * (c * N.z + s * B.z);
        }
      }
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    };
    return { g, update, pts };
  }, [curve, seg, radial]);

/* ------------------------------------------------------------------ */
/* Ice cream                                                           */
/* ------------------------------------------------------------------ */
/** One scoop with a lumpy skirt, drips that grow and wobble, and a falling drop. */
const Scoop: React.FC<{
  t: number;
  r: number;
  mat: THREE.Material;
  seed: number;
  pos: V3;
  drips?: number;
  sprinkles?: Mats["sprinkle"];
  melt?: number;
}> = ({ t, r, mat, seed, pos, drips = 4, sprinkles, melt = 1 }) => {
  const wob = Math.sin(t * 0.21 + seed * 1.3);
  const sx = 1 + 0.035 * wob;
  const sy = 1 - 0.045 * wob;
  return (
    <group position={pos} scale={[r * sx, r * sy, r * sx]} rotation={[0, 0.05 * Math.sin(t * 0.07 + seed), 0.04 * Math.sin(t * 0.11 + seed)]}>
      <mesh geometry={scoopGeo(seed)} material={mat} />
      <mesh geometry={skirtGeo(seed)} position={[0, -0.18, 0]} material={mat} />
      {Array.from({ length: drips }, (_, k) => {
        const a = -0.9 + (k / Math.max(1, drips - 1)) * 1.8 + 0.15 * rand(seed, k); // front-facing arc
        const L = melt * (0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * 0.055 + k * 1.9 + seed)));
        const x = Math.sin(a) * 0.9;
        const z = Math.cos(a) * 0.9;
        const sway = 0.06 * Math.sin(t * 0.13 + k * 2.3);
        // a drop that forms at the tip and falls (periodic, continuous in t)
        const period = 70 + k * 9;
        const u = wrap((t + seed * 13 + k * 23) / period);
        const fall = u > 0.7 ? (u - 0.7) / 0.3 : 0;
        return (
          <group key={k} position={[x, -0.2, z]} rotation={[sway, 0, sway * 0.5]}>
            <mesh position={[0, -L / 2, 0]} material={mat}>
              <capsuleGeometry args={[0.1, L, 6, 12]} />
            </mesh>
            <mesh position={[0, -L - 0.04, 0]} scale={[1, 1.15 + 0.15 * Math.sin(t * 0.3 + k), 1]} material={mat}>
              <sphereGeometry args={[0.13 + 0.05 * (u < 0.7 ? u / 0.7 : 1 - fall), 14, 10]} />
            </mesh>
            {fall > 0 && fall < 1 && (
              <mesh position={[0, -L - 0.2 - fall * fall * 2.6, 0]} scale={[0.9, 1.3, 0.9]} material={mat}>
                <sphereGeometry args={[0.1, 12, 8]} />
              </mesh>
            )}
          </group>
        );
      })}
      {sprinkles &&
        Array.from({ length: 22 }, (_, k) => {
          const th = rand(k, seed) * Math.PI * 2;
          const ph = 0.2 + rand(k, seed + 3) * 1.0;
          const p = v(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).multiplyScalar(1.01);
          return (
            <mesh key={k} position={p} rotation={[rand(k, 5) * 3, rand(k, 6) * 3, rand(k, 7) * 3]} material={sprinkles[k % sprinkles.length]}>
              <capsuleGeometry args={[0.035, 0.11, 3, 6]} />
            </mesh>
          );
        })}
    </group>
  );
};

/** Waffle cone (apex down) with three scoops on top. Local y: apex at 0. */
const IceCream: React.FC<{ t: number; mats: Mats; scale?: number }> = ({ t, mats, scale = 1 }) => (
  <group scale={scale}>
    <mesh position={[0, 1.0, 0]} rotation={[Math.PI, 0, 0]} material={mats.cone}>
      <coneGeometry args={[0.66, 2.0, 40, 1, true]} />
    </mesh>
    <mesh position={[0, 2.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.coneRim}>
      <torusGeometry args={[0.66, 0.09, 10, 40]} />
    </mesh>
    <Scoop t={t} r={0.72} mat={mats.strawberry} seed={1} pos={[0, 2.35, 0]} drips={5} />
    <Scoop t={t} r={0.64} mat={mats.mint} seed={2} pos={[0.04, 3.08, 0.02]} drips={4} />
    <Scoop t={t} r={0.58} mat={mats.vanilla} seed={3} pos={[-0.03, 3.72, 0]} drips={3} sprinkles={mats.sprinkle} />
    <mesh position={[0.05, 4.32 + 0.03 * Math.sin(t * 0.21), 0.05]} material={mats.red}>
      <sphereGeometry args={[0.17, 16, 12]} />
    </mesh>
    <mesh position={[0.08, 4.5 + 0.03 * Math.sin(t * 0.21), 0.02]} rotation={[0, 0, -0.4 + 0.1 * Math.sin(t * 0.15)]} material={mats.coneRim}>
      <capsuleGeometry args={[0.018, 0.16, 3, 6]} />
    </mesh>
  </group>
);

/* ------------------------------------------------------------------ */
/* Cute brain                                                          */
/* ------------------------------------------------------------------ */
const CuteBrain: React.FC<{
  f: number;
  mats: Mats;
  mood: Mood;
  seed?: number;
  shrug?: number;
  arms?: boolean;
  look?: [number, number];
}> = ({ f, mats, mood, seed = 3, shrug = 0, arms = false, look = [0, 0] }) => {
  const fiss = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([v(0, 0.35, 0.9), v(0, 0.82, 0.5), v(0, 0.92, 0), v(0, 0.8, -0.55), v(0, 0.3, -0.92)]);
    return new THREE.TubeGeometry(c, 30, 0.04, 6, false);
  }, []);
  const arm = (side: -1 | 1) => {
    const up = shrug;
    return (
      <group position={[side * 1.05, -0.28 + 0.12 * up, 0.15]} rotation={[0, 0, side * (-0.9 + 1.9 * up) + 0.08 * Math.sin(f * 0.2 + side)]}>
        <mesh position={[side * 0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.brain}>
          <capsuleGeometry args={[0.09, 0.4, 4, 10]} />
        </mesh>
        <mesh position={[side * 0.55, 0, 0.02]} material={mats.brain}>
          <sphereGeometry args={[0.14, 14, 10]} />
        </mesh>
      </group>
    );
  };
  return (
    <group rotation={[0, 0, 0.12 * shrug * Math.sin(f * 0.12)]}>
      <mesh scale={[1.15, 0.88, 0.95]} material={mats.brain}>
        <sphereGeometry args={[1, 40, 28]} />
      </mesh>
      <mesh geometry={fiss} material={mats.fissure} />
      <mesh position={[0, -0.55, -0.45]} scale={[0.75, 0.42, 0.5]} material={mats.brain}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
      <mesh position={[0, -0.85, -0.25]} rotation={[0.35, 0, 0]} material={mats.fissure}>
        <capsuleGeometry args={[0.13, 0.3, 4, 10]} />
      </mesh>
      <group position={[0, -0.04 + 0.1 * shrug, 0.07]}>
        <CuteFace r={0.95} f={f} seed={seed} mood={mood} look={look} cheek="#FF6F9E" />
      </group>
      {arms && arm(-1)}
      {arms && arm(1)}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Hook stage: the cartoon person biting the giant ice cream          */
/* ------------------------------------------------------------------ */
const HEAD: V3 = [0.35, 1.1, 0];
const BRAIN_AT: V3 = [-0.68, 1.98, 0.9];
const CONE_APEX: V3 = [2.42, -1.98, 0.8];
const CONE_TILT = 0.45;
const CONE_SCALE = 0.75;

/** Capsule from a to b (arms). */
const Limb: React.FC<{ a: V3; b: V3; r: number; mat: THREE.Material }> = ({ a, b, r, mat }) => {
  const A3 = v(...a);
  const B3 = v(...b);
  const d = B3.clone().sub(A3);
  const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.clone().normalize());
  const mid = A3.clone().add(B3).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} material={mat}>
      <capsuleGeometry args={[r, d.length(), 6, 14]} />
    </mesh>
  );
};

/** Squeezed-shut ">" "<" eyes, or open eyes that blink. */
const PersonFace: React.FC<{ t: number; mats: Mats; squeeze: number }> = ({ t, mats, squeeze }) => {
  const open = blinkAt(t, 5);
  const eye = (side: -1 | 1) => {
    const x = side * 0.3;
    if (squeeze > 0.5) {
      return (
        <group position={[x, 0.12, 0.76]} rotation={[-0.15, side * 0.35, 0]}>
          {[1, -1].map((k) => (
            <mesh key={k} position={[0, k * 0.055, 0]} rotation={[0, 0, -side * k * 0.5]} material={mats.ink}>
              <capsuleGeometry args={[0.036, 0.16, 4, 8]} />
            </mesh>
          ))}
        </group>
      );
    }
    return (
      <group position={[x, 0.12, 0.72]} rotation={[-0.15, side * 0.38, 0]} scale={[1, open, 1]}>
        <mesh scale={[1, 1.2, 0.45]} material={mats.eyeWhite}>
          <sphereGeometry args={[0.13, 16, 12]} />
        </mesh>
        <mesh position={[0.02, 0, 0.05]} scale={[1, 1.25, 0.5]} material={mats.ink}>
          <sphereGeometry args={[0.075, 14, 10]} />
        </mesh>
        <mesh position={[0.045, 0.04, 0.085]}>
          <sphereGeometry args={[0.022, 8, 6]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>
      </group>
    );
  };
  return (
    <group>
      {eye(-1)}
      {eye(1)}
      {/* worried brows */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.3, 0.33 + 0.02 * Math.sin(t * 0.3), 0.72]} rotation={[-0.3, s * 0.35, s * (squeeze > 0.5 ? -0.35 : 0.2)]} material={mats.hair}>
          <capsuleGeometry args={[0.03, 0.16, 4, 8]} />
        </mesh>
      ))}
      {/* biting mouth, open wide on the scoop */}
      <mesh position={[0.18, -0.34, 0.68]} rotation={[0, 0.3, 0]} scale={[0.2, 0.14, 0.08]} material={mats.mouthIn}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      {/* cheeks: pink with a little icy blue */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.48, -0.1, 0.6]} rotation={[0, s * 0.6, 0]} scale={[1, 0.6, 0.3]}>
          <sphereGeometry args={[0.13, 12, 8]} />
          <meshBasicMaterial color={s < 0 ? "#FF8FB0" : "#9FDFFF"} transparent opacity={0.8} toneMapped={false} />
        </mesh>
      ))}
      {/* nose */}
      <mesh position={[0.02, -0.06, 0.8]} material={mats.skin}>
        <sphereGeometry args={[0.09, 12, 10]} />
      </mesh>
    </group>
  );
};

const Person: React.FC<{ t: number; mats: Mats }> = ({ t, mats }) => {
  const breathe = Math.sin(t * 0.11);
  const shiver = 0.012 * Math.sin(t * 2.3) + 0.008 * Math.sin(t * 3.7);
  // eyes squeezed shut for the hook (and the loop shot), then open and blink
  const squeeze = t < 0 || t < 62 ? 1 : 0;
  return (
    <group>
      {/* torso + shoulders, breathing */}
      <group position={[HEAD[0] - 0.05, HEAD[1] - 1.5, -0.1]} scale={[1 + 0.015 * breathe, 1 + 0.03 * breathe, 1 + 0.015 * breathe]}>
        <mesh material={mats.shirt} scale={[1.15, 1, 0.8]}>
          <capsuleGeometry args={[0.75, 0.9, 8, 24]} />
        </mesh>
        <mesh position={[0, 0.95, 0.1]} material={mats.skin}>
          <cylinderGeometry args={[0.26, 0.3, 0.4, 20]} />
        </mesh>
      </group>
      {/* other arm resting at the side */}
      <Limb a={[-0.55, -0.05 + 0.02 * breathe, 0]} b={[-0.8, -0.95, 0.25]} r={0.24} mat={mats.shirt} />
      <mesh position={[-0.82, -1.12, 0.3]} material={mats.skin}>
        <sphereGeometry args={[0.2, 14, 10]} />
      </mesh>
      {/* arm out to the cone */}
      <Limb a={[1.0, -0.05 + 0.02 * breathe, 0.1]} b={[1.6, -0.75, 0.6]} r={0.25} mat={mats.shirt} />
      <Limb a={[1.6, -0.75, 0.6]} b={[2.05, -1.15, 0.95]} r={0.18} mat={mats.skin} />
      <mesh position={[2.08, -1.12, 0.98]} material={mats.skin}>
        <sphereGeometry args={[0.24, 16, 12]} />
      </mesh>
      {/* head */}
      <group position={[HEAD[0] + shiver, HEAD[1] + 0.025 * breathe, HEAD[2]]} rotation={[0.05, 0.26, -0.06 + 0.02 * Math.sin(t * 0.09)]}>
        <mesh material={mats.skin} scale={[1, 0.98, 0.95]}>
          <sphereGeometry args={[0.85, 40, 28]} />
        </mesh>
        {/* hair cap + bangs + tuft */}
        <mesh position={[0, 0.06, -0.04]} rotation={[-0.35, 0, 0]} material={mats.hair}>
          <sphereGeometry args={[0.9, 36, 20, 0, Math.PI * 2, 0, 1.25]} />
        </mesh>
        {[-0.38, -0.05, 0.3].map((x, k) => (
          <mesh key={k} position={[x, 0.55 - Math.abs(x) * 0.15, 0.52]} rotation={[0.5, 0, 0.5 - k * 0.45]} scale={[1.25, 0.6, 0.75]} material={mats.hair}>
            <sphereGeometry args={[0.24, 20, 14]} />
          </mesh>
        ))}
        <mesh position={[0.05, 0.95, 0]} rotation={[0, 0, 0.5 + 0.15 * Math.sin(t * 0.2)]} material={mats.hair}>
          <torusGeometry args={[0.13, 0.05, 8, 16, Math.PI * 1.4]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.84, -0.02, -0.05]} scale={[0.5, 1, 0.8]} material={mats.skin}>
            <sphereGeometry args={[0.2, 14, 10]} />
          </mesh>
        ))}
        <PersonFace t={t} mats={mats} squeeze={squeeze} />
      </group>
      {/* frosty breath puffs from the mouth */}
      {Array.from({ length: 6 }, (_, i) => {
        const u = wrap((t + i * 11) / 66);
        return (
          <mesh
            key={i}
            position={[1.0 + u * 0.5 + 0.1 * Math.sin(u * 6 + i), 0.95 + u * 0.8, 1.2 + 0.2 * Math.sin(i)]}
            scale={(0.08 + u * 0.18) * Math.sin(u * Math.PI)}
            material={mats.mist}
          >
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      })}
    </group>
  );
};

/** "Cold shock" lines and ice sparkles around the head (always twinkling). */
const ColdSparkles: React.FC<{ t: number; mats: Mats }> = ({ t, mats }) => (
  <group>
    {Array.from({ length: 9 }, (_, i) => {
      const a = -0.4 + i * 0.45;
      const tw = 0.5 + 0.5 * Math.sin(t * 0.25 + i * 1.7);
      return (
        <mesh
          key={i}
          position={[HEAD[0] + Math.cos(a) * 1.25, HEAD[1] + 0.1 + Math.sin(a) * 1.15, 0.4]}
          rotation={[t * 0.04 + i, t * 0.05, i]}
          scale={0.05 + 0.05 * tw}
          material={mats.frost}
        >
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      );
    })}
  </group>
);

const HookStage: React.FC<{ f: number; t: number; mats: Mats; appear?: number }> = ({ f, t, mats, appear }) => {
  // the brain bobs and sways; its X pops in on frame 0 (and grows back for the loop)
  const bob = 0.08 * Math.sin(t * 0.09);
  const xScale = appear !== undefined ? (appear * 1.08) / 1.093 : t >= 0 ? 1.08 - 0.08 * bounceIn(t, 0) : 0;
  const showX = f < S.cutaway || appear !== undefined;
  const backdrop = useMemo(
    () => new THREE.MeshBasicMaterial({ map: backdropTex("hookBg", "#FFA9CF", "#FFF0C8", "#A8F0D4", "rgba(255,255,255,0.5)"), toneMapped: false }),
    [],
  );
  backdrop.map!.offset.set(t * 0.0006, t * 0.0009);
  return (
    <group>
      <mesh position={[0.3, 1.6, -5]} material={backdrop}>
        <planeGeometry args={[26, 12]} />
      </mesh>
      {/* soft floating bokeh bubbles for depth */}
      {Array.from({ length: 12 }, (_, i) => {
        const y = -2 + wrap((t * 0.004 + rand(i, 1))) * 7;
        return (
          <mesh key={i} position={[(rand(i, 2) - 0.5) * 7, y, -2.5 + rand(i, 3) * 1.5]} scale={0.1 + rand(i, 4) * 0.2}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color={i % 3 === 0 ? "#BFEFFF" : i % 3 === 1 ? "#FFFFFF" : "#FFD6E8"} transparent opacity={0.55} toneMapped={false} />
          </mesh>
        );
      })}
      <Person t={t} mats={mats} />
      <ColdSparkles t={t} mats={mats} />
      {/* the giant ice cream, tilted into the mouth, wobbling */}
      <group position={CONE_APEX} rotation={[0.1, -0.15, CONE_TILT + 0.015 * Math.sin(t * 0.12)]} scale={CONE_SCALE}>
        <IceCream t={t} mats={mats} />
      </group>
      {/* thought dots from the head up to the brain */}
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[-0.12 - k * 0.15, 1.72 + k * 0.07 + 0.03 * Math.sin(t * 0.15 + k), 0.75]} material={mats.cloud}>
          <sphereGeometry args={[0.05 + k * 0.03, 12, 8]} />
        </mesh>
      ))}
      {/* the brain wearing a tiny ice block, with a big red X over it */}
      <group position={[BRAIN_AT[0], BRAIN_AT[1] + bob, BRAIN_AT[2]]} rotation={[0.1, 0.25 + 0.08 * Math.sin(t * 0.07), 0.06 * Math.sin(t * 0.1)]} scale={0.44}>
        <CuteBrain f={t} mats={mats} mood="happy" seed={4} />
        <group position={[0.2, 1.05, 0.05]} rotation={[0.1, 0.4, -0.22 + 0.05 * Math.sin(t * 0.16)]}>
          <RoundedBox args={[0.9, 0.62, 0.8]} radius={0.1} smoothness={3} material={mats.ice} />
          <mesh position={[-0.22, 0.18, 0.41]} rotation={[0, 0, 0.6]}>
            <boxGeometry args={[0.3, 0.06, 0.01]} />
            <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
          </mesh>
        </group>
        {showX && (
          <group position={[0.05, 0.05, 1.35]} scale={Math.max(0.001, xScale) * 0.78} rotation={[0, 0, 0.05 * Math.sin(t * 0.2)]}>
            {[1, -1].map((s) => (
              <RoundedBox key={s} args={[2.7, 0.42, 0.26]} radius={0.12} smoothness={3} rotation={[0, 0, (s * Math.PI) / 4]} material={mats.red} />
            ))}
          </group>
        )}
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Cutaway head                                                        */
/* ------------------------------------------------------------------ */
const HEAD_PROFILE: [number, number][] = [
  [-0.2, 2.65], [0.8, 2.45], [1.45, 1.75], [1.7, 0.85], [1.62, 0.45], [2.08, -0.02], [1.7, -0.3],
  [1.78, -0.52], [1.62, -0.66], [1.76, -0.98], [1.5, -1.3], [1.32, -1.62], [0.6, -1.78], [0.35, -2.5],
  [-0.95, -2.5], [-1.25, -1.3], [-1.85, -0.25], [-1.95, 0.9], [-1.45, 2.1],
];
const HAIR: [number, number][] = [
  [1.45, 1.95], [1.25, 2.4], [0.6, 2.85], [-0.3, 2.95], [-1.25, 2.6], [-1.95, 1.8], [-2.15, 0.7],
  [-2.05, -0.15], [-1.78, 0.6], [-1.7, 1.5], [-1.2, 2.2], [-0.3, 2.52], [0.6, 2.38], [1.2, 1.95],
];
const SKULL = { cx: -0.15, cy: 1.2, rx: 1.48, ry: 1.27 };
const BRAIN2 = { cx: -0.15, cy: 1.22, rx: 1.2, ry: 1.0 };
const CAVITY: [number, number][] = [
  [1.66, -0.62], [1.2, -0.5], [0.6, -0.44], [0.05, -0.53], [-0.4, -0.82], [-0.45, -1.35], [0.1, -1.38],
  [0.9, -1.2], [1.45, -1.06], [1.68, -0.94],
];
const TONGUE: [number, number][] = [
  [1.38, -1.0], [1.0, -0.87], [0.4, -0.85], [-0.15, -0.98], [-0.3, -1.28], [0.6, -1.3], [1.3, -1.12],
];
const PALATE = new THREE.CatmullRomCurve3([v(1.66, -0.58, 0), v(1.2, -0.47, 0), v(0.6, -0.42, 0), v(0.05, -0.51, 0), v(-0.42, -0.8, 0)]);

const Z = { cap: 0, skull: 0.04, membrane: 0.11, brain: 0.18, cavity: 0.04, tongue: 0.12, palate: 0.22, vessel: 0.3, top: 0.4 };

const VESSELS = [
  [v(1.6, -0.47, Z.vessel), v(1.05, -0.36, Z.vessel), v(0.5, -0.33, Z.vessel), v(-0.05, -0.4, Z.vessel), v(-0.45, -0.62, Z.vessel)],
  [v(1.3, -0.4, Z.vessel), v(1.22, -0.15, Z.vessel), v(1.1, 0.12, Z.vessel), v(1.08, 0.5, Z.vessel), v(1.16, 0.95, Z.vessel), v(1.05, 1.5, Z.vessel)],
  [v(0.75, -0.36, Z.vessel), v(0.6, -0.12, Z.vessel), v(0.42, 0.12, Z.vessel), v(0.05, 0.2, Z.vessel), v(-0.55, 0.24, Z.vessel), v(-1.1, 0.5, Z.vessel)],
  [v(0.25, -0.38, Z.vessel), v(0.0, -0.2, Z.vessel), v(-0.4, -0.06, Z.vessel), v(-0.95, 0.12, Z.vessel), v(-1.4, 0.6, Z.vessel), v(-1.52, 1.25, Z.vessel)],
].map((pts) => new THREE.CatmullRomCurve3(pts));

/** Vessel radius multiplier over time: calm pulse, squeeze, burst, recover. */
const vesselWidth = (f: number) => {
  if (f < A.squeeze - 4) return 1;
  if (f < S.rush) return 1 - 0.68 * tween(f, A.squeeze - 4, 8) + 0.04 * Math.sin(f * 1.8) * tween(f, A.squeeze, 6);
  if (f < S.nerves) {
    const t = f - (A.burst - 2);
    if (t < 0) return 0.32;
    // springy burst wide open, overshooting
    return 1.55 + 0.9 * Math.exp(-t / 7) * Math.cos(t * 0.6) * (t < 3 ? t / 3 : 1) - 1.23 * Math.exp(-t * 0.9);
  }
  // trick scene: wide, then calming back to normal as the roof warms
  return 1.45 - 0.45 * tween(f, A.warm, 40);
};

const Vessel: React.FC<{ f: number; curve: THREE.CatmullRomCurve3; base: number; mats: Mats; k: number }> = ({ f, curve, base, mats, k }) => {
  const { g, update } = useVarTube(curve);
  const w = vesselWidth(f);
  update((u) => base * w * (1 + 0.16 * Math.sin(u * 14 - f * 0.45 + k)) * (u < 0.05 ? 0.6 + 8 * u : 1));
  const ends = [curve.getPointAt(0), curve.getPointAt(1)];
  return (
    <group>
      <mesh geometry={g} material={mats.vessel} />
      {ends.map((p, i) => (
        <mesh key={i} position={p} scale={base * w * (i ? 1 : 0.6)} material={mats.vessel}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
      ))}
    </group>
  );
};

/** Red blood cells flowing along a vessel. */
const Flow: React.FC<{ f: number; curve: THREE.CatmullRomCurve3; mats: Mats; k: number; base: number }> = ({ f, curve, mats, k, base }) => {
  const rushing = f >= A.burst - 2 && f < S.nerves;
  const squeezed = f >= A.squeeze && f < A.burst - 2;
  const n = rushing ? 14 : 5;
  // position along the curve: integrate speed piecewise so it never jumps
  const s0 = 0.004 * Math.min(f, A.squeeze);
  const s1 = 0.0008 * Math.max(0, Math.min(f, A.burst - 2) - A.squeeze);
  const s2 = 0.028 * Math.max(0, Math.min(f, S.nerves) - (A.burst - 2));
  const s3 = 0.006 * Math.max(0, f - S.trick);
  const along = s0 + s1 + s2 + s3;
  const w = vesselWidth(f);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const u = wrap(along + i / n + k * 0.13);
        const p = curve.getPointAt(u);
        const tan = curve.getTangentAt(u);
        const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), tan);
        const stretch = rushing ? 2.2 : 1;
        const r = base * Math.min(1.5, 0.9 * w) * (squeezed ? 0.6 : 1);
        return (
          <group key={i} position={[p.x, p.y, p.z + base * w * 0.6]} quaternion={q}>
            <mesh scale={[r, r * 0.5 * stretch, r]} rotation={[Math.PI / 2, 0, 0]} material={mats.rbc}>
              <torusGeometry args={[0.75, 0.42, 8, 16]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** Little nerve character: yellow body, wiggly dendrites, a face, alarm when panicking. */
const NerveGuy: React.FC<{
  f: number;
  mats: Mats;
  seed: number;
  mood: Mood;
  panic: number;
  calm?: number;
}> = ({ f, mats, seed, mood, panic, calm = 0 }) => {
  const shake = panic * 0.06 * Math.sin(f * 2.1 + seed);
  const hop = Math.abs(Math.sin(f * (0.12 + panic * 0.35) + seed)) * (0.05 + panic * 0.12);
  return (
    <group position={[shake, hop, 0]} rotation={[0, 0, 0.12 * Math.sin(f * 0.15 + seed) + shake * 2]}>
      {Array.from({ length: 6 }, (_, k) => {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        const wig = (0.18 + panic * 0.35) * Math.sin(f * (0.2 + panic * 0.5) + k * 1.3 + seed);
        return (
          <group key={k} rotation={[0, 0, a + wig]}>
            <mesh position={[0, 0.62, -0.15]} material={mats.dendrite}>
              <capsuleGeometry args={[0.07, 0.5, 4, 8]} />
            </mesh>
            <mesh position={[0, 0.92, -0.15]} material={mats.dendrite}>
              <sphereGeometry args={[0.11, 10, 8]} />
            </mesh>
          </group>
        );
      })}
      <mesh material={mats.nerve} scale={[1, 0.95, 0.9]}>
        <sphereGeometry args={[0.5, 24, 18]} />
      </mesh>
      <CuteFace r={0.5} f={f} seed={seed} mood={mood} look={[Math.sin(f * 0.3 + seed) * panic, 0.2]} cheek={calm > 0.5 ? "#FF7FA0" : "#FF9A6B"} />
      {/* siren on the head */}
      {panic > 0.05 && (
        <group position={[0, 0.5, 0]} scale={panic}>
          <mesh>
            <sphereGeometry args={[0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshBasicMaterial color={Math.sin(f * 0.9 + seed) > 0 ? "#FF2E3A" : "#FF9AA0"} toneMapped={false} />
          </mesh>
        </group>
      )}
      {/* red alarm sparks bursting out */}
      {panic > 0.05 &&
        Array.from({ length: 6 }, (_, k) => {
          const u = wrap(f / 16 + k / 6 + seed * 0.37);
          const a = (k / 6) * Math.PI * 2 + seed;
          const d = 0.55 + u * 0.9;
          return (
            <mesh key={k} position={[Math.cos(a) * d, Math.sin(a) * d + 0.2, 0.2]} rotation={[0, 0, a]} scale={[0.07 * (1 - u) * panic, 0.2 * (1 - u) * panic, 0.07]}>
              <octahedronGeometry args={[1, 0]} />
              <meshBasicMaterial color={k % 2 ? "#FF2E3A" : "#FF8A1F"} toneMapped={false} />
            </mesh>
          );
        })}
      {/* happy little hearts once calm */}
      {calm > 0.05 &&
        [0, 1].map((k) => {
          const u = wrap(f / 40 + k * 0.5 + seed * 0.21);
          return (
            <mesh key={k} position={[(k ? 0.45 : -0.45) + 0.1 * Math.sin(u * 8), 0.5 + u * 0.9, 0.3]} scale={0.12 * calm * Math.sin(u * Math.PI)}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshBasicMaterial color="#FF6FA5" toneMapped={false} />
            </mesh>
          );
        })}
    </group>
  );
};

const CUT_NERVES: [number, number, number][] = [
  // x, y, size (head-local), on the membrane around the brain
  [1.25, 0.35, 0.17],
  [0.55, 0.12, 0.15],
  [-0.45, 0.13, 0.15],
  [-1.25, 0.55, 0.16],
  [1.3, 1.45, 0.14],
];

/** Panic level of the nerves (0..1) and calm (0..1) over the episode. */
const nervePanic = (f: number) => {
  if (f < A.head - 10) return 0;
  if (f < S.trick) return tween(f, A.head - 10, 8);
  return 1 - tween(f, A.warm + 8, 20);
};
const nerveCalm = (f: number) => (f >= S.trick ? tween(f, A.warm + 14, 16) : 0);
const nerveMood = (f: number, i: number): Mood => {
  const p = nervePanic(f);
  if (nerveCalm(f) > 0.5) return (i + Math.floor(f / 20)) % 4 === 0 ? "wink" : "happy";
  if (p > 0.3) return (i + Math.floor(f / 6)) % 3 === 0 ? "surprised" : "wow";
  return "smile";
};

/** Frost crystals along the roof of the mouth; spread, then melt away. */
const Frost: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const spread = tween(f, A.roof - 6, 40);
  const melt = f >= S.trick ? tween(f, A.warm, 34) : 0;
  if (spread <= 0) return null;
  return (
    <group>
      {Array.from({ length: 26 }, (_, i) => {
        const u = i / 25;
        const reach = 1 - u; // grows from the front (u=0 at lips) to the back
        const show = Math.min(1, Math.max(0, (spread * 1.3 - u) * 4)) * (1 - melt);
        if (show <= 0.01) return null;
        const p = PALATE.getPointAt(Math.min(0.98, u * 0.95 + 0.02));
        const tw = 0.85 + 0.15 * Math.sin(f * 0.3 + i);
        return (
          <mesh
            key={i}
            position={[p.x + (rand(i, 1) - 0.5) * 0.06, p.y - 0.05 - rand(i, 2) * 0.1, Z.top + rand(i, 3) * 0.05]}
            rotation={[rand(i, 4) * 3 + f * 0.02, rand(i, 5) * 3, rand(i, 6) * 3]}
            scale={[show * tw * (0.035 + 0.03 * rand(i, 7)) * (0.7 + 0.3 * reach), show * tw * (0.06 + 0.05 * rand(i, 8)), show * 0.035]}
            material={mats.frost}
          >
            <octahedronGeometry args={[1, 0]} />
          </mesh>
        );
      })}
      {/* melt drops after the trick */}
      {melt > 0.05 &&
        Array.from({ length: 6 }, (_, i) => {
          const u = wrap((f - A.warm) / 28 + i / 6);
          const p = PALATE.getPointAt(0.1 + i * 0.13);
          return (
            <mesh key={`d${i}`} position={[p.x, p.y - 0.08 - u * 0.3, Z.top]} scale={[0.035, 0.05, 0.035].map((s) => s * (1 - u) * Math.min(1, melt * 2)) as V3}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshPhysicalMaterial color="#BDEBFF" roughness={0.05} clearcoat={1} />
            </mesh>
          );
        })}
    </group>
  );
};

/** Warm orange glow spreading along the roof of the mouth (tongue trick). */
const WarmGlow: React.FC<{ f: number }> = ({ f }) => {
  if (f < S.trick) return null;
  const g = tween(f, A.roof2 - 4, 40);
  if (g <= 0) return null;
  return (
    <group>
      {Array.from({ length: 9 }, (_, i) => {
        const u = 0.08 + i * 0.1;
        const p = PALATE.getPointAt(u);
        const reach = Math.min(1, Math.max(0, g * 1.6 - Math.abs(u - 0.45) * 1.2));
        const pulse = 0.85 + 0.15 * Math.sin(f * 0.25 + i);
        return (
          <mesh key={i} position={[p.x, p.y - 0.02, Z.top - 0.05]} scale={[0.3 * reach * pulse, 0.22 * reach * pulse, 0.05]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshBasicMaterial color={i % 2 ? "#FFB23D" : "#FF8A1F"} transparent opacity={0.42} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
      {Array.from({ length: 8 }, (_, i) => {
        const u = wrap(f / 30 + i / 8);
        const p = PALATE.getPointAt(0.15 + (i / 8) * 0.7);
        return (
          <mesh key={`h${i}`} position={[p.x + 0.05 * Math.sin(u * 7 + i), p.y + 0.1 + u * 0.5, Z.top + 0.05]} scale={0.045 * g * Math.sin(u * Math.PI)}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#FFD36B" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Upward-rushing streaks during the blood rush. */
const SpeedLines: React.FC<{ f: number }> = ({ f }) => {
  if (f < A.burst - 2 || f >= S.nerves) return null;
  const s = tween(f, A.burst - 2, 6) * (1 - tween(f, S.nerves - 12, 10));
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const u = wrap(f * 0.06 + rand(i, 1));
        return (
          <mesh key={i} position={[-1.6 + rand(i, 2) * 3.4, -1.2 + u * 3.6, Z.top + 0.2]} scale={[0.02, 0.35 + rand(i, 3) * 0.4, 0.02]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.75 * s * Math.sin(u * Math.PI)} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Scoop + cone entering the mouth in the cutaway. */
const CutIceCream: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const enter = f < S.trick ? tween(f, S.cutaway, 26) : 1;
  const out = f >= S.trick ? tween(f, A.press - 10, 16) : 0;
  const x = 2.92 + (1 - enter) * 1.8 + out * 1.8;
  return (
    <group position={[x, -1.33, Z.top + 0.05]} rotation={[0, 0, 1.22]} scale={0.42}>
      <IceCream t={f} mats={mats} />
    </group>
  );
};

const CutawayStage: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const head = slab("cutHead", () => smoothShape(HEAD_PROFILE), 1.6, 0.18);
  const hair = slab("cutHair", () => smoothShape(HAIR), 1.6, 0.18);
  const skull = slab("cutSkull", () => ellipseShape(SKULL.cx, SKULL.cy, SKULL.rx, SKULL.ry), 0.05, 0.04);
  const membrane = slab("cutMem", () => ellipseShape(SKULL.cx, SKULL.cy + 0.01, SKULL.rx - 0.14, SKULL.ry - 0.13, 10, 0.012), 0.05, 0.04);
  const brain = slab("cutBrain", () => ellipseShape(BRAIN2.cx, BRAIN2.cy, BRAIN2.rx, BRAIN2.ry, 14, 0.03), 0.06, 0.05);
  const cavity = slab("cutCavity", () => smoothShape(CAVITY), 0.05, 0.04);
  const tongue = slab("cutTongue", () => smoothShape(TONGUE), 0.1, 0.08);
  const palate = useMemo(() => new THREE.TubeGeometry(PALATE, 60, 0.075, 10, false), []);
  const mats2 = useMemo(
    () => ({
      cap: glossy("#FFC9B9", { roughness: 0.5, clearcoat: 0.4 }),
      brainCut: new THREE.MeshPhysicalMaterial({
        map: brainTex("brainB", "#FFA8C6", "#F06A9A", [0.9, 0.9]),
        bumpMap: brainTex("brainB", "#FFA8C6", "#F06A9A", [0.9, 0.9]),
        bumpScale: 3,
        roughness: 0.3,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      }),
      backdrop: new THREE.MeshBasicMaterial({ map: backdropTex("cutBg", "#A9DDFF", "#E8F7FF", "#FFC0DC", "rgba(255,255,255,0.5)"), toneMapped: false }),
      frostTint: new THREE.MeshBasicMaterial({ color: "#C9F0FF", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    }),
    [],
  );
  mats2.backdrop.map!.offset.set(f * 0.0005, -f * 0.0008);
  // tongue trick: the tongue presses up against the roof of the mouth
  const press = f >= S.trick ? tween(f, A.press, A.roof2 - A.press + 6, easeInOut) : 0;
  const squish = press * (1 + 0.04 * Math.sin(f * 0.5));
  const frostAmt = tween(f, A.roof - 6, 40) * (f >= S.trick ? 1 - tween(f, A.warm, 30) : 1);
  mats2.frostTint.opacity = 0.4 * frostAmt;
  // the eye: wide, then squeezed while it hurts, then relaxed
  const pain = nervePanic(f);
  const eyeOpen = Math.max(0.12, (1 - 0.85 * pain) * blinkAt(f, 2));
  const breathe = Math.sin(f * 0.11);
  return (
    <group position={[CUT, 0, 0]}>
      <mesh position={[0.4, -0.2, -6]} material={mats2.backdrop}>
        <planeGeometry args={[30, 13]} />
      </mesh>
      <group scale={[1, 1 + 0.008 * breathe, 1]}>
        {/* shoulders */}
        <mesh position={[-0.3, -3.05, -0.9]} scale={[2.2, 0.9, 1]} material={mats.shirt}>
          <sphereGeometry args={[1, 32, 20]} />
        </mesh>
        <group position={[0, 0, -1.78]}>
          <mesh geometry={head} material={[mats2.cap, mats.skin]} />
          <mesh geometry={hair} position={[0, 0, -0.02]} material={mats.hair} />
        </group>
        {/* layers on the cut face */}
        <mesh geometry={skull} position={[0, 0, Z.skull]} material={mats.bone} />
        <mesh geometry={membrane} position={[0, 0, Z.membrane]} material={mats.membrane} />
        <group position={[0, 0.02 * Math.sin(f * 0.1), 0]}>
          <mesh geometry={brain} position={[0, 0, Z.brain]} material={mats2.brainCut} />
          <group position={[BRAIN2.cx + 0.1, BRAIN2.cy - 0.05, Z.brain + 0.12 - 0.35 * 0.8]}>
            <CuteFace r={0.35} f={f} seed={9} mood={f >= S.trick && nerveCalm(f) > 0.5 ? "happy" : pain > 0.5 ? "smile" : "smile"} cheek="#FF6F9E" />
          </group>
        </group>
        <mesh geometry={cavity} position={[0, 0, Z.cavity]} material={mats.cavity} />
        <group position={[0.6, -1.1, Z.tongue]} rotation={[0, 0, 0.12 * press]} scale={[1 - 0.06 * squish, 1 + 0.5 * squish, 1]}>
          <group position={[-0.6, 1.1 + 0.05 * Math.sin(f * 0.2) * (1 - press), 0]}>
            <mesh geometry={tongue} material={mats.tongue} />
            <mesh position={[0.5, -1.0, 0.12]} rotation={[0, 0, 0.1]} scale={[0.5, 0.03, 0.02]} material={mats.mouthIn}>
              <sphereGeometry args={[1, 12, 8]} />
            </mesh>
          </group>
        </group>
        <mesh geometry={palate} position={[0, -0.02, Z.palate]} material={mats.palate} />
        {/* palate ridges */}
        {Array.from({ length: 6 }, (_, i) => {
          const p = PALATE.getPointAt(0.1 + i * 0.12);
          return (
            <mesh key={i} position={[p.x, p.y - 0.07, Z.palate + 0.05]} rotation={[0, 0, Math.PI / 2]} material={mats.palate}>
              <capsuleGeometry args={[0.03, 0.06, 4, 8]} />
            </mesh>
          );
        })}
        {/* teeth */}
        <RoundedBox args={[0.14, 0.15, 0.2]} radius={0.04} position={[1.62, -0.66, Z.palate]} material={mats.white} />
        <RoundedBox args={[0.14, 0.13, 0.2]} radius={0.04} position={[1.6, -0.93, Z.palate]} material={mats.white} />
        {/* the eye on the side of the face */}
        <group position={[1.22, 0.55, Z.membrane + 0.08]} scale={[1, eyeOpen, 1]}>
          <mesh scale={[1, 1.1, 0.4]} material={mats.eyeWhite}>
            <sphereGeometry args={[0.2, 18, 12]} />
          </mesh>
          <mesh position={[0.06, 0, 0.07]} scale={[1, 1.2, 0.5]} material={mats.ink}>
            <sphereGeometry args={[0.1, 14, 10]} />
          </mesh>
          <mesh position={[0.1, 0.05, 0.12]}>
            <sphereGeometry args={[0.03, 8, 6]} />
            <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
          </mesh>
        </group>
        {/* frosty tint over the roof when cold */}
        {frostAmt > 0.01 && (
          <mesh position={[0.6, -0.55, Z.top - 0.02]} scale={[1.25, 0.2, 1]} material={mats2.frostTint}>
            <circleGeometry args={[1, 40]} />
          </mesh>
        )}
        {VESSELS.map((c, k) => (
          <Vessel key={k} f={f} curve={c} base={k === 0 ? 0.06 : 0.05} mats={mats} k={k} />
        ))}
        {VESSELS.map((c, k) => (
          <Flow key={k} f={f} curve={c} mats={mats} k={k} base={0.05} />
        ))}
        {CUT_NERVES.map(([x, y, s], i) => (
          <group key={i} position={[x, y, Z.top + 0.05]} scale={s}>
            <NerveGuy f={f} mats={mats} seed={i + 3} mood={nerveMood(f, i)} panic={nervePanic(f)} calm={nerveCalm(f)} />
          </group>
        ))}
        <Frost f={f} mats={mats} />
        <WarmGlow f={f} />
        <SpeedLines f={f} />
        <CutIceCream f={f} mats={mats} />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Nerve stage: calm brain inside the panicking membranes             */
/* ------------------------------------------------------------------ */
const RING: [number, number][] = Array.from({ length: 9 }, (_, i): [number, number] => {
  const a = Math.PI * 1.08 + (i / 8) * Math.PI * 1.04 - 0.02; // bottom arc + sides
  return [Math.cos(a) * 1.72, Math.sin(a) * 1.42 + 0.1];
}).concat([
  [-1.55, 1.0],
  [1.55, 1.0],
]);

const NerveStage: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const shell = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#FFB8D4",
        transparent: true,
        opacity: 0.3,
        roughness: 0.15,
        clearcoat: 1,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const backdrop = useMemo(
    () => new THREE.MeshBasicMaterial({ map: backdropTex("nerveBg", "#D3BEFF", "#FFD6EC", "#A3E6FF", "rgba(255,255,255,0.5)"), toneMapped: false }),
    [],
  );
  backdrop.map!.offset.set(-f * 0.0006, f * 0.0007);
  const panic = tween(f, A.pain - 2, 8);
  const shrug = f >= A.brain4 ? 0.5 + 0.5 * Math.sin((f - A.brain4) * 0.16 - Math.PI / 2) : 0;
  const brainMood: Mood = f >= A.brain4 ? (Math.floor(f / 30) % 3 === 2 ? "wink" : "happy") : "smile";
  const memVessels = useMemo(
    () =>
      [0, 1, 2].map((k) => {
        const pts = Array.from({ length: 9 }, (_, i) => {
          const a = Math.PI * (1.1 + k * 0.28) + i * 0.32;
          return v(Math.cos(a) * 1.7, Math.sin(a) * 1.4 + 0.1, 0.15 + 0.1 * Math.sin(i + k));
        });
        return new THREE.CatmullRomCurve3(pts);
      }),
    [],
  );
  return (
    <group position={[NERVE, 0, 0]}>
      <mesh position={[0, 0.6, -6]} material={backdrop}>
        <planeGeometry args={[30, 20]} />
      </mesh>
      {/* the membranes around the brain */}
      <mesh scale={[1.85, 1.55, 1.2]} material={shell}>
        <sphereGeometry args={[1, 40, 28]} />
      </mesh>
      {memVessels.map((c, k) => (
        <Vessel key={k} f={f} curve={c} base={0.035} mats={mats} k={k} />
      ))}
      <group position={[0, 0.12 * Math.sin(f * 0.1) + 0.12 * shrug, 0]} rotation={[0, 0.15 * Math.sin(f * 0.05), 0]}>
        <CuteBrain f={f} mats={mats} mood={brainMood} seed={6} shrug={shrug} arms look={[0, 0]} />
      </group>
      {RING.map(([x, y], i) => (
        <group key={i} position={[x, y, 0.75]} scale={0.3}>
          <NerveGuy f={f} mats={mats} seed={i + 1} mood={panic > 0.3 ? ((i + Math.floor(f / 6)) % 3 === 0 ? "surprised" : "wow") : "smile"} panic={panic} />
        </group>
      ))}
      <SoftShadow position={[0, -1.9, 0]} size={[3, 1.4]} opacity={0.4} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */
/** The frame-0 shot; `t` is continuous through negatives for the loop. */
export const hookPose = (t: number): Pose => ({
  pos: [0.75 + 0.15 * Math.sin(t * 0.03), 2.45 + 0.05 * Math.sin(t * 0.05), 11.2 - 0.006 * t],
  look: [0.3, 1.72, 0],
  fov: 34,
});

const C = (x: number, y: number): V3 => [CUT + x, y, 0.3];
const N = (x: number, y: number): V3 => [NERVE + x, y, 0];

const basePose = (f: number): Pose => {
  if (f < S.cutaway) {
    const orbit = P([-1.4, 2.2, 10.4], [0.1, 1.55, 0]);
    const close = P([0.9, 2.3, 8.6], [-0.1, 1.7, 0]);
    const dive = P([0.55, 1.2, 2.2], [0.3, 1.1, 0]);
    let p = hookPose(f);
    p = lerpPose(p, orbit, ease(f, A.science - 6, 18));
    p = lerpPose(p, close, ease(f, A.and - 6, 18));
    p = lerpPose(p, dive, ease(f, A.stop - 2, S.cutaway - A.stop + 2));
    return p;
  }
  if (f < S.rush) {
    const wide = aim(C(0.4, -0.5), 9.5, 0.6, 0.5);
    const mouth = aim(C(1.05, -0.8), 5.8, 0.9, 0.3);
    const vessels = aim(C(0.7, -0.4), 7.0, -0.6, 0.6);
    const squeeze = aim(C(0.8, -0.55), 5.0, 0.4, 0.2);
    let p = lerpPose(aim(C(0.4, -0.4), 12.5), wide, ease(f, S.cutaway, 10));
    p = lerpPose(p, mouth, ease(f, A.roof - 8, 16));
    p = lerpPose(p, vessels, ease(f, A.blood - 6, 16));
    p = lerpPose(p, squeeze, ease(f, A.squeeze - 6, 12));
    return p;
  }
  if (f < S.nerves) {
    const burst = aim(C(0.75, -0.45), 6.4, -0.3, 0.3);
    const follow = aim(C(0.5, 0.15), 7.4, 0.4, 0.2);
    const top = aim(C(0.0, 0.45), 8.6, -0.5, 0.6);
    let p = lerpPose(aim(C(0.8, -0.5), 5.0), burst, ease(f, A.burst - 4, 8));
    p = lerpPose(p, follow, ease(f, A.rushing - 4, 14));
    p = lerpPose(p, top, ease(f, A.toward, 18));
    return p;
  }
  if (f < S.trick) {
    const wide = aim(N(0, -0.35), 11.0, 0.4, 0.4);
    const side = aim(N(-0.4, -0.7), 8.6, -0.8, 0.2);
    const face = aim(N(0, -0.2), 7.6, 0.2, 0.2);
    let p = lerpPose(aim(N(0, -0.35), 14), wide, ease(f, S.nerves, 10));
    p = lerpPose(p, side, ease(f, A.nerves - 4, 16));
    p = lerpPose(p, face, ease(f, A.brain4 - 6, 14));
    return p;
  }
  if (f < S.loop) {
    const mouth = aim(C(0.75, -0.85), 5.6, 0.6, 0.2);
    const roof = aim(C(0.6, -0.75), 5.0, -0.3, 0.2);
    const glow = aim(C(0.55, -0.55), 6.2, 0.4, 0.4);
    const pullUp = aim(C(0.1, 0.1), 8.8, -0.4, 0.5);
    let p = lerpPose(aim(C(0.6, -0.6), 9.0), mouth, ease(f, S.trick, 12));
    p = lerpPose(p, roof, ease(f, A.roof2 - 8, 14));
    p = lerpPose(p, glow, ease(f, A.warm - 4, 16));
    p = lerpPose(p, pullUp, ease(f, A.pain3 - 4, 16));
    return p;
  }
  // Loop: start close on the bite, pull back to the exact frame-0 shot.
  const close = P([0.8, 1.35, 3.0], [0.55, 1.15, 0]);
  return lerpPose(close, hookPose(f - TOTAL), ease(f, S.loop, LOOP_LOCK - S.loop));
};

export const poseAt = (f: number): Pose => {
  const p = f >= LOOP_LOCK ? hookPose(f - TOTAL) : basePose(f);
  return { ...p, fov: p.fov * (1 - 0.07 * punchAt(f, PUNCHES)) };
};

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */
export const World: React.FC<{ f: number }> = ({ f }) => {
  const mats = useMats();
  const pose = poseAt(f);
  const t = loopT(f, TOTAL, S.loop);
  const showHook = f < S.cutaway + 2 || f >= S.loop - 2;
  const showCut = (f >= S.cutaway - 2 && f < S.nerves + 2) || (f >= S.trick - 2 && f < S.loop + 2);
  const showNerve = f >= S.nerves - 2 && f < S.trick + 2;
  const appear = hookAppear(f, TOTAL, 22);

  return (
    <>
      <CameraRig pose={pose} />
      <RoomEnv intensity={0.3} />
      <StudioLights target={[pose.look[0], pose.look[1], 0]} scale={0.9} />

      {showHook && <HookStage f={f} t={t} mats={mats} appear={appear} />}
      {showCut && <CutawayStage f={f} mats={mats} />}
      {showNerve && <NerveStage f={f} mats={mats} />}

      <Hud pose={pose} lights={false}>
        <ImpactText3D
          lines={["NOT", "FREEZING"]}
          frame={appear !== undefined ? f - TOTAL : f}
          from={0}
          to={appear !== undefined ? Infinity : A.three}
          color="#5CE1FF"
          side="#0B3A8A"
          maxWidth={760}
          appear={appear}
        />
        <ImpactText3D lines={["SQUEEZE"]} frame={f} from={A.squeeze - 2} to={S.rush - 1} color={SERIES_COLORS.red} side="#7A0016" maxWidth={720} />
        <ImpactText3D lines={["RUSH"]} frame={f} from={A.burst} to={S.nerves - 1} color={SERIES_COLORS.yellow} side="#C0390B" maxWidth={560} />
        <ImpactText3D lines={["TONGUE", "TRICK"]} frame={f} from={A.tongue} to={S.loop - 1} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={700} />
      </Hud>
    </>
  );
};
