import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, tween } from "../hielo/theme";
import { SERIES_COLORS } from "../series/layout";
import { RoomEnv } from "../series/look";
import { hookAppear } from "../series/loop";
import { punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { TOF } from "../series/trueorfalse";
import { BrainModel, Glow, R, REGION_COUNT, SEEDS, brainGeometry, makeSparkPaths } from "./Brain3D";
import { seeded } from "./noise";
import { A, DAMAGE, ENERGY, HOME, LOOP_LOCK, PUNCHES, REVEAL, S, SCAN, TOTAL } from "./timings";

const TAU = Math.PI * 2;
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
type V3 = [number, number, number];

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */
export const orbit = (az: number, el: number, dist: number, look: V3 = [0, -0.3, 0], fov = 30): Pose => {
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  return { pos: [look[0] + dist * Math.cos(e) * Math.sin(a), look[1] + dist * Math.sin(e), look[2] + dist * Math.cos(e) * Math.cos(a)], look, fov };
};

/** The frame-0 shot, on the continuous loop clock (t < 0 at the end). */
export const hookPose = (t: number): Pose =>
  orbit(66 + 3 * Math.sin(t * 0.022), 20 + 1.5 * Math.sin(t * 0.018), 7.3 - 0.12 * Math.sin(t * 0.015), [0, -0.5, 0], 30);

/** Person shot (clue 1): the brain small, high, inside a 2D head. */
export const PERSON = { from: A.your - 2, to: S.clue2 };
const personPose = (az: number, d: number): Pose => orbit(az, 6, d, [0, -1.15, 0], 30);

/** [start frame, from pose, to pose]: hard cuts between shots, a slow move inside each (no shot > 2.5 s). */
const SHOTS: [number, Pose, Pose][] = [
  [A.brain, orbit(40, 20, 4.4, [0.3, -0.25, 0.2]), orbit(46, 22, 4.0, [0.3, -0.25, 0.2])],
  [A.false, orbit(8, 14, 7.6, [0, -0.55, 0]), orbit(-4, 16, 7.1, [0, -0.55, 0])],
  [A.three, orbit(-50, 50, 6.6, [0, -0.5, 0]), orbit(-40, 46, 6.1, [0, -0.5, 0])],
  [A.decide, orbit(84, 14, 7.4, [0, -0.7, 0]), orbit(78, 16, 6.9, [0, -0.7, 0])],
  [S.clue1, orbit(25, 26, 6.4, [0, -0.55, 0]), orbit(34, 24, 5.9, [0, -0.55, 0])],
  [PERSON.from, personPose(70, 19), personPose(64, 18)],
  [A.but, personPose(-60, 18.5), personPose(-52, 17.5)],
  [A.energy - 4, personPose(30, 17.5), personPose(24, 16.5)],
  [S.clue2, orbit(100, 18, 6.6, [0, -0.6, 0]), orbit(96, 20, 6.2, [0, -0.6, 0])],
  [A.any - 2, orbit(122, 12, 6.0, [0, -0.55, 0]), orbit(116, 14, 5.7, [0, -0.55, 0])],
  [A.part, orbit(76, 28, 6.0, [0, -0.6, 0]), orbit(84, 26, 5.6, [0, -0.6, 0])],
  [A.something - 4, orbit(102, 20, 6.8, [0, -0.6, 0]), orbit(100, 21, 6.4, [0, -0.6, 0])],
  [S.clue3, orbit(0, 22, 7.0, [0, -0.6, 0]), orbit(10, 24, 6.5, [0, -0.6, 0])],
  [SCAN.from - 4, orbit(90, 12, 7.4, [0, -0.65, 0]), orbit(84, 14, 6.8, [0, -0.65, 0])],
  [A.lighting, orbit(42, 30, 6.6, [0, -0.6, 0]), orbit(38, 28, 5.8, [0, -0.6, 0])],
  [A.normal - 2, orbit(64, 20, 5.8, [0, -0.6, 0]), orbit(64, 20, 5.1, [0, -0.6, 0])],
  [S.so, orbit(70, 22, 5.9, [0, -0.62, 0]), orbit(70, 22, 5.4, [0, -0.62, 0])],
  [REVEAL, orbit(70, 22, 7.6, [0, -0.7, 0]), orbit(62, 24, 7.0, [0, -0.7, 0])],
  [A.all - 2, orbit(-34, 30, 6.8, [0, -0.6, 0]), orbit(-26, 28, 6.3, [0, -0.6, 0])],
  [A.sleep - 2, orbit(112, 22, 6.8, [0, -0.6, 0]), orbit(100, 22, 6.5, [0, -0.6, 0])],
  [A.right + 8, orbit(30, 26, 7.0, [0, -0.6, 0]), orbit(44, 24, 6.9, [0, -0.6, 0])],
];

const basePose = (f: number): Pose => {
  if (f < SHOTS[0][0]) return hookPose(f);
  if (f >= HOME.from) {
    const last = SHOTS[SHOTS.length - 1];
    const from = lerpPose(last[1], last[2], 1);
    return lerpPose(from, hookPose(f - TOTAL), ease(f, HOME.from, LOOP_LOCK - 2 - HOME.from));
  }
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1][0]) i++;
  const [start, a, b] = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1][0] : HOME.from;
  return lerpPose(a, b, ease(f, start, end - start));
};

