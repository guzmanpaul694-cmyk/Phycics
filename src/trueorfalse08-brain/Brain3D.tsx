import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { noise3, seeded, smoothstep } from "./noise";

/*
 * A realistic human brain built in code (no download).
 * Defining features, all modelled:
 *  1. two hemispheres split by a deep longitudinal (central) fissure
 *  2. dense gyri and sulci over the whole surface (noise-displaced geometry, not a texture)
 *  3. the Sylvian (lateral) fissure separating the temporal lobe, and the central sulcus
 *  4. lobes with the right shape: rounded frontal lobe, temporal lobes hanging low at the sides,
 *     narrower occipital pole, flatter underside
 *  5. the cerebellum tucked under the back, with fine horizontal folia stripes
 *  6. the brainstem (with the pons bulge) going down from underneath
 * Units: the cerebrum is ~2 long (z, front = +z), ~1.6 wide (x), ~1.1 tall (y).
 */

// ------------------------------------------------------------------ regions
/** Region seeds on the right hemisphere (x > 0); mirrored for the left. */
const RIGHT_SEEDS: [number, number, number][] = [
  [0.35, 0.35, 0.87], // 0 prefrontal
  [0.3, 0.82, 0.45], // 1 frontal top
  [0.78, 0.05, 0.6], // 2 frontal lateral (speech)
  [0.5, 0.82, 0.02], // 3 motor strip (hand)
  [0.42, 0.7, -0.55], // 4 parietal
  [0.35, 0.2, -0.92], // 5 occipital (vision)
  [0.85, -0.5, 0.1], // 6 temporal (hearing / music)
  [0.88, 0.1, -0.42], // 7 temporo-parietal
];
const norm3 = (v: [number, number, number]) => {
  const l = Math.hypot(...v);
  return v.map((c) => c / l) as [number, number, number];
};
export const SEEDS: [number, number, number][] = [
  ...RIGHT_SEEDS.map(norm3),
  ...RIGHT_SEEDS.map(([x, y, z]) => norm3([-x, y, z])),
];
/** Region index helpers: right side 0..7, left 8..15, cerebellum 16, brainstem 17. */
export const R = (i: number, side: "r" | "l" = "r") => (side === "r" ? i : i + 8);
export const CEREBELLUM = 16;
export const STEM = 17;
export const REGION_COUNT = 18;

// ------------------------------------------------------------------ helpers
const segDist = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - ax - vx * t, py - ay - vy * t);
};
const groove = (d: number, w: number) => Math.exp(-((d / w) ** 2));

type BrainGeo = {
  geo: THREE.BufferGeometry;
  /** region index per vertex */
  region: Uint8Array;
  /** glow weight per vertex (soft region borders, gyri crowns glow more) */
  weight: Float32Array;
  /** z of each vertex in brain space, for the scanner sweep */
  z: Float32Array;
};

const finish = (g: THREE.BufferGeometry, region: Uint8Array, weight: Float32Array): BrainGeo => {
  g.computeVertexNormals();
  const n = g.attributes.position.count;
  g.setAttribute("glow", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const z = new Float32Array(n);
  const pos = g.attributes.position.array as Float32Array;
  for (let i = 0; i < n; i++) z[i] = pos[i * 3 + 2];
  return { geo: g, region, weight, z };
};

const ico = (detail: number) => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g, 1e-5);
  return g;
};

// colours
const CROWN = new THREE.Color("#EFC4B2");
const CROWN2 = new THREE.Color("#E2A79C");
const SULCUS = new THREE.Color("#7A363C");
const VESSEL = new THREE.Color("#B0485A");
const tmp = new THREE.Color();

