import { RoundedBox } from "@react-three/drei";
import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, tween } from "../hielo/theme";
import { hookAppear } from "../series/loop";
import { punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { TOF } from "../series/trueorfalse";
import { Astronaut, CapsuleWall, useAstroMats } from "./Astronaut3D";
import { Earth, EarthLook, Stars, latLon, useEarthTextures } from "./Earth3D";
import { RoomSet } from "./Room3D";
import { A, BLEND, COUNT, FOLLOW, LOOP_LOCK, REVEAL, S, TOTAL } from "./timings";
import { PATH, PATH_SAMPLES, WallWorld, heightAt, useWallMats, wallFrame, wallWorld } from "./Wall3D";

const TAU = Math.PI * 2;
type V3 = [number, number, number];
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */
export type Kind = "earth" | "wall" | "room" | "astro" | "pov";

/** Earth spin that turns longitude `lon` to face the camera (+z). */
const spinFor = (lon: number) => {
  const p = latLon(0, lon);
  return -Math.atan2(p.x, p.z);
};
const CHINA = { lat: 40.4, lon: 116.6 };
const SPAIN = { lat: 39.5, lon: -3.5 };
const ALMERIA = { lat: 36.8, lon: -2.4 };
const MADRID = { lat: 40.45, lon: -3.6 };

/** A camera looking at the globe from latitude `lat` (the target faces +z). */
const earthCam = (lat: number, d: number, fov: number, lookY = 0, side = 0): Pose => {
  const a = (lat * Math.PI) / 180;
  const dir = new THREE.Vector3(side, Math.sin(a), Math.cos(a)).normalize();
  const tgt = new THREE.Vector3(0, Math.sin(a), Math.cos(a));
  const look = tgt.clone().multiplyScalar(Math.max(0, 1 - d / 3)).add(new THREE.Vector3(0, lookY, 0));
  return { pos: dir.multiplyScalar(d).toArray() as V3, look: look.toArray() as V3, fov };
};

/** Frame 0 framing (the loop seam). */
const HOME_POSE: Pose = { pos: [0, 1.25, 3.95], look: [0, 0.18, 0], fov: 36 };
/** Close over the wall, end of the dive. */
const DIVE_END: Pose = earthCam(CHINA.lat, 1.6, 30, 0);
const DAY_SUN = new THREE.Vector3(-0.62, 0.42, 0.66);
const NIGHT_SUN = new THREE.Vector3(-0.85, 0.15, -0.5);
const DAY_LOOK: EarthLook = { sun: DAY_SUN, dayBoost: 1.18, lightsBoost: 1.8, cloudOpacity: 0.85, atmo: 1.5 };

/** Loop clock: t = f, and t = f - TOTAL in the final zoom-out. */
const loopClock = (f: number) => (f >= S.out ? f - TOTAL : f);
const homeSpin = (t: number) => spinFor(CHINA.lon) + 0.0009 * t;

/** The dive (t >= 0) and the final zoom-out (t < 0) share one curve, symmetric about frame 0. */
const divePose = (t: number): Pose => {
  if (t >= 0) {
    const k = clamp01(t / (S.dive + 4));
    return lerpPose(HOME_POSE, DIVE_END, k * k * (1.6 - 0.6 * k));
  }
  return HOME_POSE;
};

/* Wall cameras: placed relative to the path. */
const wallCam = (i: number, back: number, side: number, up: number, lookUp = 0.6, fov = 38, ahead = 0): Pose => {
  const fr = wallFrame(i);
  const pos = fr.p.clone().addScaledVector(fr.t, -back).addScaledVector(fr.r, side);
  pos.y = Math.max(pos.y + up, heightAt(pos.x, pos.z) + 0.6);
  const look = fr.p.clone().addScaledVector(fr.t, ahead);
  look.y += lookUp;
  return { pos: pos.toArray() as V3, look: look.toArray() as V3, fov };
};
const MAP_A: Pose = { pos: [-52, 27, 3], look: [6, -2, -1], fov: 34 };
const MAP_B: Pose = { pos: [-48, 22, 9], look: [4, -2, -2], fov: 34 };

/* Astronaut / window */
const ASTRO_A: Pose = { pos: [0.9, 0.4, 9.2], look: [0.4, 0.0, 0], fov: 36 };
const ASTRO_B: Pose = { pos: [-1.4, -0.1, 8.4], look: [0.4, 0.1, 0], fov: 36 };
const POV_A: Pose = { pos: [0.15, 0.1, 6.8], look: [0, 0, 0], fov: 50 };
const POV_B: Pose = { pos: [-0.15, -0.05, 6.1], look: [0, 0, 0], fov: 50 };

/* Room */
const ROOM_MINI_A: Pose = { pos: [-0.75, 0.0, 1.75], look: [-0.62, -0.28, 0.3], fov: 34 };
const ROOM_MINI_B: Pose = { pos: [-0.5, 0.05, 1.6], look: [-0.6, -0.25, 0.3], fov: 34 };
const ROOM_HAIR_A: Pose = { pos: [0.1, -0.1, 3.4], look: [0.0, -0.45, 0.2], fov: 34 };
const ROOM_HAIR_B: Pose = { pos: [0.3, 0.0, 3.1], look: [0.05, -0.4, 0.2], fov: 34 };
const ROOM_FAR_A: Pose = { pos: [0.3, 0.3, 4.0], look: [0, -0.35, 0], fov: 36 };
const ROOM_FAR_B: Pose = { pos: [1.2, 0.8, 8.5], look: [0, -0.3, 0], fov: 36 };

type Shot = { at: number; kind: Kind; a: Pose; b: Pose };
const SHOTS: Shot[] = [
  // hook flyover after the dive (cloud wipe at S.dive)
  { at: S.dive, kind: "wall", a: wallCam(250, 10, 4.5, 4.5, 0.6, 40, 6), b: wallCam(275, 8.5, 3.8, 3.6, 0.6, 40, 6) },
  { at: A.only - 4, kind: "wall", a: wallCam(455, -6, -4.6, 1.6, 1.0, 40), b: wallCam(462, -5.2, -4.0, 1.4, 1.0, 40) },
  { at: A.see - 4, kind: "wall", a: wallCam(700, 9, 6, 5, 0.5, 40, 4), b: wallCam(720, 8, 5, 4.2, 0.5, 40, 4) },
  // clue 1: map-like view, the route lights up while the counter runs
  { at: S.clue1, kind: "wall", a: MAP_A, b: MAP_B },
  { at: A.huge - 4, kind: "wall", a: wallCam(980, 14, -8, 9, 0, 40, 10), b: wallCam(1010, 12, -7, 8, 0, 40, 10) },
  { at: A.keep - 2, kind: "wall", a: wallCam(160, 4, 3.4, 1.5, 0.8, 38, 3), b: wallCam(190, 3.2, 2.8, 1.3, 0.8, 38, 3) },
  // clue 2: the room (hair vs a sliver of wall)
  { at: S.clue2, kind: "room", a: ROOM_MINI_A, b: ROOM_MINI_B },
  { at: A.thats - 2, kind: "room", a: ROOM_HAIR_A, b: ROOM_HAIR_B },
  { at: A.across - 6, kind: "room", a: ROOM_FAR_A, b: ROOM_FAR_B },
  // clue 3: camouflage (the wall blends into the mountain)
  { at: S.clue3, kind: "wall", a: wallCam(840, 4.5, -3.2, 1.6, 0.9, 38, 2), b: wallCam(860, 3.8, -2.8, 1.4, 0.9, 38, 2) },
  { at: A.same - 12, kind: "wall", a: wallCam(600, 9, 5, 3.2, 0.5, 38, 4), b: wallCam(615, 8.5, 4.6, 3.0, 0.5, 38, 4) },
  { at: A.camouflage - 8, kind: "wall", a: wallCam(420, 16, 9, 6, 0.4, 36, 8), b: wallCam(430, 21, 11, 8, 0.4, 36, 8) },
  // tension: the Earth from orbit (can you see it?)
  { at: S.tension, kind: "earth", a: earthCam(CHINA.lat, 3.0, 34, 0.1, 0.05), b: earthCam(CHINA.lat, 2.8, 34, 0.1, -0.02) },
  { at: A.because - 2, kind: "earth", a: earthCam(CHINA.lat, 2.8, 32, 0.05, 0.12), b: earthCam(CHINA.lat, 2.65, 32, 0.05, 0.08) },
  // reveal
  { at: REVEAL, kind: "earth", a: earthCam(CHINA.lat, 3.2, 36, 0.12), b: earthCam(CHINA.lat, 3.0, 36, 0.12, 0.05) },
  // astronaut by the window
  { at: S.astronaut, kind: "astro", a: ASTRO_A, b: ASTRO_B },
  { at: A.yang - 6, kind: "astro", a: { pos: [2.8, 1.3, 6.6], look: [-0.1, 0.4, 0], fov: 32 }, b: { pos: [2.4, 1.1, 6.0], look: [-0.1, 0.4, 0], fov: 32 } },
  { at: A.y2003 - 4, kind: "astro", a: ASTRO_B, b: ASTRO_A },
  // POV through the window
  { at: S.pov, kind: "pov", a: POV_A, b: POV_B },
  // what you CAN see: night side over Spain
  { at: S.cansee, kind: "earth", a: earthCam(SPAIN.lat, 2.6, 36, 0.05), b: earthCam(SPAIN.lat, 2.35, 36, 0.05) },
  { at: A.airports - 4, kind: "earth", a: earthCam(MADRID.lat, 2.05, 30, 0, 0.01), b: earthCam(MADRID.lat, 1.95, 30, 0, -0.01) },
  { at: A.greenhouses - 6, kind: "earth", a: earthCam(ALMERIA.lat, 1.95, 28, 0, 0.01), b: earthCam(ALMERIA.lat, 2.3, 32, 0, 0) },
  // follow: the Earth turns back to the day side over China
  { at: S.follow, kind: "earth", a: earthCam(37, 2.7, 36, 0.05), b: earthCam(CHINA.lat, 2.2, 34, 0.02) },
];
export const SHOT_CUTS = SHOTS.map((s) => s.at);
const PUNCHES = [A.n21, A.huge, A.six, A.hair, A.same, A.camouflage, A.never, A.city, A.greenhouses, A.follow];

const shotAt = (f: number) => {
  let i = -1;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].at) i++;
  return i;
};

