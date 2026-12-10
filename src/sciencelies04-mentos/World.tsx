import { RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, tween } from "../hielo/theme";
import { CuteFace, Mood } from "../series/CuteFace";
import { SERIES_COLORS } from "../series/layout";
import { RoomEnv, SoftShadow, StudioLights, noiseTex } from "../series/look";
import { hookAppear, loopT } from "../series/loop";
import { punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { A, ERUPT, LOOP_LOCK, PUNCHES, S, TOTAL } from "./timings";

type V3 = [number, number, number];
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
const P = (pos: V3, look: V3, fov = 34): Pose => ({ pos, look, fov });
const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};
const wrap = (x: number) => ((x % 1) + 1) % 1;

/* ------------------------------------------------------------------ */
/* Stages                                                              */
/* ------------------------------------------------------------------ */
const GAS = 40; // inside the soda: crowd of trapped gas bubbles
const CANDY = 80; // the smooth Mentos, big
const SURF = 120; // microscopic candy surface full of pits

/* ------------------------------------------------------------------ */
/* Palette (cola, caramel, bright mint, white, sunny sky)              */
/* ------------------------------------------------------------------ */
const COL = {
  cola: "#C2621C",
  colaDeep: "#9E4A12",
  caramel: "#FFA53A",
  mint: "#2EF2B5",
  mintDeep: "#0A8F6A",
  cream: "#FFF6E6",
  sky: "#5CCBFF",
  sun: "#FFE66B",
};

/* ------------------------------------------------------------------ */
/* Procedural textures                                                 */
/* ------------------------------------------------------------------ */
const texCache = new Map<string, THREE.CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
};

/** Sunny outdoor sky: blue to warm yellow, a big soft sun, fluffy clouds. */
const skyTex = () =>
  canvasTex("sky", 512, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#3FB8FF");
    g.addColorStop(0.55, "#9BE3FF");
    g.addColorStop(0.8, "#FFF1A8");
    g.addColorStop(1, "#FFD36B");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    const sun = ctx.createRadialGradient(390, 120, 0, 390, 120, 170);
    sun.addColorStop(0, "rgba(255,255,220,1)");
    sun.addColorStop(0.2, "rgba(255,250,190,0.9)");
    sun.addColorStop(1, "rgba(255,240,160,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 7; k++) {
      const cx = rand(k, 1) * 512;
      const cy = 60 + rand(k, 2) * 230;
      for (let j = 0; j < 6; j++) {
        const r = 18 + rand(k, j + 3) * 26;
        const x = cx + (j - 2.5) * 20;
        const y = cy + Math.sin(j * 1.3) * 8;
        const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
        cg.addColorStop(0, "rgba(255,255,255,0.95)");
        cg.addColorStop(0.7, "rgba(255,255,255,0.7)");
        cg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = cg;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    for (let k = 0; k < 2500; k++) {
      ctx.fillStyle = `rgba(255,255,255,${rand(k, 11) * 0.1})`;
      ctx.fillRect(rand(k, 12) * 512, rand(k, 13) * 512, 2, 2);
    }
  });

/** Inside the soda: caramel glow with fizzy dots. */
const sodaTex = () =>
  canvasTex("soda", 512, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#FFD27A");
    g.addColorStop(0.45, "#FFA53A");
    g.addColorStop(1, "#E07A24");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 160; k++) {
      const x = rand(k, 1) * 512;
      const y = rand(k, 2) * 512;
      const r = 3 + rand(k, 3) * 14;
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + rand(k, 4) * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let k = 0; k < 3000; k++) {
      ctx.fillStyle = `rgba(255,255,255,${rand(k, 11) * 0.12})`;
      ctx.fillRect(rand(k, 12) * 512, rand(k, 13) * 512, 2, 2);
    }
  });

/** Bottle label: bright mint with white waves and a fizzy word. */
const labelTex = () =>
  canvasTex("label", 1024, 256, (ctx) => {
    ctx.fillStyle = COL.mint;
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = "#FFFFFF";
    for (const [y0, amp, h] of [
      [40, 14, 18],
      [200, 12, 22],
    ]) {
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 0; x <= 1024; x += 8) ctx.lineTo(x, y0 + Math.sin((x / 1024) * Math.PI * 8) * amp);
      for (let x = 1024; x >= 0; x -= 8) ctx.lineTo(x, y0 + h + Math.sin((x / 1024) * Math.PI * 8) * amp);
      ctx.fill();
    }
    ctx.font = "900 120px Montserrat, Arial Black, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const cx of [256, 768]) {
      ctx.lineWidth = 16;
      ctx.strokeStyle = COL.mintDeep;
      ctx.strokeText("FIZZ!", cx, 130);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("FIZZ!", cx, 130);
    }
    for (let k = 0; k < 40; k++) {
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rand(k, 1) * 1024, 70 + rand(k, 2) * 110, 4 + rand(k, 3) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

/** Wood-ish caramel picnic table planks. */
const tableTex = () =>
  canvasTex(
    "table",
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#FFB45C";
      ctx.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 220; k++) {
        ctx.strokeStyle = `rgba(${200 + rand(k, 1) * 40},${110 + rand(k, 2) * 40},40,${0.15 + rand(k, 3) * 0.2})`;
        ctx.lineWidth = 1 + rand(k, 4) * 3;
        const y = rand(k, 5) * 512;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + (rand(k, 6) - 0.5) * 20, 340, y + (rand(k, 7) - 0.5) * 20, 512, y);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(150,70,10,0.45)";
      for (let y = 0; y < 512; y += 128) ctx.fillRect(0, y, 512, 6);
    },
    [2, 1],
  );

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
const glossy = (color: string, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.25,
    roughnessMap: noiseTex(36, 3),
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    ...extra,
  });

