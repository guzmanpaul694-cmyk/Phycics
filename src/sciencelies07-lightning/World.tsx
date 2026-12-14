import React, { useMemo } from "react";
import * as THREE from "three";
import { easeInOut, lerp, tween } from "../hielo/theme";
import { SERIES_COLORS } from "../series/layout";
import { RoomEnv } from "../series/look";
import { hookAppear, loopT } from "../series/loop";
import { punchAt } from "../series/motion";
import { CameraRig, Hud, ImpactText3D, Pose, lerpPose } from "../series/three";
import { BoltMesh, EmpireState, SPIRE_TIP, makeBolt, useEmpireMats } from "./Empire3D";
import { A, AGAIN, CONNECT, LOOP_LOCK, PUNCHES, S, TICKS, TOTAL } from "./timings";

type V3 = [number, number, number];
const ease = (f: number, a: number, d: number) => tween(f, a, d, easeInOut);
const P = (pos: V3, look: V3, fov = 34): Pose => ({ pos, look, fov });
const rand = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

const CLOUD_Y = 17.0;

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */
/** The frame-0 shot; `t` is continuous through negatives for the loop. */
export const hookPose = (t: number): Pose => ({
  pos: [4.0 + 0.12 * Math.sin(t * 0.025), 4.2 + 0.05 * Math.sin(t * 0.04), 19.5 - 0.002 * t],
  look: [-0.1, 11.4, 0],
  fov: 36,
});

const basePose = (f: number): Pose => {
  if (f < S.path) {
    let p = hookPose(f);
    p = lerpPose(p, P([3.4, 5.0, 16.5], [-0.1, 11.3, 0], 36), ease(f, A.twice - 4, 14) * (1 - ease(f, A.seven, 18)));
    return p;
  }
  if (f < S.again) {
    const wide = P([-6.5, 7.5, 27], [0.5, 11.6, -1], 38);
    const leaders = P([-4.5, 8.5, 23], [0.2, 11.8, -1], 38);
    const spire = P([3.4, 9.0, 12.5], [0, 11.0, 0], 36);
    let p = lerpPose(P([-7.5, 6.5, 29], [0.5, 11.2, -1], 38), wide, ease(f, S.path, 16));
    p = lerpPose(p, leaders, ease(f, A.path, 30));
    p = lerpPose(p, spire, ease(f, A.tallest - 4, 22));
    return p;
  }
  if (f < S.count) {
    const a = P([4.4, 8.2, 12.5], [0, 11.2, 0], 38);
    const b = P([-3.8, 8.6, 12.0], [0, 11.3, 0], 38);
    return lerpPose(a, b, ease(f, S.again, S.count - S.again));
  }
  if (f < S.outro) {
    const a = P([-7, 4.0, 29], [0, 9.0, 0], 38);
    const b = P([-5, 4.5, 26], [0, 9.2, 0], 38);
    return lerpPose(a, b, ease(f, S.count, S.outro - S.count));
  }
  const calm = P([6.5, 3.6, 23], [0.2, 9.0, 0], 36);
  const p = lerpPose(P([7.5, 4.0, 25], [0.2, 9.2, 0], 36), calm, ease(f, S.outro, 18));
  return lerpPose(p, hookPose(f - TOTAL), ease(f, S.home, LOOP_LOCK - S.home));
};

export const poseAt = (f: number): Pose => {
  const p = f >= LOOP_LOCK ? hookPose(f - TOTAL) : basePose(f);
  return { ...p, fov: p.fov * (1 - 0.05 * punchAt(f, PUNCHES)) };
};

