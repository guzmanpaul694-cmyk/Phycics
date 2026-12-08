import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, lerp, tween } from "../hielo/theme";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { punchAt } from "../series/motion";
import { SERIES_COLORS } from "../series/layout";
import { A, LOOP_LOCK, PUNCHES, S, TOTAL } from "./timings";

type V3 = [number, number, number];
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = v(0, 1, 0);

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */
const SKY_BLUE = ["#BDEBFF", "#56B9FF", "#1C7CFF"]; // horizon, mid, top
const SKY_WARM = ["#FFE15A", "#FF8A3D", "#FF5AA8"];
const mixHex = (a: string, b: string, t: number) =>
  new THREE.Color(a).lerp(new THREE.Color(b), t);
/** Blue -> warm through magenta (never through green or grey). */
const mixHue = (a: string, b: string, t: number) => {
  const A = { h: 0, s: 0, l: 0 };
  const B = { h: 0, s: 0, l: 0 };
  new THREE.Color(a).getHSL(A);
  new THREE.Color(b).getHSL(B);
  let hb = B.h;
  while (hb < A.h) hb += 1; // go "up" the wheel: blue -> purple -> pink -> orange
  const h = (A.h + (hb - A.h) * t) % 1;
  return new THREE.Color().setHSL(h, A.s + (B.s - A.s) * t, A.l + (B.l - A.l) * t);
};

/* ------------------------------------------------------------------ */
/* Key positions                                                       */
/* ------------------------------------------------------------------ */
const SUN_HOOK: V3 = [2.0, 5.0, -30];
const SUN_SET: V3 = [-2.4, 1.15, -30];
const SUN_R = 1.8;
const STAGE_AIR = 40;
const STAGE_PERSON = 80;
const BEACH_PERSON: V3 = [1.4, 0, 2.5];

/** The frame-0 shot. `t` is continuous through negatives for the loop. */
export const hookPose = (t: number): Pose => ({
  pos: [0.25 * Math.sin(t * 0.035), 1.2 + 0.05 * Math.sin(t * 0.05), 10 - 0.012 * t],
  look: [0, 2.6 + 0.08 * Math.sin(t * 0.03), 0],
  fov: 34,
});

/** "Warmth" of the sky: 0 = blue day, 1 = sunset. */
export const warmAt = (f: number) => {
  if (f < S.sunset) return 0;
  if (f < S.loop) return tween(f, S.sunset, 55, easeInOut);
  return 1 - tween(f, S.loop, LOOP_LOCK - S.loop, easeInOut);
};

/** Where the sun is (it slides to the horizon, then rises in the time-lapse). */
const sunPosAt = (f: number): V3 => {
  const down = f < S.loop ? tween(f, A.sunset, 48, easeInOut) : 1 - tween(f, S.loop, LOOP_LOCK - S.loop - 2, easeInOut);
  return SUN_HOOK.map((h, i) => lerp(h, SUN_SET[i], down)) as V3;
};

/* ------------------------------------------------------------------ */
/* Camera script                                                       */
/* ------------------------------------------------------------------ */
const P = (pos: V3, look: V3, fov = 34): Pose => ({ pos, look, fov });
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);

const airBase = P([STAGE_AIR, -0.4, 7.2], [STAGE_AIR, -0.4, 0]);
const personBase = P([STAGE_PERSON, 1.6, 5.6], [STAGE_PERSON, 2.15, 0]);
const beamDir = v(BEACH_PERSON[0] - SUN_SET[0], 2.0 - SUN_SET[1], BEACH_PERSON[2] - SUN_SET[2]);
const beamPoint = (s: number) => v(...SUN_SET).addScaledVector(beamDir, s);
const beamPerp = v(beamDir.z, 0, -beamDir.x).normalize();