const useMats = () =>
  useMemo(() => {
    const noise = noiseTex(40, 3);
    return {
      glass: new THREE.MeshPhysicalMaterial({
        color: "#E6FFF5",
        transparent: true,
        opacity: 0.2,
        roughness: 0.04,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        depthWrite: false,
      }),
      glassRim: glossy("#D9FFF2", { transparent: true, opacity: 0.6 }),
      soda: glossy("#8A3B10", { emissive: "#5C2206", emissiveIntensity: 0.3, roughness: 0.1, clearcoat: 1 }),
      foam: glossy(COL.cream, { roughness: 0.45, clearcoat: 0.4, bumpMap: noise, bumpScale: 1.5 }),
      foamTint: glossy("#FFE2B8", { roughness: 0.45, clearcoat: 0.4, bumpMap: noise, bumpScale: 1.5 }),
      label: new THREE.MeshPhysicalMaterial({ map: labelTex(), roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide }),
      cap: glossy(COL.mint, { emissive: COL.mint, emissiveIntensity: 0.1 }),
      mentos: glossy("#FFF8EC", { emissive: "#FFFFFF", emissiveIntensity: 0.12, roughness: 0.3, bumpMap: noiseTex(90, 6), bumpScale: 2.2, sheen: 0.8, sheenColor: new THREE.Color("#FFFFFF"), clearcoat: 0.7 }),
      drop: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.75, roughness: 0.02, clearcoat: 1, emissive: "#DFFFF5", emissiveIntensity: 0.25 }),
      bubble: new THREE.MeshPhysicalMaterial({
        color: "#F0FFFA",
        transparent: true,
        opacity: 0.8,
        roughness: 0.04,
        clearcoat: 1,
        emissive: "#9CFFE0",
        emissiveIntensity: 0.3,
      }),
      table: new THREE.MeshPhysicalMaterial({ map: tableTex(), roughness: 0.55, clearcoat: 0.35, bumpMap: noise, bumpScale: 0.8 }),
      sparkle: new THREE.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
      white: new THREE.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
    };
  }, []);
type Mats = ReturnType<typeof useMats>;

/* ------------------------------------------------------------------ */
/* Soda bottle                                                         */
/* ------------------------------------------------------------------ */
const PROFILE: [number, number][] = [
  [0, 0], [0.82, 0.02], [0.97, 0.12], [1.0, 0.32], [1.0, 2.45], [0.95, 2.8], [0.72, 3.25], [0.45, 3.6], [0.34, 3.85], [0.33, 4.2],
];
const NECK_TOP = 4.2;
const LEVEL = 3.3;
const rAt = (y: number) => {
  for (let i = 1; i < PROFILE.length; i++) {
    const [r0, y0] = PROFILE[i - 1];
    const [r1, y1] = PROFILE[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0);
  }
  return PROFILE[PROFILE.length - 1][0];
};
const geoCache = new Map<string, THREE.BufferGeometry>();
const cachedGeo = (key: string, make: () => THREE.BufferGeometry) => {
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = make();
  geoCache.set(key, g);
  return g;
};
const glassGeo = () => cachedGeo("glass", () => new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 64));
const sodaGeo = () =>
  cachedGeo("soda", () => {
    const pts: THREE.Vector2[] = [];
    for (const [r, y] of PROFILE) {
      if (y > LEVEL) break;
      pts.push(new THREE.Vector2(r * 0.94, Math.max(0.05, y)));
    }
    pts.push(new THREE.Vector2(rAt(LEVEL) * 0.94, LEVEL), new THREE.Vector2(0, LEVEL));
    return new THREE.LatheGeometry(pts, 64);
  });

/** Point on the bottle surface (front-facing angle th, height y, radial scale k). */
const onBottle = (th: number, y: number, k = 1): V3 => {
  const r = rAt(y) * k;
  return [Math.sin(th) * r, y, Math.cos(th) * r];
};

