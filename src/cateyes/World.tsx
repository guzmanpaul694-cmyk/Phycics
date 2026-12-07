import { useThree } from "@react-three/fiber";
import React from "react";
import * as THREE from "three";
import { easeInOut, lerp, pop, tween } from "../hielo/theme";
import { A } from "./timings";

const FUR = "#FF9F43";
const FUR_DARK = "#E9772A";
const CREAM = "#FFF1DC";
const PINK = "#FF8FAB";
const EYE = "#C6F432";

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.95} color="#FFF4E8" />
    <hemisphereLight args={["#D9CCFF", "#FFB37A", 0.6]} />
    <directionalLight position={[3, 4, 6]} intensity={2.4} color="#FFF1D8" />
    <directionalLight position={[-4, 3, -4]} intensity={2.2} color="#8FE8FF" />
    <directionalLight position={[0, -2, 5]} intensity={0.7} color="#FFD8B0" />
  </>
);

const Camera: React.FC<{
  pos: [number, number, number];
  target: [number, number, number];
}> = ({ pos, target }) => {
  const { camera } = useThree();
  camera.position.set(...pos);
  camera.lookAt(...target);
  return null;
};

/** Eye positions in cat-head coordinates. */
export const EYES: [number, number, number][] = [
  [-0.42, 0.1, 0.74],
  [0.42, 0.1, 0.74],
];

/** Cute stylized cat head. Blink/wink squash the eyes, `shine` makes them glow. */
const CatHead: React.FC<{
  f: number;
  blink: number;
  wink: number;
  shine: number;
}> = ({ f, blink, wink, shine }) => (
  <group>
    {/* head */}
    <mesh scale={[1.18, 0.98, 0.92]}>
      <sphereGeometry args={[1, 36, 28]} />
      <meshStandardMaterial
        color={FUR}
        roughness={0.75}
        emissive="#FF7A20"
        emissiveIntensity={0.08}
      />
    </mesh>
    {/* forehead stripes */}
    {[-0.22, 0, 0.22].map((x) => (
      <mesh
        key={x}
        position={[x, 0.72, 0.55]}
        rotation={[0.9, 0, x * -1.2]}
        scale={[0.07, 0.2, 0.04]}
      >
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={FUR_DARK} roughness={0.8} />
      </mesh>
    ))}
    {/* ears */}
    {[-1, 1].map((s) => (
      <group
        key={s}
        position={[s * 0.68, 0.78, 0]}
        rotation={[0, 0, -s * 0.38]}
      >
        <mesh scale={[0.4, 0.62, 0.3]} position={[0, 0.25, 0]}>
          <coneGeometry args={[1, 1, 4]} />
          <meshStandardMaterial color={FUR} roughness={0.75} flatShading />
        </mesh>
        <mesh scale={[0.24, 0.42, 0.12]} position={[0, 0.2, 0.14]}>
          <coneGeometry args={[1, 1, 4]} />
          <meshStandardMaterial color={PINK} roughness={0.6} flatShading />
        </mesh>
      </group>
    ))}
    {/* muzzle, nose, mouth */}
    <mesh position={[0, -0.34, 0.68]} scale={[0.48, 0.3, 0.3]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={CREAM} roughness={0.8} />
    </mesh>
    <mesh position={[0, -0.18, 0.96]} scale={[0.11, 0.07, 0.06]}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#FF5C8A" roughness={0.3} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh
        key={`m${s}`}
        position={[s * 0.08, -0.33, 0.95]}
        rotation={[0, 0, Math.PI]}
      >
        <torusGeometry args={[0.08, 0.018, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#5A2A1A" />
      </mesh>
    ))}
    {/* whiskers */}
    {[-1, 1].map((s) =>
      [-0.06, 0.04, 0.14].map((dy, i) => (
        <mesh
          key={`w${s}${i}`}
          position={[s * 0.62, -0.3 + dy, 0.78]}
          rotation={[0, 0, Math.PI / 2 + s * (0.12 - i * 0.12)]}
        >
          <cylinderGeometry args={[0.008, 0.008, 0.5, 4]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      )),
    )}
    {/* cheeks */}
    {[-1, 1].map((s) => (
      <mesh
        key={`c${s}`}
        position={[s * 0.6, -0.12, 0.72]}
        scale={[0.14, 0.08, 0.04]}
      >
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial
          color={PINK}
          roughness={0.7}
          transparent
          opacity={0.8}
        />
      </mesh>
    ))}
    {/* big shiny eyes */}
    {EYES.map(([x, y, z], i) => {
      const close = Math.max(blink, i === 1 ? wink : 0);
      return (
        <group
          key={i}
          position={[x, y, z]}
          scale={[1, Math.max(0.08, 1 - close), 1]}
        >
          <mesh scale={[0.3, 0.33, 0.2]}>
            <sphereGeometry args={[1, 28, 20]} />
            <meshStandardMaterial
              color={EYE}
              roughness={0.15}
              emissive="#A8E81C"
              emissiveIntensity={0.35 + 1.4 * shine}
            />
          </mesh>
          <mesh position={[0, 0, 0.17]} scale={[0.075, 0.24, 0.05]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#14201A" roughness={0.2} />
          </mesh>
          <mesh position={[-0.1, 0.12, 0.2]} scale={0.06}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.09, -0.11, 0.2]} scale={0.03}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {/* glow halo */}
          {shine > 0.02 ? (
            <mesh scale={[0.38 + 0.08 * shine, 0.4 + 0.08 * shine, 0.1]}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshBasicMaterial
                color="#E6FF6A"
                transparent
                opacity={0.22 * shine}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          ) : null}
        </group>
      );
    })}
    {/* tiny idle wobble of the whole head lives in the parent */}
    {f < 0 ? null : null}
  </group>
);