const basePose = (f: number): Pose => {
  // Scene 1: hook, then a low swoop over the sea, then a lift toward the sun.
  if (f < S.sun) {
    const low = P([-1.4, 0.45, 5.5 - 0.01 * (f - A.science)], [1.6, 3.4, -30]);
    const lift = P([1.8 - 0.006 * (f - A.real), 2.2, 4.5], [2.0, 4.6, -30], 33);
    let p = hookPose(f);
    p = lerpPose(p, low, ease(f, A.science - 4, 12));
    p = lerpPose(p, lift, ease(f, A.real - 6, 14));
    return p;
  }
  // Scene 2: fly up to the sun.
  if (f < S.air) {
    const near = P([2.0 + 0.2 * Math.sin(f * 0.05), 4.1, -14 + 0.02 * (f - S.sun)], [2.0, 5.9, -30]);
    const from = basePose(S.sun - 1);
    return lerpPose(from, near, ease(f, S.sun, 20));
  }
  // Scene 3: the molecule crowd.
  if (f < S.person) {
    const enter = P([STAGE_AIR - 1.2, 1.2, 9.5], [STAGE_AIR, -0.2, 0]);
    const close = P([STAGE_AIR + 0.3, -0.8, 4.6], [STAGE_AIR + 0.1, -0.9, 0]);
    const orbitA = 0.5 * ease(f, A.all - 4, 30);
    const wide = P(
      [STAGE_AIR + 10.5 * Math.sin(orbitA), -0.2, 10.5 * Math.cos(orbitA)],
      [STAGE_AIR, -0.3, 0],
    );
    const track = P([STAGE_AIR + 1.6, -2.0, 6.8 - 0.01 * (f - A.way)], [STAGE_AIR + 0.7, -1.7, 0]);
    let p = lerpPose(enter, airBase, ease(f, S.air, 22));
    p = lerpPose(p, close, ease(f, A.molecules - 3, 10));
    p = lerpPose(p, airBase, ease(f, A.bounce + 6, 14));
    p = lerpPose(p, wide, ease(f, A.all - 4, 16));
    p = lerpPose(p, track, ease(f, A.way - 4, 18));
    return p;
  }
  // Scene 4: the person looking up.
  if (f < S.sunset) {
    const side = P([STAGE_PERSON + 2.6, 1.3, 4.8], [STAGE_PERSON, 2.0, 0]);
    const low = P([STAGE_PERSON - 0.6, 0.9, 5.2], [STAGE_PERSON, 2.9, 0]);
    const orbit = P([STAGE_PERSON - 3.4, 1.2, 4.3], [STAGE_PERSON, 2.7, 0]);
    const eyes = P([STAGE_PERSON, 2.55, 3.1], [STAGE_PERSON, 2.45, 0]);
    let p = lerpPose(side, personBase, ease(f, S.person, 22));
    p = lerpPose(p, low, ease(f, A.look - 4, 14));
    p = lerpPose(p, orbit, ease(f, A.flying - 4, 14));
    p = lerpPose(p, eyes, ease(f, A.straight - 3, 9));
    return p;
  }
  // Scene 5: sunset.
  if (f < S.loop) {
    const wide = P([3.6 - 0.01 * (f - S.sunset), 1.9, 9.5], [-0.8, 1.9, -10]);
    const s = lerp(0.3, 0.82, ease(f, A.light - 2, 62));
    const T = beamPoint(s);
    const along = P([T.x + beamPerp.x * 5, T.y + 0.9, T.z + beamPerp.z * 5], [T.x, T.y + 0.4, T.z], 36);
    const sideWide = P([-0.4, 2.9, 6.8 - 0.02 * (f - A.blue4)], [-2.2, 1.4, -30], 36);
    const face = P([2.7, 2.5, -1.1], [1.3, 2.0, 2.5]);
    let p = wide;
    p = lerpPose(p, along, ease(f, A.light - 4, 10));
    p = lerpPose(p, sideWide, ease(f, A.blue4 - 4, 14));
    p = lerpPose(p, face, ease(f, A.leaving - 4, 14));
    return p;
  }
  // Scene 6: time-lapse back to the exact frame-0 shot.
  const q = ease(f, S.loop, LOOP_LOCK - S.loop);
  return lerpPose(basePose(S.loop - 1), hookPose(f - TOTAL), q);
};

/** Camera pose with zoom punches (narrower fov) on key words. */
export const poseAt = (f: number): Pose => {
  const p = f >= LOOP_LOCK ? hookPose(f - TOTAL) : basePose(f);
  return { ...p, fov: p.fov * (1 - 0.07 * punchAt(f, PUNCHES)) };
};

/* ------------------------------------------------------------------ */
/* Sky, sea, clouds                                                    */
/* ------------------------------------------------------------------ */
const SkyDome: React.FC<{ warm: number }> = ({ warm }) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(400, 32, 24);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, []);
  const stops = [0, 1, 2].map((i) => mixHue(SKY_BLUE[i], SKY_WARM[i], warm));
  const pos = geo.attributes.position;
  const col = geo.attributes.color as THREE.BufferAttribute;
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 400; // -1..1
    const h = Math.max(0, y);
    if (h < 0.25) c.copy(stops[0]).lerp(stops[1], h / 0.25);
    else c.copy(stops[1]).lerp(stops[2], Math.min(1, (h - 0.25) / 0.6));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial vertexColors side={THREE.BackSide} toneMapped={false} fog={false} />
    </mesh>
  );
};

