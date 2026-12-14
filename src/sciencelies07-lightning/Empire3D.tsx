import React, { useMemo } from "react";
import * as THREE from "three";

/**
 * Cartoon Empire State Building, built so it reads instantly:
 *  1. wide podium with the 5th-floor setback
 *  2. tall slim shaft with Art Deco vertical piers and a projecting centre bay
 *  3. lit windows in vertical columns
 *  4. stepped setback tiers near the top, crowned with light
 *  5. fluted mooring-mast drum
 *  6. needle spire (antenna) with a red beacon
 * Base at y = 0, spire tip at SPIRE_TIP.
 */

type V3 = [number, number, number];
const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

export const SPIRE_TIP: V3 = [0, 11.0, 0];

/** Tiers: [y0, y1, width (x), depth (z)]. */
const TIERS: [number, number, number, number][] = [
  [0, 0.9, 3.0, 2.3], // podium
  [0.9, 1.35, 2.35, 1.85], // 5th-floor setback
  [1.35, 6.2, 1.7, 1.3], // main shaft
  [6.2, 6.75, 1.45, 1.1],
  [6.75, 7.2, 1.15, 0.9],
  [7.2, 7.55, 0.88, 0.72],
  [7.55, 7.85, 0.66, 0.56], // crown (lit)
];
const MAST_Y0 = 7.85;
const MAST_Y1 = 8.65;

