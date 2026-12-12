import React, { useMemo } from "react";
import * as THREE from "three";
import { blinkAt } from "../series/CuteFace";

/**
 * The goldfish, built from custom shapes so its silhouette reads instantly:
 *  1. rounded, slightly egg-shaped orange body (custom swept profile)
 *  2. shiny overlapping scales (painted scale texture + bump + clearcoat)
 *  3. big round eyes on the sides of the head
 *  4. tall dorsal fin on top
 *  5. small side (pectoral), pelvic and anal fins
 *  6. big flowing fan-shaped double tail
 *  7. small round mouth that opens and closes
 * Local frame: +x = head direction, +y = up, +z = the fish's left side.
 */

type V3 = [number, number, number];

export const BODY_L = 1.8;
const RMAX = 0.64;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Body radius along the length (s = 0 nose .. 1 tail base). */
const radius = (s: number) => {
  const base = RMAX * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(s, 0.82))), 0.68);
  const k = smooth(0.7, 1, s);
  return base * (1 - k) + 0.13 * k;
};
/** Top of the back rises a little behind the head (goldfish hump). */
const topMul = (s: number) => 1 + 0.12 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - 0.12) / 0.62)));
const BELLY = 1.1;
const WIDTH = 0.66;
const xAt = (s: number) => BODY_L * (0.5 - s);

export type FishPose = {
  /** swim clock (frames, continuous across the loop) */
  t: number;
  /** body/tail swing amount (0.4 idle .. 1.6 rushing) */
  swim: number;
  /** tail beat speed multiplier */
  speed: number;
  /** mouth opening 0..1 (it also "blubs" on its own) */
  mouth: number;
  /** target the pupils look at, in fish-local space (null = forward) */
  look: V3 | null;
  /** 0..1: the fish's left eye (+z side, the one toward the camera in most shots) closes in a wink */
  wink: number;
  /** happy squint on both eyes */
  happy: number;
  /** blink seed */
  seed: number;
};

/** Lateral bend of the body centre line at s (swimming wave). */
const bendAt = (s: number, p: FishPose) => {
  const ph = p.t * 0.22 * p.speed;
  return 0.075 * p.swim * (s * s * 1.2 - 0.12) * Math.sin(ph - 2.6 * s);
};

/* ------------------------------------------------------------------ */
/* Textures                                                            */
/* ------------------------------------------------------------------ */
const texCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
};

/** Scale grid on the body: canvas X = s (nose..tail), Y = angle (top, side, belly, side, top). */
const SCALE_COLS = 13;
const SCALE_ROWS = 30;
/** fn draws one scale in a unit-circle space (ctx already translated/scaled). */
const eachScale = (ctx: CanvasRenderingContext2D, fn: (fade: number, r: number) => void, W: number, H: number) => {
  const rx = ((0.82 * W) / SCALE_COLS) * 0.72;
  const ry = (H / SCALE_ROWS) * 0.72;
  // Draw from the tail forward so the scales nearer the head overlap the ones behind.
  for (let c = SCALE_COLS; c >= 0; c--) {
    const s = 0.2 + (c / SCALE_COLS) * 0.82;
    const fade = smooth(0.17, 0.3, s) * (1 - 0.5 * smooth(0.9, 1.02, s));
    for (let r = -1; r <= SCALE_ROWS; r++) {
      const y = ((r + (c % 2 ? 0.5 : 0)) / SCALE_ROWS) * H;
      ctx.save();
      ctx.translate(s * W, y);
      ctx.scale(rx / ry, 1);
      fn(fade, ry);
      ctx.restore();
    }
  }
};

