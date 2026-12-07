import { useThree } from "@react-three/fiber";
import React from "react";
import { random } from "remotion";
import * as THREE from "three";
import { easeInOut, lerp, pop, tween } from "../hielo/theme";
import { A } from "./timings";

const SKIN = "#FFC9A0";
const LINE = "#3B2A20";

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.95} color="#FFF6E6" />
    <hemisphereLight args={["#FFF7DA", "#FFB070", 0.6]} />
    <directionalLight position={[3, 4, 6]} intensity={2.3} color="#FFF1D8" />
    <directionalLight position={[-4, 3, -3]} intensity={1.8} color="#FFE6A8" />
    <directionalLight position={[0, -2, 5]} intensity={0.6} color="#FFD8B0" />
  </>
);

const Camera: React.FC<{ pos: THREE.Vector3; target: THREE.Vector3 }> = ({
  pos,
  target,
}) => {
  const { camera } = useThree();
  camera.position.copy(pos);
  camera.lookAt(target);
  return null;
};

/* ---------------- chalkboard + hand ---------------- */

export const BOARD = { x: 0, y: 0.25, z: -2.5, w: 2.2, h: 2.9 };

/** Where the nails are on the board (local x of each finger), and how far they have scraped. */
const FINGERS = [-0.36, -0.12, 0.12, 0.34];

