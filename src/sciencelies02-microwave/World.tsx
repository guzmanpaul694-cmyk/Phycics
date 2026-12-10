import { RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, lerp, tween } from "../hielo/theme";
import { CuteFace, Mood } from "../series/CuteFace";
import { RoomEnv, SoftShadow, StudioLights, brushedTex, noiseTex, wallTex } from "../series/look";
import { hookAppear, loopT } from "../series/loop";
import { punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { SERIES_COLORS } from "../series/layout";
import { A, LOOP_LOCK, PUNCHES, S, TOTAL } from "./timings";

type V3 = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
const P = (pos: V3, look: V3, fov = 34): Pose => ({ pos, look, fov });
const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

/* ------------------------------------------------------------------ */
/* Stages                                                              */
/* ------------------------------------------------------------------ */
const CUT = 30; // soup cutaway
const MOL = 60; // molecule close-up
const THERM = 90; // thermal camera
const BOWL_SCALE = 2.6;
const SOUP_TOP = 0.27 * BOWL_SCALE;
const MW_BOWL: V3 = [-0.42, 0.3, 0.12];

/** The frame-0 shot; `t` is continuous through negatives for the loop. */
export const hookPose = (t: number): Pose => ({
  pos: [3.0 + 0.12 * Math.sin(t * 0.03), 2.5 + 0.04 * Math.sin(t * 0.05), 9.4 - 0.01 * t],
  look: [-0.75, 1.6, 0],
  fov: 34,
});

const cutBase = P([CUT, 5.0, 6.6], [CUT, 0.1, 0]);

const basePose = (f: number): Pose => {
  if (f < S.cutaway) {
    const orbit = P([-1.8, 2.9, 10.2], [0.1, 1.9, 0]);
    const low = P([2.0, 1.0, 8.8], [0, 1.9, 0]);
    const peek = P([0.1, 1.75, 4.6 - 0.006 * (f - A.stay)], [-0.4, 1.05, 0]);
    let p = hookPose(f);
    p = lerpPose(p, orbit, ease(f, A.cook - 6, 18));
    p = lerpPose(p, low, ease(f, A.science - 6, 16));
    p = lerpPose(p, peek, ease(f, A.stay - 4, 16));
    return p;
  }
  if (f < S.molecules) {
    const slam = P([CUT, 9.5, 11], [CUT, 0, 0]);
    const tilt = P([CUT + 4.2, 4.4, 5.2], [CUT, 0.2, 0]);
    let p = lerpPose(slam, cutBase, ease(f, S.cutaway, 10));
    p = lerpPose(p, tilt, ease(f, A.into - 6, 20));
    return p;
  }
  if (f < S.creep) {
    const close = P([MOL, 0.1, 4.8], [MOL, -0.25, 0]);
    const side = P([MOL + 2.4, 0.6, 4.1], [MOL, -0.2, 0]);
    const wide = P([MOL - 0.5, 0.5, 6.6], [MOL, -0.3, 0]);
    let p = lerpPose(P([MOL, 0.6, 7.5], [MOL, -0.25, 0]), close, ease(f, S.molecules, 12));
    p = lerpPose(p, side, ease(f, A.crazy - 4, 16));
    p = lerpPose(p, wide, ease(f, A.shaking - 4, 14));
    return p;
  }
  if (f < S.thermal) {
    const center = P([CUT, 2.9, 3.0], [CUT, SOUP_TOP - 0.1, 0]);
    const mid = P([CUT - 2.6, 4.6, 5.4], [CUT, 0.2, 0]);
    const track = P([CUT + 3.4, 3.6, 3.4], [CUT, 0.4, 0]);
    const low = P([CUT + 0.8, 2.3, 3.2], [CUT, SOUP_TOP, 0]);
    let p = lerpPose(P([CUT, 6.2, 7.6], [CUT, 0.1, 0]), cutBase, ease(f, S.creep, 8));
    p = lerpPose(p, center, ease(f, A.middle - 3, 14));
    p = lerpPose(p, mid, ease(f, A.warms - 4, 16));
    p = lerpPose(p, track, ease(f, A.heat2 - 4, 16));
    p = lerpPose(p, low, ease(f, A.inward - 6, 14));
    return p;
  }
  if (f < S.loop) {
    const top = P([THERM, 8.6, 2.4], [THERM, 0, 0]);
    const closer = P([THERM + 0.4, 7.2, 2.0], [THERM, 0, 0]);
    const stir = P([THERM - 0.3, 7.8, 3.2], [THERM, 0.2, 0]);
    let p = lerpPose(P([THERM, 10.5, 3.6], [THERM, 0, 0]), top, ease(f, S.thermal, 10));
    p = lerpPose(p, closer, ease(f, A.center - 4, 14));
    p = lerpPose(p, stir, ease(f, A.trick2 - 4, 14));
    p = lerpPose(p, top, ease(f, A.rest - 4, 16));
    return p;
  }
  // Loop: from inside the microwave, pull back to the exact frame-0 shot.
  const close = P([0.0, 1.6, 4.0], [-0.42, 1.0, 0]);
  return lerpPose(close, hookPose(f - TOTAL), ease(f, S.loop, LOOP_LOCK - S.loop));
};

export const poseAt = (f: number): Pose => {
  const p = f >= LOOP_LOCK ? hookPose(f - TOTAL) : basePose(f);
  return { ...p, fov: p.fov * (1 - 0.07 * punchAt(f, PUNCHES)) };
};

/** Door opening angle (deg). Swings shut at the end and lands on frame 0. */
const doorDeg = (t: number) => {
  if (t < 0) {
    if (t < -26) return 118;
    const k = (t + 26) / 26;
    return 118 - 43 * k * k;
  }
  return 75 - 13.2 * Math.sin(t * 0.25) * Math.exp(-t / 8) + 1.2 * Math.sin(t * 0.05) * (1 - Math.exp(-t / 20));
};

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
const useMats = () =>
  useMemo(() => {
    const noise = noiseTex(36, 3);
    const brushed = brushedTex(2);
    return {
      body: new THREE.MeshPhysicalMaterial({
        color: "#FF4A3D",
        roughness: 0.38,
        roughnessMap: noise,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      }),
      cream: new THREE.MeshPhysicalMaterial({ color: "#FFF3DC", roughness: 0.45, roughnessMap: noise, clearcoat: 0.5 }),
      chrome: new THREE.MeshStandardMaterial({
        color: "#E9EEF3",
        metalness: 0.95,
        roughness: 0.22,
        roughnessMap: brushed,
      }),
      glass: new THREE.MeshStandardMaterial({
        color: "#CFEFFF",
        transparent: true,
        opacity: 0.32,
        roughness: 0.05,
        depthWrite: false,
      }),
      ceramic: new THREE.MeshPhysicalMaterial({
        color: "#F4F8FF",
        roughness: 0.18,
        roughnessMap: noise,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        side: THREE.DoubleSide,
      }),
      rimBlue: new THREE.MeshPhysicalMaterial({ color: "#3F7CFF", roughness: 0.2, clearcoat: 1 }),
      wood: new THREE.MeshStandardMaterial({ color: "#E8A964", roughness: 0.7, roughnessMap: noise, }),
      floor: new THREE.MeshStandardMaterial({ color: "#FFD27A", roughness: 0.8, roughnessMap: noise, }),
      wall: new THREE.MeshBasicMaterial({ map: wallTex("#9FEBC6", "#FFDF7A", 64), toneMapped: false }),
      steam: new THREE.MeshStandardMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.22, depthWrite: false, roughness: 1 }),
    };
  }, []);