export const poseAt = (f: number): Pose => {
  const p = f >= LOOP_LOCK ? hookPose(f - TOTAL) : basePose(f);
  return { ...p, fov: p.fov * (1 - 0.06 * punchAt(f, PUNCHES)) };
};

/** The first frame of each shot (for whooshes / cut flashes). */
export const SHOT_CUTS = SHOTS.map((s) => s[0]);

export const project = (pt: V3, pose: Pose): [number, number] => {
  const cam = new THREE.PerspectiveCamera(pose.fov, 1080 / 1920, 0.1, 300);
  cam.position.set(...pose.pos);
  cam.lookAt(...pose.look);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3(...pt).project(cam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};
/** Screen pixels per world unit at the look point. */
export const pxPerUnit = (pose: Pose) => {
  const d = Math.hypot(pose.pos[0] - pose.look[0], pose.pos[1] - pose.look[1], pose.pos[2] - pose.look[2]);
  return 1920 / (2 * d * Math.tan(((pose.fov / 2) * Math.PI) / 180));
};

/* ------------------------------------------------------------------ */
/* Brain motion: integer cycles over the video, so it loops exactly    */
/* ------------------------------------------------------------------ */
export const brainMotion = (f: number) => ({
  rotY: 0.3 * Math.sin((TAU * 2 * f) / TOTAL),
  rotX: -0.04 + 0.04 * Math.sin((TAU * 3 * f) / TOTAL + 0.6),
  bob: 0.035 * Math.sin((TAU * 5 * f) / TOTAL),
  pulse: 1 + 0.012 * Math.sin((TAU * 29 * f) / TOTAL),
});

/* ------------------------------------------------------------------ */
/* Region glow timeline                                                */
/* ------------------------------------------------------------------ */
/** The small "10 %" region glowing on frame 0. */
export const TEN = R(7);
/** Clue 2: occipital (eye), motor strip (hand), frontal speech area (speech), temporal (music). */
export const DAMAGE_REGIONS = [R(5), R(3), R(2), R(6)];
/** "almost every part": this one stays dark in the scan. */
const SCAN_SKIP = R(0, "l");

const C = (h: string) => new THREE.Color(h);
const PAL = ["#00D5FF", "#FFD400", "#FF2FC0", "#22F060", "#FF8A00", "#8A5CFF"].map(C);
const BASE_COL = Array.from({ length: REGION_COUNT }, (_, i) => PAL[(i * 5 + 1) % PAL.length]);
const CYAN = C("#00C8FF");
const RED = C("#FF1E1E");
const WARM = C("#FFB04A");
const WHITE = C("#FFFFFF");
const NIGHT = C("#9AB4FF");
const SEED_Z = [...SEEDS.map((s) => s[2]), -0.72, -0.15];
const SEED_DIR = [...SEEDS, [0, -0.6, -0.8] as V3, [0, -1, 0] as V3];
/** Regions switch off far-to-near (from TEN) on the way home. */
const OFF_RANK = (() => {
  const t = SEED_DIR[TEN];
  const order = SEED_DIR.map((d, i) => ({ i, dot: d[0] * t[0] + d[1] * t[1] + d[2] * t[2] })).sort((a, b) => a.dot - b.dot);
  const rank = new Array<number>(REGION_COUNT);
  order.forEach((o, k) => (rank[o.i] = k));
  return rank;
})();

const I = new Float32Array(REGION_COUNT);
const COLS = Array.from({ length: REGION_COUNT }, () => new THREE.Color());

/** Everything that drives the brain's light at frame f. */
export const glowAt = (f: number): Glow & { sparks: number } => {
  I.fill(0);
  COLS.forEach((c, i) => c.copy(BASE_COL[i]));
  const tenPulse = 0.85 + 0.2 * Math.sin((TAU * 17 * f) / TOTAL);
  I[TEN] = tenPulse;
  COLS[TEN].copy(CYAN);
  let tone = 0.84;
  let sweep = 0;
  let sweepZ = 99;
  let sparks = 1;
  if (f >= LOOP_LOCK) return { I, colors: COLS, tone, sparks };

  // clue 1: energy flows in, the brain warms up
  if (f >= ENERGY.flow && f < S.clue2 + 12) {
    const w = ease(f, ENERGY.flow, ENERGY.full - ENERGY.flow) * (1 - ease(f, S.clue2 - 2, 14));
    for (let r = 0; r < REGION_COUNT; r++) {
      if (r === TEN) continue;
      I[r] = 0.5 * w * (0.85 + 0.15 * Math.sin((TAU * 41 * f) / TOTAL + r));
      COLS[r].copy(WARM);
    }
    tone += 0.1 * w;
    sparks += w;
  }
  // clue 2: damage flashes, one region at a time
  DAMAGE.forEach((at, k) => {
    if (f < at || f >= S.clue3 + 8) return;
    const r = DAMAGE_REGIONS[k];
    const red = 1.8 * Math.exp(-(f - at) / 9) + 0.3 * (1 - ease(f, S.clue3 - 6, 12));
    I[r] = Math.max(I[r], red);
    COLS[r].copy(RED);
  });
  // clue 3: scanner sweep, front to back; regions light up as it passes
  if (f >= SCAN.from - 6 && f < S.so + 16) {
    const k = (f - SCAN.from) / (SCAN.to - SCAN.from);
    sweepZ = 1.15 - 2.45 * k;
    sweep = 1.4 * ease(f, SCAN.from - 6, 6) * (1 - ease(f, SCAN.to, 8));
    const out = 1 - ease(f, S.so, 14);
    for (let r = 0; r < REGION_COUNT; r++) {
      if (r === SCAN_SKIP) continue;
      const on = SCAN.from + ((1.15 - SEED_Z[r]) / 2.45) * (SCAN.to - SCAN.from);
      const lit = 0.8 * ease(f, on, 10) * out * (0.88 + 0.12 * Math.sin((TAU * 41 * f) / TOTAL + r));
      if (lit > I[r]) {
        I[r] = lit;
        COLS[r].copy(BASE_COL[r]);
      }
    }
    tone = 0.84 + 0.08 * out;
    sparks += 0.6 * out;
  }
  // "So...": the beat before the answer, dimmer and quieter (never dark)
  if (f >= S.so && f < REVEAL) {
    I[TEN] *= 0.5;
    tone = 0.8;
    sparks = 0.5;
  }
  // the reveal: the WHOLE brain lights up
  if (f >= REVEAL) {
    const k = f - REVEAL;
    const night = ease(f, A.sleep - 2, 14);
    for (let r = 0; r < REGION_COUNT; r++) {
      const on = 0.62 + 0.55 * Math.exp(-k / 8) + 0.06 * Math.sin((TAU * 37 * f) / TOTAL + r * 1.7);
      const offAt = HOME.from + (OFF_RANK[r] / (REGION_COUNT - 1)) * (HOME.to - 12 - HOME.from);
      const off = ease(f, offAt, 10);
      const c = COLS[r].copy(BASE_COL[r]).lerp(WHITE, 0.15).lerp(NIGHT, 0.4 * night);
      if (r === TEN) {
        I[r] = on + (tenPulse - on) * off;
        c.lerp(CYAN, off);
      } else I[r] = on * (1 - off);
    }
    const home = ease(f, HOME.from, HOME.to - HOME.from);
    tone = 1.0 + (0.84 - 1.0) * home;
    sparks = 1 + 1.5 * Math.exp(-k / 20) + 0.6 * (1 - home);
  }
  return { I, colors: COLS, tone, sweep, sweepZ, sparks };
};

/* ------------------------------------------------------------------ */
/* Sparks, particles, scanner                                          */
/* ------------------------------------------------------------------ */
const glowTex = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.65)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();

