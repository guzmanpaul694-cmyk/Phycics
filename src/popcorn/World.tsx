import { useThree } from "@react-three/fiber";
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { easeInOut, easeOut, lerp, pop, tween } from "../hielo/theme";
import { A } from "./timings";

/** Kernel profile (radius, height): round top, pointed tip at the bottom. */
const PROFILE: [number, number][] = [
  [0, -1.0],
  [0.12, -0.93],
  [0.3, -0.74],
  [0.5, -0.45],
  [0.64, -0.1],
  [0.7, 0.22],
  [0.66, 0.52],
  [0.52, 0.78],
  [0.3, 0.94],
  [0, 1.0],
];
const pts = PROFILE.map(([r, y]) => new THREE.Vector2(r, y));

const GOLD = "#F29A12";
const STARCH = "#FFF6E3";

/** Glossy golden shell material (warmer and glowing as pressure rises). */
const Shell: React.FC<{ heat: number; color?: string; side?: THREE.Side }> = ({
  heat,
  color = GOLD,
  side,
}) => (
  <meshPhysicalMaterial
    color={color}
    roughness={0.2}
    clearcoat={1}
    clearcoatRoughness={0.08}
    emissive="#FF5A00"
    emissiveIntensity={0.02 + 0.5 * heat}
    side={side}
  />
);

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.6} color="#FFF4E0" />
    <hemisphereLight args={["#FFF7D6", "#FF7A3D", 0.55]} />
    <directionalLight position={[3, 4, 6]} intensity={2.6} color="#FFF1D0" />
    <directionalLight position={[-4, 2, -4]} intensity={2.2} color="#FFE08A" />
    <directionalLight position={[0, -3, 4]} intensity={0.8} color="#FFD0A0" />
  </>
);

const Camera: React.FC<{
  dist: number;
  angle: number;
  lift: number;
  target: number;
}> = ({ dist, angle, lift, target }) => {
  const { camera } = useThree();
  camera.position.set(
    Math.sin(angle) * dist,
    target + lift,
    Math.cos(angle) * dist,
  );
  camera.lookAt(0, target, 0);
  return null;
};

/** Fluffy popped popcorn: a cluster of soft spheres. */
const Fluffy: React.FC<{ grow: number[]; seed: string }> = ({ grow, seed }) => {
  const puffs = useMemo(
    () =>
      Array.from({ length: 15 }, (_, i) => {
        const u = random(`${seed}u${i}`) * Math.PI * 2;
        const v = Math.acos(2 * random(`${seed}v${i}`) - 1);
        const d = i === 0 ? 0 : 0.45 + random(`${seed}d${i}`) * 0.25;
        return {
          p: [
            Math.sin(v) * Math.cos(u) * d,
            Math.cos(v) * d * 0.85,
            Math.sin(v) * Math.sin(u) * d,
          ] as const,
          r: 0.34 + random(`${seed}r${i}`) * 0.2,
          c: random(`${seed}c${i}`) > 0.75 ? "#FFE9B8" : "#FFFDF6",
        };
      }),
    [seed],
  );
  return (
    <group>
      {puffs.map((pf, i) => {
        const g = grow[Math.min(i, grow.length - 1)];
        if (g <= 0.001) return null;
        return (
          <mesh
            key={i}
            position={[pf.p[0] * g, pf.p[1] * g, pf.p[2] * g]}
            scale={pf.r * g}
          >
            <icosahedronGeometry args={[1, 2]} />
            <meshStandardMaterial
              color={pf.c}
              roughness={0.75}
              emissive="#FFF2D0"
              emissiveIntensity={0.18}
            />
          </mesh>
        );
      })}
      {/* a few golden hull flakes stuck to the bottom */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={`h${i}`}
          position={[(i - 1) * 0.35, -0.62 * grow[0], 0.3]}
          rotation={[0.4, i, 0.3 * i]}
          scale={[0.2 * grow[0], 0.05 * grow[0], 0.16 * grow[0]]}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <Shell heat={0.1} />
        </mesh>
      ))}
    </group>
  );
};