type Mats = ReturnType<typeof useMats>;

/** Soup surface: wet, glossy, with a bit of texture. */
const soupMat = (color: string, emissive = 0, emissiveColor = "#FF7A2E") =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.12,
    roughnessMap: noiseTex(36, 3),
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    emissive: emissiveColor,
    emissiveIntensity: emissive,
    side: THREE.DoubleSide,
  });

/* ------------------------------------------------------------------ */
/* Bowl + soup                                                         */
/* ------------------------------------------------------------------ */
const BOWL_PROFILE = [
  [0.0, 0.0],
  [0.28, 0.0],
  [0.42, 0.06],
  [0.5, 0.22],
  [0.52, 0.32],
  [0.485, 0.325],
  [0.465, 0.22],
  [0.39, 0.08],
  [0.0, 0.065],
].map(([x, y]) => new THREE.Vector2(x, y));

const KEEP_START = Math.PI / 4; // the cutaway removes the front quarter
const KEEP_LEN = (Math.PI * 3) / 2;

const Bowl: React.FC<{ mats: Mats; cut?: boolean; thermalTint?: number }> = ({ mats, cut, thermalTint = 0 }) => {
  const geo = useMemo(
    () => new THREE.LatheGeometry(BOWL_PROFILE, 40, cut ? KEEP_START : 0, cut ? KEEP_LEN : Math.PI * 2),
    [cut],
  );
  const mat = useMemo(() => {
    if (!thermalTint) return mats.ceramic;
    const m = mats.ceramic.clone();
    m.color = new THREE.Color("#F4F8FF").lerp(new THREE.Color("#FF5A3C"), thermalTint);
    m.emissive = new THREE.Color("#FF3A2A");
    m.emissiveIntensity = 0.35 * thermalTint;
    return m;
  }, [mats, thermalTint]);
  return (
    <group>
      <mesh geometry={geo} material={mat} />
      <mesh position={[0, 0.322, 0]} rotation={[Math.PI / 2, 0, cut ? -KEEP_START + Math.PI / 2 - KEEP_LEN : 0]} material={mats.rimBlue}>
        <torusGeometry args={[0.503, 0.016, 8, 48, cut ? KEEP_LEN : Math.PI * 2]} />
      </mesh>
    </group>
  );
};