const SPARK_N = 80;
const TRAIL = 4;
const SPARK_PERIOD = 58; // 986 / 17
const SPARK_COL = C("#BFF8FF");

const Sparks: React.FC<{ f: number; boost: number }> = ({ f, boost }) => {
  const { geo, paths, mat } = useMemo(() => {
    const paths = makeSparkPaths(SPARK_N, 9);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARK_N * TRAIL * 3), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(SPARK_N * TRAIL * 3), 3));
    const mat = new THREE.PointsMaterial({
      size: 0.075,
      map: glowTex(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    return { geo, paths, mat };
  }, []);
  const pos = geo.attributes.position.array as Float32Array;
  const col = geo.attributes.color.array as Float32Array;
  const v = new THREE.Vector3();
  paths.forEach((p, i) => {
    const off = (i * 13) % SPARK_PERIOD;
    for (let j = 0; j < TRAIL; j++) {
      const k = ((((f + off - j * 1.6) % SPARK_PERIOD) + SPARK_PERIOD) % SPARK_PERIOD) / SPARK_PERIOD;
      v.copy(p.a).lerp(p.b, k).normalize().multiplyScalar((p.ra + (p.rb - p.ra) * k) * 1.0 + 0.025 + 0.03 * Math.sin(Math.PI * k));
      const o = (i * TRAIL + j) * 3;
      pos[o] = v.x;
      pos[o + 1] = v.y;
      pos[o + 2] = v.z;
      const b = Math.sin(Math.PI * k) * (1 - j / TRAIL) * Math.min(2.2, 0.55 * boost);
      col[o] = SPARK_COL.r * b;
      col[o + 1] = SPARK_COL.g * b;
      col[o + 2] = SPARK_COL.b * b;
    }
  });
  geo.attributes.position.needsUpdate = true;
  geo.attributes.color.needsUpdate = true;
  return <points geometry={geo} material={mat} />;
};