// ------------------------------------------------------------------ cerebrum
const buildCerebrum = (detail: number): BrainGeo => {
  const g = ico(detail);
  const pos = g.attributes.position.array as Float32Array;
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const region = new Uint8Array(n);
  const weight = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    const ax = Math.abs(x);
    // ---- overall shape
    let X = x * 0.8;
    let Y = y * 0.66;
    let Z = z * 1.0;
    X *= 1 - 0.1 * Math.max(0, z) ** 2 - 0.2 * Math.max(0, -z) ** 2;
    if (y > 0) Y *= 1 + 0.1 * Math.exp(-(((z + 0.2) / 0.55) ** 2)) - 0.12 * Math.max(0, z - 0.35);
    const temporal = smoothstep(0.25, 0.6, ax) * Math.exp(-(((z - 0.02) / 0.48) ** 2));
    if (y < 0) {
      const D = 0.34 + 0.24 * temporal - 0.1 * Math.max(0, -z - 0.2);
      Y = y * D;
      X *= 1 + 0.07 * temporal * Math.min(1, -y * 3);
    }
    Z -= 0.05 * Math.max(0, -z) ** 3; // occipital pole
    // ---- large anatomical grooves
    const lat = smoothstep(0.3, 0.62, ax);
    const sylvian = lat * Math.max(groove(segDist(Z, Y, 0.62, -0.24, 0.3, -0.06), 0.06), groove(segDist(Z, Y, 0.3, -0.06, -0.34, 0.12), 0.05));
    const central = Y > 0.02 ? groove(segDist(Z, Y, -0.16, 0.8, 0.14, 0.06), 0.028) : 0;
    const fisMask = 1 - smoothstep(-0.1, -0.45, y) * Math.exp(-((z / 0.42) ** 2));
    const fissure = (0.65 * Math.exp(-((x / 0.04) ** 2)) + 0.35 * Math.exp(-((x / 0.09) ** 2))) * fisMask;
    // ---- gyri and sulci (noise-displaced)
    const f = 6.6;
    const qx = X * f + 0.55 * noise3(X * 2.6 + 11, Y * 2.6, Z * 2.6);
    const qy = Y * f + 0.55 * noise3(X * 2.6, Y * 2.6 + 23, Z * 2.6);
    const qz = Z * f + 0.55 * noise3(X * 2.6, Y * 2.6, Z * 2.6 + 37);
    const a1 = Math.abs(noise3(qx, qy, qz));
    // rounded, sausage-like gyri with narrow deep sulci between them
    const h = Math.sqrt(smoothstep(0.0, 0.16, a1));
    const sul = 1 - h;
    const a2 = Math.abs(noise3(qx * 2.3 + 5, qy * 2.3, qz * 2.3));
    const sul2 = (1 - smoothstep(0, 0.05, a2)) * smoothstep(0.25, 0.4, a1);
    let d = -0.07 * sul - 0.004 * sul2;
    d -= 0.13 * sylvian + 0.06 * central + 0.28 * fissure;
    // ---- displace along the ellipsoid normal
    let nx = X / 0.64;
    let ny = Y / 0.44;
    let nz = Z;
    const nl = Math.hypot(nx, ny, nz);
    nx /= nl;
    ny /= nl;
    nz /= nl;
    pos[i * 3] = X + nx * d;
    pos[i * 3 + 1] = Y + ny * d;
    pos[i * 3 + 2] = Z + nz * d;
    // ---- colour: pinkish-beige tissue, darker and redder in the sulci, faint vessels
    const cavity = 1 - smoothstep(0, 0.3, a1);
    const deep = Math.min(1, sul ** 1.3 * 1.15 + cavity * 0.25 + sylvian * 0.9 + central * 0.6 + fissure);
    const vary = noise3(X * 1.6 + 3, Y * 1.6, Z * 1.6) * 0.5 + 0.5;
    tmp.copy(CROWN).lerp(CROWN2, vary * 0.8);
    tmp.lerp(SULCUS, deep * 0.85);
    const vessel = (1 - smoothstep(0, 0.022, Math.abs(noise3(X * 2.6 + 40, Y * 2.6, Z * 2.6)))) * (1 - deep) * 0.22;
    tmp.lerp(VESSEL, vessel);
    const speck = 1 + (noise3(X * 22, Y * 22, Z * 22) * 0.05);
    col[i * 3] = tmp.r * speck;
    col[i * 3 + 1] = tmp.g * speck;
    col[i * 3 + 2] = tmp.b * speck;
    // ---- region (nearest seed on the unit sphere), soft borders
    let b1 = -9;
    let b2 = -9;
    let bi = 0;
    for (let s = 0; s < SEEDS.length; s++) {
      const dt = x * SEEDS[s][0] + y * SEEDS[s][1] + z * SEEDS[s][2];
      if (dt > b1) {
        b2 = b1;
        b1 = dt;
        bi = s;
      } else if (dt > b2) b2 = dt;
    }
    region[i] = bi;
    weight[i] = smoothstep(0, 0.045, b1 - b2) * (1 - 0.75 * deep) * (1 - fissure);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return finish(g, region, weight);
};