/** A glowing ray from a to b, drawn up to fraction t. */
const Ray: React.FC<{
  a: THREE.Vector3;
  b: THREE.Vector3;
  t: number;
  color?: string;
  w?: number;
}> = ({ a, b, t, color = "#FFE95C", w = 0.05 }) => {
  if (t <= 0.001) return null;
  const end = a.clone().lerp(b, t);
  const mid = a.clone().add(end).multiplyScalar(0.5);
  const len = a.distanceTo(end);
  const dir = end.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir,
  );
  return (
    <group position={mid} quaternion={q}>
      <mesh>
        <cylinderGeometry args={[w * 2.4, w * 2.4, len, 10]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <cylinderGeometry args={[w, w, len, 8]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      <mesh position={[0, len / 2, 0]} scale={w * 2.6}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
    </group>
  );
};

/** Cutaway eyeball seen from the side: light enters on the left, mirror at the back (right). */
const Eyeball: React.FC<{
  f: number;
  retina: number;
  mirror: number;
  rayIn: number;
  rayOut: number;
}> = ({ f, retina, mirror, rayIn, rayOut }) => {
  const arc = (Math.PI * 2) / 3;
  return (
    <group>
      {/* inside of the eye (cut face) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.06]}>
        <cylinderGeometry args={[1.08, 1.08, 0.08, 48]} />
        <meshStandardMaterial
          color="#FFE3EC"
          roughness={0.9}
          emissive="#FFD0E0"
          emissiveIntensity={0.25}
        />
      </mesh>
      {/* sclera ring (white wall) */}
      <mesh>
        <torusGeometry args={[1.24, 0.1, 12, 64]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </mesh>
      {/* cornea bulge on the left */}
      <mesh
        position={[-1.0, 0, 0]}
        rotation={[0, 0, Math.PI / 2 + Math.PI / 3]}
      >
        <torusGeometry args={[0.55, 0.06, 8, 32, arc]} />
        <meshPhysicalMaterial
          color="#BDEBFF"
          roughness={0.05}
          clearcoat={1}
          transparent
          opacity={0.85}
        />
      </mesh>
      {/* iris + lens */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-0.86, s * 0.42, 0]} scale={[0.07, 0.2, 0.12]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial
            color={EYE}
            roughness={0.3}
            emissive="#A8E81C"
            emissiveIntensity={0.3}
          />
        </mesh>
      ))}
      <mesh position={[-0.68, 0, 0.05]} scale={[0.18, 0.4, 0.3]}>
        <sphereGeometry args={[1, 24, 18]} />
        <meshPhysicalMaterial
          color="#9ED8FF"
          roughness={0.05}
          clearcoat={1}
          transparent
          opacity={0.8}
          emissive="#5AB8FF"
          emissiveIntensity={0.3}
        />
      </mesh>
      {/* retina (lights up when the ray passes) */}
      <mesh rotation={[0, 0, -arc / 2]}>
        <torusGeometry args={[0.96, 0.055, 10, 48, arc]} />
        <meshStandardMaterial
          color="#FF5C8A"
          roughness={0.5}
          emissive="#FF2D6F"
          emissiveIntensity={0.2 + 2.2 * retina}
        />
      </mesh>
      {/* the mirror layer (tapetum) */}
      <mesh rotation={[0, 0, -arc / 2]}>
        <torusGeometry args={[1.07, 0.075, 10, 48, arc]} />
        <meshStandardMaterial
          color="#3FD8FF"
          metalness={0.25}
          roughness={0.15}
          emissive="#18B8FF"
          emissiveIntensity={0.9 + 1.6 * mirror}
        />
      </mesh>
      {/* sparkles on the mirror */}
      {Array.from({ length: 6 }, (_, i) => {
        const a = -arc / 2 + (arc * (i + 0.5)) / 6;
        const tw = 0.5 + 0.5 * Math.sin(f * 0.35 + i * 1.9);
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.07, Math.sin(a) * 1.07, 0.1]}
            rotation={[0, 0, f * 0.05 + i]}
            scale={(0.05 + 0.05 * tw) * (0.6 + mirror)}
          >
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        );
      })}
      {/* the light ray: in through the lens to the mirror, then back out */}
      <Ray
        a={new THREE.Vector3(-4.2, 0.12, 0.15)}
        b={new THREE.Vector3(1.0, 0.12, 0.15)}
        t={rayIn}
      />
      <Ray
        a={new THREE.Vector3(1.0, 0.12, 0.15)}
        b={new THREE.Vector3(-4.2, 0.4, 0.15)}
        t={rayOut}
        color="#7FF3FF"
      />
    </group>
  );
};