const bodyColor = () =>
  canvasTex("fish-body", 1024, 512, (ctx) => {
    const W = 1024;
    const H = 512;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#E03A06");
    g.addColorStop(0.16, "#F65508");
    g.addColorStop(0.33, "#FF7A10");
    g.addColorStop(0.44, "#FFA232");
    g.addColorStop(0.5, "#FFD585");
    g.addColorStop(0.56, "#FFA232");
    g.addColorStop(0.67, "#FF7A10");
    g.addColorStop(0.84, "#F65508");
    g.addColorStop(1, "#E03A06");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // scales: lighter centre, dark tail-side rim, bright gold edge highlight
    eachScale(ctx, (fade, r) => {
      ctx.globalAlpha = fade;
      const rg = ctx.createRadialGradient(-r * 0.35, -r * 0.2, r * 0.05, 0, 0, r);
      rg.addColorStop(0, "rgba(255,225,140,0.5)");
      rg.addColorStop(0.7, "rgba(255,150,40,0.12)");
      rg.addColorStop(1, "rgba(200,50,0,0.25)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "rgba(170,35,0,0.6)";
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "rgba(255,240,190,0.7)";
      ctx.beginPath();
      ctx.arc(-1.5, 0, r - 2.5, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();
    }, W, H);
    ctx.globalAlpha = 1;
    // gill cover: a curved line behind the eye on each side
    for (const yc of [0.25, 0.75]) {
      ctx.strokeStyle = "rgba(170,40,0,0.7)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const v = -1 + (2 * i) / 30;
        const x = (0.235 + 0.035 * (1 - v * v)) * W;
        const y = (yc + v * 0.13) * H;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,230,170,0.6)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const v = -1 + (2 * i) / 30;
        const x = (0.228 + 0.035 * (1 - v * v)) * W;
        const y = (yc + v * 0.13) * H;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // soft blush on the cheeks
    for (const yc of [0.3, 0.7]) {
      const rg = ctx.createRadialGradient(0.15 * W, yc * H, 0, 0.15 * W, yc * H, 46);
      rg.addColorStop(0, "rgba(255,90,120,0.55)");
      rg.addColorStop(1, "rgba(255,90,120,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }
  });

const bodyBump = () =>
  canvasTex(
    "fish-bump",
    1024,
    512,
    (ctx) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, 1024, 512);
      eachScale(ctx, (fade, r) => {
        ctx.globalAlpha = fade;
        const rg = ctx.createRadialGradient(-r * 0.3, 0, 0, 0, 0, r);
        rg.addColorStop(0, "#C8C8C8");
        rg.addColorStop(0.8, "#8A8A8A");
        rg.addColorStop(1, "#4A4A4A");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      }, 1024, 512);
    },
    false,
  );

/** Fin texture: u = along the rays (base..edge), v = across. Orange base to pale see-through edge, with rays. */
const finTex = () =>
  canvasTex("fish-fin", 512, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, "rgba(250,90,10,1)");
    g.addColorStop(0.4, "rgba(255,120,25,0.95)");
    g.addColorStop(0.78, "rgba(255,170,80,0.85)");
    g.addColorStop(1, "rgba(255,225,180,0.72)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    // rays
    for (let i = 0; i <= 26; i++) {
      const y = (i / 26) * 512;
      ctx.strokeStyle = "rgba(190,45,0,0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y + 0);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,240,200,0.45)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y + 4);
      ctx.lineTo(512, y + 4 + 0);
      ctx.stroke();
    }
    // a bright, slightly frilly rim
    const rim = ctx.createLinearGradient(440, 0, 512, 0);
    rim.addColorStop(0, "rgba(255,255,255,0)");
    rim.addColorStop(1, "rgba(255,250,235,0.55)");
    ctx.fillStyle = rim;
    ctx.fillRect(440, 0, 72, 512);
  });

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
/** A (na+1) x (nb+1) grid whose vertices are moved every frame. */
const makeGrid = (na: number, nb: number, closedB = false) => {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array((na + 1) * (nb + 1) * 3);
  const uv = new Float32Array((na + 1) * (nb + 1) * 2);
  const idx: number[] = [];
  for (let i = 0; i <= na; i++)
    for (let j = 0; j <= nb; j++) {
      const k = i * (nb + 1) + j;
      uv[k * 2] = i / na;
      uv[k * 2 + 1] = j / nb;
      if (i < na && j < nb) {
        const a = k;
        const b = k + nb + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  void closedB;
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};

const fillGrid = (g: THREE.BufferGeometry, na: number, nb: number, fn: (a: number, b: number) => V3) => {
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  for (let i = 0; i <= na; i++)
    for (let j = 0; j <= nb; j++) {
      const k = (i * (nb + 1) + j) * 3;
      const p = fn(i / na, j / nb);
      arr[k] = p[0];
      arr[k + 1] = p[1];
      arr[k + 2] = p[2];
    }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
};

const NS = 56;
const NT = 44;

/** Body surface point at (s, theta) with theta 0 = top, pi/2 = left side, pi = belly. */
const bodyPoint = (s: number, th: number, p: FishPose): V3 => {
  const r = radius(s);
  const c = Math.cos(th);
  const y = r * c * (c > 0 ? topMul(s) : BELLY) + 0.03 * Math.sin(Math.PI * s);
  const z = r * Math.sin(th) * WIDTH + bendAt(s, p);
  return [xAt(s), y, z];
};

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
export const useFishMats = () =>
  useMemo(() => {
    const fin = finTex();
    return {
      body: new THREE.MeshPhysicalMaterial({
        map: bodyColor(),
        bumpMap: bodyBump(),
        bumpScale: 1.6,
        roughness: 0.32,
        metalness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        iridescence: 0.18,
        emissive: new THREE.Color("#FF4A00"),
        emissiveIntensity: 0.1,
      }),
      fin: new THREE.MeshPhysicalMaterial({
        map: fin,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.35,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
        emissive: new THREE.Color("#FF6A10"),
        emissiveIntensity: 0.18,
        depthWrite: false,
      }),
      white: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.08, clearcoat: 1, emissive: "#FFFFFF", emissiveIntensity: 0.12 }),
      iris: new THREE.MeshStandardMaterial({ color: "#2A1606", roughness: 0.2, emissive: "#3A1A00", emissiveIntensity: 0.25 }),
      pupil: new THREE.MeshStandardMaterial({ color: "#0B0610", roughness: 0.1 }),
      shine: new THREE.MeshBasicMaterial({ color: "#FFFFFF", toneMapped: false }),
      lid: new THREE.MeshPhysicalMaterial({ color: "#FF6A0E", roughness: 0.3, clearcoat: 1, emissive: "#FF5A00", emissiveIntensity: 0.15 }),
      lip: new THREE.MeshPhysicalMaterial({ color: "#FF6F5A", roughness: 0.25, clearcoat: 1, emissive: "#FF3A30", emissiveIntensity: 0.15 }),
      mouthIn: new THREE.MeshStandardMaterial({ color: "#5A0A1C", roughness: 0.6 }),
      lash: new THREE.MeshStandardMaterial({ color: "#1A0A08", roughness: 0.4 }),
    };
  }, []);
export type FishMats = ReturnType<typeof useFishMats>;

/* ------------------------------------------------------------------ */
/* Eye                                                                 */
/* ------------------------------------------------------------------ */
const EYE_S = 0.17;
const EYE_R = 0.225;

const Eye: React.FC<{ side: 1 | -1; p: FishPose; mats: FishMats; closed: number }> = ({ side, p, mats, closed }) => {
  // Eye sits on the side of the head, bulging out, turned a little forward and up.
  const s = EYE_S;
  const r = radius(s);
  const y = 0.12;
  const zSurf = r * WIDTH * Math.sqrt(Math.max(0, 1 - (y / r) ** 2));
  const center = new THREE.Vector3(xAt(s) - 0.02, y, side * (zSurf - 0.03) + bendAt(s, p));
  const normal = new THREE.Vector3(0.42, 0.22, side * 0.88).normalize();
  // eye basis: z = normal, y ~ up
  const up0 = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up0, normal).normalize();
  const up = new THREE.Vector3().crossVectors(normal, right).normalize();
  const basis = new THREE.Matrix4().makeBasis(right, up, normal);
  const q = new THREE.Quaternion().setFromRotationMatrix(basis);
  // pupil direction (eye-local), pulled toward the look target, kept inside a cone
  let dir = new THREE.Vector3(0, 0, 1);
  if (p.look) {
    const tgt = new THREE.Vector3(...p.look).sub(center).normalize();
    const local = new THREE.Vector3(tgt.dot(right), tgt.dot(up), tgt.dot(normal));
    dir = new THREE.Vector3(0, 0, 1).lerp(local, 0.6).normalize();
    if (dir.z < 0.8) {
      const xy = Math.hypot(dir.x, dir.y) || 1;
      const zz = 0.8;
      const k = Math.sqrt(1 - zz * zz) / xy;
      dir.set(dir.x * k, dir.y * k, zz);
    }
  }
  const at = (d: number) => dir.clone().multiplyScalar(EYE_R * d);
  const qd = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  const open = Math.max(0.06, (1 - closed) * blinkAt(p.t, p.seed));
  const squint = closed > 0.6 || p.happy > 0.5;
  return (
    <group position={center} quaternion={q}>
      {/* socket ring: body colour bulge around the eye */}
      <mesh material={mats.lid} scale={[1.07, 1.07, 0.55]} position={[0, -0.01, -0.09]}>
        <sphereGeometry args={[EYE_R, 28, 18]} />
      </mesh>
      {squint ? (
        <>
          <mesh material={mats.lid} scale={[1.0, 1.0, 0.5]}>
            <sphereGeometry args={[EYE_R, 28, 18]} />
          </mesh>
          <mesh material={mats.lash} position={[0, -0.04, EYE_R * 0.48]}>
            <torusGeometry args={[EYE_R * 0.6, 0.04, 10, 22, Math.PI]} />
          </mesh>
        </>
      ) : (
        <group scale={[1, open, 1]}>
          <mesh material={mats.white}>
            <sphereGeometry args={[EYE_R, 32, 24]} />
          </mesh>
          <mesh material={mats.iris} position={at(0.84)} quaternion={qd} scale={[1, 1, 0.42]}>
            <sphereGeometry args={[EYE_R * 0.66, 24, 16]} />
          </mesh>
          <mesh material={mats.pupil} position={at(0.93)} quaternion={qd} scale={[1, 1, 0.4]}>
            <sphereGeometry args={[EYE_R * 0.42, 20, 14]} />
          </mesh>
          <mesh material={mats.shine} position={at(1.0).add(up.clone().set(0.05, 0.065, 0.02))}>
            <sphereGeometry args={[EYE_R * 0.17, 12, 10]} />
          </mesh>
          <mesh material={mats.shine} position={at(1.0).add(new THREE.Vector3(-0.045, -0.05, 0.02))}>
            <sphereGeometry args={[EYE_R * 0.08, 10, 8]} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* The fish                                                            */
/* ------------------------------------------------------------------ */
const DNA = 12;
const DNB = 44;
const TNA = 20;
const TNB = 48;
const FNA = 8;
const FNB = 8;

export const Goldfish: React.FC<{ p: FishPose; mats: FishMats; silhouette?: THREE.Material }> = ({ p, mats, silhouette }) => {
  const geo = useMemo(
    () => ({
      body: makeGrid(NS, NT),
      dorsal: makeGrid(DNA, DNB),
      tailL: makeGrid(TNA, TNB),
      tailR: makeGrid(TNA, TNB),
      pecL: makeGrid(FNA, FNB),
      pecR: makeGrid(FNA, FNB),
      pelL: makeGrid(FNA, FNB),
      pelR: makeGrid(FNA, FNB),
      analL: makeGrid(FNA, FNB),
      analR: makeGrid(FNA, FNB),
    }),
    [],
  );
  const ph = p.t * 0.22 * p.speed;

  // Body
  fillGrid(geo.body, NS, NT, (a, b) => bodyPoint(Math.max(0.0015, a), b * Math.PI * 2, p));

  // Dorsal fin: tall, along the back from s=0.26 to 0.7, swept back, rippling.
  fillGrid(geo.dorsal, DNA, DNB, (b, a) => {
    const s = 0.26 + 0.44 * a;
    const H = 0.78;
    const h = H * Math.sin((Math.PI / 2) * Math.min(1, a / 0.22)) * (1 - 0.72 * Math.pow(a, 1.25)) * (1 + 0.018 * Math.sin(a * 30));
    const top = radius(s) * topMul(s) + 0.03 * Math.sin(Math.PI * s) - 0.05;
    const x = xAt(s) - 0.38 * b * (h / H) * (0.6 + 0.4 * a);
    const ripple = 0.075 * Math.pow(b, 1.3) * Math.sin(ph * 1.2 - a * 5.5);
    return [x, top + b * h, bendAt(s, p) + ripple];
  });

  // Double fan tail: two forked fans splayed into a V, long and flowing.
  const s1 = 0.995;
  const baseX = xAt(s1);
  const baseZ = bendAt(s1, p);
  const slope = (bendAt(1, p) - bendAt(0.96, p)) / (BODY_L * 0.04);
  const tailYaw = Math.atan(slope) * 1.6;
  const tailFill = (side: 1 | -1) => (a: number, b: number): V3 => {
    const v = b * 2 - 1; // -1 bottom lobe .. 1 top lobe
    const phiMax = 1.12;
    const phi = v * phiMax;
    const fork = 0.5 + 0.72 * Math.pow(Math.abs(v), 1.1);
    const round = 1 - 0.32 * Math.pow(Math.abs(v), 7);
    const R = 1.38 * fork * round * (1 + 0.02 * Math.sin(v * 18 + side));
    const d = a * R;
    // fan opens from the narrow tail base (peduncle) to the wide edge
    const sx = -Math.cos(phi) * d;
    const sy = v * 0.11 * (1 - a) + Math.sin(phi) * d * 0.92 - 0.12 * a * a;
    // splay outward (double tail), flowing ripple, trailing sway
    const splay = side * (0.06 + 0.5 * a * (0.55 + 0.45 * Math.abs(v)));
    const ripple = 0.13 * Math.pow(a, 1.5) * Math.sin(ph - a * 3.6 + v * 1.4 + (side > 0 ? 0 : 0.5));
    const sway = Math.sin(tailYaw) * -sx;
    return [baseX + sx * Math.cos(tailYaw), sy + 0.02, baseZ + splay * (0.9 + 0.1 * Math.cos(ph)) + ripple + sway];
  };
  fillGrid(geo.tailL, TNA, TNB, tailFill(1));
  fillGrid(geo.tailR, TNA, TNB, tailFill(-1));

  // Small fins: a rounded paddle from an anchor on the body, with flap and ripple.
  const smallFin = (s: number, th: number, side: 1 | -1, len: number, wid: number, dir: V3, flap: number) => {
    const anchor = bodyPoint(s, th, p);
    const d = new THREE.Vector3(...dir).normalize();
    // width direction: along the body
    const w = new THREE.Vector3(1, 0, 0);
    return (a: number, b: number): V3 => {
      const v = b * 2 - 1;
      const width = wid * Math.sin(Math.PI * Math.min(1, 0.25 + a * 0.85)) * (1 - 0.3 * a);
      const L = len * (1 - 0.25 * v * v);
      const fl = flap * a * a;
      return [
        anchor[0] + d.x * a * L + w.x * v * width * 0.5 - 0.06 * a,
        anchor[1] + d.y * a * L + 0.04 * v * a,
        anchor[2] + side * (Math.abs(d.z) * a * L + fl) + 0.02 * Math.sin(ph * 1.4 + a * 3),
      ];
    };
  };
  const flapP = 0.09 * Math.sin(ph * 1.5);
  const flapP2 = 0.06 * Math.sin(ph * 1.2 + 1);
  fillGrid(geo.pecL, FNA, FNB, smallFin(0.34, Math.PI * 0.66, 1, 0.3, 0.2, [-0.7, -0.4, 0.55], flapP));
  fillGrid(geo.pecR, FNA, FNB, smallFin(0.34, -Math.PI * 0.66, -1, 0.3, 0.2, [-0.7, -0.4, 0.55], flapP));
  fillGrid(geo.pelL, FNA, FNB, smallFin(0.5, Math.PI * 0.86, 1, 0.36, 0.2, [-0.55, -0.8, 0.25], flapP2));
  fillGrid(geo.pelR, FNA, FNB, smallFin(0.5, -Math.PI * 0.86, -1, 0.36, 0.2, [-0.55, -0.8, 0.25], flapP2));
  fillGrid(geo.analL, FNA, FNB, smallFin(0.8, Math.PI * 0.92, 1, 0.36, 0.22, [-0.75, -0.62, 0.22], flapP2));
  fillGrid(geo.analR, FNA, FNB, smallFin(0.8, -Math.PI * 0.92, -1, 0.36, 0.22, [-0.75, -0.62, 0.22], flapP2));

  // Mouth: a small round "O" at the nose that opens and closes.
  const blub = 0.5 + 0.5 * Math.sin(p.t * 0.32);
  const m = Math.min(1, Math.max(p.mouth, 0.25 + 0.45 * blub * (1 - p.mouth)));
  const nose = bodyPoint(0.012, Math.PI * 0.5, p);
  const bodyMat = silhouette ?? mats.body;
  const finMat = silhouette ?? mats.fin;

  return (
    <group>
      <mesh geometry={geo.body} material={bodyMat} />
      <mesh geometry={geo.dorsal} material={finMat} renderOrder={2} />
      <mesh geometry={geo.tailL} material={finMat} renderOrder={2} />
      <mesh geometry={geo.tailR} material={finMat} renderOrder={2} />
      <mesh geometry={geo.pecL} material={finMat} renderOrder={2} />
      <mesh geometry={geo.pecR} material={finMat} renderOrder={2} />
      <mesh geometry={geo.pelL} material={finMat} renderOrder={2} />
      <mesh geometry={geo.pelR} material={finMat} renderOrder={2} />
      <mesh geometry={geo.analL} material={finMat} renderOrder={2} />
      <mesh geometry={geo.analR} material={finMat} renderOrder={2} />
      <group position={[BODY_L * 0.5 - 0.03, -0.06, nose[2] * 0 + bendAt(0, p)]} rotation={[0, Math.PI / 2, 0]}>
        <mesh material={silhouette ?? mats.lip} scale={[1, 0.55 + 0.6 * m, 1]}>
          <torusGeometry args={[0.085, 0.04, 12, 24]} />
        </mesh>
        <mesh material={silhouette ?? mats.mouthIn} position={[0, 0, -0.01]} scale={[0.085, 0.085 * (0.45 + 0.6 * m), 0.03]}>
          <sphereGeometry args={[1, 14, 10]} />
        </mesh>
      </group>
      {!silhouette && (
        <>
          <Eye side={1} p={p} mats={mats} closed={p.wink} />
          <Eye side={-1} p={p} mats={mats} closed={0} />
        </>
      )}
      {silhouette && (
        <>
          {[1, -1].map((s) => (
            <mesh key={s} material={silhouette} position={[xAt(EYE_S), 0.12, s * 0.27]}>
              <sphereGeometry args={[EYE_R, 16, 12]} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
};

/** World->fish-local point (for the eyes' look target). */
export const toFishLocal = (target: V3, pos: V3, rotY: number, pitch: number, roll: number, scale = 1): V3 => {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, rotY, pitch, "YZX")),
    new THREE.Vector3(scale, scale, scale),
  );
  const v = new THREE.Vector3(...target).applyMatrix4(m.invert());
  return [v.x, v.y, v.z];
};