export const project = (pt: V3, pose: Pose): [number, number] => {
  const cam = new THREE.PerspectiveCamera(pose.fov, 1080 / 1920, 0.1, 300);
  cam.position.set(...pose.pos);
  cam.lookAt(...pose.look);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3(...pt).project(cam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};

/* ------------------------------------------------------------------ */
/* Strikes                                                             */
/* ------------------------------------------------------------------ */
/** Brightness of a strike that connects at frame `at`: 4-frame leader, bright, flickers, fades. */
export const strikePower = (f: number, at: number, len = 16) => {
  const k = f - at;
  if (k < -4 || k > len) return { grow: 0, power: 0 };
  if (k < 0) return { grow: (k + 5) / 5, power: 0.55 };
  const flick = k < 2 ? 1 : (0.55 + 0.45 * Math.abs(Math.sin(k * 1.9))) * Math.exp(-(k - 2) / (len * 0.4));
  return { grow: 1, power: flick };
};

/** Hook strike (frame 0 / loop seam), on the continuous clock: connected at t = -5. */
const HOOK_AT = -5;
const hookStrike = (t: number) => {
  const p = strikePower(t, HOOK_AT, 40);
  return { grow: p.grow, power: Math.min(1, p.power * 1.35) };
};

/** Global flash amount (0..1) for scene lighting and the 2D flash. */
export const flashAt = (f: number) => {
  const t = f >= LOOP_LOCK - 20 ? f - TOTAL : f;
  let fl = 0;
  const add = (at: number, s: number, x: number, decay = 3.2) => {
    const k = x - at;
    if (k >= 0 && k < 30) fl = Math.max(fl, s * Math.exp(-k / decay));
  };
  add(HOOK_AT, 1, t, 8);
  for (const a of [CONNECT, ...AGAIN]) add(a, 1, f);
  TICKS.forEach((a, i) => add(a, i % 5 === 4 ? 0.55 : 0.18, f));
  return fl;
};

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
};

const boltMats = (coreColor: string, glowColor: string) => ({
  core: new THREE.MeshBasicMaterial({ color: coreColor, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  glow: new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
});

const useMats = () =>
  useMemo(() => {
    const sky = canvasTex(64, 512, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, "#4A22C8");
      g.addColorStop(0.35, "#7B3CF2");
      g.addColorStop(0.62, "#3E8CFF");
      g.addColorStop(0.82, "#B86CFF");
      g.addColorStop(1, "#FF8FD6");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 512);
    });
    const glow = canvasTex(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.35, "rgba(255,255,255,0.35)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    const win = (seed: number, base: string) =>
      canvasTex(128, 256, (ctx) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, 128, 256);
        for (let x = 0; x < 8; x++)
          for (let y = 0; y < 16; y++) {
            const r = rand(x * 16 + y, seed);
            ctx.fillStyle = r < 0.35 ? "rgba(255,255,255,0.08)" : r < 0.8 ? "#FFD772" : r < 0.92 ? "#FFF3C8" : "#7FE9FF";
            ctx.fillRect(x * 16 + 4, y * 16 + 4, 8, 9);
          }
      }, [1, 1]);
    const winEm = (seed: number) =>
      canvasTex(128, 256, (ctx) => {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, 128, 256);
        for (let x = 0; x < 8; x++)
          for (let y = 0; y < 16; y++) {
            const r = rand(x * 16 + y, seed);
            if (r < 0.35) continue;
            ctx.fillStyle = r < 0.8 ? "#FFC85A" : r < 0.92 ? "#FFF0C0" : "#5FE0FF";
            ctx.fillRect(x * 16 + 4, y * 16 + 4, 8, 9);
          }
      }, [1, 1]);
    const facades = ["#5B4BB0", "#4A63C8", "#7A4AC0", "#3F7FBF", "#8A5AC8"].map((c, i) => {
      const map = win(i + 3, c);
      const em = winEm(i + 3);
      return { map, em };
    });
    const street = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = "#3A2A7A";
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = "#FFB45A";
      ctx.lineWidth = 6;
      for (let i = 0; i <= 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    }, [8, 8]);
    return {
      sky: new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, fog: false }),
      glow,
      facades,
      street: new THREE.MeshStandardMaterial({ map: street, emissiveMap: street, emissive: "#FFFFFF", emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.2 }),
      roof: new THREE.MeshStandardMaterial({ color: "#6E5CC8", roughness: 0.6, emissive: "#3A2A8A", emissiveIntensity: 0.4 }),
      water: new THREE.MeshStandardMaterial({ color: "#8A6A4A", roughness: 0.7, emissive: "#3A2A20", emissiveIntensity: 0.4 }),
      red: new THREE.MeshBasicMaterial({ color: "#FF3A4A", toneMapped: false }),
      rain: new THREE.MeshBasicMaterial({ color: "#D8E8FF", transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false }),
      spark: new THREE.MeshBasicMaterial({ color: "#E8F4FF", toneMapped: false, fog: false }),
      hook: boltMats("#FFFBE8", "#C9A8FF"),
      main: boltMats("#FFFBE8", "#B8A0FF"),
      tick: boltMats("#FFFFF0", "#9FD8FF"),
      leaders: boltMats("#E8DCFF", "#9C7CFF"),
      streamer: boltMats("#E8F8FF", "#7FD0FF"),
    };
  }, []);