/** Kind + camera pose at frame f. */
export const sceneAt = (f: number): { kind: Kind; pose: Pose; shot: number } => {
  const t = loopClock(f);
  if (f < S.dive) return { kind: "earth", pose: divePose(t), shot: -1 };
  if (f >= S.out) {
    // last 2 s: zoom back out of the Earth to the frame-0 framing
    const end = SHOTS[SHOTS.length - 1].b;
    const k = ease(f, S.out, LOOP_LOCK - S.out);
    return { kind: "earth", pose: lerpPose(end, HOME_POSE, k), shot: SHOTS.length };
  }
  const i = shotAt(f);
  const s = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].at : S.out;
  return { kind: s.kind, pose: lerpPose(s.a, s.b, ease(f, s.at, end - s.at)), shot: i };
};

export const poseAt = (f: number): Pose => {
  const { pose } = sceneAt(f);
  return { ...pose, fov: pose.fov * (1 - 0.06 * punchAt(f, PUNCHES)) };
};

export const project = (pt: V3 | THREE.Vector3, pose: Pose): { x: number; y: number } => {
  const cam = new THREE.PerspectiveCamera(pose.fov, 1080 / 1920, 0.05, 400);
  cam.position.set(...pose.pos);
  cam.lookAt(...pose.look);
  cam.updateMatrixWorld();
  const v = (Array.isArray(pt) ? new THREE.Vector3(...pt) : pt.clone()).project(cam);
  return { x: (v.x * 0.5 + 0.5) * 1080, y: (-v.y * 0.5 + 0.5) * 1920 };
};