const Chalkboard: React.FC<{ scrape: number }> = ({ scrape }) => {
  const top = BOARD.h / 2 - 0.45;
  const len = 1.5 * scrape;
  return (
    <group position={[BOARD.x, BOARD.y, BOARD.z]}>
      <mesh position={[0, 0, -0.06]}>
        <boxGeometry args={[BOARD.w + 0.28, BOARD.h + 0.28, 0.1]} />
        <meshStandardMaterial color="#B5652B" roughness={0.6} />
      </mesh>
      <mesh>
        <boxGeometry args={[BOARD.w, BOARD.h, 0.06]} />
        <meshStandardMaterial
          color="#2FA36B"
          roughness={0.9}
          emissive="#1F8A55"
          emissiveIntensity={0.25}
        />
      </mesh>
      {/* faint old chalk doodles */}
      {[
        [-0.55, 1.05, 0.5, 0.0],
        [0.5, -0.9, 0.6, 0.3],
        [-0.4, -1.1, 0.4, -0.2],
      ].map(([x, y, w, r], i) => (
        <mesh key={i} position={[x, y, 0.035]} rotation={[0, 0, r]}>
          <boxGeometry args={[w, 0.03, 0.005]} />
          <meshBasicMaterial color="#DFF5E8" transparent opacity={0.45} />
        </mesh>
      ))}
      {/* the white scratch marks left by the nails */}
      {FINGERS.map((x, i) =>
        len > 0.01 ? (
          <mesh
            key={i}
            position={[x + 0.05, top - len / 2 - 0.05, 0.036]}
            rotation={[0, 0, 0.04 * (i - 1.5)]}
          >
            <boxGeometry args={[0.04, len, 0.005]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
        ) : null,
      )}
      {/* chalk tray + chalk */}
      <mesh position={[0, -BOARD.h / 2 - 0.12, 0.1]}>
        <boxGeometry args={[BOARD.w + 0.1, 0.07, 0.22]} />
        <meshStandardMaterial color="#9A5222" roughness={0.6} />
      </mesh>
      {[-0.6, -0.4, 0.5].map((x, i) => (
        <mesh
          key={x}
          position={[x, -BOARD.h / 2 - 0.05, 0.12]}
          rotation={[0, 0, Math.PI / 2 + i * 0.1]}
        >
          <cylinderGeometry args={[0.03, 0.03, 0.22, 8]} />
          <meshStandardMaterial color={i === 2 ? "#FFE36B" : "#FFFFFF"} />
        </mesh>
      ))}
      <Hand y={top - len} />
    </group>
  );
};

/** A cartoon hand with claw-like fingers, nails touching the board at local y. */
const Hand: React.FC<{ y: number }> = ({ y }) => (
  <group position={[0.05, y, 0.12]} rotation={[0.15, 0, 0.1]} scale={0.62}>
    {/* sleeve from the top right */}
    <mesh position={[0.6, 1.25, 0.1]} rotation={[0.2, 0, -0.45]}>
      <cylinderGeometry args={[0.26, 0.29, 0.9, 16]} />
      <meshStandardMaterial color="#3D8BFF" roughness={0.6} />
    </mesh>
    {/* back of the hand, above the fingers */}
    <mesh position={[0.05, 0.62, 0.05]} scale={[0.5, 0.3, 0.16]}>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={SKIN} roughness={0.6} />
    </mesh>
    {FINGERS.map((x, i) => (
      <group key={i} position={[x, 0, 0]}>
        {/* long finger from the knuckle down to the board */}
        <mesh position={[0, 0.3, 0.1]}>
          <capsuleGeometry args={[0.085, 0.42, 4, 10]} />
          <meshStandardMaterial color={SKIN} roughness={0.6} />
        </mesh>
        {/* knuckle crease */}
        <mesh position={[0, 0.42, 0.19]} scale={[0.05, 0.012, 0.01]}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#D9906A" />
        </mesh>
        {/* fingernail on the fingertip, facing us */}
        <mesh position={[0, 0.1, 0.18]} scale={[0.07, 0.1, 0.03]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial
            color="#FFF2F5"
            roughness={0.1}
            emissive="#FFD6E0"
            emissiveIntensity={0.3}
          />
        </mesh>
        <mesh position={[0, 0.03, 0.19]} scale={[0.065, 0.02, 0.02]}>
          <sphereGeometry args={[1, 10, 6]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
      </group>
    ))}
    {/* thumb */}
    <mesh position={[-0.52, 0.55, 0.12]} rotation={[0.2, 0, 0.9]}>
      <capsuleGeometry args={[0.09, 0.26, 4, 10]} />
      <meshStandardMaterial color={SKIN} roughness={0.6} />
    </mesh>
  </group>
);

/* ---------------- the cartoon person ---------------- */

type Face = "wince" | "laugh";

const Person: React.FC<{
  face: Face;
  covering: number;
  shiver: number;
  f: number;
}> = ({ face, covering, shiver, f }) => {
  const jx = Math.sin(f * 2.9) * 0.03 * shiver;
  const handY = lerp(-0.75, 0.02, covering);
  const handX = lerp(0.62, 0.56, covering);
  return (
    <group position={[jx, 0, 0]}>
      {/* body */}
      <mesh position={[0, -1.05, 0]}>
        <capsuleGeometry args={[0.42, 0.6, 6, 16]} />
        <meshStandardMaterial color="#FF6B4A" roughness={0.6} />
      </mesh>
      {/* arms to the ears */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh
            position={[s * 0.52, lerp(-0.85, -0.42, covering), 0.05]}
            rotation={[0, 0, s * lerp(0.15, -0.5, covering)]}
          >
            <capsuleGeometry args={[0.11, 0.5, 4, 10]} />
            <meshStandardMaterial color="#FF6B4A" roughness={0.6} />
          </mesh>
          <mesh position={[s * handX, handY, 0.1]} scale={[0.17, 0.2, 0.14]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={SKIN} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* head */}
      <mesh position={[0, 0.05, 0]} scale={[0.55, 0.52, 0.5]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color={SKIN} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.3, -0.04]} scale={[0.58, 0.36, 0.52]}>
        <sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6B3E26" roughness={0.7} />
      </mesh>
      {/* cheeks */}
      {[-1, 1].map((s) => (
        <mesh
          key={`c${s}`}
          position={[s * 0.3, -0.08, 0.42]}
          scale={[0.09, 0.05, 0.02]}
        >
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#FF8FA8" />
        </mesh>
      ))}
      {/* eyes */}
      {[-1, 1].map((s) =>
        face === "wince" ? (
          <group key={`e${s}`} position={[s * 0.18, 0.1, 0.47]}>
            {[1, -1].map((k) => (
              <mesh
                key={k}
                position={[0, k * 0.03, 0]}
                rotation={[0, 0, s * k * 0.45]}
              >
                <boxGeometry args={[0.14, 0.03, 0.02]} />
                <meshBasicMaterial color={LINE} />
              </mesh>
            ))}
          </group>
        ) : (
          <mesh key={`e${s}`} position={[s * 0.18, 0.08, 0.47]}>
            <torusGeometry args={[0.07, 0.016, 6, 12, Math.PI]} />
            <meshBasicMaterial color={LINE} />
          </mesh>
        ),
      )}
      {/* mouth */}
      {face === "wince" ? (
        <group position={[0, -0.17, 0.46]}>
          <mesh>
            <boxGeometry args={[0.3, 0.1, 0.02]} />
            <meshBasicMaterial color={LINE} />
          </mesh>
          <mesh position={[0, 0, 0.012]}>
            <boxGeometry args={[0.27, 0.07, 0.02]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          {[-0.07, 0, 0.07].map((x) => (
            <mesh key={x} position={[x, 0, 0.024]}>
              <boxGeometry args={[0.012, 0.07, 0.005]} />
              <meshBasicMaterial color={LINE} />
            </mesh>
          ))}
        </group>
      ) : (
        <mesh
          position={[0, -0.14, 0.45]}
          rotation={[0, 0, Math.PI]}
          scale={[1, 1, 0.3]}
        >
          <circleGeometry args={[0.13, 20, 0, Math.PI]} />
          <meshBasicMaterial color="#7A1F2E" />
        </mesh>
      )}
    </group>
  );
};

/* ---------------- cutaway ear canal ---------------- */

const EAR = new THREE.Vector3(30, 0, 0);

const EarCutaway: React.FC<{ f: number; waves: number; amp: number }> = ({
  f,
  waves,
  amp,
}) => (
  <group position={EAR}>
    {/* head tissue behind the cut */}
    <mesh position={[0, -0.2, -0.45]}>
      <boxGeometry args={[2.0, 3.6, 0.3]} />
      <meshStandardMaterial color="#FFB79A" roughness={0.8} />
    </mesh>
    {/* outer ear (pinna) on top */}
    <mesh position={[0, 1.55, 0]} rotation={[0, 0, -Math.PI * 0.25]}>
      <torusGeometry args={[0.6, 0.17, 12, 32, Math.PI * 1.5]} />
      <meshStandardMaterial color={SKIN} roughness={0.55} />
    </mesh>
    {/* the canal: a half-pipe running down */}
    <mesh position={[0, 0, 0]}>
      <cylinderGeometry
        args={[0.34, 0.3, 2.6, 24, 1, true, Math.PI / 2, Math.PI]}
      />
      <meshStandardMaterial
        color="#FF8A9E"
        roughness={0.6}
        side={THREE.DoubleSide}
        emissive="#FF5C7A"
        emissiveIntensity={0.15 + 0.4 * amp}
      />
    </mesh>
    {/* eardrum + cochlea */}
    <mesh
      position={[0, -1.33, 0]}
      scale={[1, 1 + 0.4 * amp * Math.abs(Math.sin(f * 0.8)), 1]}
    >
      <cylinderGeometry args={[0.36, 0.36, 0.04, 24]} />
      <meshStandardMaterial
        color="#FFE6F0"
        roughness={0.3}
        emissive="#FFD0E0"
        emissiveIntensity={0.3}
      />
    </mesh>
    <mesh position={[0.15, -1.75, 0]} rotation={[0, 0, f * 0.02]}>
      <torusGeometry args={[0.22, 0.08, 8, 24, Math.PI * 1.7]} />
      <meshStandardMaterial color="#FFB347" roughness={0.5} />
    </mesh>
    {/* sound waves travelling down, growing bigger and brighter */}
    {Array.from({ length: 6 }, (_, i) => {
      const k = ((f * 0.03 + i / 6) % 1) * waves;
      if (waves < 0.01) return null;
      const y = lerp(2.4, -1.25, k);
      const r = lerp(0.18, 0.3, k) * (1 + amp * 0.25 * k);
      return (
        <mesh key={i} position={[0, y, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, lerp(0.02, 0.06, k) * (1 + amp), 8, 24]} />
          <meshBasicMaterial
            color={k > 0.6 ? "#FF2D2D" : "#FFB000"}
            transparent
            opacity={0.5 + 0.5 * k}
          />
        </mesh>
      );
    })}
  </group>
);

/* ---------------- cute brain with the amygdala ---------------- */

const BRAIN = new THREE.Vector3(60, 0, 0);
const GYRI = Array.from({ length: 34 }, (_, i) => {
  const u = random(`gu${i}`) * Math.PI * 2;
  const v = Math.acos(2 * random(`gv${i}`) - 1) * 0.8;
  return [
    Math.sin(v) * Math.cos(u) * 1.15,
    Math.cos(v) * 0.85 + 0.05,
    Math.sin(v) * Math.sin(u) * 0.95 - 0.05,
  ] as const;
});

const Brain: React.FC<{ f: number; alarm: number; wink: number }> = ({
  f,
  alarm,
  wink,
}) => {
  const flash = alarm > 0 ? 0.5 + 0.5 * Math.sin(f * 0.7) : 0;
  return (
    <group position={BRAIN}>
      {/* see-through brain so the amygdala is visible deep inside */}
      <mesh scale={[1.2, 0.95, 1.0]}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial
          color="#FF9EC4"
          roughness={0.5}
          transparent
          opacity={0.32}
          emissive="#FF7AB0"
          emissiveIntensity={0.15}
          depthWrite={false}
        />
      </mesh>
      {GYRI.map((p, i) => (
        <mesh key={i} position={[p[0], p[1], p[2]]} scale={0.24}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial
            color="#FFB3D1"
            roughness={0.6}
            transparent
            opacity={0.28}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* the amygdala: an almond deep inside */}
      <mesh
        position={[0.25, -0.2, 0.4]}
        rotation={[0, 0, 0.6]}
        scale={[0.26, 0.16, 0.16]}
      >
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial
          color="#FF2D2D"
          emissive="#FF0000"
          emissiveIntensity={0.4 + 2.2 * flash}
        />
      </mesh>
      {alarm > 0 ? (
        <mesh position={[0.25, -0.2, 0.4]} scale={0.45 + 0.3 * flash}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial
            color="#FF3B3B"
            transparent
            opacity={0.3 * flash}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ) : null}
      {/* cute face on the front */}
      {[-1, 1].map((s) => (
        <group
          key={s}
          position={[s * 0.34, 0.08, 0.93]}
          scale={[1, s === 1 ? 1 - 0.9 * wink : 1, 1]}
        >
          <mesh scale={[0.13, 0.15, 0.06]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, -0.02, 0.05]} scale={[0.07, 0.09, 0.03]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#2A1A2A" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.22, 0.95]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.12, 0.025, 6, 14, Math.PI]} />
        <meshBasicMaterial color="#7A1F45" />
      </mesh>
      {/* alarm beacon on top */}
      <group position={[0, 1.05, 0]} scale={pop(f, A.alarm, 10)}>
        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[0.2, 0.24, 0.1, 16]} />
          <meshStandardMaterial color="#555B6E" />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry
            args={[0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]}
          />
          <meshStandardMaterial
            color="#FF3030"
            emissive="#FF0000"
            emissiveIntensity={0.5 + 1.8 * flash}
            transparent
            opacity={0.9}
          />
        </mesh>
        <mesh position={[0, 0.12, 0]} rotation={[0, f * 0.35, 0]}>
          <coneGeometry args={[0.7, 0.05, 3]} />
          <meshBasicMaterial
            color="#FF6060"
            transparent
            opacity={0.35 * alarm}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
};

/* ---------------- the whole story ---------------- */

export const World: React.FC<{ f: number }> = ({ f }) => {
  const scrape = Math.min(1, f / 48) * 0.9 + 0.1;
  const classroom = f < A.ear || f >= A.shiver;
  const inEar = f >= A.ear + 10 && f < A.brain;
  const inBrain = f >= A.brain && f < A.shiver;

  const pos = new THREE.Vector3();
  const target = new THREE.Vector3();
  const orbit = Math.sin(f * 0.02) * 0.25;
  if (classroom) {
    if (f < A.why) {
      // board close-up, quick push-in at frame 0
      const d =
        lerp(6.9, 6.0, tween(f, 0, 12, easeInOut)) - 0.3 * tween(f, A.ugh, 40);
      target.set(0, BOARD.y + 0.1, BOARD.z);
      pos.set(
        Math.sin(orbit * 0.6) * d,
        BOARD.y + 0.3,
        BOARD.z + Math.cos(orbit * 0.6) * d,
      );
    } else {
      // pull back to see the person in front of the board
      const back = tween(f, A.why, 18, easeInOut);
      const d =
        lerp(6.0, 5.2, back) -
        0.4 * tween(f, A.painful, 20) +
        (f >= A.packed ? 0.4 * tween(f, A.packed, 20) : 0);
      const z0 = f >= A.shiver ? 0.8 : lerp(BOARD.z, 0.8, back);
      const dd = f >= A.shiver ? lerp(4.6, 4.2, tween(f, A.shiver, 60)) : d;
      target.set(0, -0.25, z0);
      pos.set(Math.sin(orbit) * dd, 0.1, z0 + Math.cos(orbit) * dd);
      if (f >= A.ear - 8 && f < A.ear + 10) {
        // fly toward the right ear
        const k = tween(f, A.ear - 8, 18, (t) => t * t);
        target.lerp(new THREE.Vector3(0.55, 0.05, 0.8), k);
        pos.lerp(new THREE.Vector3(1.6, 0.1, 1.3), k);
      }
    }
  } else if (inEar || f < A.brain) {
    const d =
      lerp(10, 9.0, tween(f, A.ear + 10, 20)) - 0.7 * tween(f, A.amplifier, 20);
    target.copy(EAR).add(new THREE.Vector3(0, -0.1, 0));
    pos
      .copy(target)
      .add(
        new THREE.Vector3(
          Math.sin(orbit + 0.35) * d,
          0.3,
          Math.cos(orbit + 0.35) * d,
        ),
      );
  } else {
    const d =
      lerp(12.5, 11.2, tween(f, A.brain, 20)) - 0.9 * tween(f, A.amygdala, 14);
    target.copy(BRAIN).add(new THREE.Vector3(0, 0.45, 0));
    pos
      .copy(target)
      .add(
        new THREE.Vector3(
          Math.sin(orbit * 1.4) * d,
          0.5,
          Math.cos(orbit * 1.4) * d,
        ),
      );
  }

  const personIn = f >= A.why ? pop(f, A.why + 4, 11) : 0;
  const laughing = f >= A.panic;
  const covering = f < A.ear ? 1 : laughing ? 1 - tween(f, A.panic, 8) : 1;
  const shiver = f < A.ear ? 1 : laughing ? 0 : 1;

  return (
    <>
      <Camera pos={pos} target={target} />
      <Lights />
      {classroom ? (
        <>
          <Chalkboard scrape={scrape} />
          {personIn > 0.01 ? (
            <group position={[0, -0.25, 0.8]} scale={personIn}>
              <Person
                face={laughing ? "laugh" : "wince"}
                covering={covering}
                shiver={shiver}
                f={f}
              />
            </group>
          ) : null}
        </>
      ) : null}
      {inEar || (!classroom && f < A.brain) ? (
        <EarCutaway
          f={f}
          waves={tween(f, A.canal - 10, 14)}
          amp={tween(f, A.amplifier, 30)}
        />
      ) : null}
      {inBrain ? <Brain f={f} alarm={f >= A.alarm ? 1 : 0} wink={0} /> : null}
    </>
  );
};