// ------------------------------------------------------------------ cerebellum
export const CEREBELLUM_POS: [number, number, number] = [0, -0.4, -0.6];
const buildCerebellum = (detail: number): BrainGeo => {
  const g = ico(detail);
  const pos = g.attributes.position.array as Float32Array;
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    let X = x * 0.54;
    let Y = y * 0.27;
    const Z = z * 0.34;
    // two lobes: fuller at the sides
    X *= 1 + 0.08 * Math.max(0, Math.abs(x) - 0.3);
    Y *= 1 + 0.15 * smoothstep(0.2, 0.7, Math.abs(x));
    const vermis = Math.exp(-((x / 0.09) ** 2)) * smoothstep(0.2, -0.6, z);
    // folia: fine, nearly horizontal stripes that curve around the back
    const wav = 0.012 * noise3(X * 4, Y * 4, Z * 4);
    const band = Y + 0.35 * (Z + 0.05) ** 2 + 0.06 * X * X + wav;
    const s = 0.5 + 0.5 * Math.cos(band * 150);
    const fol = s ** 2.5;
    const hfis = groove(band - 0.02, 0.012);
    const d = -0.014 * fol - 0.05 * vermis - 0.03 * hfis;
    const nl = Math.hypot(X / 0.29, Y / 0.073, Z / 0.116);
    pos[i * 3] = X + (X / 0.29 / nl) * d;
    pos[i * 3 + 1] = Y + (Y / 0.073 / nl) * d;
    pos[i * 3 + 2] = Z + (Z / 0.116 / nl) * d;
    tmp.set("#E8B3A8").lerp(SULCUS, Math.min(1, fol * 0.55 + vermis * 0.6 + hfis));
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const region = new Uint8Array(n).fill(CEREBELLUM);
  const weight = new Float32Array(n).fill(0.8);
  return finish(g, region, weight);
};

// ------------------------------------------------------------------ brainstem
const buildStem = (): BrainGeo => {
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [
    [0.0, 0.17],
    [-0.12, 0.2],
    [-0.24, 0.235],
    [-0.36, 0.215],
    [-0.48, 0.16],
    [-0.62, 0.13],
    [-0.76, 0.115],
    [-0.86, 0.1],
    [-0.9, 0.06],
    [-0.915, 0.0],
  ];
  for (const [y, r] of prof) pts.push(new THREE.Vector2(r, y));
  const spline = new THREE.SplineCurve(pts);
  const smooth = spline.getPoints(40);
  let g: THREE.BufferGeometry = new THREE.LatheGeometry(smooth, 64);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g, 1e-5);
  const pos = g.attributes.position.array as Float32Array;
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    // pons bulges at the front; a shallow midline groove; fine fibres
    const pons = Math.exp(-(((y + 0.27) / 0.12) ** 2)) * smoothstep(-0.05, 0.15, z);
    const mid = Math.exp(-((x / 0.025) ** 2)) * smoothstep(0, 0.1, z);
    const scale = 1 + 0.32 * pons - 0.06 * mid + 0.03 * noise3(x * 14, y * 14, z * 14);
    pos[i * 3] = x * scale;
    pos[i * 3 + 2] = z * scale;
    tmp.set("#E4B2A4").lerp(SULCUS, 0.35 * mid + 0.18 * (0.5 + 0.5 * Math.sin(y * 90 + 4 * noise3(x * 9, y * 9, z * 9))));
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const region = new Uint8Array(n).fill(STEM);
  const weight = new Float32Array(n).fill(0.7);
  return finish(g, region, weight);
};
export const STEM_POS: [number, number, number] = [0, -0.2, -0.14];
export const STEM_TILT = 0.32;

// ------------------------------------------------------------------ cache
let CACHE: { cerebrum: BrainGeo; cerebellum: BrainGeo; stem: BrainGeo; surface: Float32Array } | null = null;
export const brainGeometry = () => {
  if (!CACHE) {
    const cerebrum = buildCerebrum(130);
    CACHE = { cerebrum, cerebellum: buildCerebellum(70), stem: buildStem(), surface: cerebrum.geo.attributes.position.array as Float32Array };
  }
  return CACHE;
};