const Ocean: React.FC<{ f: number; warm: number }> = ({ f, warm }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 700, 60, 60);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, 0.12 * Math.sin(x * 0.3 + f * 0.12) + 0.1 * Math.sin(z * 0.25 - f * 0.09));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const color = mixHue("#1E8BEA", "#FF8F4A", warm);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.1} emissive={color} emissiveIntensity={0.35} />
    </mesh>
  );
};

/** Twinkling sparkles on the water (instanced diamonds). */
const Sparkles: React.FC<{ f: number; warm: number; center: V3 }> = ({ f, warm, center }) => {
  const N = 140;
  const seeds = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => {
        const r = (k: number) => {
          const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
          return s - Math.floor(s);
        };
        return { x: (r(1) - 0.5) * 30, z: -r(2) * 45 + 8, ph: r(3) * 6.28, sp: 0.15 + r(4) * 0.2 };
      }),
    [],
  );
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.12, 0),
      new THREE.MeshBasicMaterial({ toneMapped: false }),
      N,
    );
    return m;
  }, []);
  const o = new THREE.Object3D();
  seeds.forEach((s, i) => {
    const tw = Math.max(0, Math.sin(f * s.sp + s.ph));
    const z = s.z;
    const k = (0.4 + tw * 1.4) * (1 + (8 - z) * 0.03);
    o.position.set(center[0] + s.x, 0.18, center[2] + z);
    o.scale.set(k * 1.6, k * 0.35, k);
    o.rotation.set(0, f * 0.05 + i, 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  (mesh.material as THREE.MeshBasicMaterial).color = mixHex("#FFFFFF", "#FFF1A8", warm);
  return <primitive object={mesh} />;
};

const CLOUDS: { p: V3; s: number }[] = [
  { p: [-6, 9, -40], s: 2.2 },
  { p: [7.5, 12.5, -48], s: 2.6 },
  { p: [-2.5, 15, -55], s: 2.0 },
  { p: [12, 6.5, -45], s: 1.8 },
  { p: [-12, 5.5, -38], s: 1.6 },
];
const Clouds: React.FC<{ f: number; warm: number; rush: number }> = ({ f, warm, rush }) => {
  const t = f >= LOOP_LOCK ? f - TOTAL : f;
  const color = mixHex("#FFFFFF", "#FFD3E2", warm);
  return (
    <group>
      {CLOUDS.map((c, i) => (
        <group key={i} position={[c.p[0] + t * 0.004 * (i % 2 ? 1 : -1) + rush * (i % 2 ? 30 : -30), c.p[1], c.p[2]]} scale={c.s}>
          {[
            [0, 0, 0, 1],
            [1.1, -0.2, 0, 0.75],
            [-1.1, -0.25, 0, 0.7],
            [0.5, 0.45, 0, 0.7],
          ].map(([x, y, z, r], k) => (
            <mesh key={k} position={[x, y, z]}>
              <sphereGeometry args={[r, 14, 10]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Faces                                                               */
/* ------------------------------------------------------------------ */
type Mood = "smile" | "wink" | "yawn" | "wow" | "happy" | "surprised";
const blinkAt = (f: number, seed: number) => {
  const k = (f + seed * 37) % 74;
  return k < 2 ? 0.12 : k < 4 ? 0.45 : 1; // eye openness
};

const black = <meshStandardMaterial color="#1A1020" roughness={0.3} />;
const white = <meshBasicMaterial color="#FFFFFF" toneMapped={false} />;

/** Cute face on the front (+z) of a sphere of radius r. */
const Face: React.FC<{
  r: number;
  f: number;
  seed: number;
  mood: Mood;
  look?: [number, number];
  cheek?: string;
  sclera?: boolean;
}> = ({ r, f, seed, mood, look = [0, 0], cheek = "#FF7FA0", sclera = false }) => {
  const open = blinkAt(f, seed);
  const eye = (side: -1 | 1) => {
    const x = side * 0.34 * r;
    const y = 0.14 * r;
    const z = r * 0.93;
    const winked = mood === "wink" && side === 1;
    const squint = mood === "happy" || winked || mood === "yawn";
    if (squint) {
      // ^ ^ arcs
      return (
        <mesh position={[x, y, z]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.11 * r, 0.035 * r, 6, 14, Math.PI]} />
          {black}
        </mesh>
      );
    }
    const big = mood === "wow" || mood === "surprised" ? 1.25 : 1;
    return (
      <group position={[x, y, z]} scale={[1, open, 1]}>
        {sclera && (
          <mesh scale={[1, 1.15, 0.45]}>
            <sphereGeometry args={[0.2 * r * big, 16, 12]} />
            {white}
          </mesh>
        )}
        <mesh
          position={[look[0] * 0.07 * r, look[1] * 0.07 * r, sclera ? 0.07 * r : 0]}
          scale={[1, 1.3, 0.5]}
        >
          <sphereGeometry args={[(sclera ? 0.1 : 0.12) * r * big, 14, 10]} />
          {black}
        </mesh>
        <mesh position={[look[0] * 0.07 * r + 0.04 * r, look[1] * 0.07 * r + 0.06 * r, (sclera ? 0.13 : 0.07) * r]}>
          <sphereGeometry args={[0.035 * r * big, 8, 6]} />
          {white}
        </mesh>
      </group>
    );
  };
  let mouth: React.ReactNode;
  if (mood === "yawn" || mood === "wow" || mood === "surprised") {
    const s = mood === "yawn" ? [1.1, 1.3] : mood === "wow" ? [0.75, 1.0] : [0.55, 0.7];
    mouth = (
      <group position={[0, -0.3 * r, 0.9 * r]}>
        <mesh scale={[0.2 * r * s[0], 0.2 * r * s[1], 0.08 * r]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#6B1630" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.09 * r * s[1], 0.04 * r]} scale={[0.12 * r * s[0], 0.06 * r, 0.05 * r]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#FF6F8E" roughness={0.6} />
        </mesh>
      </group>
    );
  } else {
    const wide = mood === "happy" || mood === "wink" ? 1.25 : 1;
    mouth = (
      <mesh position={[0, -0.16 * r, 0.93 * r]} rotation={[0.15, 0, Math.PI]}>
        <torusGeometry args={[0.2 * r * wide, 0.04 * r, 8, 18, Math.PI]} />
        {black}
      </mesh>
    );
  }
  return (
    <group>
      {eye(-1)}
      {eye(1)}
      {mouth}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.56 * r, -0.08 * r, 0.8 * r]} scale={[1, 0.6, 0.3]}>
          <sphereGeometry args={[0.13 * r, 12, 8]} />
          <meshBasicMaterial color={cheek} transparent opacity={0.75} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */
const Sun: React.FC<{ f: number; pos: V3; mood: Mood; warm: number; look?: [number, number] }> = ({
  f,
  pos,
  mood,
  warm,
  look,
}) => {
  const t = f >= LOOP_LOCK ? f - TOTAL : f;
  const bob = 0.18 * Math.sin(t * 0.11);
  const tiltZ = 0.08 * Math.sin(t * 0.07);
  const breathe = 1 + 0.03 * Math.sin(t * 0.16);
  const body = mixHex("#FFD21F", "#FF9A1F", warm);
  const rayCol = mixHex("#FFB800", "#FF6A1A", warm);
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, 0, tiltZ]}>
      {/* Glow */}
      <mesh scale={1.55 * breathe}>
        <circleGeometry args={[SUN_R, 40]} />
        <meshBasicMaterial color={mixHex("#FFF6A0", "#FFD08A", warm)} transparent opacity={0.55} toneMapped={false} />
      </mesh>
      {/* Rays */}
      <group rotation={[0, 0, t * 0.02]} position={[0, 0, -0.2]}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const len = 0.75 + 0.15 * Math.sin(t * 0.2 + i * 1.7);
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * (SUN_R + 0.45), Math.sin(a) * (SUN_R + 0.45), 0]}
              rotation={[0, 0, a - Math.PI / 2]}
              scale={[1, len, 1]}
            >
              <coneGeometry args={[0.32, 0.8, 3]} />
              <meshBasicMaterial color={rayCol} toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <group scale={[breathe, 1 / breathe, breathe]}>
        <mesh>
          <sphereGeometry args={[SUN_R, 32, 24]} />
          <meshStandardMaterial color={body} emissive={body} emissiveIntensity={0.75} roughness={0.6} />
        </mesh>
        <Face r={SUN_R} f={f} seed={1} mood={mood} look={look} cheek="#FF7A4A" />
      </group>
    </group>
  );
};

const MOL_COLORS = ["#FFFFFF", "#D9F3FF", "#E6DEFF", "#DFFFE9", "#FFF1D6"];
const Molecule: React.FC<{ f: number; seed: number; pos: V3; r: number; mood: Mood; look?: [number, number] }> = ({
  f,
  seed,
  pos,
  r,
  mood,
  look,
}) => {
  const bob = 0.07 * Math.sin(f * 0.17 + seed * 2.1);
  const sway = 0.12 * Math.sin(f * 0.11 + seed);
  const squash = 1 + 0.06 * Math.sin(f * 0.3 + seed * 3);
  const c = MOL_COLORS[seed % MOL_COLORS.length];
  return (
    <group position={[pos[0], pos[1] + bob, pos[2]]} rotation={[0, sway, sway * 0.5]} scale={[squash, 1 / squash, squash]}>
      <mesh>
        <sphereGeometry args={[r, 20, 14]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} roughness={0.4} />
      </mesh>
      {/* the second atom: molecules are pairs (N2 / O2) */}
      <mesh position={[r * 0.95, r * 0.35, -r * 0.35]}>
        <sphereGeometry args={[r * 0.62, 14, 10]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} roughness={0.4} />
      </mesh>
      <Face r={r} f={f} seed={seed} mood={mood} look={look} />
    </group>
  );
};

const SKIN = "#F5C29A";
const Person: React.FC<{
  f: number;
  pos: V3;
  rotY: number;
  headUp: number;
  mood: Mood;
  look?: [number, number];
  shirt?: string;
}> = ({ f, pos, rotY, headUp, mood, look, shirt = "#FF4F7A" }) => {
  const breathe = 1 + 0.025 * Math.sin(f * 0.14);
  const turn = 0.1 * Math.sin(f * 0.05);
  const HR = 0.55;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* legs */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.17, 0.35, 0]}>
          <capsuleGeometry args={[0.12, 0.5, 4, 8]} />
          <meshStandardMaterial color="#2D5BFF" roughness={0.6} />
        </mesh>
      ))}
      {/* body */}
      <mesh position={[0, 1.05, 0]} scale={[breathe, 1, breathe]}>
        <capsuleGeometry args={[0.36, 0.5, 6, 12]} />
        <meshStandardMaterial color={shirt} roughness={0.55} emissive={shirt} emissiveIntensity={0.15} />
      </mesh>
      {/* arms, swinging a little */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.48, 1.1, 0]} rotation={[0.15 * Math.sin(f * 0.1 + s), 0, s * (0.35 + 0.06 * Math.sin(f * 0.13))]}>
          <capsuleGeometry args={[0.1, 0.5, 4, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.6} />
        </mesh>
      ))}
      {/* head */}
      <group position={[0, 1.95, 0]} rotation={[-headUp, turn, 0.05 * Math.sin(f * 0.07)]}>
        <mesh>
          <sphereGeometry args={[HR, 28, 20]} />
          <meshStandardMaterial color={SKIN} roughness={0.55} emissive={SKIN} emissiveIntensity={0.12} />
        </mesh>
        {/* hair */}
        <mesh position={[0, 0.12, -0.05]} scale={[1.06, 0.85, 1.06]}>
          <sphereGeometry args={[HR, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
          <meshStandardMaterial color="#5A2E14" roughness={0.7} />
        </mesh>
        {/* ears */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * HR * 0.98, 0, 0]} scale={[0.5, 1, 0.7]}>
            <sphereGeometry args={[0.14, 10, 8]} />
            <meshStandardMaterial color={SKIN} roughness={0.6} />
          </mesh>
        ))}
        <Face r={HR} f={f} seed={5} mood={mood} look={look} sclera cheek="#FF8FA0" />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Light                                                               */