const facadeCanvas = (lit: boolean) => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  if (!lit) {
    // colour map: warm limestone with bright vertical piers
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "#B9AED0");
    g.addColorStop(0.5, "#E2DAF0");
    g.addColorStop(1, "#B9AED0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 1024);
    for (let col = 0; col < 8; col++) {
      // recessed window strip between piers
      ctx.fillStyle = "#3C2F7A";
      ctx.fillRect(col * 32 + 8, 0, 16, 1024);
      // pier highlight
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(col * 32 + 2, 0, 4, 1024);
    }
    for (let row = 0; row < 32; row++) {
      ctx.fillStyle = "rgba(60,50,100,0.35)";
      ctx.fillRect(0, row * 32 + 28, 256, 3);
    }
  } else {
    // emissive map: only windows, some lit warm, some cool, some off
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 256, 1024);
    for (let col = 0; col < 8; col++)
      for (let row = 0; row < 32; row++) {
        const r = rand(col * 32 + row, 7);
        if (r < 0.28) continue;
        ctx.fillStyle = r < 0.75 ? "#FFE08A" : r < 0.9 ? "#FFF6D8" : "#8FE8FF";
        ctx.fillRect(col * 32 + 11, row * 32 + 8, 10, 16);
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const flutedCanvas = () => {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  for (let x = 0; x < 256; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, "#B8B0D0");
    g.addColorStop(0.5, "#F6F2FF");
    g.addColorStop(1, "#9C94BC");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const useEmpireMats = () =>
  useMemo(() => {
    const color = facadeCanvas(false);
    const lit = facadeCanvas(true);
    const tierMat = (w: number, h: number) => {
      const m = color.clone();
      m.repeat.set(Math.max(1, w / 1.3), h / 4.2);
      m.needsUpdate = true;
      const e = lit.clone();
      e.repeat.copy(m.repeat);
      e.needsUpdate = true;
      return new THREE.MeshStandardMaterial({
        map: m,
        emissiveMap: e,
        emissive: new THREE.Color("#FFFFFF"),
        emissiveIntensity: 0.9,
        roughness: 0.55,
        metalness: 0.05,
      });
    };
    return {
      tiers: TIERS.map(([y0, y1, w]) => tierMat(w, y1 - y0)),
      bay: tierMat(0.6, 4.8),
      crown: new THREE.MeshStandardMaterial({ color: "#FFF4C8", emissive: "#FFD86A", emissiveIntensity: 1.2, roughness: 0.4 }),
      mast: new THREE.MeshStandardMaterial({ map: flutedCanvas(), roughness: 0.3, metalness: 0.4, emissive: "#C8B8FF", emissiveIntensity: 0.35 }),
      metal: new THREE.MeshStandardMaterial({ color: "#E8E6F4", roughness: 0.25, metalness: 0.8, emissive: "#9A90D0", emissiveIntensity: 0.3 }),
      beacon: new THREE.MeshBasicMaterial({ color: "#FF2A3A", toneMapped: false }),
      trim: new THREE.MeshStandardMaterial({ color: "#F6EED8", roughness: 0.4, emissive: "#A8A0C8", emissiveIntensity: 0.3 }),
    };
  }, []);
export type EmpireMats = ReturnType<typeof useEmpireMats>;

export const EmpireState: React.FC<{ mats: EmpireMats; t: number; silhouette?: THREE.Material }> = ({ mats, t, silhouette }) => {
  const m = (x: THREE.Material) => silhouette ?? x;
  const beaconOn = Math.sin(t * 0.25) > -0.2;
  return (
    <group>
      {TIERS.map(([y0, y1, w, d], i) => (
        <group key={i}>
          <mesh position={[0, (y0 + y1) / 2, 0]} material={m(i >= TIERS.length - 2 ? mats.crown : mats.tiers[i])}>
            <boxGeometry args={[w, y1 - y0, d]} />
          </mesh>
          {/* cornice trim on every setback */}
          <mesh position={[0, y1 - 0.02, 0]} material={m(mats.trim)}>
            <boxGeometry args={[w + 0.05, 0.05, d + 0.05]} />
          </mesh>
        </group>
      ))}
      {/* projecting centre bays on the shaft (front/back and sides) */}
      <mesh position={[0, 3.95, 0]} material={m(mats.bay)}>
        <boxGeometry args={[0.6, 5.2, 1.46]} />
      </mesh>
      <mesh position={[0, 3.95, 0]} material={m(mats.bay)}>
        <boxGeometry args={[1.86, 5.2, 0.5]} />
      </mesh>
      {/* crown glow fins */}
      {!silhouette &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.35, 7.7, 0.29]} material={mats.crown}>
            <boxGeometry args={[0.05, 0.3, 0.02]} />
          </mesh>
        ))}
      {/* mooring mast: fluted drum with wings, then the dome */}
      <mesh position={[0, (MAST_Y0 + MAST_Y1) / 2, 0]} material={m(mats.mast)}>
        <cylinderGeometry args={[0.26, 0.32, MAST_Y1 - MAST_Y0, 16]} />
      </mesh>
      {[0, Math.PI / 2].map((r) => (
        <mesh key={r} position={[0, MAST_Y0 + 0.25, 0]} rotation={[0, r, 0]} material={m(mats.trim)}>
          <boxGeometry args={[0.66, 0.5, 0.08]} />
        </mesh>
      ))}
      <mesh position={[0, MAST_Y1 + 0.03, 0]} material={m(mats.trim)}>
        <cylinderGeometry args={[0.23, 0.23, 0.06, 16]} />
      </mesh>
      <mesh position={[0, MAST_Y1 + 0.2, 0]} material={m(mats.mast)}>
        <cylinderGeometry args={[0.1, 0.17, 0.34, 12]} />
      </mesh>
      {/* needle spire */}
      <mesh position={[0, MAST_Y1 + 0.55, 0]} material={m(mats.metal)}>
        <cylinderGeometry args={[0.05, 0.08, 0.4, 8]} />
      </mesh>
      <mesh position={[0, (MAST_Y1 + 0.75 + SPIRE_TIP[1]) / 2, 0]} material={m(mats.metal)}>
        <cylinderGeometry args={[0.012, 0.04, SPIRE_TIP[1] - MAST_Y1 - 0.75, 6]} />
      </mesh>
      {[0.25, 0.55, 0.85].map((k) => (
        <mesh key={k} position={[0, MAST_Y1 + 0.75 + k * (SPIRE_TIP[1] - MAST_Y1 - 0.75), 0]} material={m(mats.metal)}>
          <cylinderGeometry args={[0.035 * (1.2 - k), 0.035 * (1.2 - k), 0.04, 6]} />
        </mesh>
      ))}
      <mesh position={SPIRE_TIP} material={m(beaconOn || silhouette ? mats.beacon : mats.metal)}>
        <sphereGeometry args={[0.045, 10, 8]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Lightning                                                           */
/* ------------------------------------------------------------------ */
export type Seg = { a: THREE.Vector3; b: THREE.Vector3; w: number; at: number };

const seeded = (seed: number) => {
  let s = Math.floor(seed * 9973) % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

/**
 * Jagged, branching bolt from `from` to `to` (midpoint displacement).
 * Each segment carries `at` (0..1): how far down the main channel it sits, so
 * leaders can be drawn growing down.
 */
export const makeBolt = (seed: number, from: V3, to: V3, opts: { branches?: number; jag?: number; depth?: number } = {}): Seg[] => {
  const rnd = seeded(seed);
  const { branches = 6, jag = 0.3, depth = 5 } = opts;
  const sub = (pts: THREE.Vector3[], level: number, amp: number): THREE.Vector3[] => {
    if (level === 0) return pts;
    const out: THREE.Vector3[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const m = a.clone().add(b).multiplyScalar(0.5);
      const len = a.distanceTo(b);
      m.x += (rnd() - 0.5) * 2 * amp * len;
      m.z += (rnd() - 0.5) * 2 * amp * len * 0.7;
      m.y += (rnd() - 0.5) * 0.25 * amp * len;
      out.push(m, b);
    }
    return sub(out, level - 1, amp);
  };
  const main = sub([new THREE.Vector3(...from), new THREE.Vector3(...to)], depth, jag);
  const segs: Seg[] = [];
  for (let i = 0; i < main.length - 1; i++) segs.push({ a: main[i], b: main[i + 1], w: 1, at: (i + 1) / (main.length - 1) });
  const branch = (start: THREE.Vector3, at: number, dir: THREE.Vector3, len: number, w: number, lvl: number) => {
    const end = start.clone().add(dir.clone().multiplyScalar(len));
    const pts = sub([start, end], 3, 0.32);
    for (let i = 0; i < pts.length - 1; i++) segs.push({ a: pts[i], b: pts[i + 1], w, at: at + ((i + 1) / (pts.length - 1)) * 0.15 * len });
    if (lvl > 0 && rnd() < 0.8) {
      const k = Math.floor(pts.length * (0.3 + 0.4 * rnd()));
      const d2 = new THREE.Vector3(dir.x + (rnd() - 0.5) * 1.2, dir.y - 0.2, dir.z + (rnd() - 0.5) * 0.6).normalize();
      branch(pts[k], at + 0.05, d2, len * 0.5, w * 0.6, lvl - 1);
    }
  };
  const total = new THREE.Vector3(...from).distanceTo(new THREE.Vector3(...to));
  for (let b = 0; b < branches; b++) {
    const k = Math.floor((0.08 + 0.75 * rnd()) * (main.length - 1));
    const side = rnd() < 0.5 ? -1 : 1;
    const dir = new THREE.Vector3(side * (0.6 + 0.6 * rnd()), -0.5 - 0.6 * rnd(), (rnd() - 0.5) * 0.8).normalize();
    branch(main[k], k / (main.length - 1), dir, total * (0.12 + 0.18 * rnd()), 0.5, 1);
  }
  return segs;
};

const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
const Y = new THREE.Vector3(0, 1, 0);

/** Draws a bolt: white-hot core + violet glow; `grow` (0..1) reveals it top-down; `power` scales brightness. */
export const BoltMesh: React.FC<{ segs: Seg[]; grow?: number; power: number; core: THREE.Material; glow: THREE.Material; width?: number }> = ({
  segs,
  grow = 1,
  power,
  core,
  glow,
  width = 1,
}) => {
  if (power <= 0.01) return null;
  return (
    <group>
      {segs.map((s, i) => {
        if (s.at > grow + 1e-6) return null;
        const d = s.b.clone().sub(s.a);
        const len = d.length();
        const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
        const mid = s.a.clone().add(s.b).multiplyScalar(0.5);
        const r = 0.045 * s.w * width * (0.7 + 0.3 * power);
        return (
          <group key={i} position={mid} quaternion={q}>
            <mesh geometry={unitCyl} material={core} scale={[r, len * 1.04, r]} />
            <mesh geometry={unitCyl} material={glow} scale={[r * 3.2, len, r * 3.2]} />
          </group>
        );
      })}
    </group>
  );
};