const DUST_N = 110;
const Dust: React.FC<{ f: number }> = ({ f }) => {
  const { geo, mat, seeds } = useMemo(() => {
    const rnd = seeded(77);
    const seeds = Array.from({ length: DUST_N }, () => {
      const a = rnd() * TAU;
      const r = 3.2 + rnd() * 5;
      return { x: Math.cos(a) * r, z: Math.sin(a) * r, y0: rnd(), speed: 1 + Math.floor(rnd() * 3), sway: rnd() * TAU };
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(DUST_N * 3), 3));
    const mat = new THREE.PointsMaterial({ size: 0.09, map: glowTex(), color: "#FFFFFF", transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    return { geo, mat, seeds };
  }, []);
  const pos = geo.attributes.position.array as Float32Array;
  seeds.forEach((s, i) => {
    const k = (s.y0 + (s.speed * f) / TOTAL) % 1;
    pos[i * 3] = s.x + 0.25 * Math.sin((TAU * 3 * f) / TOTAL + s.sway);
    pos[i * 3 + 1] = -4 + 7 * k;
    pos[i * 3 + 2] = s.z;
  });
  geo.attributes.position.needsUpdate = true;
  return <points geometry={geo} material={mat} />;
};

/** Scanner frame + light sheet, in brain space. */
const Scanner: React.FC<{ z: number; power: number }> = ({ z, power }) => {
  if (power <= 0.01) return null;
  return (
    <group position={[0, -0.25, z]}>
      <mesh>
        <planeGeometry args={[2.2, 1.9]} />
        <meshBasicMaterial color="#7FF6FF" transparent opacity={0.16 * power} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {[
        [0, 0.95, 2.24, 0.035],
        [0, -0.95, 2.24, 0.035],
        [1.1, 0, 0.035, 1.9],
        [-1.1, 0, 0.035, 1.9],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#E8FFFF" transparent opacity={0.9 * power} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Lights + world                                                      */
/* ------------------------------------------------------------------ */
/** Soft warm key, cool fill, white rim from behind, lavender ambient. */
export const BrainLights: React.FC<{ boost?: number }> = ({ boost = 1 }) => (
  <>
    <hemisphereLight args={["#F4EEFF", "#B9A8E8", 0.9 * boost]} />
    <directionalLight position={[4, 5, 6]} intensity={2.3 * boost} color="#FFF0E2" />
    <directionalLight position={[-6, 1, 3]} intensity={1.0} color="#A9C8FF" />
    <directionalLight position={[-1, 4, -7]} intensity={2.6} color="#FFFFFF" />
    <directionalLight position={[3, -4, -3]} intensity={0.8} color="#E2D2FF" />
  </>
);

export const World: React.FC<{ f: number }> = ({ f }) => {
  brainGeometry();
  const pose = poseAt(f);
  const m = brainMotion(f);
  const glow = glowAt(f);
  const appear = hookAppear(f, TOTAL, 22);
  const scanPower = glow.sweep ?? 0;
  return (
    <>
      <CameraRig pose={pose} />
      <RoomEnv intensity={0.45} />
      <BrainLights />
      <Dust f={f} />
      <group rotation={[m.rotX, m.rotY, 0]} position={[0, m.bob, 0]} scale={m.pulse}>
        <BrainModel glow={glow} />
        <Sparks f={f} boost={glow.sparks} />
        <Scanner z={glow.sweepZ ?? 0} power={scanPower} />
      </group>
      <Hud pose={pose} lights={false}>
        <ImpactText3D
          lines={["TRUE OR", "FALSE?"]}
          frame={appear !== undefined ? f - TOTAL : f}
          from={0}
          to={appear !== undefined ? Infinity : S.clue1}
          color={SERIES_COLORS.yellow}
          side="#B84A00"
          maxWidth={680}
          appear={appear}
        />
        <ImpactText3D lines={["2% SIZE →", "20% ENERGY"]} frame={f} from={A.twenty} to={S.clue2} color="#7FF0FF" side="#1A3A9A" maxWidth={760} centerY={470} />
        <ImpactText3D lines={["FALSE!"]} frame={f} from={REVEAL} to={A.all - 2} color={TOF.red} side={TOF.redDark} maxWidth={760} maxLineHeight={190} />
        <ImpactText3D lines={["ALMOST", "ALL"]} frame={f} from={A.all - 2} to={S.outro} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={600} />
      </Hud>
    </>
  );
};