/* ------------------------------------------------------------------ */
/** A glowing beam between two points, grown to fraction `grow`. */
const Beam: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; r: number; grow: number; color?: string; f: number }> = ({
  from,
  to,
  r,
  grow,
  color = "#FFFFFF",
  f,
}) => {
  if (grow <= 0) return null;
  const end = from.clone().lerp(to, grow);
  const mid = from.clone().add(end).multiplyScalar(0.5);
  const len = from.distanceTo(end);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, end.clone().sub(from).normalize());
  const pulse = 1 + 0.08 * Math.sin(f * 0.5);
  return (
    <group position={mid} quaternion={q}>
      <mesh>
        <cylinderGeometry args={[r, r, len, 16, 1, true]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh scale={[pulse, 1, pulse]}>
        <cylinderGeometry args={[r * 2.4, r * 2.4, len, 16, 1, true]} />
        <meshBasicMaterial color="#FFFBE0" transparent opacity={0.35} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** A short glowing streak of light travelling from `from` along `dir`. */
const Ray: React.FC<{ from: THREE.Vector3; dir: THREE.Vector3; t: number; len: number; r: number; color: string }> = ({
  from,
  dir,
  t,
  len,
  r,
  color,
}) => {
  const head = from.clone().addScaledVector(dir, t);
  const tail = from.clone().addScaledVector(dir, Math.max(0, t - len));
  const L = head.distanceTo(tail);
  if (L < 0.01) return null;
  const mid = head.clone().add(tail).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  return (
    <group position={mid} quaternion={q}>
      <mesh>
        <capsuleGeometry args={[r, L, 3, 8]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh>
        <capsuleGeometry args={[r * 2.0, L, 3, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.25} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};
const randDir = (i: number) => {
  const a = rand(i, 1) * Math.PI * 2;
  const z = rand(i, 2) * 1.2 - 0.5;
  return v(Math.cos(a), Math.sin(a), z).normalize();
};
const BLUE = "#2FA8FF";
const BLUE_HOT = "#5CE1FF";
const REDS = ["#FF2E3A", "#FF7A1A", "#FF4A1C"];

/* ------------------------------------------------------------------ */
/* Scene 3: the air stage                                              */
/* ------------------------------------------------------------------ */
const AIR_P0 = v(STAGE_AIR - 1.6, 3.0, 0);
const AIR_P1 = v(STAGE_AIR + 1.9, -4.3, 0);
const beamAir = (s: number) => AIR_P0.clone().lerp(AIR_P1, s);
const AIR_MOLS: { s: number; off: number; z: number; r: number }[] = [
  { s: 0.36, off: -0.55, z: 0.2, r: 0.24 },
  { s: 0.4, off: 0.5, z: -0.3, r: 0.22 },
  { s: 0.46, off: -0.1, z: 0.55, r: 0.2 },
  { s: 0.5, off: 0.75, z: 0.1, r: 0.25 },
  { s: 0.53, off: -0.8, z: -0.2, r: 0.23 },
  { s: 0.59, off: 0.2, z: 0.35, r: 0.26 },
  { s: 0.63, off: -0.45, z: 0.1, r: 0.21 },
  { s: 0.67, off: 0.7, z: -0.4, r: 0.22 },
  { s: 0.72, off: -0.15, z: -0.1, r: 0.24 },
  { s: 0.31, off: 0.15, z: -0.6, r: 0.2 },
];
const airPerp = v(AIR_P1.y - AIR_P0.y, -(AIR_P1.x - AIR_P0.x), 0).normalize();

const AirStage: React.FC<{ f: number }> = ({ f }) => {
  const grow = tween(f, S.air, A.air - S.air + 2);
  const hit = f >= A.air;
  const mols = AIR_MOLS.map((m, i) => {
    const base = beamAir(m.s).addScaledVector(airPerp, m.off);
    const kick = f >= A.bounce ? 0.12 * Math.abs(Math.sin((f - A.bounce) * 0.35 + i)) : 0;
    return { ...m, i, p: [base.x, base.y + kick, m.z] as V3 };
  });
  const rays: React.ReactNode[] = [];
  // Blue rays bounce off molecules in every direction, more after "bounce".
  if (f >= A.air + 4) {
    for (let k = 0; k < 60; k++) {
      const m = mols[k % mols.length];
      const birth = k < 10 ? A.air + 4 + k * 3.4 : A.bounce + (k - 10) * 2.1;
      const age = f - birth;
      if (age < 0 || age > 34) continue;
      rays.push(
        <Ray key={`b${k}`} from={v(...m.p)} dir={randDir(k + 3)} t={age * 0.2} len={0.75} r={0.035} color={k % 3 ? BLUE : BLUE_HOT} />,
      );
    }
  }
  // Red rays slip straight down the beam.
  const dir = AIR_P1.clone().sub(AIR_P0).normalize();
  const total = AIR_P0.distanceTo(AIR_P1);
  if (f >= A.air - 4) {
    for (let k = 0; k < 14; k++) {
      const age = (f - A.air + 4 + k * 9) % 60;
      const off = ((k % 3) - 1) * 0.07;
      const start = AIR_P0.clone().addScaledVector(airPerp, off);
      const t = (age / 60) * (total + 1.2);
      if (t > total + 1) continue;
      rays.push(<Ray key={`r${k}`} from={start} dir={dir} t={t} len={0.9} r={0.03} color={REDS[k % 3]} />);
    }
  }
  return (
    <group>
      <Beam from={AIR_P0} to={AIR_P1} r={0.07} grow={grow} f={f} />
      {mols.map((m) => (
        <Molecule
          key={m.i}
          f={f}
          seed={m.i + 2}
          pos={m.p}
          r={m.r}
          mood={!hit ? "smile" : f < A.molecules ? "surprised" : (m.i + Math.floor(f / 20)) % 3 === 0 ? "wow" : "happy"}
          look={[Math.sin(f * 0.07 + m.i), Math.cos(f * 0.05 + m.i) * 0.6]}
        />
      ))}
      {rays}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 4: person + raining blue                                      */
/* ------------------------------------------------------------------ */
const EYES = v(STAGE_PERSON, 2.2, 0.55);
const PersonStage: React.FC<{ f: number }> = ({ f }) => {
  const up = 0.32 * tween(f, A.look - 2, 10);
  const rays: React.ReactNode[] = [];
  if (f >= A.blue3 - 6) {
    for (let k = 0; k < 48; k++) {
      const birth = A.blue3 - 6 + k * 1.6;
      const age = f - birth;
      if (age < 0 || age > 30) continue;
      const src = v(STAGE_PERSON + (rand(k, 4) - 0.5) * 9, 5.5 + rand(k, 5) * 3, -3 + rand(k, 6) * 3.5);
      const d = EYES.clone().sub(src);
      const len = d.length();
      rays.push(
        <Ray key={k} from={src} dir={d.normalize()} t={Math.min(len, (age / 24) * len)} len={1.1} r={0.04} color={k % 3 ? BLUE : BLUE_HOT} />,
      );
    }
  }
  const mood: Mood = f < A.look ? "smile" : "wow";
  return (
    <group>
      <mesh position={[STAGE_PERSON, 0.02, 0]}>
        <cylinderGeometry args={[2.6, 2.9, 0.25, 28]} />
        <meshStandardMaterial color="#FFD98A" roughness={0.9} emissive="#FFD98A" emissiveIntensity={0.2} />
      </mesh>
      <Person f={f} pos={[STAGE_PERSON, 0.15, 0]} rotY={0} headUp={up} mood={mood} look={[0.2 * Math.sin(f * 0.08), f < A.look ? 0 : 1]} />
      {rays}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 5: the long sunset beam                                       */
/* ------------------------------------------------------------------ */
const SET_MOLS = [0.18, 0.28, 0.37, 0.46, 0.55, 0.63, 0.71, 0.79, 0.87];
const SunsetStage: React.FC<{ f: number; fade: number }> = ({ f, fade }) => {
  if (fade <= 0.001) return null;
  const from = v(...SUN_SET);
  const to = v(BEACH_PERSON[0], 2.05, BEACH_PERSON[2]);
  const grow = tween(f, A.light - 4, 40);
  const dir = to.clone().sub(from);
  const total = dir.length();
  dir.normalize();
  const mols = SET_MOLS.map((s, i) => {
    const p = from.clone().addScaledVector(dir, s * total);
    p.addScaledVector(beamPerp, (i % 2 ? 1 : -1) * 0.45);
    p.y += 0.25 * Math.sin(i * 2.3);
    return p;
  });
  const rays: React.ReactNode[] = [];
  if (f >= A.light) {
    // Blue knocked out sideways all along the path.
    for (let k = 0; k < 70; k++) {
      const m = mols[k % mols.length];
      const s = SET_MOLS[k % mols.length];
      const reach = A.light - 4 + s * 40;
      const birth = reach + Math.floor(k / mols.length) * 7;
      const age = f - birth;
      if (age < 0 || age > 30) continue;
      const d = randDir(k + 50);
      d.y = Math.abs(d.y) * 0.8 + 0.2;
      rays.push(<Ray key={`b${k}`} from={m} dir={d.normalize()} t={age * 0.28} len={1.1} r={0.06} color={k % 3 ? BLUE : BLUE_HOT} />);
    }
  }
  if (f >= A.light + 30) {
    // Reds and oranges ride the beam all the way to the person.
    for (let k = 0; k < 16; k++) {
      const age = (f - A.light - 30 + k * 7) % 90;
      const off = ((k % 3) - 1) * 0.12;
      const start = from.clone().addScaledVector(beamPerp, off);
      const t = (age / 90) * (total + 2);
      if (t > total) continue;
      rays.push(<Ray key={`r${k}`} from={start} dir={dir} t={t} len={2.2} r={0.08} color={REDS[k % 3]} />);
    }
  }
  const smile = f >= A.leaving;
  return (
    <group scale={1}>
      <Beam from={from} to={to} r={0.12} grow={grow} color="#FFF4D0" f={f} />
      {/* the thick layer of air near the ground */}
      <mesh position={[0, 0.9, -12]}>
        <boxGeometry args={[60, 1.8, 40]} />
        <meshBasicMaterial color="#FFE7A3" transparent opacity={0.18 * fade} depthWrite={false} toneMapped={false} />
      </mesh>
      {mols.map((p, i) => (
        <group key={i} scale={fade}>
          <Molecule
            f={f}
            seed={i + 20}
            pos={[p.x, p.y, p.z]}
            r={0.32}
            mood={grow * 0.9 > SET_MOLS[i] ? ((i + Math.floor(f / 18)) % 2 ? "happy" : "wow") : "smile"}
            look={[Math.sin(f * 0.06 + i), 0.3]}
          />
        </group>
      ))}
      {rays}
      <group scale={fade} position={[BEACH_PERSON[0], 0, BEACH_PERSON[2]]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[2.2, 2.5, 0.25, 28]} />
          <meshStandardMaterial color="#FFC970" roughness={0.9} emissive="#FFC970" emissiveIntensity={0.2} />
        </mesh>
        <Person
          f={f}
          pos={[0, 0.15, 0]}
          rotY={Math.PI + 0.12}
          headUp={0.05}
          mood={smile ? "happy" : "smile"}
          look={[0, 0.2]}
          shirt="#7A5CFF"
        />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */
const sunMood = (f: number): Mood => {
  if (f >= A.has - 2 && f < A.has + 20) return "wink";
  if (f >= S.sunset && f < A.sunset + 26) return "yawn";
  if (f >= A.leaving && f < S.loop) return "happy";
  if (f >= A.real && f < S.sun) return "happy";
  return "smile";
};

export const World: React.FC<{ f: number }> = ({ f }) => {
  const pose = poseAt(f);
  const warm = warmAt(f);
  const sun = sunPosAt(f);
  const loopT = f - TOTAL;
  const rush = f >= S.loop && f < LOOP_LOCK ? Math.sin(tween(f, S.loop, LOOP_LOCK - S.loop) * Math.PI) * 0.6 : 0;
  const sunsetFade =
    f < S.sunset ? 0 : f < S.loop ? 1 : 1 - tween(f, S.loop, 14);
  const hookAppear = f >= TOTAL - 20 ? 1.093 * tween(f, TOTAL - 20, 19) : undefined;
  const ambient = mixHex("#FFFFFF", "#FFE2C8", warm);

  return (
    <>
      <CameraRig pose={pose} />
      <ambientLight intensity={0.9} color={ambient} />
      <hemisphereLight args={["#FFFFFF", mixHex("#7FC8FF", "#FFB070", warm), 0.8]} />
      <directionalLight position={[4, 8, 6]} intensity={1.6} color={mixHex("#FFFFFF", "#FFD9A0", warm)} />
      <directionalLight position={[-6, 3, -4]} intensity={0.9} color={mixHex("#BDE6FF", "#FF9AC8", warm)} />

      <SkyDome warm={warm} />
      <Ocean f={f} warm={warm} />
      <Sparkles f={f} warm={warm} center={[0, 0, 0]} />
      <Clouds f={f} warm={warm} rush={rush} />
      <Sun
        f={f}
        pos={sun}
        warm={warm}
        mood={sunMood(f)}
        look={f >= A.real && f < S.sun ? [-0.6, -0.4] : [0.3 * Math.sin(f * 0.04), 0.2 * Math.sin(f * 0.03)]}
      />
      {f >= S.air - 2 && f < S.person + 2 && <AirStage f={f} />}
      {f >= S.person - 2 && f < S.sunset + 2 && <PersonStage f={f} />}
      <SunsetStage f={f} fade={sunsetFade} />

      <Hud pose={pose}>
        <ImpactText3D
          lines={["NOT THE", "OCEAN"]}
          frame={f >= TOTAL - 20 ? loopT : f}
          from={0}
          to={f >= TOTAL - 20 ? Infinity : A.one}
          color={SERIES_COLORS.yellow}
          side="#B84A00"
          maxWidth={760}
          appear={hookAppear}
        />
        <ImpactText3D lines={["ALL COLORS"]} frame={f} from={A.every} to={S.air - 2} color="#FFFFFF" side="#FF3FA4" />
        <ImpactText3D lines={["BLUE", "BOUNCES"]} frame={f} from={A.bounce} to={A.way} color={SERIES_COLORS.sky} side="#0B3A8A" />
        <ImpactText3D
          lines={["BLUE", "EVERYWHERE"]}
          frame={f}
          from={A.blue3}
          to={S.sunset - 2}
          color={SERIES_COLORS.sky}
          side="#0B3A8A"
        />
        <ImpactText3D lines={["SUNSET"]} frame={f} from={A.sunset} to={A.crosses + 30} color={SERIES_COLORS.orange} side="#8A1A00" maxLineHeight={170} />
      </Hud>
    </>
  );
};