/* ------------------------------------------------------------------ */
/* Earth state per frame (spin + sun)                                  */
/* ------------------------------------------------------------------ */
export const earthState = (f: number): { spin: number; look: EarthLook; night: number } => {
  const t = loopClock(f);
  const day = { spin: homeSpin(t), look: DAY_LOOK, night: 0 };
  if (f < S.cansee) return day;
  const spainSpin = spinFor(SPAIN.lon) + 0.0006 * (f - S.cansee);
  const nightLook: EarthLook = { sun: NIGHT_SUN, dayBoost: 1.2, lightsBoost: 2.2, cloudOpacity: 0.55, atmo: 1.8 };
  if (f < S.follow) return { spin: spainSpin, look: nightLook, night: 1 };
  // follow + zoom-out: turn from Spain (night) back to China (day)
  const k = ease(f, S.follow, S.out + 30 - S.follow);
  const from = spinFor(SPAIN.lon) + 0.0006 * (S.follow - S.cansee);
  let to = homeSpin(t);
  while (to - from > Math.PI) to -= TAU;
  while (to - from < -Math.PI) to += TAU;
  const sun = NIGHT_SUN.clone().lerp(DAY_SUN, k).normalize();
  const mix = (a?: number, b?: number) => lerp(a ?? 1, b ?? 1, k);
  return {
    spin: lerp(from, to, k),
    look: {
      sun,
      dayBoost: mix(nightLook.dayBoost, DAY_LOOK.dayBoost),
      lightsBoost: mix(nightLook.lightsBoost, DAY_LOOK.lightsBoost),
      cloudOpacity: mix(nightLook.cloudOpacity, DAY_LOOK.cloudOpacity),
      atmo: mix(nightLook.atmo, DAY_LOOK.atmo),
    },
    night: 1 - k,
  };
};