/** The sad unpopped kernel with a crack, a steam wisp and a face that winks. */
const Dud: React.FC<{ f: number; wink: number; wisp: number }> = ({
  f,
  wink,
  wisp,
}) => {
  const geo = useMemo(() => new THREE.LatheGeometry(pts, 36), []);
  return (
    <group rotation={[0, Math.sin(f * 0.05) * 0.25, Math.sin(f * 0.08) * 0.05]}>
      <mesh geometry={geo} scale={[1, 1, 0.82]}>
        <Shell heat={0} color="#EDA92B" />
      </mesh>
      {/* face */}
      {[-0.22, 0.22].map((x, i) => (
        <mesh
          key={x}
          position={[x, 0.18, 0.55]}
          scale={[0.08, i === 1 ? 0.1 * (1 - 0.9 * wink) : 0.1, 0.05]}
        >
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#2A1A10" roughness={0.3} />
        </mesh>
      ))}
      {[-0.32, 0.32].map((x) => (
        <mesh
          key={`ch${x}`}
          position={[x, 0.0, 0.53]}
          scale={[0.09, 0.05, 0.03]}
        >
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#FF7A8A" roughness={0.6} />
        </mesh>
      ))}
      {/* sad little mouth */}
      <mesh position={[0, -0.1, 0.56]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.1, 0.022, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#2A1A10" />
      </mesh>
      {/* the tiny crack (zig-zag) near the top right */}
      {[
        [0.3, 0.62, 0.4, 0.6],
        [0.36, 0.52, 0.38, -0.5],
        [0.42, 0.43, 0.36, 0.7],
      ].map(([x, y, z, r], i) => (
        <mesh key={`c${i}`} position={[x, y, z]} rotation={[0.6, -0.6, r]}>
          <boxGeometry args={[0.13, 0.025, 0.03]} />
          <meshBasicMaterial color="#3A1E0A" />
        </mesh>
      ))}
      {/* thin wisp of steam escaping */}
      {Array.from({ length: 12 }, (_, i) => {
        const k = ((f * 0.025 + i / 12) % 1) * wisp;
        return (
          <mesh
            key={`w${i}`}
            position={[
              0.42 + k * 0.5 + Math.sin(k * 9 + f * 0.1) * 0.12,
              0.6 + k * 1.4,
              0.38,
            ]}
            scale={0.05 + k * 0.1}
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial
              color="#FFFFFF"
              transparent
              opacity={0.85 * (1 - k)}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/** The whole 3D story, driven by the absolute frame. */
export const World: React.FC<{ f: number }> = ({ f }) => {
  const full = useMemo(() => new THREE.LatheGeometry(pts, 40), []);
  const halfR = useMemo(() => new THREE.LatheGeometry(pts, 20, 0, Math.PI), []);
  const halfL = useMemo(
    () => new THREE.LatheGeometry(pts, 20, Math.PI, Math.PI),
    [],
  );

  const popped = f >= A.pop;
  const dud = f >= A.dud;

  // cutaway: opens in scene 2, stays half open while steam bounces, closes for the pressure
  const open =
    tween(f, A.cut, 18, easeInOut) *
    (1 - 0.35 * tween(f, A.heat, 12)) *
    (1 - tween(f, A.pressure, 12, easeInOut));
  const pressure = tween(
    f,
    A.builds,
    A.nine - A.builds + 10,
    (t) => t * t * (3 - 2 * t),
  );
  const heat = Math.max(tween(f, A.heat, 30) * 0.3, pressure);
  const shakeAmp =
    f < A.cut
      ? 0.035 + 0.02 * Math.sin(f * 0.13)
      : f < A.pressure
        ? 0.01
        : 0.015 + 0.07 * pressure;
  const sx = Math.sin(f * 2.1) * shakeAmp;
  const sy = Math.cos(f * 2.7) * shakeAmp * 0.6;
  const swell = 1 + 0.22 * pressure;
  const spin =
    f < A.cut ? f * 0.012 : f >= A.pressure ? (f - A.pressure) * 0.02 : 0;

  const drop = 1 - tween(f, A.steam - 6, 30);
  const steamOn = tween(f, A.steam - 10, 20);
  const flames = f >= A.heat && f < A.pop ? tween(f, A.heat, 10) : 0;

  // camera: push-in at frame 0, gentle orbit, fast push on the POP
  let dist = lerp(6.3, 5.4, tween(f, 0, 14));
  dist -= 0.35 * (pop(f, A.cut, 14) - tween(f, A.cut + 20, 30));
  dist -= 0.6 * (tween(f, A.pressure, 40) - tween(f, A.pop, 4));
  dist -= popped
    ? 0.9 * tween(f, A.pop, 5) - 2.6 * tween(f, A.pop + 6, 70, easeOut)
    : 0;
  if (dud) dist = lerp(4.6, 5.4, tween(f, A.dud, 20));
  const angle =
    Math.sin(f * 0.018) * 0.45 + (f >= A.cut && f < A.pressure ? 0.12 : 0);
  const target = dud ? 0.32 : 0.3;

  // the explosion
  const tp = f - A.pop;
  const shards = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const u = (i / 12) * Math.PI * 2 + random(`s${i}`) * 0.4;
        const v = (random(`sv${i}`) - 0.5) * 1.6;
        return {
          dir: new THREE.Vector3(
            Math.cos(u),
            v,
            Math.sin(u) * 0.7 + 0.35,
          ).normalize(),
          spin: random(`ss${i}`) * 3,
        };
      }),
    [],
  );
  const fly = popped ? 3.2 * easeOut(Math.min(1, tp / 80)) : 0;
  const grow = Array.from({ length: 15 }, (_, i) =>
    popped ? pop(f, A.pop + 3 + i * 1.6, 10) : 0,
  );

  return (
    <>
      <Camera dist={dist} angle={angle} lift={0.25} target={target} />
      <Lights />
      {!popped ? (
        <group
          position={[sx, sy, 0]}
          rotation={[0.1, spin, Math.sin(f * 0.07) * 0.06]}
          scale={0.9 * swell}
        >
          {open < 0.01 ? (
            <mesh geometry={full} scale={[1, 1, 0.82]}>
              <Shell heat={heat} />
            </mesh>
          ) : (
            <>
              {[
                { g: halfR, side: 1 },
                { g: halfL, side: -1 },
              ].map(({ g, side }) => (
                <group
                  key={side}
                  position={[side * 0.62 * open, 0, 0]}
                  rotation={[0, side * 0.55 * open, 0]}
                >
                  <mesh geometry={g} scale={[1, 1, 0.82]}>
                    <Shell heat={heat} side={THREE.DoubleSide} />
                  </mesh>
                  <mesh geometry={g} scale={[0.86, 0.88, 0.7]}>
                    <meshStandardMaterial
                      color={STARCH}
                      roughness={0.85}
                      side={THREE.DoubleSide}
                      emissive="#FFF0D8"
                      emissiveIntensity={0.25}
                    />
                  </mesh>
                </group>
              ))}
            </>
          )}
          {/* tip cap */}
          <mesh position={[0, -0.95, 0]} scale={[0.15, 0.09, 0.13]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#FFE7B5" roughness={0.4} />
          </mesh>
          {/* the shiny water droplet */}
          {open > 0.01 && drop > 0.01 ? (
            <group
              scale={0.3 * drop * (1 + 0.04 * Math.sin(f * 0.3))}
              position={[0, 0.05, 0.1]}
            >
              <mesh scale={[1, 1.15, 1]}>
                <sphereGeometry args={[1, 28, 20]} />
                <meshPhysicalMaterial
                  color="#2F9BFF"
                  roughness={0.05}
                  clearcoat={1}
                  emissive="#1E6BFF"
                  emissiveIntensity={0.35}
                />
              </mesh>
              <mesh position={[-0.35, 0.45, 0.75]} scale={0.18}>
                <sphereGeometry args={[1, 10, 8]} />
                <meshBasicMaterial color="#FFFFFF" />
              </mesh>
            </group>
          ) : null}
          {/* steam particles bouncing inside */}
          {steamOn > 0 && open > 0.01
            ? Array.from({ length: 22 }, (_, i) => {
                const a = f * (0.09 + random(`pa${i}`) * 0.06) + i * 2.1;
                const b = f * (0.07 + random(`pb${i}`) * 0.05) + i;
                const r = 0.42 * steamOn;
                return (
                  <mesh
                    key={i}
                    position={[
                      Math.sin(a) * r * Math.cos(b * 0.7),
                      Math.cos(b) * r * 1.3 + 0.05,
                      Math.sin(b) * r * 0.6 + 0.12,
                    ]}
                    scale={0.06 + 0.03 * random(`ps${i}`)}
                  >
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshBasicMaterial
                      color="#FFFFFF"
                      transparent
                      opacity={0.92}
                    />
                  </mesh>
                );
              })
            : null}
        </group>
      ) : null}

      {/* flames under the kernel */}
      {flames > 0
        ? Array.from({ length: 7 }, (_, i) => {
            const x = (i - 3) * 0.2;
            const h =
              (0.5 + 0.25 * Math.sin(f * 0.6 + i * 1.7) + 0.35 * pressure) *
              flames *
              (i % 2 ? 0.8 : 1.1);
            return (
              <group
                key={i}
                position={[x, -1.25 - (1 - flames) * 0.4, 0.2 * Math.sin(i)]}
              >
                <mesh position={[0, h / 2, 0]} scale={[0.14, h, 0.14]}>
                  <coneGeometry args={[1, 1, 12]} />
                  <meshBasicMaterial color={i % 2 ? "#FFB000" : "#FF5A1F"} />
                </mesh>
                <mesh
                  position={[0, h * 0.3, 0.05]}
                  scale={[0.07, h * 0.6, 0.07]}
                >
                  <coneGeometry args={[1, 1, 10]} />
                  <meshBasicMaterial color="#FFF27A" />
                </mesh>
              </group>
            );
          })
        : null}

      {/* POP: shell shards fly out, starch blooms into popcorn */}
      {popped && !dud ? (
        <>
          {shards.map((s, i) => (
            <mesh
              key={i}
              position={[s.dir.x * fly, s.dir.y * fly, s.dir.z * fly]}
              rotation={[tp * 0.04 * s.spin, tp * 0.05, tp * 0.03 * s.spin]}
              scale={[0.32, 0.06, 0.24]}
            >
              <sphereGeometry args={[1, 12, 8]} />
              <Shell heat={0.3} />
            </mesh>
          ))}
          <group rotation={[0.2, tp * 0.012, 0]} scale={1.05}>
            <Fluffy grow={grow} seed="big" />
          </group>
        </>
      ) : null}

      {dud ? (
        <>
          <group
            position={[-1.15, 1.15, -1.2]}
            scale={0.55}
            rotation={[0, f * 0.01, 0]}
          >
            <Fluffy grow={Array(15).fill(1)} seed="l" />
          </group>
          <group
            position={[1.2, -0.9, -1.0]}
            scale={0.5}
            rotation={[0, -f * 0.01, 0]}
          >
            <Fluffy grow={Array(15).fill(1)} seed="r" />
          </group>
          <group scale={0.95 * pop(f, A.dud, 12)}>
            <Dud
              f={f}
              wink={tween(f, A.snuck, 4) * (1 - tween(f, A.snuck + 24, 5))}
              wisp={tween(f, A.crack - 20, 20)}
            />
          </group>
        </>
      ) : null}
    </>
  );
};