/** A phone with its flash, in cat-head coordinates. */
const Phone: React.FC<{ flash: number }> = ({ flash }) => (
  <group position={[-1.05, -1.55, 2.0]} rotation={[0.35, 0.5, 0.1]}>
    <mesh>
      <boxGeometry args={[0.55, 1.0, 0.07]} />
      <meshStandardMaterial color="#3A3F5C" roughness={0.3} />
    </mesh>
    <mesh position={[0, 0, -0.04]}>
      <boxGeometry args={[0.49, 0.92, 0.01]} />
      <meshStandardMaterial
        color="#5CE1FF"
        emissive="#5CE1FF"
        emissiveIntensity={0.8}
      />
    </mesh>
    <mesh position={[0.15, 0.38, 0.045]} scale={0.05}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshBasicMaterial color="#FFFFFF" />
    </mesh>
    {flash > 0.01 ? (
      <mesh position={[0.15, 0.38, 0.06]} scale={0.25 + 0.9 * flash}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.85 * flash}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    ) : null}
  </group>
);

const PHONE_FLASH = new THREE.Vector3(-1.05 + 0.1, -1.55 + 0.38, 2.05);

/** The whole 3D story, driven by the absolute frame. */
export const World: React.FC<{ f: number }> = ({ f }) => {
  const inEye = f >= A.behind + 14 && f < A.night;
  const showCat = !inEye && f < A.night ? true : f >= A.spooky;

  // blinks + eye flashes
  const blinkAt = (at: number, len = 14) => {
    const t = (f - at) / len;
    return t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI);
  };
  const blink = Math.max(blinkAt(4, 18), blinkAt(70), blinkAt(A.spooky + 40));
  const flashPulse = (at: number, len = 16) => {
    const t = (f - at) / len;
    return t < 0 || t > 1 ? 0 : Math.sin(t * Math.PI);
  };
  let shine =
    0.35 +
    0.25 * Math.sin(f * 0.15) +
    flashPulse(20) +
    flashPulse(A.mirrors, 20);
  // spooky glow + flash bounce
  const glowSpooky =
    f >= A.spooky + 30 && f < A.magic ? 0.6 + 0.3 * Math.sin(f * 0.3) : 0;
  const flash = flashPulse(A.flash, 10);
  const rayGo = tween(f, A.flash + 2, 10);
  const rayBack = tween(f, A.flash + 13, 10);
  const photoGlow = tween(f, A.flash + 12, 6);
  shine = Math.max(shine, glowSpooky, photoGlow * 1.3);
  const wink =
    f >= A.wink ? Math.sin(Math.min(1, (f - A.wink) / 20) * Math.PI) : 0;

  // camera
  const orbit = Math.sin(f * 0.02) * 0.32;
  let dist = lerp(5.3, 4.5, tween(f, 0, 12, easeInOut));
  dist -= 0.4 * (pop(f, A.mirrors, 12) - tween(f, A.mirrors + 20, 20));
  let target: [number, number, number] = [0, 0.28, 0];
  if (f >= A.behind && !inEye && f < A.night) {
    // zoom into the right eye
    const z = tween(f, A.behind, 14, (t) => t * t);
    dist = lerp(dist, 1.1, z);
    target = [lerp(0, 0.42 * 0.72, z), lerp(0.28, 0.07, z), lerp(0, 0.53, z)];
  }
  if (f >= A.spooky) {
    dist =
      lerp(5.8, 5.0, tween(f, A.spooky, 20)) -
      0.6 * tween(f, A.photos, 30) +
      0.4 * pop(f, A.flash, 8) -
      0.4 * tween(f, A.flash + 8, 10);
    if (f >= A.magic) dist = lerp(5.6, 4.9, tween(f, A.magic, 40));
  }
  let pos: [number, number, number] = [
    target[0] + Math.sin(orbit) * dist,
    target[1] + 0.2,
    target[2] + Math.cos(orbit) * dist,
  ];

  // eyeball shot
  const eyeIn = pop(f, A.behind + 14, 12);
  const rayIn = tween(f, A.light + 6, A.hits - A.light);
  const rayOut = tween(f, A.bounces, 22);
  const passIn = (rayIn > 0.86 ? 1 : 0) * (1 - tween(f, A.hits + 8, 14));
  const passOut = (rayOut > 0.02 ? 1 : 0) * (1 - tween(f, A.bounces + 12, 16));
  const retina = Math.max(
    passIn,
    passOut,
    f >= A.chance ? 0.6 + 0.4 * Math.sin(f * 0.4) : 0,
  );
  const mirror = Math.max(
    flashPulse(A.shiny, 20),
    flashPulse(A.builtIn, 20),
    flashPulse(A.hits, 18),
  );
  if (inEye) {
    const eo = Math.sin(f * 0.025) * 0.35;
    const ed =
      lerp(4.4, 5.2, tween(f, A.light, 20)) - 0.7 * tween(f, A.chance, 30);
    target = [0, 0.45, 0];
    pos = [Math.sin(eo) * ed * 1.3, 0.9, Math.cos(eo) * ed * 1.3];
  }

  const eyeWorld = EYES.map(([x, y, z]) => new THREE.Vector3(x, y, z + 0.15));

  return (
    <>
      <Camera pos={pos} target={target} />
      <Lights />
      {showCat ? (
        <group
          scale={0.72}
          rotation={[
            Math.sin(f * 0.04) * 0.05,
            Math.sin(f * 0.03) * 0.12,
            Math.sin(f * 0.05) * 0.04,
          ]}
        >
          <CatHead f={f} blink={blink} wink={wink} shine={shine} />
          {f >= A.photos && f < A.magic ? (
            <>
              <group scale={pop(f, A.photos, 10)}>
                <Phone flash={flash} />
              </group>
              {eyeWorld.map((e, i) => (
                <React.Fragment key={i}>
                  <Ray
                    a={PHONE_FLASH}
                    b={e}
                    t={rayGo * (1 - tween(f, A.flash + 26, 8))}
                  />
                  <Ray
                    a={e}
                    b={PHONE_FLASH}
                    t={rayBack * (1 - tween(f, A.flash + 30, 8))}
                    color="#E6FF6A"
                  />
                </React.Fragment>
              ))}
            </>
          ) : null}
        </group>
      ) : null}
      {inEye ? (
        <group scale={eyeIn * 0.85} rotation={[0.15, -0.25, -Math.PI / 2]}>
          <Eyeball
            f={f}
            retina={retina}
            mirror={mirror}
            rayIn={rayIn}
            rayOut={rayOut}
          />
        </group>
      ) : null}
    </>
  );
};