type Mats = ReturnType<typeof useMats>;

/* ------------------------------------------------------------------ */
/* Clouds                                                              */
/* ------------------------------------------------------------------ */
const CLOUDS = Array.from({ length: 26 }, (_, i) => ({
  x: -22 + rand(i, 1) * 44,
  y: CLOUD_Y + 0.8 + rand(i, 2) * 3.5,
  z: -16 + rand(i, 3) * 14,
  s: 2.0 + rand(i, 4) * 2.4,
  hue: rand(i, 5),
  puffs: 5 + Math.floor(rand(i, 6) * 3),
}));

const Clouds: React.FC<{ t: number; flash: number; calm: number; mats: Mats }> = ({ t, flash, calm, mats }) => {
  const mat = useMemo(
    () =>
      Array.from({ length: 4 }, (_, k) =>
        new THREE.MeshStandardMaterial({
          color: ["#B9A2FF", "#8FA8FF", "#D2A6FF", "#9C8CFF"][k],
          emissive: ["#6A32E0", "#2F6BFF", "#9A3AE8", "#4A40E0"][k],
          roughness: 1,
          flatShading: false,
        }),
      ),
    [],
  );
  // inner flicker: each tone flickers on its own rhythm; storms calm down in the outro
  mat.forEach((m, k) => {
    const flick = Math.max(0, Math.sin(t * (0.37 + k * 0.11) + k * 2) * Math.sin(t * (0.13 + k * 0.05)));
    m.emissiveIntensity = 0.55 + (0.5 * flick ** 3) * (1 - 0.7 * calm) + 0.9 * flash;
  });
  return (
    <group>
      {CLOUDS.map((c, i) => (
        <group key={i} position={[c.x + 0.6 * Math.sin(t * 0.012 + i), c.y + 0.15 * Math.sin(t * 0.03 + i), c.z]} scale={c.s}>
          {Array.from({ length: c.puffs }, (_, j) => {
            const a = (j / c.puffs) * Math.PI * 2 + t * 0.008 * (i % 2 ? 1 : -1);
            const r = 0.55 + 0.35 * rand(i, j + 10);
            return (
              <mesh
                key={j}
                material={mat[(i + j) % 4]}
                position={[Math.cos(a) * 0.75, 0.15 * Math.sin(a * 2 + t * 0.04), Math.sin(a) * 0.35]}
                scale={[r * 1.3, r * (0.75 + 0.06 * Math.sin(t * 0.05 + j + i)), r]}
              >
                <sphereGeometry args={[1, 18, 12]} />
              </mesh>
            );
          })}
          {/* light inside the cloud */}
          <mesh position={[0, -0.1, 0.7]} scale={2.6 * (0.5 + 0.5 * Math.max(0, Math.sin(t * 0.21 + i * 1.7)))}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={mats.glow} color={i % 2 ? "#BFA0FF" : "#8FC8FF"} transparent opacity={0.35 * (1 - 0.6 * calm) + 0.4 * flash} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* City                                                                */
/* ------------------------------------------------------------------ */
const BUILDINGS = (() => {
  const out: { x: number; z: number; w: number; d: number; h: number; k: number; top: number }[] = [];
  for (let i = 0; out.length < 70 && i < 400; i++) {
    const x = -20 + rand(i, 21) * 40;
    const z = -14 + rand(i, 22) * 22;
    if (Math.abs(x) < 2.6 && Math.abs(z) < 2.4) continue;
    if (z > 4 && Math.abs(x) < 6) continue; // keep the view of the Empire State clear
    const near = Math.max(0, 1 - Math.hypot(x, z) / 18);
    out.push({ x, z, w: 1.1 + rand(i, 23) * 1.6, d: 1.0 + rand(i, 24) * 1.4, h: 1.5 + rand(i, 25) * 3.2 + near * 1.4, k: i % 5, top: Math.floor(rand(i, 26) * 3) });
  }
  return out;
})();

const City: React.FC<{ mats: Mats; t: number }> = ({ mats, t }) => {
  const bmats = useMemo(
    () =>
      BUILDINGS.map((b) => {
        const f = mats.facades[b.k];
        const map = f.map.clone();
        map.repeat.set(Math.max(1, b.w / 1.2), b.h / 2.4);
        map.needsUpdate = true;
        const em = f.em.clone();
        em.repeat.copy(map.repeat);
        em.needsUpdate = true;
        return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: "#FFFFFF", emissiveIntensity: 1, roughness: 0.6 });
      }),
    [mats],
  );
  return (
    <group>
      <mesh position={[0, 0, -2]} rotation={[-Math.PI / 2, 0, 0]} material={mats.street}>
        <planeGeometry args={[80, 60]} />
      </mesh>
      {BUILDINGS.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]} material={bmats[i]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
          </mesh>
          <mesh position={[0, b.h + 0.04, 0]} material={mats.roof}>
            <boxGeometry args={[b.w * 0.9, 0.08, b.d * 0.9]} />
          </mesh>
          {b.top === 1 && (
            <mesh position={[b.w * 0.2, b.h + 0.3, 0]} material={mats.water}>
              <cylinderGeometry args={[0.18, 0.18, 0.4, 10]} />
            </mesh>
          )}
          {b.top === 2 && (
            <>
              <mesh position={[0, b.h + 0.4, 0]} material={mats.roof}>
                <cylinderGeometry args={[0.02, 0.03, 0.8, 5]} />
              </mesh>
              <mesh position={[0, b.h + 0.82, 0]} material={Math.sin(t * 0.3 + i) > 0 ? mats.red : mats.roof}>
                <sphereGeometry args={[0.05, 8, 6]} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
};

/** Twinkling city lights: small glows that pulse on their own rhythm. */
const Twinkles: React.FC<{ t: number; mats: Mats }> = ({ t, mats }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: mats.glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: "#FFE2A0" }),
      120,
    );
    m.frustumCulled = false;
    return m;
  }, [mats]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < 120; i++) {
    const b = BUILDINGS[i % BUILDINGS.length];
    const x = b.x + (rand(i, 31) - 0.5) * b.w;
    const y = 0.3 + rand(i, 32) * b.h;
    const z = b.z + b.d / 2 + 0.03;
    const tw = Math.max(0, Math.sin(t * (0.08 + 0.1 * rand(i, 33)) + i * 2.1));
    o.position.set(x, y, z);
    o.scale.setScalar(0.05 + 0.4 * tw * tw);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Rain streaks, loop-safe (pure function of the continuous clock). */
const Rain: React.FC<{ t: number; calm: number; mats: Mats }> = ({ t, calm, mats }) => {
  const N = 650;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.55, 0.018), mats.rain, N);
    m.frustumCulled = false;
    return m;
  }, [mats]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const H = 18;
  for (let i = 0; i < N; i++) {
    const speed = 0.55 + 0.25 * rand(i, 41);
    const y = H - ((((t * speed + rand(i, 42) * H) % H) + H) % H);
    const show = rand(i, 45) > calm * 0.7;
    o.position.set(-14 + rand(i, 43) * 28 + y * 0.06, y, -10 + rand(i, 44) * 24);
    o.rotation.set(0, 0, 0.06);
    o.scale.setScalar(show ? 1 : 0.0001);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Small sparks (St. Elmo's fire) crawling up and down the spire. */
const Sparks: React.FC<{ t: number; mats: Mats; boost: number }> = ({ t, mats, boost }) => (
  <group>
    {Array.from({ length: 7 }, (_, i) => {
      const k = (((t * (0.012 + 0.006 * rand(i, 51)) + rand(i, 52)) % 1) + 1) % 1;
      const y = 8.3 + k * (SPIRE_TIP[1] - 8.3);
      const r = (0.04 + 0.03 * Math.abs(Math.sin(t * 0.9 + i))) * (1 + boost);
      const off = 0.06 * Math.sin(t * 0.7 + i * 2);
      return (
        <group key={i} position={[off, y, 0.05 * Math.cos(t * 0.5 + i)]}>
          <mesh material={mats.spark} scale={r}>
            <sphereGeometry args={[1, 8, 6]} />
          </mesh>
          <mesh scale={r * 7}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={mats.glow} color="#9FD8FF" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
          </mesh>
        </group>
      );
    })}
  </group>
);

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */
const CLOUD_BASE = (x: number, z: number): V3 => [x, CLOUD_Y + 0.4, z];
const HOOK_BOLT = makeBolt(11, CLOUD_BASE(-2.6, -1), SPIRE_TIP);
const MAIN_BOLT = makeBolt(23, CLOUD_BASE(1.8, -1.5), SPIRE_TIP);
const AGAIN_BOLTS = [makeBolt(31, CLOUD_BASE(-2.4, -1), SPIRE_TIP), makeBolt(47, CLOUD_BASE(2.6, -2.5), SPIRE_TIP), makeBolt(59, CLOUD_BASE(-0.5, -3), SPIRE_TIP)];
const TICK_BOLTS = Array.from({ length: 5 }, (_, i) => makeBolt(71 + i * 7, CLOUD_BASE(-3 + i * 1.5, -2), SPIRE_TIP, { branches: 4 }));
/** Faint stepped leaders feeling their way down; the one over the spire wins. */
const LEADERS = [
  makeBolt(83, CLOUD_BASE(-6, -4), [-7.5, 3.5, -3], { branches: 3, jag: 0.25 }),
  makeBolt(89, CLOUD_BASE(5, -3), [6.5, 4.5, -2], { branches: 3, jag: 0.25 }),
  makeBolt(97, CLOUD_BASE(-2.5, -6), [-3.5, 5.5, -7], { branches: 2, jag: 0.25 }),
  makeBolt(101, CLOUD_BASE(3, -7), [4.5, 4.0, -9], { branches: 2, jag: 0.25 }),
];
const STREAMER = makeBolt(113, SPIRE_TIP, [0.4, 12.6, -0.6], { branches: 2, jag: 0.3, depth: 3 });

export const World: React.FC<{ f: number }> = ({ f }) => {
  const mats = useMats();
  const em = useEmpireMats();
  const pose = poseAt(f);
  const t = loopT(f, TOTAL, S.outro);
  const appear = hookAppear(f, TOTAL, 22);
  const flash = flashAt(f);
  const calm = ease(f, S.outro + 6, 16) * (1 - ease(f, S.home - 6, 18));

  // hook bolt: on the continuous clock at the start and at the loop seam
  const ht = f >= S.outro ? f - TOTAL : f;
  const hook = hookStrike(ht);
  const main = strikePower(f, CONNECT, 20);
  const leaderGrow = ease(f, A.lightning, CONNECT - 6 - A.lightning);
  const leaderPower = f >= A.lightning && f < CONNECT + 4 ? (0.45 + 0.2 * Math.abs(Math.sin(f * 1.3))) * (1 - ease(f, CONNECT, 4)) : 0;
  const mainLeader = f >= A.lightning && f < CONNECT - 4 ? { grow: 0.9 * leaderGrow, power: leaderPower } : null;
  const streamer = f >= A.pointiest && f < CONNECT ? 0.5 + 0.4 * Math.abs(Math.sin(f * 2.1)) : 0;
  const tick = TICKS.map((at) => strikePower(f, at, 5));

  const setPow = (m: { core: THREE.MeshBasicMaterial; glow: THREE.MeshBasicMaterial }, p: number) => {
    m.core.opacity = Math.min(1, p * 1.2);
    m.glow.opacity = 0.4 * p;
  };
  setPow(mats.hook, hook.power);
  setPow(mats.leaders, leaderPower);
  setPow(mats.streamer, streamer);
  const sparkBoost = Math.max(hook.power, main.power, ...AGAIN.map((a) => strikePower(f, a).power)) * 0.8;

  return (
    <>
      <CameraRig pose={pose} />
      <fog attach="fog" args={["#7A5AE8", 30, 120]} />
      <RoomEnv intensity={0.4} />
      <hemisphereLight args={["#C8B0FF", "#5A4AC0", 1.2 + 1.2 * flash]} />
      <directionalLight position={[8, 10, 14]} intensity={1.3} color="#D8D0FF" />
      <directionalLight position={[-10, 6, 6]} intensity={0.8} color="#7FC8FF" />
      <pointLight position={[SPIRE_TIP[0], SPIRE_TIP[1] + 0.6, SPIRE_TIP[2] + 0.8]} intensity={40 * flash} distance={30} decay={1.2} color="#E8E0FF" />

      <mesh position={[0, 12, -40]} material={mats.sky}>
        <planeGeometry args={[160, 60]} />
      </mesh>
      <mesh position={[0, 30, -30]} scale={[90, 30, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={mats.glow} color="#FFFFFF" transparent opacity={0.5 * flash} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
      <Clouds t={t} flash={flash} calm={calm} mats={mats} />
      <City mats={mats} t={t} />
      <Twinkles t={t} mats={mats} />
      <Rain t={t} calm={calm} mats={mats} />
      <EmpireState mats={em} t={t} />
      <Sparks t={t} mats={mats} boost={sparkBoost} />

      {/* strikes */}
      <BoltMesh segs={HOOK_BOLT} grow={hook.grow} power={hook.power} core={mats.hook.core} glow={mats.hook.glow} width={1.7} />
      {mainLeader && <BoltMesh segs={MAIN_BOLT} grow={mainLeader.grow} power={1} core={mats.leaders.core} glow={mats.leaders.glow} width={0.6} />}
      {f >= CONNECT - 4 && f < S.again && <StrikeBolt segs={MAIN_BOLT} p={main} />}
      {f >= A.lightning && f < CONNECT + 4 && LEADERS.map((l, i) => <BoltMesh key={i} segs={l} grow={Math.min(0.85, leaderGrow * (0.75 + 0.1 * i))} power={1} core={mats.leaders.core} glow={mats.leaders.glow} width={0.55} />)}
      {streamer > 0 && <BoltMesh segs={STREAMER} power={1} core={mats.streamer.core} glow={mats.streamer.glow} width={0.5} />}
      {AGAIN.map((a, i) => f >= a - 4 && f < a + 16 && <StrikeBolt key={a} segs={AGAIN_BOLTS[i]} p={strikePower(f, a)} />)}
      {TICKS.map((a, i) => tick[i].power > 0 && <StrikeBolt key={`t${a}`} segs={TICK_BOLTS[i % TICK_BOLTS.length]} p={tick[i]} width={0.9} />)}
      {/* white-hot splash where bolts hit the tip */}
      <mesh position={[SPIRE_TIP[0], SPIRE_TIP[1], SPIRE_TIP[2] + 0.2]} scale={0.3 + 3.2 * Math.max(flash, hook.power * 0.6)}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={mats.glow} color="#FFFFFF" transparent opacity={Math.min(1, 0.4 + flash)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>

      <Hud pose={pose} lights={false}>
        <ImpactText3D
          lines={["STRIKES", "TWICE"]}
          frame={appear !== undefined ? f - TOTAL : f}
          from={0}
          to={appear !== undefined ? Infinity : S.path}
          color={SERIES_COLORS.yellow}
          side="#B84A00"
          maxWidth={640}
          appear={appear}
        />
        <ImpactText3D lines={["TALLEST", "TARGET"]} frame={f} from={A.tallest} to={S.again} color="#7FF0FF" side="#1A3A9A" maxWidth={640} />
        <ImpactText3D lines={["20 TIMES", "A YEAR"]} frame={f} from={A.twenty} to={S.outro} color={SERIES_COLORS.yellow} side="#B84A00" maxWidth={680} />
      </Hud>
    </>
  );
};

/** One strike bolt with its own materials (so several can glow at different strengths). */
const StrikeBolt: React.FC<{ segs: ReturnType<typeof makeBolt>; p: { grow: number; power: number }; width?: number }> = ({ segs, p, width = 1.15 }) => {
  const m = useMemo(() => boltMats("#FFFBE8", "#B8A0FF"), []);
  m.core.opacity = Math.min(1, p.power * 1.2);
  m.glow.opacity = 0.42 * p.power;
  return <BoltMesh segs={segs} grow={p.grow} power={p.power} core={m.core} glow={m.glow} width={width} />;
};

export { lerp };