/** Flat quad on a cut plane at angle th: from radius r0 to r1, bottom y0 to top y1 (tapered). */
const cutFace = (th: number, r0b: number, r1b: number, r0t: number, r1t: number, y0: number, y1: number) => {
  const d = [Math.sin(th), Math.cos(th)];
  const p = [
    [d[0] * r0b, y0, d[1] * r0b],
    [d[0] * r1b, y0, d[1] * r1b],
    [d[0] * r1t, y1, d[1] * r1t],
    [d[0] * r0t, y1, d[1] * r0t],
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3));
  g.computeVertexNormals();
  return g;
};

const SOUP = { rt: 0.462, rb: 0.34, y0: 0.07, y1: 0.27 };

/** Soup in a (local, unscaled) bowl: outer shell + inner core, optionally cut. */
const Soup: React.FC<{
  cut?: boolean;
  ring?: number; // shell thickness (local units)
  shellHeat: number; // 0..1 glow of the outer ring
  coreCold: number; // 0..1 icy blue core
  coreScale?: number;
  thermalMap?: THREE.Texture;
}> = ({ cut, ring = 0.115, shellHeat, coreCold, coreScale = 1, thermalMap }) => {
  const h = SOUP.y1 - SOUP.y0;
  const yc = (SOUP.y0 + SOUP.y1) / 2;
  const ts = cut ? KEEP_START : 0;
  const tl = cut ? KEEP_LEN : Math.PI * 2;
  const crt = (SOUP.rt - ring) * coreScale;
  const crb = (SOUP.rb - ring) * coreScale;
  const shell = useMemo(() => soupMat("#FF6A2E"), []);
  shell.color = new THREE.Color("#E8552B").lerp(new THREE.Color("#FF8A2E"), shellHeat);
  shell.emissiveIntensity = 0.1 + 0.75 * shellHeat;
  const core = useMemo(() => soupMat("#E8552B", 0, "#4FB8FF"), []);
  core.color = new THREE.Color("#E8552B").lerp(new THREE.Color("#8FD8FF"), coreCold);
  core.emissiveIntensity = 0.35 * coreCold;
  const thermal = useMemo(
    () =>
      thermalMap
        ? new THREE.MeshStandardMaterial({ map: thermalMap, emissiveMap: thermalMap, emissive: "#FFFFFF", emissiveIntensity: 0.65, roughness: 0.15 })
        : null,
    [thermalMap],
  );
  if (thermal) {
    thermal.map!.needsUpdate = true;
    return (
      <mesh position={[0, yc, 0]} material={thermal}>
        <cylinderGeometry args={[SOUP.rt, SOUP.rb, h, 48, 1]} />
      </mesh>
    );
  }
  return (
    <group>
      <mesh position={[0, yc, 0]} material={shell}>
        <cylinderGeometry args={[SOUP.rt, SOUP.rb, h, 48, 1, false, ts, tl]} />
      </mesh>
      <mesh position={[0, yc + 0.0015, 0]} material={core}>
        <cylinderGeometry args={[crt, crb, h + 0.002, 40, 1, false, ts, tl]} />
      </mesh>
      {cut &&
        [KEEP_START, KEEP_START + KEEP_LEN].map((th) => (
          <group key={th}>
            <mesh geometry={cutFace(th, 0, SOUP.rb, 0, SOUP.rt, SOUP.y0, SOUP.y1)} material={shell} />
            <mesh
              geometry={cutFace(th + (th === KEEP_START ? -0.004 : 0.004), 0, crb, 0, crt, SOUP.y0 + 0.003, SOUP.y1 + 0.001)}
              material={core}
            />
          </group>
        ))}
      {/* glowing boundary of the outer ring */}
      <mesh position={[0, SOUP.y1 + 0.003, 0]} rotation={[Math.PI / 2, 0, cut ? -KEEP_START + Math.PI / 2 - KEEP_LEN : 0]}>
        <torusGeometry args={[crt, 0.008, 6, 48, tl]} />
        <meshBasicMaterial color="#FFE600" transparent opacity={0.25 + 0.6 * shellHeat} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** Swirling steam puffs above a point (always moving). */
const Steam: React.FC<{ f: number; mats: Mats; at: V3; scale?: number; count?: number; height?: number }> = ({
  f,
  mats,
  at,
  scale = 1,
  count = 7,
  height = 1.1,
}) => (
  <group position={at} scale={scale}>
    {Array.from({ length: count }, (_, i) => {
      const period = 46 + i * 5;
      const u = ((((f + i * 13) % period) + period) % period) / period; // 0..1 rise
      const a = u * 5 + i * 2.1;
      const r = 0.08 + u * 0.18;
      const s = 0.07 + u * 0.16;
      return (
        <mesh key={i} position={[Math.cos(a) * r, 0.05 + u * height, Math.sin(a) * r]} scale={s * Math.sin(u * Math.PI)} material={mats.steam}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      );
    })}
  </group>
);

/* ------------------------------------------------------------------ */
/* Microwave                                                           */
/* ------------------------------------------------------------------ */
const Microwave: React.FC<{ f: number; t: number; mats: Mats }> = ({ f, t, mats }) => {
  const pulse = 0.75 + 0.25 * Math.sin(t * 0.22);
  const door = (-doorDeg(t) * Math.PI) / 180;
  const spin = t * 0.045;
  const lining = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#FFF1C2", emissive: "#FFD36B", roughness: 0.6, side: THREE.BackSide }),
    [],
  );
  lining.emissiveIntensity = 0.6 * pulse;
  const display = 0.6 + 0.4 * Math.sin(t * 0.3);
  return (
    <group>
      {/* feet */}
      {[
        [-1.3, -0.8],
        [1.3, -0.8],
        [-1.3, 0.8],
        [1.3, 0.8],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.04, z]} material={mats.chrome}>
          <cylinderGeometry args={[0.07, 0.09, 0.08, 12]} />
        </mesh>
      ))}
      {/* shell: top, bottom, left wall, back, right control block */}
      <RoundedBox args={[3.0, 0.2, 2.0]} radius={0.08} smoothness={3} position={[0, 1.88, 0]} material={mats.body} />
      <RoundedBox args={[3.0, 0.2, 2.0]} radius={0.08} smoothness={3} position={[0, 0.18, 0]} material={mats.body} />
      <mesh position={[-1.45, 1.03, 0]} material={mats.body}>
        <boxGeometry args={[0.1, 1.55, 2.0]} />
      </mesh>
      <mesh position={[-0.4, 1.03, -0.95]} material={mats.body}>
        <boxGeometry args={[2.0, 1.55, 0.1]} />
      </mesh>
      <RoundedBox args={[0.9, 1.6, 2.0]} radius={0.06} smoothness={3} position={[1.05, 1.03, 0]} material={mats.body} />
      {/* retro chrome trim along the front */}
      <mesh position={[0, 1.79, 1.0]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}>
        <capsuleGeometry args={[0.025, 2.9, 4, 8]} />
      </mesh>
      {/* glowing cavity lining */}
      <mesh position={[-0.4, 1.03, 0.04]} material={lining}>
        <boxGeometry args={[1.98, 1.52, 1.92]} />
      </mesh>
      {/* control panel */}
      <mesh position={[1.05, 1.03, 1.005]} material={mats.cream}>
        <boxGeometry args={[0.72, 1.4, 0.02]} />
      </mesh>
      <mesh position={[1.05, 1.5, 1.02]}>
        <boxGeometry args={[0.56, 0.24, 0.02]} />
        <meshStandardMaterial color="#9CFFB8" emissive="#5CFF8A" emissiveIntensity={0.5 * display} roughness={0.3} />
      </mesh>
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[0.9 + k * 0.15, 1.5, 1.035]}>
          <boxGeometry args={[0.08, 0.13 + 0.03 * Math.sin(t * 0.4 + k), 0.01]} />
          <meshBasicMaterial color="#1E8A4A" />
        </mesh>
      ))}
      {[1.12, 0.72].map((y, k) => (
        <group key={y} position={[1.05, y, 1.02]} rotation={[Math.PI / 2, (t * 0.02 + k) * (k ? -1 : 1), 0]}>
          <mesh material={mats.chrome}>
            <cylinderGeometry args={[0.17, 0.19, 0.1, 24]} />
          </mesh>
          <mesh position={[0, 0.06, 0.1]} material={mats.body}>
            <boxGeometry args={[0.04, 0.03, 0.16]} />
          </mesh>
        </group>
      ))}
      {[-0.22, 0, 0.22].map((x) => (
        <RoundedBox key={x} args={[0.16, 0.09, 0.06]} radius={0.02} position={[1.05 + x, 0.38, 1.02]} material={mats.chrome} />
      ))}
      {/* turntable + bowl + soup + steam */}
      <group position={MW_BOWL}>
        <group rotation={[0, spin, 0]}>
          <mesh position={[0, 0.0, 0]} material={mats.glass}>
            <cylinderGeometry args={[0.78, 0.78, 0.03, 40]} />
          </mesh>
          <SoftShadow position={[0, 0.02, 0]} size={[1.25, 1.25]} opacity={0.6} />
          <group position={[0, 0.02, 0]} scale={1.05}>
            <Bowl mats={mats} />
            <Soup shellHeat={0.25} coreCold={0} />
          </group>
        </group>
        <Steam f={f} mats={mats} at={[0, 0.32, 0]} scale={1} />
      </group>
      {/* door, hinged on the left */}
      <group position={[-1.5, 1.03, 1.02]} rotation={[0, door, 0]}>
        <group position={[1.04, 0, 0.04]}>
          <RoundedBox args={[2.08, 1.62, 0.1]} radius={0.05} smoothness={3} material={mats.body} position={[0, 0, 0]}>
            {/* nothing */}
          </RoundedBox>
          <mesh position={[-0.08, 0, 0.055]} material={mats.glass}>
            <boxGeometry args={[1.5, 1.08, 0.02]} />
          </mesh>
          <mesh position={[-0.08, 0, 0.051]}>
            <boxGeometry args={[1.62, 1.2, 0.01]} />
            <meshStandardMaterial color="#FFF3DC" roughness={0.4} />
          </mesh>
          <mesh position={[0.85, 0, 0.13]} material={mats.chrome}>
            <capsuleGeometry args={[0.045, 1.0, 4, 10]} />
          </mesh>
          {[-0.4, 0.4].map((y) => (
            <mesh key={y} position={[0.85, y, 0.08]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
              <cylinderGeometry args={[0.035, 0.035, 0.1, 8]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Water molecule                                                      */
/* ------------------------------------------------------------------ */
const heatColor = (h: number) => {
  const c = new THREE.Color("#EAF6FF");
  if (h < 0.5) return c.lerp(new THREE.Color("#FF4A3A"), h * 2);
  return new THREE.Color("#FF4A3A").lerp(new THREE.Color("#FFE7B0"), (h - 0.5) * 2);
};
const WaterMol: React.FC<{
  f: number;
  seed: number;
  pos: V3;
  r: number;
  heat?: number;
  cold?: number;
  mood: Mood;
  jiggle?: number;
}> = ({ f, seed, pos, r, heat = 0, cold = 0, mood, jiggle = 0.02 }) => {
  const j = jiggle;
  const dx = j * Math.sin(f * 1.3 + seed * 2.1) + 0.03 * Math.sin(f * 0.12 + seed);
  const dy = j * Math.cos(f * 1.7 + seed * 3.3) + 0.04 * Math.sin(f * 0.15 + seed * 1.7);
  const rot = j * 2.5 * Math.sin(f * 1.1 + seed);
  const squash = 1 + Math.min(0.12, j * 0.8) * Math.sin(f * 1.9 + seed);
  const col = cold > 0 ? new THREE.Color("#EAF6FF").lerp(new THREE.Color("#8FD8FF"), cold) : heatColor(heat);
  const [mat, hMat] = useMemo(
    () => [new THREE.MeshStandardMaterial({ roughness: 0.25 }), new THREE.MeshStandardMaterial({ roughness: 0.25 })],
    [],
  );
  mat.color.copy(col);
  mat.emissive.copy(cold > 0 ? new THREE.Color("#4FB8FF") : col);
  mat.emissiveIntensity = cold > 0 ? 0.25 * cold : 0.08 + 0.75 * heat;
  hMat.color.copy(cold > 0 ? new THREE.Color("#DFF4FF") : heatColor(Math.min(1, heat * 1.1)));
  hMat.emissive.copy(cold > 0 ? new THREE.Color("#BFE8FF") : heatColor(heat));
  hMat.emissiveIntensity = cold > 0 ? 0.15 : 0.1 + 0.6 * heat;
  return (
    <group position={[pos[0] + dx, pos[1] + dy, pos[2]]} rotation={[0, 0.25 * Math.sin(f * 0.07 + seed), rot]} scale={[squash, 1 / squash, squash]}>
      <mesh material={mat}>
        <sphereGeometry args={[r, 20, 14]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * r * 0.72, r * 0.78, -r * 0.1]} material={hMat}>
          <sphereGeometry args={[r * 0.48, 16, 12]} />
        </mesh>
      ))}
      <CuteFace r={r} f={f} seed={seed} mood={mood} look={[Math.sin(f * 0.09 + seed) * 0.8, 0.2]} />
      {cold > 0.3 &&
        [0, 1, 2, 3].map((k) => (
          <mesh
            key={k}
            position={[Math.cos(k * 1.7 + seed) * r * 0.95, r * (0.5 - k * 0.3), Math.sin(k * 1.7 + seed) * r * 0.6 + r * 0.3]}
            rotation={[k, k * 2, 0]}
            scale={r * 0.16 * cold}
          >
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.05} emissive="#CFF0FF" emissiveIntensity={0.4} />
          </mesh>
        ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 2 & 4: the cutaway                                            */
/* ------------------------------------------------------------------ */
const R_SOUP = SOUP.rt * BOWL_SCALE;
const BEAM_ANGLES = Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4 + Math.PI / 8);

/** Wavy microwave beam path (world units, relative to the stage centre). */
const beamCurve = (a: number) => {
  const dir = v(Math.sin(a), 0, Math.cos(a));
  const perp = v(Math.cos(a), 0, -Math.sin(a));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const s = i / 40;
    const r = lerp(4.2, R_SOUP - 0.05, s);
    pts.push(
      dir
        .clone()
        .multiplyScalar(r)
        .addScaledVector(perp, 0.13 * Math.sin(s * Math.PI * 7))
        .setY(SOUP_TOP + 0.07),
    );
  }
  return new THREE.CatmullRomCurve3(pts);
};

const Beams: React.FC<{ f: number; grow: number; strength: number }> = ({ f, grow, strength }) => {
  const curves = useMemo(() => BEAM_ANGLES.map(beamCurve), []);
  const geos = useMemo(() => curves.map((c) => new THREE.TubeGeometry(c, 80, 0.035, 6, false)), [curves]);
  if (grow <= 0 || strength <= 0) return null;
  return (
    <group>
      {geos.map((g, k) => {
        g.setDrawRange(0, Math.floor((g.index?.count ?? 0) * grow));
        const packets = [0, 1, 2].map((p) => {
          const u = ((f * 0.022 + p / 3 + k * 0.11) % 1 + 1) % 1;
          if (u > grow) return null;
          const pt = curves[k].getPoint(u);
          return (
            <mesh key={p} position={pt} scale={0.075 * (0.6 + 0.4 * Math.sin(u * Math.PI))}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshBasicMaterial color="#E6FFFF" toneMapped={false} />
            </mesh>
          );
        });
        // splash where the beam dies at the ring
        const splash = ((f * 0.022 + k * 0.11) % (1 / 3)) * 3;
        const end = curves[k].getPoint(1);
        return (
          <group key={k}>
            <mesh geometry={g}>
              <meshBasicMaterial color={SERIES_COLORS.sky} transparent opacity={(0.65 + 0.3 * Math.sin(f * 0.4 + k)) * strength} toneMapped={false} />
            </mesh>
            {packets}
            {grow >= 1 && (
              <mesh position={end} rotation={[-Math.PI / 2, 0, 0]} scale={0.06 + 0.22 * splash}>
                <ringGeometry args={[0.6, 1, 20]} />
                <meshBasicMaterial color="#FFFFFF" transparent opacity={(1 - splash) * strength} toneMapped={false} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
};

/** Heat dots crawling slowly from the ring toward the centre. */
const Creep: React.FC<{ f: number; start: number }> = ({ f, start }) => {
  if (f < start) return null;
  return (
    <group>
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + 0.3;
        if (Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) < Math.PI / 4) return null; // cut wedge
        const age = f - start - (i % 3) * 10;
        if (age < 0) return null;
        const r = R_SOUP - 0.18 - age * 0.0045 - (i % 2) * 0.05;
        const wob = 0.03 * Math.sin(f * 0.3 + i);
        return (
          <mesh key={i} position={[Math.sin(a) * r + wob, SOUP_TOP + 0.05, Math.cos(a) * r]} scale={0.055 + 0.015 * Math.sin(f * 0.4 + i)}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color={i % 2 ? "#FF8A1F" : "#FFC23A"} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const CutawayStage: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const s2 = f < S.creep;
  const grow = s2 ? tween(f, S.cutaway, 26) : 1;
  const strength = s2 ? 1 : 1 - tween(f, S.creep, 10) * 0.85;
  const shellHeat = s2 ? tween(f, A.reach, 40) : 1;
  const coreCold = s2 ? 0 : 1 - 0.3 * tween(f, A.warms, 80);
  const coreScale = s2 ? 1 : 1 - 0.3 * tween(f, A.warms, 84, (x) => x);
  const frosty = !s2;
  return (
    <group position={[CUT, 0, 0]}>
      <SoftShadow position={[0, 0.005, 0]} size={[3.8, 3.8]} />
      <group scale={BOWL_SCALE}>
        <Bowl mats={mats} cut />
        <Soup cut shellHeat={shellHeat} coreCold={coreCold} coreScale={coreScale} />
      </group>
      <Steam f={f} mats={mats} at={[0.5, SOUP_TOP, -0.5]} scale={2} count={5} height={0.8} />
      <Beams f={f} grow={grow} strength={strength} />
      {frosty && (
        <>
          {[
            [-0.05, 0.25, 0],
            [0.32, 0.2, -0.28],
            [-0.36, 0.2, -0.25],
          ].map(([x, r, z], i) => (
            <WaterMol
              key={i}
              f={f}
              seed={i + 11}
              pos={[x, SOUP_TOP + r * 1.05, z]}
              r={r}
              cold={coreCold}
              mood="cold"
              jiggle={0.012}
            />
          ))}
          <Creep f={f} start={A.warms - 10} />
        </>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 3: molecules close-up                                         */
/* ------------------------------------------------------------------ */
const MOLS: V3[] = [
  [-1.0, 0.55, -0.3],
  [0.15, 0.75, -0.8],
  [1.05, 0.4, -0.2],
  [-0.55, -0.35, 0.3],
  [0.55, -0.45, 0.2],
  [-1.15, -1.2, -0.4],
  [0.0, -1.35, 0.5],
  [1.15, -1.25, -0.5],
  [0.2, 0.0, -1.6],
];
const MoleculeStage: React.FC<{ f: number }> = ({ f }) => {
  const heat = tween(f, A.water, A.heat - A.water + 6, (x) => x);
  const wild = 0.03 + 0.12 * tween(f, A.shake - 4, 10);
  const backdrop = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#FF9A45",
        emissive: "#FF7A2A",
        emissiveIntensity: 0.55,
        roughness: 0.6,
        map: noiseTex(60, 4),
      }),
    [],
  );
  backdrop.emissiveIntensity = 0.25 + 0.3 * heat;
  const sparks: React.ReactNode[] = [];
  if (f > A.water) {
    const n = Math.floor(6 + 30 * heat);
    for (let k = 0; k < n; k++) {
      const life = 14;
      const birth = A.water + ((k * 5.3) % 40) + Math.floor((f - A.water) / 40) * 40;
      let age = f - birth;
      if (age < 0) age += 40;
      if (age > life) continue;
      const m = MOLS[k % MOLS.length];
      const a = rand(k, 1) * Math.PI * 2;
      const d = 0.35 + age * 0.05;
      sparks.push(
        <mesh key={k} position={[MOL + m[0] + Math.cos(a) * d, m[1] + Math.sin(a) * d, m[2] + 0.3]} scale={0.05 * (1 - age / life)} rotation={[age, k, 0]}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color={k % 2 ? "#FFF3A0" : "#FFFFFF"} toneMapped={false} />
        </mesh>,
      );
    }
  }
  return (
    <group>
      <mesh position={[MOL, 0, -3.2]} material={backdrop}>
        <planeGeometry args={[14, 14]} />
      </mesh>
      {/* soft bubbles in the soup */}
      {Array.from({ length: 10 }, (_, i) => {
        const y = ((f * 0.02 + i * 0.37) % 4) - 2;
        return (
          <mesh key={i} position={[MOL + (rand(i, 3) - 0.5) * 4, y, -2.2]} scale={0.08 + rand(i, 4) * 0.1}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#FFE3C4" transparent opacity={0.45} roughness={0.1} />
          </mesh>
        );
      })}
      {MOLS.map((p, i) => (
        <WaterMol
          key={i}
          f={f}
          seed={i + 1}
          pos={[MOL + p[0], p[1], p[2]]}
          r={0.36}
          heat={Math.min(1, heat * (0.85 + 0.3 * rand(i, 7)))}
          mood={f < A.water ? "smile" : f < A.shake ? "surprised" : (i + Math.floor(f / 12)) % 3 === 0 ? "wow" : "happy"}
          jiggle={wild * (0.8 + 0.4 * rand(i, 2))}
        />
      ))}
      {sparks}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 5: thermal camera + spoon                                     */
/* ------------------------------------------------------------------ */
const THERMAL_STOPS = ["#2B3CFF", "#2FA8FF", "#3BE0C8", "#B8F04A", "#FFE600", "#FF8A1F", "#FF2E3A", "#FFF0E0"].map(
  (c) => new THREE.Color(c),
);
const thermalColor = (x: number) => {
  const t = Math.min(0.999, Math.max(0, x)) * (THERMAL_STOPS.length - 1);
  const i = Math.floor(t);
  return THERMAL_STOPS[i].clone().lerp(THERMAL_STOPS[i + 1], t - i);
};

const useThermalTexture = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const tex = new THREE.CanvasTexture(c);
    return { c, tex };
  }, []);

const paintThermal = (c: HTMLCanvasElement, f: number, mix: number, twist: number) => {
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(96, 96);
  for (let y = 0; y < 96; y++) {
    for (let x = 0; x < 96; x++) {
      // cylinder top cap UVs: centre at (0.5, 0.5)
      const u = x / 95 - 0.5;
      const w = y / 95 - 0.5;
      const r = Math.min(1, Math.sqrt(u * u + w * w) * 2);
      const a = Math.atan2(w, u);
      const rr = r + (0.22 * Math.sin(2 * (a + twist * (1 - r))) + 0.05 * Math.sin(r * 18 - f * 0.2)) * Math.min(1, twist);
      const ring = 0.12 + 0.86 * Math.min(1, Math.max(0, (rr - 0.45) / 0.42)) + 0.03 * Math.sin(f * 0.3 + r * 12);
      const T = ring * (1 - mix) + 0.7 * mix + 0.02 * Math.sin(a * 5 + f * 0.2) * mix;
      const col = thermalColor(T);
      const i = (y * 96 + x) * 4;
      img.data[i] = col.r * 255;
      img.data[i + 1] = col.g * 255;
      img.data[i + 2] = col.b * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
};

const Spoon: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  if (f < A.trick2 - 4) return null;
  const enter = tween(f, A.trick2 - 4, 16);
  const ang = f >= A.stir ? (f - A.stir) * 0.24 : 0;
  const rad = f >= A.stir ? 0.55 * tween(f, A.stir, 8) : 0.3;
  const tip = v(Math.cos(ang) * rad, SOUP_TOP - 0.05 + (1 - enter) * 3, Math.sin(ang) * rad);
  const handleDir = v(0.55 + 0.1 * Math.cos(ang), 1, 0.35 + 0.1 * Math.sin(ang)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), handleDir);
  return (
    <group position={[THERM + tip.x + (1 - enter) * 2, tip.y, tip.z]} quaternion={q}>
      <mesh position={[0, 1.3, 0]} material={mats.chrome}>
        <capsuleGeometry args={[0.07, 2.4, 4, 10]} />
      </mesh>
      <mesh position={[0, 0.05, 0]} scale={[0.32, 0.42, 0.12]} material={mats.chrome}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
    </group>
  );
};

const ThermalStage: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const { c, tex } = useThermalTexture();
  const mix = tween(f, A.stir + 6, 56, easeInOut);
  const twist = f >= A.stir ? (f - A.stir) * 0.09 : 0;
  paintThermal(c, f, mix, twist);
  tex.needsUpdate = true;
  const shiver = f >= A.stays && f < A.trick2 ? 0.05 * Math.sin(f * 2.6) * Math.exp(-(f - A.stays) / 40) : 0;
  const floor = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#A58BFF", roughness: 0.8, roughnessMap: noiseTex(36, 3), emissive: "#7A5CFF", emissiveIntensity: 0.25 }),
    [],
  );
  return (
    <group>
      <mesh position={[THERM, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={floor}>
        <circleGeometry args={[14, 48]} />
      </mesh>
      <SoftShadow position={[THERM, 0.01, 0]} size={[4.2, 4.2]} />
      <group position={[THERM + shiver, 0, shiver * 0.6]} scale={BOWL_SCALE} rotation={[0, f * 0.004, 0]}>
        <Bowl mats={mats} thermalTint={1 - mix * 0.6} />
        <Soup shellHeat={0} coreCold={0} thermalMap={tex} />
      </group>
      <Steam f={f} mats={mats} at={[THERM + 0.3, SOUP_TOP, 0.2]} scale={2.2} count={6} height={0.9} />
      <Spoon f={f} mats={mats} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */
export const World: React.FC<{ f: number }> = ({ f }) => {
  const mats = useMats();
  const pose = poseAt(f);
  const t = loopT(f, TOTAL, S.loop);
  const showMW = f < S.cutaway + 2 || f >= S.loop - 2;
  const showCut = (f >= S.cutaway - 2 && f < S.molecules + 2) || (f >= S.creep - 2 && f < S.thermal + 2);
  const showMol = f >= S.molecules - 2 && f < S.creep + 2;
  const showTherm = f >= S.thermal - 2 && f < S.loop + 2;
  const appear = hookAppear(f, TOTAL, 22);

  return (
    <>
      <CameraRig pose={pose} />
      <RoomEnv intensity={0.45} />
      <StudioLights target={showMW ? [0, 1, 0] : [pose.look[0], 0, 0]} scale={0.85} />

      {showMW && (
        <group>
          <mesh position={[0, 4, -1.15]} material={mats.wall}>
            <planeGeometry args={[18, 10]} />
          </mesh>
          <mesh position={[0, -0.15, 0.6]} material={mats.wood}>
            <boxGeometry args={[18, 0.3, 4.2]} />
          </mesh>
          <SoftShadow position={[0, 0.004, 0.05]} size={[4.4, 3.0]} />
          <Microwave f={f} t={t} mats={mats} />
        </group>
      )}
      {showCut && (
        <mesh position={[60, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor}>
          <planeGeometry args={[90, 40]} />
        </mesh>
      )}
      {showCut && <CutawayStage f={f} mats={mats} />}
      {showMol && <MoleculeStage f={f} />}
      {showTherm && <ThermalStage f={f} mats={mats} />}

      <Hud pose={pose} lights={false}>
        <ImpactText3D
          lines={["NOT FROM", "THE INSIDE"]}
          frame={appear !== undefined ? f - TOTAL : f}
          from={0}
          to={appear !== undefined ? Infinity : A.two}
          color={SERIES_COLORS.yellow}
          side="#B84A00"
          maxWidth={760}
          appear={appear}
        />
        <ImpactText3D lines={["ONLY 2 CM"]} frame={f} from={A.only} to={S.molecules - 2} color="#5CE1FF" side="#0B3A8A" />
        <ImpactText3D lines={["ICE COLD"]} frame={f} from={A.ice} to={A.trick2} color="#9FE8FF" side="#1747B8" maxWidth={680} />
        <ImpactText3D lines={["STIR IT"]} frame={f} from={A.stir} to={S.loop - 1} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={680} />
      </Hud>
    </>
  );
};