const Bottle: React.FC<{ t: number; mats: Mats; fizz?: number; shake?: number }> = ({ t, mats, fizz = 1, shake = 0 }) => {
  return (
    <group position={[shake * Math.sin(t * 2.7), 0, shake * Math.cos(t * 3.1) * 0.5]}>
      <mesh geometry={sodaGeo()} material={mats.soda} />
      {/* foam ring on the soda surface */}
      <mesh position={[0, LEVEL + 0.01, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.foam}>
        <torusGeometry args={[rAt(LEVEL) * 0.86, 0.06, 8, 40]} />
      </mesh>
      {/* bubbles rising inside, in front of the soda (seen through the glass) */}
      {Array.from({ length: 26 }, (_, i) => {
        const speed = 0.006 + rand(i, 1) * 0.008;
        const u = wrap(t * speed * fizz + rand(i, 2));
        const y = 0.25 + u * (LEVEL - 0.4);
        const th = (rand(i, 3) - 0.5) * 2.2 + 0.06 * Math.sin(t * 0.2 + i);
        const p = onBottle(th, y, 0.965);
        const s = (0.03 + rand(i, 4) * 0.05) * (0.6 + 0.4 * u) * (1 + 0.15 * Math.sin(t * 0.5 + i));
        return (
          <mesh key={i} position={p} scale={[s, s * (1 + 0.1 * Math.sin(t * 0.7 + i)), s * 0.6]} material={mats.bubble}>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        );
      })}
      <mesh geometry={glassGeo()} material={mats.glass} />
      {/* neck lip */}
      <mesh position={[0, NECK_TOP, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.glassRim}>
        <torusGeometry args={[0.35, 0.045, 10, 36]} />
      </mesh>
      <mesh position={[0, NECK_TOP - 0.22, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.glassRim}>
        <torusGeometry args={[0.37, 0.035, 10, 36]} />
      </mesh>
      {/* label */}
      <mesh position={[0, 1.45, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.label}>
        <cylinderGeometry args={[1.012, 1.012, 1.2, 64, 1, true]} />
      </mesh>
      {/* condensation drops, a few sliding down */}
      {Array.from({ length: 46 }, (_, i) => {
        const th = (rand(i, 5) - 0.5) * 2.8;
        const slide = i % 7 === 0;
        const period = 90 + rand(i, 6) * 60;
        const y0 = 0.4 + rand(i, 7) * 2.6;
        const y = slide ? y0 - wrap(t / period + rand(i, 8)) * 0.9 : y0;
        const s = 0.028 + rand(i, 9) * 0.04;
        const p = onBottle(th, y, 1.006);
        return (
          <mesh key={i} position={p} rotation={[0, th, 0]} scale={[s, s * (slide ? 1.6 : 1.2), s * 0.45]} material={mats.drop}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      })}
      {/* twinkling sparkles on the glass highlights */}
      {Array.from({ length: 6 }, (_, i) => {
        const tw = Math.max(0, Math.sin(t * 0.18 + i * 2.1));
        const p = onBottle(-0.5 + i * 0.12, 0.8 + i * 0.5, 1.03);
        return (
          <group key={i} position={p} scale={0.09 * tw * tw} rotation={[0, 0, t * 0.05]}>
            <mesh scale={[0.18, 1, 0.18]} material={mats.sparkle}>
              <octahedronGeometry args={[1, 0]} />
            </mesh>
            <mesh scale={[1, 0.18, 0.18]} material={mats.sparkle}>
              <octahedronGeometry args={[1, 0]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** A Mentos: a glossy white lens-shaped candy with a soft seam. */
const Mentos: React.FC<{ mats: Mats }> = ({ mats }) => (
  <group>
    <mesh scale={[1, 0.56, 1]} material={mats.mentos}>
      <sphereGeometry args={[1, 48, 32]} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.6]} material={mats.mentos}>
      <torusGeometry args={[0.93, 0.07, 10, 48]} />
    </mesh>
  </group>
);

/* ------------------------------------------------------------------ */
/* Gas bubble character                                                */
/* ------------------------------------------------------------------ */
const GasBubble: React.FC<{
  f: number;
  mats: Mats;
  seed: number;
  r: number;
  mood: Mood;
  look?: [number, number];
  jitter?: number;
  face?: boolean;
}> = ({ f, mats, seed, r, mood, look = [0, 0.3], jitter = 0.02, face = true }) => {
  const w = Math.sin(f * 0.23 + seed * 1.7);
  const dx = jitter * Math.sin(f * 1.3 + seed * 2.1);
  const dy = jitter * Math.cos(f * 1.7 + seed * 3.3);
  return (
    <group position={[dx, dy, 0]} scale={[1 + 0.05 * w, 1 - 0.05 * w, 1]} rotation={[0, 0, 0.1 * Math.sin(f * 0.11 + seed)]}>
      <mesh material={mats.bubble}>
        <sphereGeometry args={[r, 24, 16]} />
      </mesh>
      {/* glossy highlight */}
      <mesh position={[-r * 0.38, r * 0.45, r * 0.72]} scale={[r * 0.2, r * 0.12, r * 0.05]} rotation={[0, 0, 0.6]} material={mats.white}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      {face && <CuteFace r={r} f={f} seed={seed} mood={mood} look={look} cheek="#FF8FB0" />}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Hook stage: table, bottle, hovering Mentos, geyser                  */
/* ------------------------------------------------------------------ */
const HOVER_Y = 5.0;
/** Hovering Mentos (continuous in t for the loop). */
const mentosAt = (t: number) => ({
  y: HOVER_Y + 0.09 * Math.sin(t * 0.1),
  spin: t * 0.07,
  tilt: 0.95 + 0.12 * Math.sin(t * 0.06),
});

/** Geyser height over time (0 before the eruption, falls back for the loop). */
const geyserH = (f: number) => {
  if (f < ERUPT) return 0;
  const up = 14 * tween(f, ERUPT, 12);
  const fall = f >= S.loop ? 1 - ease(f, S.loop, 24) : 1;
  return up * fall;
};
/** Slow-motion clock after "Nothing new is created". */
const slowClock = (f: number) => (f < A.nothing ? f : A.nothing + (f - A.nothing) * 0.3);

const Geyser: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const H = geyserH(f);
  if (H <= 0.02) return null;
  const tau = slowClock(f);
  const n = 96;
  return (
    <group position={[0, NECK_TOP - 0.1, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const u = i / (n - 1);
        const y = u * H;
        const r = (0.28 + u * 0.85) * (0.75 + 0.35 * rand(i, 6) + 0.15 * Math.sin(tau * 0.6 + i * 1.3)) * Math.min(1, H / 3);
        const a = rand(i, 7) * Math.PI * 2;
        const spread = (0.15 + u * 0.75) * rand(i, 8);
        const x = 0.25 * u * Math.sin(tau * 0.35 + i * 0.9) + Math.cos(a) * spread;
        const z = 0.2 * u * Math.cos(tau * 0.4 + i * 1.1) + Math.sin(a) * spread * 0.6;
        return (
          <mesh key={i} position={[x, y, z]} scale={r} rotation={[i, tau * 0.05, 0]} material={i % 5 === 0 ? mats.foamTint : mats.foam}>
            <icosahedronGeometry args={[1, 3]} />
          </mesh>
        );
      })}
      {/* spray droplets arcing off the top */}
      {Array.from({ length: 30 }, (_, i) => {
        const period = 26 + rand(i, 2) * 14;
        const u = wrap(tau / period + rand(i, 3));
        const a = rand(i, 4) * Math.PI * 2;
        const sp = 1.2 + rand(i, 5) * 1.6;
        const x = Math.cos(a) * sp * u * 2.2;
        const z = Math.sin(a) * sp * u * 1.2;
        const y = H * 0.85 + u * 2.4 - u * u * 5.5;
        return (
          <mesh key={`s${i}`} position={[x, y, z]} scale={0.12 * (1 - u * 0.5) * Math.min(1, H / 6)} material={i % 2 ? mats.foam : mats.foamTint}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      })}
      {/* foam spilling down the neck */}
      {Array.from({ length: 10 }, (_, i) => {
        const th = (i / 10) * Math.PI * 2;
        const u = wrap(tau / 40 + i * 0.13);
        const yy = -u * 1.6;
        const p = onBottle(th, NECK_TOP - 0.1 + yy, 1.08);
        return (
          <mesh key={`d${i}`} position={[p[0], yy, p[2]]} scale={0.16 * Math.min(1, H / 4) * (1 - u * 0.4)} material={mats.foam}>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Gas bubbles flying out of the geyser happily, in slow motion. */
const Escapees: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  if (f < ERUPT + 4 || f >= S.loop + 6) return null;
  const tau = slowClock(f) - ERUPT;
  const out = f >= S.loop ? 1 - tween(f, S.loop, 6) : 1;
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const s = tau / 60 + rand(i, 1) * 0.4;
        const x = side * (0.6 + s * (1.2 + rand(i, 2) * 1.6));
        const y = 6 + rand(i, 3) * 6 + s * 1.5 + 0.2 * Math.sin(tau * 0.2 + i);
        const z = 0.8 + rand(i, 4) * 1.6;
        const mood: Mood = (i + Math.floor(f / 25)) % 3 === 0 ? "wink" : "happy";
        return (
          <group key={i} position={[x, y, z]} rotation={[0, 0, side * 0.3 * Math.sin(tau * 0.1 + i)]} scale={out * Math.min(1, tau / 8)}>
            <GasBubble f={f} mats={mats} seed={i + 30} r={0.4 + rand(i, 5) * 0.25} mood={mood} look={[side * -0.5, 0.2]} />
          </group>
        );
      })}
    </group>
  );
};

const HookStage: React.FC<{ f: number; t: number; mats: Mats }> = ({ f, t, mats }) => {
  const backdrop = useMemo(() => new THREE.MeshBasicMaterial({ map: skyTex(), toneMapped: false }), []);
  backdrop.map!.offset.set(t * 0.0004, 0);
  const erupting = f >= S.boom && f < S.loop;
  // Mentos: hovering; in the boom scene it drops into the neck
  const m = mentosAt(t);
  const drop = erupting ? tween(f, S.boom, ERUPT - S.boom, (x) => x * x) : 0;
  const my = m.y + (NECK_TOP - 0.2 - m.y) * drop;
  const shakeAmt = erupting ? 0.06 * Math.exp(-(f - ERUPT) / 30) * (f >= ERUPT ? 1 : 0) : 0;
  return (
    <group>
      <mesh position={[0.5, 6, -9]} material={backdrop}>
        <planeGeometry args={[44, 26]} />
      </mesh>
      {/* picnic table */}
      <mesh position={[0, -0.25, 0]} material={mats.table}>
        <boxGeometry args={[30, 0.5, 9]} />
      </mesh>
      <SoftShadow position={[0.15, 0.005, 0.05]} size={[3.2, 3.2]} />
      <Bottle t={t} mats={mats} fizz={erupting ? 4 : 1} shake={shakeAmt} />
      {/* bottle cap lying on the table, rocking */}
      <group position={[1.9, 0.14, 1.1]} rotation={[0.2 + 0.05 * Math.sin(t * 0.15), 0.4, 0.25]}>
        <mesh material={mats.cap}>
          <cylinderGeometry args={[0.36, 0.36, 0.28, 32]} />
        </mesh>
      </group>
      <SoftShadow position={[1.9, 0.006, 1.1]} size={[1, 1]} opacity={0.6} />
      {/* a second Mentos and the roll on the table */}
      <group position={[-1.8, 0.2, 1.3]} rotation={[Math.PI / 2 - 0.05, 0, 0.3 + 0.03 * Math.sin(t * 0.1)]} scale={0.34}>
        <Mentos mats={mats} />
      </group>
      <RoundedBox args={[1.5, 0.42, 0.42]} radius={0.18} smoothness={4} position={[-2.6, 0.21, 0.1]} rotation={[0, 0.5, 0]} material={mats.cap} />
      {drop < 1 && (
        <group position={[0, my, 0]} rotation={[m.tilt * (1 - drop), m.spin, 0.2 * Math.sin(t * 0.05)]} scale={0.42}>
          <Mentos mats={mats} />
        </group>
      )}
      {/* glints spinning around the hovering candy */}
      {drop < 0.2 &&
        [0, 1, 2].map((k) => {
          const a = t * 0.08 + (k * Math.PI * 2) / 3;
          return (
            <mesh key={k} position={[Math.cos(a) * 0.7, m.y + 0.1 * Math.sin(a * 2), Math.sin(a) * 0.7]} scale={0.05 + 0.02 * Math.sin(t * 0.3 + k)} material={mats.sparkle}>
              <octahedronGeometry args={[1, 0]} />
            </mesh>
          );
        })}
      <Geyser f={f} mats={mats} />
      <Escapees f={f} mats={mats} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 2: trapped gas crowd inside the soda                          */
/* ------------------------------------------------------------------ */
const CROWD = Array.from({ length: 8 * 7 }, (_, i) => {
  const row = Math.floor(i / 7);
  const col = i % 7;
  const x = (col - 3) * 0.66 + (row % 2 ? 0.33 : 0) + (rand(i, 1) - 0.5) * 0.08;
  const y = (row - 3.5) * 0.6;
  const z = (rand(i, 2) - 0.5) * 0.6;
  const r = 0.3 + rand(i, 3) * 0.08;
  return { x, y, z, r };
});

const GasStage: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const bg = useMemo(() => new THREE.MeshBasicMaterial({ map: sodaTex(), toneMapped: false }), []);
  bg.map!.offset.set(0, -f * 0.002);
  const eager = tween(f, A.waiting - 4, 16);
  const glow = 0.85 + 0.15 * Math.sin(f * 0.2);
  return (
    <group position={[GAS, 0, 0]}>
      <mesh position={[0, 0, -5]} material={bg}>
        <planeGeometry args={[30, 24]} />
      </mesh>
      {/* the exit: bright bottle neck opening far above */}
      <group position={[0, 3.6, -1.2]}>
        <mesh scale={glow}>
          <circleGeometry args={[1.1, 40]} />
          <meshBasicMaterial color="#FFFBE0" toneMapped={false} />
        </mesh>
        <mesh scale={glow * 1.5}>
          <circleGeometry args={[1.1, 40]} />
          <meshBasicMaterial color="#FFF3B0" transparent opacity={0.5} toneMapped={false} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.glassRim}>
          <torusGeometry args={[1.2, 0.12, 10, 40]} />
        </mesh>
      </group>
      {/* tiny fizz rising behind */}
      {Array.from({ length: 30 }, (_, i) => {
        const u = wrap(f * (0.008 + rand(i, 1) * 0.008) + rand(i, 2));
        return (
          <mesh key={i} position={[(rand(i, 3) - 0.5) * 7, -4 + u * 9, -2.5 + rand(i, 4)]} scale={0.04 + rand(i, 5) * 0.06} material={mats.bubble}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
        );
      })}
      {CROWD.map((b, i) => {
        // pressed together: the whole crowd breathes and pushes upward
        const push = 0.04 * Math.sin(f * 0.15 + b.y);
        const mood: Mood = f >= A.escape - 2 ? ((i + Math.floor(f / 8)) % 4 === 0 ? "surprised" : "wow") : (i + Math.floor(f / 30)) % 5 === 0 ? "surprised" : "smile";
        const lookX = Math.max(-1, Math.min(1, -b.x * 0.4));
        return (
          <group key={i} position={[b.x, b.y + push + eager * 0.12 * (b.y + 2.5) * 0.1, b.z]} scale={[1.06, 0.95, 1]}>
            <GasBubble f={f} mats={mats} seed={i + 1} r={b.r} mood={mood} look={[lookX * eager, 0.2 + 0.8 * eager]} jitter={0.025 + 0.02 * eager} />
          </group>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 3: the smooth Mentos                                          */
/* ------------------------------------------------------------------ */
const CandyStage: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const bg = useMemo(() => new THREE.MeshBasicMaterial({ map: skyTex(), toneMapped: false }), []);
  const shine = tween(f, A.smooth - 4, 18);
  return (
    <group position={[CANDY, 0, 0]}>
      <mesh position={[0, 1, -6]} material={bg}>
        <planeGeometry args={[30, 20]} />
      </mesh>
      <group rotation={[0.75 + 0.1 * Math.sin(f * 0.05), f * 0.03, 0.15]} scale={1.15}>
        <Mentos mats={mats} />
      </group>
      {/* a star glint sweeps across the candy on "smooth" */}
      {shine > 0 && shine < 1 && (
        <group position={[-1.1 + shine * 2.2, 0.5 - 0.3 * shine, 1.3]} scale={0.35 * Math.sin(shine * Math.PI)} rotation={[0, 0, shine * 2]}>
          <mesh scale={[0.15, 1, 0.15]} material={mats.white}>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
          <mesh scale={[1, 0.15, 0.15]} material={mats.white}>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
        </group>
      )}
      {Array.from({ length: 8 }, (_, i) => {
        const a = f * 0.04 + (i / 8) * Math.PI * 2;
        const tw = 0.5 + 0.5 * Math.sin(f * 0.25 + i);
        return (
          <mesh key={i} position={[Math.cos(a) * 2.3, 0.5 * Math.sin(a * 2), Math.sin(a) * 1.2 + 0.5]} scale={0.06 + 0.06 * tw} material={mats.sparkle}>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scenes 3–4: the pitted surface + bubble factory                     */
/* ------------------------------------------------------------------ */
const SURF_SIZE = 16;
const SEG = 170;
const PITS = Array.from({ length: 95 }, (_, i) => {
  const x = (rand(i, 1) - 0.5) * (SURF_SIZE - 1);
  const z = (rand(i, 2) - 0.5) * (SURF_SIZE - 1);
  const r = 0.22 + rand(i, 3) * 0.5;
  return { x, z, r, depth: r * (0.55 + rand(i, 4) * 0.3) };
});
const heightAt = (x: number, z: number) => {
  let h = 0.03 * Math.sin(x * 3.1) * Math.cos(z * 2.7) + 0.02 * Math.sin(x * 7.3 + z * 5.1);
  for (const p of PITS) {
    const dx = x - p.x;
    const dz = z - p.z;
    const d2 = dx * dx + dz * dz;
    if (d2 > p.r * p.r * 4) continue;
    const d = Math.sqrt(d2) / p.r;
    if (d < 1) h -= p.depth * (1 - d * d) ** 1.2;
    h += p.depth * 0.22 * Math.exp(-(((d - 1) / 0.28) ** 2));
  }
  return h;
};
/** Bottom of a pit (where bubbles are born). */
const pitBottom = (p: (typeof PITS)[number]) => heightAt(p.x, p.z);

const useSurface = () =>
  useMemo(() => {
    const g = new THREE.PlaneGeometry(SURF_SIZE, SURF_SIZE, SEG, SEG);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const full = new Float32Array(pos.count);
    const colors = new Float32Array(pos.count * 3);
    const hi = new THREE.Color(COL.cream);
    const lo = new THREE.Color("#F0A35C");
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const h = heightAt(pos.getX(i), pos.getZ(i));
      full[i] = h;
      c.copy(hi).lerp(lo, Math.min(1, Math.max(0, -h * 3.2)));
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    let last = -1;
    const setRough = (k: number) => {
      const q = Math.round(k * 40) / 40;
      if (q === last) return;
      last = q;
      for (let i = 0; i < pos.count; i++) pos.setY(i, full[i] * q);
      pos.needsUpdate = true;
      g.computeVertexNormals();
    };
    return { g, setRough };
  }, []);

/** Birth frames for each pit: bubbles come faster and faster. */
const BIRTHS = (() => {
  const out: number[][] = PITS.map(() => []);
  PITS.forEach((_, i) => {
    let fr = A.every - 6 + rand(i, 9) * 20;
    while (fr < S.boom + 8) {
      out[i].push(fr);
      const k = Math.min(1, Math.max(0, (fr - A.every) / (A.once - A.every)));
      fr += (34 - 28 * k) * (0.7 + 0.6 * rand(i, fr));
    }
  });
  return out;
})();
const LIFE = 44;

const SurfaceStage: React.FC<{ f: number; mats: Mats }> = ({ f, mats }) => {
  const { g, setRough } = useSurface();
  setRough(tween(f, S.surface, 18));
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.32,
        roughnessMap: noiseTex(60, 6),
        bumpMap: noiseTex(80, 8),
        bumpScale: 1.2,
        clearcoat: 0.7,
        clearcoatRoughness: 0.2,
        sheen: 0.5,
        sheenColor: new THREE.Color("#FFFFFF"),
      }),
    [],
  );
  const bg = useMemo(() => new THREE.MeshBasicMaterial({ map: sodaTex(), toneMapped: false }), []);
  bg.map!.offset.set(f * 0.0005, -f * 0.001);
  const bubbles: React.ReactNode[] = [];
  if (f >= A.every - 6) {
    PITS.forEach((p, i) => {
      if (Math.abs(p.x) > 4.5 || p.z < -6 || p.z > 4) return; // only where the camera looks
      const yb = pitBottom(p);
      BIRTHS[i].forEach((b, j) => {
        const age = f - b;
        if (age < 0 || age > LIFE) return;
        const grow = Math.min(1, age / 8);
        const rise = Math.max(0, age - 8);
        const size = p.r * (0.45 + 0.25 * rand(i, j)) * (0.35 + 0.65 * grow) * (1 + rise * 0.012);
        const y = yb + size * 0.8 + rise * rise * 0.004 + rise * 0.05;
        const wob = 0.05 * Math.sin(age * 0.4 + j);
        const face = (i + j) % 3 === 0;
        const mood: Mood = (i + j) % 2 ? "happy" : "wow";
        bubbles.push(
          <group key={`${i}-${j}`} position={[SURF + p.x + wob, y, p.z + wob * 0.5]}>
            <GasBubble f={f} mats={mats} seed={i * 7 + j} r={size} mood={mood} look={[0, 0.6]} jitter={0.01} face={face} />
          </group>,
        );
      });
    });
  }
  // near the end, bubbles swarm the camera and fill the screen
  const swarm = tween(f, A.millions - 6, A.once - A.millions + 10, (x) => x);
  const swarmN = Math.floor(28 * swarm);
  return (
    <group>
      <mesh position={[SURF, 2, -9]} material={bg}>
        <planeGeometry args={[40, 20]} />
      </mesh>
      <mesh geometry={g} material={mat} position={[SURF, 0, 0]} />
      {bubbles}
      {Array.from({ length: swarmN }, (_, i) => {
        const u = wrap(f * (0.01 + rand(i, 1) * 0.01) + rand(i, 2));
        return (
          <group key={`w${i}`} position={[SURF + (rand(i, 3) - 0.5) * 4, 0.4 + u * 4.5, 1.2 + rand(i, 4) * 2.2]}>
            <GasBubble f={f} mats={mats} seed={i + 90} r={0.25 + rand(i, 5) * 0.35} mood={i % 2 ? "wow" : "happy"} look={[0, 0.2]} face={i % 2 === 0} />
          </group>
        );
      })}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */
/** The frame-0 shot; `t` is continuous through negatives for the loop. */
export const hookPose = (t: number): Pose => ({
  pos: [0.9 + 0.15 * Math.sin(t * 0.03), 5.7 + 0.05 * Math.sin(t * 0.05), 9.6 - 0.005 * t],
  look: [0.05, 5.12, 0],
  fov: 34,
});

const basePose = (f: number): Pose => {
  if (f < S.gas) {
    const orbit = P([-1.6, 4.8, 9.0], [0, 4.4, 0]);
    const close = P([0.5, 5.25, 5.2], [0, 4.85, 0]);
    let p = hookPose(f);
    p = lerpPose(p, orbit, ease(f, A.science - 6, 18));
    p = lerpPose(p, close, ease(f, A.wait - 6, S.gas - A.wait + 6));
    return p;
  }
  if (f < S.candy) {
    const crowd = P([GAS + 0.3, 0.2, 6.6], [GAS, 0.9, 0]);
    const tight = P([GAS - 0.6, -0.3, 4.8], [GAS, 0.5, 0]);
    const up = P([GAS + 0.2, -0.6, 5.4], [GAS, 1.9, 0]);
    let p = lerpPose(P([GAS, 0.6, 9.5], [GAS, 0.9, 0]), crowd, ease(f, S.gas, 12));
    p = lerpPose(p, tight, ease(f, A.packed - 4, 16));
    p = lerpPose(p, up, ease(f, A.excuse - 4, 18));
    return p;
  }
  if (f < S.surface) {
    const wide = P([CANDY + 0.6, 1.4, 10.5], [CANDY, 1.2, 0]);
    const orbit = P([CANDY - 1.4, 2.0, 9.2], [CANDY, 1.1, 0]);
    const dive = P([CANDY + 0.2, 1.05, 1.6], [CANDY, 0.6, 0]);
    let p = lerpPose(P([CANDY, 1.4, 11], [CANDY, 1.0, 0]), wide, ease(f, S.candy, 10));
    p = lerpPose(p, orbit, ease(f, A.looks - 4, 20));
    p = lerpPose(p, dive, tween(f, A.up - 2, S.surface - A.up + 2, (x) => x * x * x));
    return p;
  }
  if (f < S.boom) {
    const low = P([SURF + 0.4, 2.4, 6.2], [SURF, 1.2, -1]);
    const glide = P([SURF - 0.8, 2.0, 4.8], [SURF, 0.9, -1.5]);
    const factory = P([SURF + 0.6, 2.8, 5.6], [SURF, 1.4, -1]);
    const swarm = P([SURF, 1.9, 4.2], [SURF, 1.9, -1]);
    let p = lerpPose(P([SURF, 1.2, 2.2], [SURF, 0.3, -1]), low, ease(f, S.surface, 14));
    p = lerpPose(p, glide, ease(f, A.thousands - 4, 30));
    p = lerpPose(p, factory, ease(f, S.factory, 16));
    p = lerpPose(p, swarm, ease(f, A.millions - 4, 40));
    return p;
  }
  if (f < S.loop) {
    const drop = P([0.6, 5.0, 6.8], [0, 4.4, 0]);
    const wide = P([0.8, 6.8, 19], [0, 7.2, 0]);
    const slow = P([-0.8, 8.0, 18], [0, 8.4, 0]);
    let p = lerpPose(drop, wide, ease(f, ERUPT - 2, 14));
    p = lerpPose(p, slow, ease(f, A.nothing, S.loop - A.nothing));
    return p;
  }
  // Loop: the foam falls back and the camera settles on the frame-0 shot.
  const start = P([0.4, 6.4, 15.5], [0, 6.2, 0]);
  return lerpPose(start, hookPose(f - TOTAL), ease(f, S.loop, LOOP_LOCK - S.loop));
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
  const showHook = f < S.gas + 2 || f >= S.boom - 2;
  const showGas = f >= S.gas - 2 && f < S.candy + 2;
  const showCandy = f >= S.candy - 2 && f < S.surface + 2;
  const showSurf = f >= S.surface - 2 && f < S.boom + 2;
  const appear = hookAppear(f, TOTAL, 22);

  return (
    <>
      <CameraRig pose={pose} />
      <RoomEnv intensity={0.4} />
      <StudioLights target={[pose.look[0], pose.look[1], 0]} scale={0.95} />

      {showHook && <HookStage f={f} t={t} mats={mats} />}
      {showGas && <GasStage f={f} mats={mats} />}
      {showCandy && <CandyStage f={f} mats={mats} />}
      {showSurf && <SurfaceStage f={f} mats={mats} />}

      <Hud pose={pose} lights={false}>
        <ImpactText3D
          lines={["NOT", "CHEMICAL"]}
          frame={appear !== undefined ? f - TOTAL : f}
          from={0}
          to={appear !== undefined ? Infinity : A.four}
          color={COL.mint}
          side={COL.mintDeep}
          maxWidth={760}
          appear={appear}
        />
        <ImpactText3D lines={["TINY PITS"]} frame={f} from={A.tiny} to={S.factory - 1} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={720} />
        <ImpactText3D lines={["BUBBLE", "FACTORY"]} frame={f} from={A.bubble} to={S.boom - 1} color={COL.mint} side={COL.mintDeep} maxWidth={760} />
        <ImpactText3D lines={["BOOM!"]} frame={f} from={ERUPT} to={A.the - 1} color={SERIES_COLORS.yellow} side="#C0390B" maxWidth={640} maxLineHeight={170} />
      </Hud>
    </>
  );
};
