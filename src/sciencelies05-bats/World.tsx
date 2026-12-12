import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, lerp, tween } from "../hielo/theme";
import { CuteFace, Mood } from "../series/CuteFace";
import { SERIES_COLORS } from "../series/layout";
import { noiseTex } from "../series/look";
import { hookAppear, loopT } from "../series/loop";
import { punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { A, CATCH, LOOP_LOCK, PUNCHES, S, TOTAL } from "./timings";

type V3 = [number, number, number];
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
const P = (pos: V3, look: V3, fov = 34): Pose => ({ pos, look, fov });
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

/* ------------------------------------------------------------------ */
/* Stages                                                              */
/* ------------------------------------------------------------------ */
/** Hook stage (moon) sits at the origin; the forest stage at x = FX. */
const FX = 40;
const BAT_HOME: V3 = [0, 1.2, 0];
const BAT_FLY: V3 = [FX, 2.2, 0];

/** The frame-0 shot; `t` is continuous through negatives for the loop. */
export const hookPose = (t: number): Pose => ({
  pos: [0.08 * Math.sin(t * 0.03), 1.55 + 0.03 * Math.sin(t * 0.05), 8.2 - 0.002 * t],
  look: [0, 1.55, 0],
  fov: 34,
});

/** The moth flutters around in front of the trees. */
const mothPos = (f: number): V3 => [
  FX + 3.3 + 0.35 * Math.sin(f * 0.13),
  2.7 + 0.25 * Math.sin(f * 0.21),
  -1.2 + 0.25 * Math.cos(f * 0.11),
];
const CATCH_AT = mothPos(CATCH);

const basePose = (f: number): Pose => {
  if (f < S.eyes) {
    const push = P([0.0, 1.5, 7.2], [0, 1.45, 0]);
    let p = hookPose(f);
    p = lerpPose(p, push, ease(f, A.blind - 4, 16));
    p = lerpPose(p, hookPose(f), ease(f, A.and - 4, 18));
    return p;
  }
  if (f < S.superpower) {
    const close = P([0.15, 1.5, 4.6], [0, 1.4, 0]);
    const closer = P([-0.1, 1.45, 4.0], [0, 1.4, 0]);
    let p = lerpPose(hookPose(f), close, ease(f, S.eyes, 12));
    p = lerpPose(p, closer, ease(f, A.eyes - 4, 30));
    return p;
  }
  if (f < S.scream) {
    const start = P([FX + 1.4, 3.2, 10.5], [FX, 2.4, 0]);
    const mid = P([FX + 0.4, 2.6, 8.6], [FX, 2.35, 0]);
    const low = P([FX - 1.3, 1.6, 7.8], [FX, 2.5, 0]);
    let p = lerpPose(start, mid, ease(f, S.superpower, 14));
    p = lerpPose(p, low, ease(f, A.hunt - 4, 24));
    return p;
  }
  if (f < S.echo) {
    const close = P([FX - 2.2, 2.6, 7.4], [FX + 0.3, 2.5, 0]);
    const wide = P([FX - 0.6, 3.0, 9.8], [FX + 1.5, 2.5, -0.4]);
    let p = lerpPose(P([FX - 2.8, 2.8, 9.0], [FX, 2.5, 0]), close, ease(f, S.scream, 10));
    p = lerpPose(p, wide, ease(f, A.high - 2, 22));
    return p;
  }
  if (f < S.outro) {
    const wide = P([FX + 2.0, 3.4, 11.5], [FX + 2.3, 2.3, -1.0]);
    const map = P([FX + 1.2, 6.8, 11.2], [FX + 2.2, 1.5, -2.4]);
    const chase = P([FX + 4.4, 3.4, 9.6], [CATCH_AT[0] - 0.3, CATCH_AT[1], CATCH_AT[2]]);
    let p = lerpPose(P([FX + 0.6, 2.9, 9.0], [FX + 1.2, 2.4, -0.5]), wide, ease(f, S.echo, 14));
    p = lerpPose(p, map, ease(f, A.map3d - 6, 22));
    p = lerpPose(p, chase, ease(f, A.they2 - 4, 24));
    return p;
  }
  // Outro: the bat waves in front of the moon, then flies back to frame 0.
  const wave = P([0.4, 1.6, 7.6], [-0.2, 1.6, 0]);
  const p = lerpPose(P([0.8, 1.9, 9.0], [-0.2, 1.6, 0]), wave, ease(f, S.outro, 12));
  return lerpPose(p, hookPose(f - TOTAL), ease(f, S.flyHome, LOOP_LOCK - S.flyHome));
};

export const poseAt = (f: number): Pose => {
  const p = f >= LOOP_LOCK ? hookPose(f - TOTAL) : basePose(f);
  return { ...p, fov: p.fov * (1 - 0.07 * punchAt(f, PUNCHES)) };
};

/* ------------------------------------------------------------------ */
/* Bat state                                                           */
/* ------------------------------------------------------------------ */
type BatState = {
  pos: V3;
  rotY: number;
  rotZ: number;
  scale: number;
  cross: number; // arms crossed (0..1)
  angry: number; // brows + puff cloud (0..1)
  flap: number; // wing flap amplitude (0..1)
  wave: number; // waving wing (0..1)
  mood: Mood;
  look: [number, number];
};

/** Frame-0 pose: offended, arms crossed, looking at the camera. */
const hookState = (t: number): BatState => ({
  pos: [BAT_HOME[0], BAT_HOME[1] + 0.03 * Math.sin(t * 0.12), BAT_HOME[2]],
  rotY: 0.04 * Math.sin(t * 0.05),
  rotZ: 0.035 * Math.sin(t * 0.07),
  scale: 1,
  cross: 1,
  angry: 1,
  flap: 0,
  wave: 0,
  mood: "grumpy",
  look: [0, 0],
});

const batAt = (f: number): BatState => {
  if (f >= LOOP_LOCK) return hookState(f - TOTAL);
  if (f < S.eyes) {
    const s = hookState(f);
    // "Blind as a bat?!" - an offended head shake
    const k = f - (A.bat + 6);
    if (k >= 0 && k < 24) s.rotY += 0.22 * Math.sin(k * 0.9) * Math.exp(-k / 9);
    if (f >= A.insane && f < A.insane + 20) s.mood = "surprised";
    return s;
  }
  if (f < S.superpower) {
    const open = ease(f, S.eyes, 10);
    return {
      pos: [0, 1.2 + 0.03 * Math.sin(f * 0.12), 0],
      rotY: 0.05 * Math.sin(f * 0.07),
      rotZ: 0,
      scale: 1,
      cross: 1 - open,
      angry: 1 - open,
      flap: 0.12 * open,
      wave: 0,
      mood: f >= A.eyes ? "wow" : "smile",
      look: f >= A.eyes ? [Math.sin((f - A.eyes) * 0.16) * 0.9, 0.25] : [0, 0],
    };
  }
  const bob = 0.08 * Math.sin(f * 0.21);
  if (f < S.scream) {
    const flex = f >= A.superpower && f < A.superpower + 14 ? 0.12 * Math.sin(((f - A.superpower) / 14) * Math.PI) : 0;
    return {
      pos: [BAT_FLY[0], BAT_FLY[1] + bob, 0],
      rotY: -0.15 + 0.1 * Math.sin(f * 0.05),
      rotZ: 0.06 * Math.sin(f * 0.1),
      scale: 1 + flex,
      cross: 0,
      angry: 0,
      flap: 1,
      wave: 0,
      mood: f >= A.superpower && f < A.hunt ? "happy" : "smile",
      look: [0.3, 0.1],
    };
  }
  if (f < S.echo) {
    return {
      pos: [BAT_FLY[0], BAT_FLY[1] + 0.1 + bob * 0.6, 0],
      rotY: ease(f, S.scream, 10) * 0.55,
      rotZ: 0.03 * Math.sin(f * 0.6),
      scale: 1,
      cross: 0,
      angry: 0,
      flap: 0.8,
      wave: 0,
      mood: "wow",
      look: [0.8, 0],
    };
  }
  if (f < S.outro) {
    // Swoop onto the moth.
    const k = ease(f, A.they2, CATCH - A.they2);
    const from: V3 = [BAT_FLY[0], BAT_FLY[1] + 0.1 + bob * 0.6, 0];
    const to: V3 = [CATCH_AT[0] - 0.55, CATCH_AT[1] - 0.15, CATCH_AT[2] + 0.4];
    const pos = mix3(from, to, k);
    pos[1] += Math.sin(k * Math.PI) * 0.5;
    const chew = f >= CATCH && f < CATCH + 20 ? 0.04 * Math.sin((f - CATCH) * 1.4) : 0;
    return {
      pos,
      rotY: 0.55 + 0.25 * k,
      rotZ: -0.2 * Math.sin(k * Math.PI),
      scale: 1 + chew,
      cross: 0,
      angry: 0,
      flap: 0.8 + 0.4 * Math.sin(k * Math.PI),
      wave: 0,
      mood: f >= CATCH ? (f < CATCH + 20 ? "happy" : "wink") : f >= A.they2 ? "wow" : "smile",
      look: [0.9, 0.2],
    };
  }
  // Outro: wave, then fly home in an arc and land on the frame-0 pose.
  const waveAt: V3 = [-0.25, 1.4 + 0.07 * Math.sin(f * 0.2), 0];
  const k = ease(f, S.flyHome, LOOP_LOCK - S.flyHome);
  const home = hookState(f - TOTAL);
  const pos = mix3(waveAt, home.pos, k);
  pos[1] += Math.sin(k * Math.PI) * 0.75;
  pos[2] -= Math.sin(k * Math.PI) * 1.2;
  const land = ease(f, LOOP_LOCK - 12, 12);
  return {
    pos,
    rotY: lerp(0.25, home.rotY, k),
    rotZ: lerp(0.08 * Math.sin(f * 0.1), home.rotZ, k) + 0.3 * Math.sin(k * Math.PI) * 0.5,
    scale: 1,
    cross: land,
    angry: land,
    flap: (1 - land) * (k > 0 ? 1 : 0.45),
    wave: 1 - ease(f, S.flyHome - 2, 8),
    mood: f >= LOOP_LOCK - 10 ? "grumpy" : f >= A.follow && f < A.follow + 24 ? "wink" : "happy",
    look: [0, 0],
  };
};

/* ------------------------------------------------------------------ */
/* Materials & textures                                                */
/* ------------------------------------------------------------------ */
const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const useMats = () =>
  useMemo(() => {
    const noise = noiseTex(60, 4);
    const sky = canvasTex(64, 512, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#160F45");
      g.addColorStop(0.45, "#3A2A8C");
      g.addColorStop(0.8, "#8A4FB8");
      g.addColorStop(1, "#E58BC0");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 512);
    });
    const glow = canvasTex(256, 256, (ctx) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, "rgba(255,244,200,0.9)");
      g.addColorStop(0.35, "rgba(255,230,170,0.35)");
      g.addColorStop(1, "rgba(255,220,160,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    });
    const moonTex = canvasTex(256, 256, (ctx) => {
      ctx.fillStyle = "#FFF6D2";
      ctx.fillRect(0, 0, 256, 256);
      const craters: [number, number, number][] = [[80, 90, 26], [170, 70, 16], [150, 160, 34], [70, 180, 14], [200, 130, 10]];
      for (const [x, y, r] of craters) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, "rgba(225,205,150,0.75)");
        g.addColorStop(1, "rgba(225,205,150,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    const darkSky = canvasTex(64, 512, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#03040E");
      g.addColorStop(1, "#0B1430");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 512);
    });
    return {
      sky: new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }),
      darkSky: new THREE.MeshBasicMaterial({ map: darkSky, toneMapped: false, transparent: true }),
      glow: new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      moon: new THREE.MeshBasicMaterial({ map: moonTex, toneMapped: false }),
      star: new THREE.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
      hill: new THREE.MeshStandardMaterial({ color: "#2A1B5C", roughness: 1, emissive: "#1A0F40", emissiveIntensity: 0.6 }),
      fur: new THREE.MeshPhysicalMaterial({
        color: "#5E3FB8",
        roughness: 0.75,
        roughnessMap: noise,
        bumpMap: noise,
        bumpScale: 0.6,
        sheen: 1,
        sheenColor: new THREE.Color("#B9A0FF"),
        sheenRoughness: 0.6,
        emissive: "#2B1A5E",
        emissiveIntensity: 0.35,
      }),
      belly: new THREE.MeshPhysicalMaterial({
        color: "#E6D8FF",
        roughness: 0.8,
        roughnessMap: noise,
        sheen: 1,
        sheenColor: new THREE.Color("#FFFFFF"),
        emissive: "#5A4A80",
        emissiveIntensity: 0.25,
      }),
      wing: new THREE.MeshPhysicalMaterial({
        color: "#8C6CE6",
        roughness: 0.55,
        side: THREE.DoubleSide,
        sheen: 0.6,
        sheenColor: new THREE.Color("#B49CFF"),
        emissive: "#3A2480",
        emissiveIntensity: 0.45,
      }),
      bone: new THREE.MeshStandardMaterial({ color: "#2C1D5A", roughness: 0.5, emissive: "#140A30", emissiveIntensity: 0.4 }),
      innerEar: new THREE.MeshStandardMaterial({ color: "#FF8FB8", roughness: 0.6, emissive: "#802040", emissiveIntensity: 0.3 }),
      fang: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.2, emissive: "#FFFFFF", emissiveIntensity: 0.3 }),
      brow: new THREE.MeshStandardMaterial({ color: "#1A1020", roughness: 0.4 }),
      puff: new THREE.MeshStandardMaterial({ color: "#F4F0FF", roughness: 0.9, emissive: "#9C8CC8", emissiveIntensity: 0.5 }),
      tree: new THREE.MeshStandardMaterial({ color: "#1E6C70", roughness: 0.9, emissive: "#0E3240", emissiveIntensity: 0.6, flatShading: true }),
      trunk: new THREE.MeshStandardMaterial({ color: "#4A2E3A", roughness: 0.9, emissive: "#20101A", emissiveIntensity: 0.5 }),
      ground: new THREE.MeshStandardMaterial({ color: "#1F4A5A", roughness: 1, emissive: "#0C2230", emissiveIntensity: 0.6 }),
      wire: new THREE.MeshBasicMaterial({ color: "#5CF2FF", wireframe: true, toneMapped: false, transparent: true }),
      moth: new THREE.MeshStandardMaterial({ color: "#FFE9B0", roughness: 0.6, emissive: "#C9A050", emissiveIntensity: 0.6, side: THREE.DoubleSide }),
      mothBody: new THREE.MeshStandardMaterial({ color: "#B88A4E", roughness: 0.7, emissive: "#5A3A10", emissiveIntensity: 0.4 }),
    };
  }, []);