/** World position of a lat/lon point on the spun globe. */
export const earthPoint = (f: number, lat: number, lon: number, r = 1.003) => {
  const p = latLon(lat, lon, r);
  return p.applyAxisAngle(new THREE.Vector3(0, 1, 0), earthState(f).spin);
};
export const PLACES = { CHINA, SPAIN, ALMERIA, MADRID };

/** Top of the watchtower closest to the camera's look point (for the camouflage label). */
export const nearestTower = (pose: Pose) => {
  const { wall } = wallWorld();
  const look = new THREE.Vector3(...pose.look);
  let best = wall.towerPos[0];
  for (const p of wall.towerPos) if (p.distanceToSquared(look) < best.distanceToSquared(look)) best = p;
  return best.clone().setY(best.y + 0.3);
};

/* ------------------------------------------------------------------ */
/* Night decals: highways, an airport grid, the Almería greenhouses     */
/* ------------------------------------------------------------------ */
const CITIES: [number, number][] = [
  [40.42, -3.7], [41.39, 2.17], [39.47, -0.38], [37.39, -5.98], [43.26, -2.93], [36.72, -4.42], [41.65, -0.88], [38.35, -0.48], [42.88, -8.54], [36.84, -2.46], [37.18, -3.6], [39.86, -4.02],
];
const ROADS: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [3, 5], [1, 6], [6, 0], [2, 7], [7, 9], [9, 10], [10, 5], [0, 11], [4, 8], [10, 3]];