// ------------------------------------------------------------------ material
/** Wet, soft, slightly glossy tissue; `glow` vertex attribute adds emissive light per region. */
const makeTissue = () => {
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.3,
    clearcoatRoughness: 0.32,
    sheen: 0.6,
    sheenColor: new THREE.Color("#FFB3AA"),
    sheenRoughness: 0.4,
    emissive: new THREE.Color("#6A2A26"),
    emissiveIntensity: 0.22,
  });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 glow;\nvarying vec3 vGlow;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGlow;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;");
  };
  m.customProgramCacheKey = () => "brain-tissue-glow";
  return m;
};

// ------------------------------------------------------------------ glow state
export type Glow = {
  /** 0..~1.5 per region */
  I: ArrayLike<number>;
  /** colour per region */
  colors: ReadonlyArray<THREE.Color>;
  /** scanner sweep: plane z and strength */
  sweepZ?: number;
  sweep?: number;
  /** tissue brightness multiplier (0.8 = dimmed, 1 = normal) */
  tone?: number;
};

const SWEEP = new THREE.Color("#7FF6FF");
const writeGlow = (b: BrainGeo, glow: Glow) => {
  const attr = b.geo.attributes.glow as THREE.BufferAttribute;
  const out = attr.array as Float32Array;
  const n = b.region.length;
  const sw = glow.sweep ?? 0;
  const sz = glow.sweepZ ?? 99;
  for (let i = 0; i < n; i++) {
    const r = b.region[i];
    const k = glow.I[r] * b.weight[i];
    const c = glow.colors[r];
    let rr = c.r * k;
    let gg = c.g * k;
    let bb = c.b * k;
    if (sw > 0) {
      const band = Math.exp(-(((b.z[i] - sz) / 0.05) ** 2)) * sw * (0.4 + b.weight[i]);
      rr += SWEEP.r * band;
      gg += SWEEP.g * band;
      bb += SWEEP.b * band;
    }
    out[i * 3] = rr;
    out[i * 3 + 1] = gg;
    out[i * 3 + 2] = bb;
  }
  attr.needsUpdate = true;
};

export const useBrainParts = () =>
  useMemo(() => {
    const geo = brainGeometry();
    return { ...geo, tissue: makeTissue() };
  }, []);

/** The brain model (brain space: origin at the cerebrum centre). */
export const BrainModel: React.FC<{ glow?: Glow; silhouette?: THREE.Material }> = ({ glow, silhouette }) => {
  const parts = useBrainParts();
  if (glow) {
    writeGlow(parts.cerebrum, glow);
    writeGlow(parts.cerebellum, glow);
    writeGlow(parts.stem, glow);
    const tone = glow.tone ?? 1;
    parts.tissue.color.setScalar(tone);
  }
  const mat = silhouette ?? parts.tissue;
  return (
    <group>
      <mesh geometry={parts.cerebrum.geo} material={mat} />
      <mesh geometry={parts.cerebellum.geo} material={mat} position={CEREBELLUM_POS} rotation={[-0.28, 0, 0]} />
      <mesh geometry={parts.stem.geo} material={mat} position={STEM_POS} rotation={[STEM_TILT, 0, 0]} />
    </group>
  );
};

// ------------------------------------------------------------------ neural sparks
/** Short arcs hugging the cerebrum surface, for sparks that flow along the folds. */
export const makeSparkPaths = (count: number, seed = 5) => {
  const { surface } = brainGeometry();
  const nv = surface.length / 3;
  const rnd = seeded(seed);
  const paths: { a: THREE.Vector3; b: THREE.Vector3; ra: number; rb: number }[] = [];
  while (paths.length < count) {
    const i = Math.floor(rnd() * nv);
    const a = new THREE.Vector3(surface[i * 3], surface[i * 3 + 1], surface[i * 3 + 2]);
    if (a.y < -0.15 || Math.abs(a.x) < 0.08) continue;
    // a second point nearby
    for (let k = 0; k < 40; k++) {
      const j = Math.floor(rnd() * nv);
      const b = new THREE.Vector3(surface[j * 3], surface[j * 3 + 1], surface[j * 3 + 2]);
      const d = a.distanceTo(b);
      if (d > 0.25 && d < 0.6 && Math.sign(b.x) === Math.sign(a.x) && b.y > -0.15) {
        paths.push({ a: a.clone().normalize(), b: b.clone().normalize(), ra: a.length(), rb: b.length() });
        break;
      }
    }
  }
  return paths;
};