type Mats = ReturnType<typeof useMats>;

/** Bat wing membrane: arm along the top, scalloped trailing edge. */
const wingGeometry = (() => {
  let g: THREE.ShapeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(0, 0.18);
    s.quadraticCurveTo(0.6, 0.62, 1.15, 0.72);
    s.lineTo(1.55, 0.3);
    s.quadraticCurveTo(1.3, 0.2, 1.22, -0.12);
    s.quadraticCurveTo(0.95, -0.02, 0.82, -0.32);
    s.quadraticCurveTo(0.55, -0.2, 0.42, -0.5);
    s.quadraticCurveTo(0.22, -0.3, 0, -0.42);
    s.lineTo(0, 0.18);
    g = new THREE.ShapeGeometry(s, 10);
    return g;
  };
})();

/* ------------------------------------------------------------------ */
/* The bat                                                             */
/* ------------------------------------------------------------------ */
const Wing: React.FC<{ side: 1 | -1; st: BatState; f: number; mats: Mats }> = ({ side, st, f, mats }) => {
  const phase = Math.sin(f * 0.75 + (side > 0 ? 0 : 0.0));
  // Flying: flap up/down. Crossed: folded small behind the body.
  let rz = st.flap * (0.15 + 0.75 * phase);
  let ry = -0.15 - st.cross * 1.25;
  let sc = 1 - 0.45 * st.cross;
  if (side === -1 && st.wave > 0) {
    // the screen-left wing (bat's right) waves hello
    rz = lerp(rz, 1.1 + 0.45 * Math.sin(f * 0.55), st.wave);
    ry = lerp(ry, 0.8, st.wave);
    sc = lerp(sc, 0.85, st.wave);
  }
  if (st.flap === 0 && st.cross < 1) rz = 0.25 * (1 - st.cross);
  return (
    <group position={[side * 0.78, 0.05, -0.15]} scale={[side, 1, 1]}>
      <group rotation={[0, ry, rz]} scale={sc}>
        <mesh geometry={wingGeometry()} material={mats.wing} />
        <mesh position={[0.6, 0.47, 0.01]} rotation={[0, 0, 0.42]} material={mats.bone}>
          <capsuleGeometry args={[0.035, 1.1, 4, 8]} />
        </mesh>
        <mesh position={[1.16, 0.74, 0.02]} rotation={[0, 0, -0.6]} material={mats.bone}>
          <coneGeometry args={[0.05, 0.16, 6]} />
        </mesh>
      </group>
    </group>
  );
};

