import React, { useMemo } from "react";
import * as THREE from "three";
import { GreatWall, WallMats, buildWall } from "./Wall3D";

/*
 * Clue 2: a hand at arm's length pinches ONE human hair (thin, slightly curved,
 * with a highlight); next to it floats a tiny sliver of the wall.
 */

const skin = () =>
  new THREE.MeshPhysicalMaterial({ color: "#E9B08F", roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color("#FFC2A8"), clearcoat: 0.12 });
const sleeveMat = () => new THREE.MeshStandardMaterial({ color: "#3E63C9", roughness: 0.9 });

const cap = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 16);

/** One finger: 3 phalanges bending by `bend` (radians per joint). */
const Finger: React.FC<{ len: number; r: number; bend: number[]; mat: THREE.Material; pos: [number, number, number]; rot?: [number, number, number] }> = ({
  len,
  r,
  bend,
  mat,
  pos,
  rot = [0, 0, 0],
}) => {
  const seg = [len * 0.45, len * 0.32, len * 0.26];
  const build = (i: number): React.ReactNode =>
    i >= 3 ? null : (
      <group rotation={[bend[i], 0, 0]}>
        <mesh geometry={cap(r * (1 - i * 0.08), seg[i])} material={mat} position={[0, seg[i] / 2, 0]} />
        <group position={[0, seg[i], 0]}>{build(i + 1)}</group>
      </group>
    );
  return (
    <group position={pos} rotation={rot}>
      {build(0)}
    </group>
  );
};

/** A right hand pinching between thumb and index; the pinch point is at the origin of the returned group's `pinch` child. */
export const PINCH: [number, number, number] = [0.02, 1.12, 0.33];
const Hand: React.FC<{ mat: THREE.Material; sleeve: THREE.Material }> = ({ mat, sleeve }) => (
  <group>
    {/* palm */}
    <mesh material={mat} scale={[0.46, 0.55, 0.2]} position={[0, 0.3, 0]}>
      <sphereGeometry args={[1, 32, 24]} />
    </mesh>
    {/* index reaching forward to the pinch */}
    <Finger len={0.72} r={0.07} bend={[0.75, 0.55, 0.35]} mat={mat} pos={[0.24, 0.78, 0.04]} rot={[0, 0, -0.08]} />
    {/* middle, ring, little: curled */}
    <Finger len={0.74} r={0.072} bend={[1.25, 1.2, 0.9]} mat={mat} pos={[0.07, 0.82, 0.02]} />
    <Finger len={0.68} r={0.068} bend={[1.3, 1.2, 0.9]} mat={mat} pos={[-0.1, 0.78, 0.0]} rot={[0, 0, 0.06]} />
    <Finger len={0.56} r={0.06} bend={[1.35, 1.2, 0.9]} mat={mat} pos={[-0.26, 0.68, 0.0]} rot={[0, 0, 0.14]} />
    {/* thumb from the side, up to meet the index tip */}
    <Finger len={0.62} r={0.085} bend={[-0.2, -0.35, -0.25]} mat={mat} pos={[0.36, 0.12, 0.12]} rot={[0.9, 0.2, -0.75]} />
    {/* wrist + sleeve */}
    <mesh material={mat} position={[0, -0.25, 0]}>
      <cylinderGeometry args={[0.26, 0.3, 0.5, 24]} />
    </mesh>
    <mesh material={sleeve} position={[0, -1.6, 0]}>
      <cylinderGeometry args={[0.36, 0.42, 2.3, 28]} />
    </mesh>
    <mesh material={sleeve} position={[0, -0.47, 0]}>
      <torusGeometry args={[0.34, 0.07, 12, 32]} />
    </mesh>
  </group>
);

/** A single hair: thin tube, gentle S curve, dark brown with a highlight. */
export const Hair: React.FC<{ len?: number; radius?: number }> = ({ len = 2.4, radius = 0.0075 }) => {
  const { geo, mat } = useMemo(() => {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const k = i / 8;
      return new THREE.Vector3(0.09 * Math.sin(k * 3.6) + 0.05 * k, -k * len, 0.05 * Math.sin(k * 2.2));
    });
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, radius, 8, false);
    const mat = new THREE.MeshPhysicalMaterial({ color: "#3B2416", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 1, sheenColor: new THREE.Color("#C99A6A") });
    return { geo, mat };
  }, [len, radius]);
  return <mesh geometry={geo} material={mat} />;
};