const NightDecals: React.FC<{ f: number; show: number }> = ({ f, show }) => {
  const g = useMemo(() => {
    const road = new THREE.MeshBasicMaterial({ color: "#FFE2A0", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const tubes = ROADS.map(([a, b]) => {
      const A0 = CITIES[a];
      const B0 = CITIES[b];
      const pts = Array.from({ length: 24 }, (_, i) => {
        const k = i / 23;
        const wig = 0.15 * Math.sin(k * Math.PI * 3 + a) * Math.sin(k * Math.PI);
        return latLon(lerp(A0[0], B0[0], k) + wig, lerp(A0[1], B0[1], k) - wig, 1.0025);
      });
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.0009, 5, false);
    });
    // airport grid next to Madrid: runways + taxiway lights
    const grid: THREE.Matrix4[] = [];
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 9; j++) {
        const m = new THREE.Matrix4();
        const p = latLon(40.5 + (i - 2) * 0.09, -3.45 + (j - 4) * 0.08, 1.0028);
        m.compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
        grid.push(m);
      }
    const dot = new THREE.SphereGeometry(0.0016, 8, 6);
    const gridMesh = new THREE.InstancedMesh(dot, new THREE.MeshBasicMaterial({ color: "#BFF3FF", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), grid.length);
    grid.forEach((m, i) => gridMesh.setMatrixAt(i, m));
    // greenhouses: a glittering white patch
    const N = 420;
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    let sd = 77;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const seeds: number[] = [];
    for (let i = 0; i < N; i++) {
      const p = latLon(36.75 + (rnd() - 0.5) * 0.45, -2.6 + (rnd() - 0.5) * 0.9, 1.0032);
      pos.set([p.x, p.y, p.z], i * 3);
      seeds.push(rnd());
    }
    const gh = new THREE.BufferGeometry();
    gh.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    gh.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const ghMat = new THREE.PointsMaterial({ size: 0.006, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(0.006, 32),
      new THREE.MeshBasicMaterial({ color: "#EAF6FF", transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    const c = latLon(ALMERIA.lat - 0.05, -2.6, 1.003);
    patch.position.copy(c);
    patch.lookAt(c.clone().multiplyScalar(2));
    patch.scale.set(1.25, 0.7, 1);
    return { road, tubes, gridMesh, gh, ghMat, col, seeds, patch };
  }, []);
  if (show <= 0.01) return null;
  for (let i = 0; i < g.seeds.length; i++) {
    const tw = 0.45 + 0.55 * Math.max(0, Math.sin(f * (0.35 + g.seeds[i] * 0.5) + g.seeds[i] * 40));
    g.col[i * 3] = tw;
    g.col[i * 3 + 1] = tw;
    g.col[i * 3 + 2] = Math.min(1, tw * 1.08);
  }
  g.gh.attributes.color.needsUpdate = true;
  g.road.opacity = show * (0.75 + 0.25 * Math.sin(f * 0.2));
  (g.gridMesh.material as THREE.MeshBasicMaterial).opacity = show * (0.6 + 0.4 * Math.sin(f * 0.5));
  g.ghMat.opacity = show;
  (g.patch.material as THREE.MeshBasicMaterial).opacity = 0.75 * show;
  return (
    <group>
      {g.tubes.map((t, i) => (
        <mesh key={i} geometry={t} material={g.road} />
      ))}
      <primitive object={g.gridMesh} />
      <primitive object={g.patch} />
      <points geometry={g.gh} material={g.ghMat} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Clue 1: a glowing route drawn along the wall                         */
/* ------------------------------------------------------------------ */
let ROUTE: THREE.TubeGeometry | null = null;
const route = () => {
  if (ROUTE) return ROUTE;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= PATH_SAMPLES; i += 10) {
    const p = PATH[i];
    pts.push(new THREE.Vector3(p.x, heightAt(p.x, p.z, 0) + 1.25, p.z));
  }
  ROUTE = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.11, 6, false);
  return ROUTE;
};
export const routeProgress = (f: number) => clamp01((f - COUNT.from) / (COUNT.to - COUNT.from));
/** Tip of the route at frame f (for the counter label). */
export const routeTip = (f: number) => {
  const i = Math.round(routeProgress(f) * PATH_SAMPLES * 0.999);
  const p = PATH[i];
  return new THREE.Vector3(p.x, heightAt(p.x, p.z, 0) + 1.25, p.z);
};
const Route: React.FC<{ f: number }> = ({ f }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#FFD23A", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), []);
  const geo = route();
  const p = routeProgress(f);
  const show = f >= COUNT.from - 2 && f < A.keep - 2;
  if (!show) return null;
  const per = 6 * 6;
  geo.setDrawRange(0, Math.max(per, Math.floor(p * 600) * per));
  mat.opacity = 0.75 + 0.25 * Math.sin(f * 0.4);
  const tip = routeTip(f);
  return (
    <group>
      <mesh geometry={geo} material={mat} />
      <mesh position={tip} material={mat} scale={0.5 + 0.12 * Math.sin(f * 0.6)}>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Scene contents                                                      */
/* ------------------------------------------------------------------ */
const EarthScene: React.FC<{ f: number }> = ({ f }) => {
  const st = earthState(f);
  const t = loopClock(f);
  return (
    <>
      <Stars t={t} count={1200} />
      <Earth look={st.look} spin={st.spin} cloudSpin={0.0006 * t + 0.4}>
        <NightDecals f={f} show={clamp01((st.night - 0.55) / 0.45)} />
      </Earth>
    </>
  );
};

const WallScene: React.FC<{ f: number }> = ({ f }) => {
  const mats = useWallMats();
  wallWorld();
  const blend = f >= S.clue3 && f < S.tension ? ease(f, BLEND.from, BLEND.to - BLEND.from) : 0;
  const camo = f >= S.clue3 && f < S.tension;
  return (
    <>
      <fog attach="fog" args={[camo ? "#D9D2BF" : "#D6E6F7", 14, camo ? 46 : 70]} />
      <hemisphereLight args={["#DCEBFF", "#6B5E3E", 0.9]} />
      <directionalLight position={[-20, 26, 18]} intensity={2.6} color="#FFE7C2" />
      <directionalLight position={[18, 8, -14]} intensity={0.8} color="#BFD6FF" />
      <WallWorld t={f} mats={mats} blend={blend} mist={camo ? 0.7 : 1} />
      <Route f={f} />
    </>
  );
};

const AstroScene: React.FC<{ f: number; pov: boolean }> = ({ f, pov }) => {
  const tex = useEarthTextures();
  const mats = useAstroMats(tex);
  const st = earthState(f);
  const bobY = 0.08 * Math.sin(f * 0.05);
  const roll = 0.06 * Math.sin(f * 0.035);
  return (
    <>
      <Stars t={f} count={900} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 6]} intensity={1.5} color="#FFF3E0" />
      <directionalLight position={[-4, 1, -2]} intensity={1.4} color="#9EC4FF" />
      <pointLight position={[1.4, 0.6, -0.8]} intensity={3} distance={6} color="#BFE0FF" />
      {/* the Earth far outside the window */}
      <group position={pov ? [0, -14, -34] : [1.6, -11, -40]} scale={pov ? 15 : 13}>
        <Earth look={st.look} spin={st.spin + 0.25} cloudSpin={0.4 + f * 0.0006} />
      </group>
      <group position={pov ? [0, 0, 0] : [1.7, 0.7, -1.7]}>
        <CapsuleWall mats={mats} />
      </group>
      {!pov && (
        <group position={[-0.55, -0.2 + bobY, 0.2]} rotation={[0.05, 0.55 + 0.08 * Math.sin(f * 0.03), roll]} scale={0.95}>
          <Astronaut mats={mats} t={f} />
        </group>
      )}
    </>
  );
};

const RoomScene: React.FC<{ f: number }> = ({ f }) => {
  const mats = useWallMats();
  return (
    <>
      <hemisphereLight args={["#FFF4E6", "#8A6A4A", 0.9]} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#FFF1DE" />
      <directionalLight position={[-5, 2, 3]} intensity={0.9} color="#C7DCFF" />
      <pointLight position={[3.5, 2.6, -8]} intensity={8} distance={20} color="#E4F1FF" />
      <RoomSet t={f} mats={mats} handBob={0.03 * Math.sin(f * 0.06)} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* 3D impact text: TRUE OR FALSE?, FALSE!, FOLLOW                       */
/* ------------------------------------------------------------------ */
export const HOOK_TO = A.great + 30;
export const FALSE_TO = A.chinas + 6;
export const FOLLOW_Y = 960;

const FollowPill: React.FC<{ f: number }> = ({ f }) => {
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#FF2E4D", emissive: "#FF2E4D", emissiveIntensity: 0.35, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
    [],
  );
  if (f < FOLLOW.in || f >= FOLLOW.gone) return null;
  const pop = Math.min(1, (f - FOLLOW.in) / 8);
  const s0 = 1 - (1 - pop) ** 3 + 0.12 * Math.sin(pop * Math.PI);
  const out = Math.min(1, Math.max(0, (FOLLOW.gone - f) / 8));
  const pulse = 1 + 0.05 * Math.sin((f - FOLLOW.pulse) * 0.45);
  const tap = f >= FOLLOW.tap && f < FOLLOW.tap + 8 ? 1 - 0.12 * Math.sin(((f - FOLLOW.tap) / 8) * Math.PI) : 1;
  const s = Math.max(0.001, s0 * out * pulse * tap);
  return (
    <group position={[-40, 960 - FOLLOW_Y, -40]} scale={s} rotation={[-0.12 + 0.05 * Math.sin(f * 0.08), 0.12 * Math.sin(f * 0.06), -0.04]}>
      <RoundedBox args={[600, 180, 70]} radius={34} smoothness={4} material={mat} />
    </group>
  );
};

const ImpactTexts: React.FC<{ f: number; pose: Pose }> = ({ f, pose }) => {
  const t = loopClock(f);
  const appear = hookAppear(f, TOTAL, 20);
  const followOut = Math.min(1, Math.max(0, (FOLLOW.gone - f) / 8));
  return (
    <Hud pose={pose} lights={false}>
      <pointLight position={[-300, 500, 700]} intensity={2.6} decay={0} />
      <pointLight position={[400, -200, 500]} intensity={1.2} decay={0} color="#FFF3D6" />
      {(t < HOOK_TO || appear !== undefined) && (
        <ImpactText3D lines={["TRUE OR", "FALSE?"]} frame={f} from={0} to={appear !== undefined ? Infinity : HOOK_TO} appear={appear} color="#FFE600" side="#8A4B00" centerY={830} maxWidth={720} maxLineHeight={150} />
      )}
      <ImpactText3D lines={["FALSE!"]} frame={f} from={REVEAL} to={FALSE_TO} color={TOF.red} side="#6A0010" centerY={860} maxWidth={760} maxLineHeight={230} />
      <FollowPill f={f} />
      {f >= FOLLOW.in && f < FOLLOW.gone && (
        <group scale={Math.max(0.001, followOut)}>
          <ImpactText3D lines={["FOLLOW +"]} frame={f} from={FOLLOW.in + 2} to={FOLLOW.gone} color="#FFFFFF" side="#7A0016" centerY={FOLLOW_Y + 6} maxWidth={470} maxLineHeight={92} tilt={-2} />
        </group>
      )}
    </Hud>
  );
};

/* ------------------------------------------------------------------ */
export const World: React.FC<{ f: number }> = ({ f }) => {
  const { kind } = sceneAt(f);
  const pose = poseAt(f);
  return (
    <>
      <CameraRig pose={pose} />
      {kind === "earth" && <EarthScene f={f} />}
      {kind === "wall" && <WallScene f={f} />}
      {kind === "room" && <RoomScene f={f} />}
      {(kind === "astro" || kind === "pov") && <AstroScene f={f} pov={kind === "pov"} />}
      <ImpactTexts f={f} pose={pose} />
    </>
  );
};