const Bat: React.FC<{ st: BatState; f: number; t: number; mats: Mats }> = ({ st, f, t, mats }) => {
  const breathe = 1 + 0.018 * Math.sin(t * 0.2);
  const puff = st.angry > 0.02 ? st.angry * (0.82 + 0.18 * Math.sin(t * 0.35)) : 0;
  return (
    <group position={st.pos} rotation={[0, st.rotY, st.rotZ]} scale={st.scale}>
      <Wing side={1} st={st} f={f} mats={mats} />
      <Wing side={-1} st={st} f={f} mats={mats} />
      <group scale={[breathe, 1 / breathe, breathe]}>
        {/* body = head: one round fluffy ball */}
        <mesh material={mats.fur} scale={[1, 0.96, 0.92]}>
          <sphereGeometry args={[1, 40, 30]} />
        </mesh>
        <mesh material={mats.belly} position={[0, -0.36, 0.5]} scale={[0.6, 0.5, 0.42]}>
          <sphereGeometry args={[1, 24, 18]} />
        </mesh>
        {/* ears */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.5, 0.78, -0.05]} rotation={[0, 0, -s * 0.38]}>
            <mesh material={mats.fur} position={[0, 0.32, 0]}>
              <coneGeometry args={[0.34, 0.85, 20]} />
            </mesh>
            <mesh material={mats.innerEar} position={[0, 0.27, 0.12]} scale={[1, 1, 0.5]}>
              <coneGeometry args={[0.2, 0.6, 16]} />
            </mesh>
          </group>
        ))}
        <CuteFace r={1} f={f} seed={5} mood={st.mood} look={st.look} sclera />
        {/* fangs */}
        {st.mood !== "wow" &&
          [-1, 1].map((s) => (
            <mesh
              key={s}
              material={mats.fang}
              position={[s * 0.09, st.mood === "grumpy" ? -0.36 : -0.27, 0.9]}
              rotation={[Math.PI + 0.25, 0, 0]}
            >
              <coneGeometry args={[0.04, 0.11, 8]} />
            </mesh>
          ))}
        {/* offended brows */}
        {st.angry > 0.02 &&
          [-1, 1].map((s) => (
            <mesh key={s} material={mats.brow} position={[s * 0.33, 0.42, 0.9]} rotation={[0.2, 0, s * 0.45]} scale={st.angry}>
              <boxGeometry args={[0.3, 0.07, 0.06]} />
            </mesh>
          ))}
        {/* crossed arms over the belly */}
        {st.cross > 0.02 && (
          <group position={[0, -0.6, 0.72]} scale={st.cross}>
            <group rotation={[0, 0, 0.16]}>
              <mesh material={mats.bone} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.12, 0.85, 6, 12]} />
              </mesh>
              <mesh material={mats.fur} position={[0.55, 0, 0.02]}>
                <sphereGeometry args={[0.13, 12, 10]} />
              </mesh>
            </group>
            <group rotation={[0, 0, -0.16]} position={[0, -0.12, 0.09]}>
              <mesh material={mats.bone} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.12, 0.85, 6, 12]} />
              </mesh>
              <mesh material={mats.fur} position={[-0.55, 0, 0.02]}>
                <sphereGeometry args={[0.13, 12, 10]} />
              </mesh>
            </group>
          </group>
        )}
        {/* feet */}
        {[-1, 1].map((s) => (
          <mesh key={s} material={mats.bone} position={[s * 0.28, -0.95, 0.2]} scale={[1, 0.6, 1.3]}>
            <sphereGeometry args={[0.13, 12, 10]} />
          </mesh>
        ))}
      </group>
      {/* tiny angry puff cloud */}
      {puff > 0.02 && (
        <group position={[0.78, 1.25, 0.45]} scale={0.3 * puff}>
          {[
            [0, 0, 0, 0.55],
            [0.5, 0.15, 0, 0.45],
            [-0.45, 0.1, 0.05, 0.42],
            [0.15, 0.45, 0, 0.42],
            [0.85, -0.15, 0.1, 0.3],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} material={mats.puff} position={[x, y + 0.08 * Math.sin(t * 0.3 + i), z]}>
              <sphereGeometry args={[r, 14, 10]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scenery                                                             */
/* ------------------------------------------------------------------ */
const Stars: React.FC<{ x: number; z: number; mats: Mats; count?: number; t: number }> = ({ x, z, mats, count = 70, t }) => (
  <group>
    {Array.from({ length: count }, (_, i) => {
      const tw = 0.6 + 0.4 * Math.sin(t * 0.1 + i * 1.7);
      return (
        <mesh key={i} material={mats.star} position={[x + (rand(i, 1) - 0.5) * 30, -1 + rand(i, 2) * 14, z]} scale={(0.03 + 0.05 * rand(i, 3)) * tw}>
          <sphereGeometry args={[1, 6, 4]} />
        </mesh>
      );
    })}
  </group>
);

const Moon: React.FC<{ pos: V3; r: number; mats: Mats; t: number }> = ({ pos, r, mats, t }) => (
  <group position={pos}>
    <mesh material={mats.glow} position={[0, 0, -0.1]} scale={r * (4.6 + 0.12 * Math.sin(t * 0.06))}>
      <planeGeometry args={[1, 1]} />
    </mesh>
    <mesh material={mats.moon}>
      <circleGeometry args={[r, 48]} />
    </mesh>
  </group>
);

const HookStage: React.FC<{ mats: Mats; t: number }> = ({ mats, t }) => (
  <group>
    <mesh material={mats.sky} position={[0, 3, -12]}>
      <planeGeometry args={[34, 22]} />
    </mesh>
    <Stars x={0} z={-11.9} mats={mats} t={t} />
    <Moon pos={[0.45, 2.55, -6]} r={2.2} mats={mats} t={t} />
    <mesh material={mats.hill} position={[-4.5, -3.2, -5]} scale={[6, 3.6, 1]}>
      <sphereGeometry args={[1, 24, 16]} />
    </mesh>
    <mesh material={mats.hill} position={[4.8, -3.6, -6.5]} scale={[7, 4, 1]}>
      <sphereGeometry args={[1, 24, 16]} />
    </mesh>
  </group>
);

const TREES = Array.from({ length: 22 }, (_, i) => {
  const x = FX - 7 + rand(i, 4) * 15;
  const z = -2.5 - rand(i, 5) * 9;
  return { x, z, h: 2.6 + rand(i, 6) * 2.8 };
});

const Tree: React.FC<{ x: number; z: number; h: number; mat: THREE.Material; trunk: THREE.Material }> = ({ x, z, h, mat, trunk }) => (
  <group position={[x, 0, z]}>
    <mesh material={trunk} position={[0, h * 0.12, 0]}>
      <cylinderGeometry args={[0.1, 0.14, h * 0.25, 6]} />
    </mesh>
    {[0, 1, 2].map((k) => (
      <mesh key={k} material={mat} position={[0, h * (0.35 + k * 0.2), 0]}>
        <coneGeometry args={[h * (0.32 - k * 0.07), h * 0.42, 7]} />
      </mesh>
    ))}
  </group>
);

/** Moth with fluttering wings. */
const Moth: React.FC<{ f: number; pos: V3; scale: number; mats: Mats }> = ({ f, pos, scale, mats }) => {
  const flutter = 0.9 * Math.sin(f * 1.6);
  return (
    <group position={pos} scale={scale * 0.42} rotation={[0.3, -0.4, 0]}>
      <mesh material={mats.mothBody} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.12, 0.45, 4, 8]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[s * flutter, 0, 0]}>
          <mesh material={mats.moth} position={[0.05, 0, s * 0.42]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.3, 1]}>
            <circleGeometry args={[0.38, 16]} />
          </mesh>
          <mesh material={mats.moth} position={[-0.28, 0, s * 0.3]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.24, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Expanding sound rings. */
const Ring: React.FC<{ center: V3; dir: V3; radius: number; opacity: number; color: string }> = ({ center, dir, radius, opacity, color }) => {
  const q = useMemo(() => new THREE.Quaternion(), []);
  q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...dir).normalize());
  if (opacity <= 0) return null;
  return (
    <mesh position={center} quaternion={q} scale={radius}>
      <torusGeometry args={[1, 0.045, 6, 40]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
    </mesh>
  );
};

const ForestStage: React.FC<{ f: number; t: number; mats: Mats; bat: BatState }> = ({ f, t, mats, bat }) => {
  const mapOn = f >= A.map3d - 2;
  const scan = Math.max(0, f - (A.map3d - 2)) * 0.45; // map reveal radius
  const dark = ease(f, A.they2 - 6, 14);
  const mouth: V3 = [bat.pos[0] + 0.5 * Math.sin(bat.rotY), bat.pos[1] - 0.2, bat.pos[2] + 0.8 * Math.cos(bat.rotY)];
  const toMoth = mothPos(f);
  const dir: V3 = [toMoth[0] - mouth[0], toMoth[1] - mouth[1], toMoth[2] - mouth[2]];
  const dist = Math.hypot(...dir);

  const rings: React.ReactNode[] = [];
  // Hunting pulses (soft) during "hunt with sound", screams after.
  const emitFrom = A.hunt;
  const emitTo = A.they2;
  for (let e = emitFrom; e < emitTo; e += f < S.scream ? 14 : 8) {
    const a = f - e;
    if (a < 0 || a > 34) continue;
    const k = a / 34;
    const c = mix3(mouth, toMoth, Math.min(1, (a * 0.22) / dist));
    rings.push(<Ring key={`o${e}`} center={c} dir={dir} radius={0.15 + a * 0.05} opacity={(1 - k) * 0.95} color="#5CF2FF" />);
  }
  // Echoes bounce back from the moth to the bat.
  for (let e = A.echoes - 6; e < CATCH - 6; e += 9) {
    const a = f - e;
    if (a < 0 || a > 24) continue;
    const k = a / 24;
    const c = mix3(toMoth, mouth, k);
    rings.push(<Ring key={`e${e}`} center={c} dir={dir} radius={0.6 - 0.4 * k} opacity={0.95 * (1 - k * 0.6)} color="#FF7FD8" />);
  }

  const lightDim = 1 - 0.7 * dark;
  return (
    <group>
      <ambientLight intensity={0.55 * lightDim} color="#B9B0FF" />
      <directionalLight position={[FX + 4, 6, 6]} intensity={1.9 * lightDim} color="#FFE8C8" />
      <directionalLight position={[FX - 3, 5, -8]} intensity={2.4} color="#A8C8FF" />
      <mesh material={mats.sky} position={[FX, 4, -15]}>
        <planeGeometry args={[46, 26]} />
      </mesh>
      {(mapOn || dark > 0) && (
        <mesh position={[FX, 4, -14.9]}>
          <planeGeometry args={[46, 26]} />
          <meshBasicMaterial map={mats.darkSky.map} toneMapped={false} transparent opacity={Math.max(dark, mapOn ? 0.75 : 0)} />
        </mesh>
      )}
      <Stars x={FX} z={-14.8} mats={mats} t={t} count={50} />
      {!mapOn && <Moon pos={[FX - 3.5, 6.2, -13]} r={1.6} mats={mats} t={t} />}
      {!mapOn && (
        <mesh material={mats.ground} position={[FX, 0, -5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[46, 30]} />
        </mesh>
      )}
      {mapOn && (
        <gridHelper args={[40, 40, "#5CF2FF", "#2A8CA8"]} position={[FX, 0.01, -5]} />
      )}
      {TREES.map((tr, i) => {
        if (!mapOn) return <Tree key={i} {...tr} mat={mats.tree} trunk={mats.trunk} />;
        const d = Math.hypot(tr.x - bat.pos[0], tr.z - bat.pos[2]);
        if (d > scan) return null;
        return <Tree key={i} {...tr} mat={mats.wire} trunk={mats.wire} />;
      })}
      {f >= S.echo - 2 && f < CATCH + 4 && (
        <Moth f={f} pos={f < CATCH ? toMoth : mix3(CATCH_AT, mouth, ease(f, CATCH, 4))} scale={f < CATCH ? 1 : 1 - ease(f, CATCH, 4)} mats={mats} />
      )}
      {rings}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */
export const World: React.FC<{ f: number }> = ({ f }) => {
  const mats = useMats();
  const pose = poseAt(f);
  const t = loopT(f, TOTAL, S.outro);
  const bat = batAt(f);
  const inForest = f >= S.superpower && f < S.outro;
  const appear = hookAppear(f, TOTAL, 22);

  return (
    <>
      <CameraRig pose={pose} />
      {!inForest && (
        <>
          <ambientLight intensity={0.45} color="#C8BFFF" />
          <directionalLight position={[3, 5, 7]} intensity={1.5} color="#FFE6C4" />
          <directionalLight position={[-5, 2, 5]} intensity={0.7} color="#9FD0FF" />
          <directionalLight position={[0.5, 4, -6]} intensity={3.2} color="#FFF1C8" />
          <HookStage mats={mats} t={t} />
        </>
      )}
      {inForest && <ForestStage f={f} t={t} mats={mats} bat={bat} />}
      <Bat st={bat} f={f >= LOOP_LOCK ? f - TOTAL : f} t={t} mats={mats} />

      <Hud pose={pose}>
        <ImpactText3D
          lines={["YOU INSULTED", "BATS"]}
          frame={appear !== undefined ? f - TOTAL : f}
          from={0}
          to={appear !== undefined ? Infinity : A.blind}
          color={SERIES_COLORS.yellow}
          side="#B84A00"
          maxWidth={720}
          appear={appear}
        />
        <ImpactText3D lines={["WORKING", "EYES"]} frame={f} from={A.working} to={S.split} color="#7CF5C8" side="#0B6A4A" maxWidth={640} />
        <ImpactText3D lines={["SUPERPOWER"]} frame={f} from={A.superpower} to={A.hunt} color={SERIES_COLORS.yellow} side="#B84A00" />
        <ImpactText3D lines={["HUNTS WITH", "SOUND"]} frame={f} from={A.hunt} to={S.scream} color="#5CE1FF" side="#0B3A8A" maxWidth={680} />
        <ImpactText3D lines={["SCREAM"]} frame={f} from={A.scream} to={A.high} color={SERIES_COLORS.orange} side="#7A2C00" maxWidth={640} />
        <ImpactText3D lines={["TOO HIGH", "TO HEAR"]} frame={f} from={A.high} to={S.echo} color="#FF7FD8" side="#7A1458" maxWidth={640} />
        <ImpactText3D lines={["ECHOES"]} frame={f} from={A.echoes} to={A.map3d} color="#FF7FD8" side="#7A1458" maxWidth={600} />
        <ImpactText3D lines={["3D MAP"]} frame={f} from={A.map3d} to={A.they2} color="#5CF2FF" side="#0B3A8A" maxWidth={600} />
        <ImpactText3D lines={["IN TOTAL", "DARKNESS"]} frame={f} from={A.total} to={S.outro} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={700} />
      </Hud>
    </>
  );
};