let MINI: ReturnType<typeof buildWall> | null = null;
const miniWall = () => (MINI ??= buildWall(560, 640, 999));

/** Room: floor, walls, bright window, a lamp. Hand + hair + tiny wall sliver. */
export const RoomSet: React.FC<{ t: number; mats: WallMats; handBob: number }> = ({ t, mats, handBob }) => {
  const m = useMemo(() => ({ skin: skin(), sleeve: sleeveMat() }), []);
  const room = useMemo(() => {
    let sd = 321;
    const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    g.fillStyle = "#B98A5E";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = `rgba(80,45,20,${0.15 + 0.1 * Math.sin(y)})`;
      g.fillRect(0, y, 256, 2);
      for (let x = (y / 32) % 2 ? 0 : 60; x < 256; x += 120) g.fillRect(x, y, 2, 32);
    }
    for (let k = 0; k < 400; k++) {
      g.fillStyle = `rgba(90,50,25,${rnd() * 0.08})`;
      g.fillRect(rnd() * 256, rnd() * 256, 30, 1);
    }
    const floor = new THREE.CanvasTexture(c);
    floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
    floor.repeat.set(6, 6);
    return {
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6 }),
      wall: new THREE.MeshStandardMaterial({ color: "#C9AE8C", roughness: 0.95 }),
      sky: new THREE.MeshBasicMaterial({ color: "#CFE6FF" }),
      frame: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.5 }),
      lamp: new THREE.MeshBasicMaterial({ color: "#FFE6B0" }),
    };
  }, []);
  const mini = miniWall();
  const c = mini.towerPos[0] ?? new THREE.Vector3();
  return (
    <group>
      {/* room */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, -3]} material={room.floor}>
        <planeGeometry args={[30, 30]} />
      </mesh>
      <mesh position={[0, 3, -12]} material={room.wall}>
        <planeGeometry args={[30, 12]} />
      </mesh>
      <mesh position={[-9, 3, -3]} rotation={[0, Math.PI / 2, 0]} material={room.wall}>
        <planeGeometry args={[30, 12]} />
      </mesh>
      {/* window with a bright sky */}
      <mesh position={[3.5, 2.6, -11.95]} material={room.sky}>
        <planeGeometry args={[5, 3.6]} />
      </mesh>
      {[[3.5, 4.45, 5.3, 0.15], [3.5, 0.75, 5.3, 0.15], [1, 2.6, 0.15, 3.85], [6, 2.6, 0.15, 3.85], [3.5, 2.6, 0.1, 3.7], [3.5, 2.6, 5, 0.1]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, -11.9]} material={room.frame}>
          <boxGeometry args={[w, h, 0.12]} />
        </mesh>
      ))}
      <mesh position={[-6, 4.5, -10]} material={room.lamp}>
        <sphereGeometry args={[0.5, 24, 16]} />
      </mesh>
      {/* hand at arm's length */}
      <group position={[0.35, -1.25 + handBob, 0]} rotation={[0.15, -0.35, 0.12]}>
        <Hand mat={m.skin} sleeve={m.sleeve} />
        <group position={PINCH}>
          <Hair />
        </group>
      </group>
      {/* tiny sliver of the wall, floating next to the hair */}
      <group position={[-0.62, -0.25 + 0.04 * Math.sin(t * 0.07), 0.3]} rotation={[0.25, 0.9 + t * 0.004, 0]} scale={0.085}>
        <group position={[-c.x, -c.y, -c.z]}>
          <GreatWall parts={mini} mats={mats} />
        </group>
      </group>
    </group>
  );
};
/** Where the wall sliver is (for its label). */
export const MINI_AT: [number, number, number] = [-0.62, -0.25, 0.3];
