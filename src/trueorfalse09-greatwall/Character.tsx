import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, Composition } from "remotion";
import * as THREE from "three";
import { RoomEnv } from "../series/look";
import { CameraRig, Pose } from "../series/three";
import { BrassScaleModel } from "../series/trueorfalse/BrassScale";
import { Astronaut, useAstroMats } from "./Astronaut3D";
import { useEarthTextures } from "./Earth3D";
import { Hair, PINCH } from "./Room3D";
import { GreatWall, WallWorld, buildWall, useWallMats } from "./Wall3D";

type Which = "astronaut" | "wall" | "hair" | "scale";
type Props = { which: Which; silhouette: boolean };

const AstroScene: React.FC<{ sil?: THREE.Material }> = ({ sil }) => {
  const tex = useEarthTextures();
  const mats = useAstroMats(tex);
  return (
    <>
      <CameraRig pose={{ pos: [1.6, 0.6, 5.6], look: [0, -0.1, 0], fov: 38 }} />
      <Astronaut mats={mats} t={10} silhouette={sil} />
    </>
  );
};

let SEG: ReturnType<typeof buildWall> | null = null;
const WallScene: React.FC<{ sil?: THREE.Material }> = ({ sil }) => {
  const mats = useWallMats();
  SEG ??= buildWall(430, 560, 60);
  const c = SEG.towerPos[0];
  const pose: Pose = { pos: [c.x + 6, c.y + 2.6, c.z + 6.5], look: [c.x, c.y - 0.8, c.z], fov: 40 };
  if (sil) {
    return (
      <>
        <CameraRig pose={pose} />
        <GreatWall parts={SEG} mats={mats} silhouette={sil} />
      </>
    );
  }
  return (
    <>
      <CameraRig pose={pose} />
      <fog attach="fog" args={["#DCE8F6", 12, 60]} />
      <WallWorld t={0} mats={mats} mist={0.6} />
    </>
  );
};

const HairScene: React.FC<{ sil?: THREE.Material }> = ({ sil }) => {
  if (sil) {
    return (
      <>
        <CameraRig pose={{ pos: [0, -0.2, 3.2], look: [0, -1.0, 0], fov: 45 }} />
        <group position={[0, 0.2, 0]}>
          <mesh material={sil}>
            <tubeGeometry args={[new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(0.09 * Math.sin((i / 8) * 3.6), (-i / 8) * 2.4, 0))), 120, 0.012, 8, false]} />
          </mesh>
        </group>
      </>
    );
  }
  return (
    <>
      <CameraRig pose={{ pos: [0.2, -0.3, 2.6], look: [0, -0.6, 0], fov: 40 }} />
      <group position={[-PINCH[0], 0.2 - PINCH[1] + 0.9, -PINCH[2]]}>
        <group position={PINCH}>
          <Hair />
        </group>
      </group>
    </>
  );
};

const Check: React.FC<Props> = ({ which, silhouette }) => {
  const black = useMemo(() => new THREE.MeshBasicMaterial({ color: "#000000" }), []);
  const sil = silhouette ? black : undefined;
  const bg = silhouette ? "#FFFFFF" : which === "wall" ? "linear-gradient(180deg,#8EC5FF,#E6F1FF)" : "linear-gradient(180deg,#F1ECFF,#C9DBFF)";
  return (
    <AbsoluteFill style={{ background: bg }}>
      <ThreeCanvas width={1080} height={1350} flat camera={{ fov: 40, position: [0, 0, 6], near: 0.05, far: 300 }}>
        {!silhouette && <RoomEnv intensity={0.8} />}
        {!silhouette && <ambientLight intensity={0.6} />}
        {!silhouette && <directionalLight position={[4, 6, 5]} intensity={2.4} color="#FFF1DE" />}
        {!silhouette && <directionalLight position={[-5, 2, -4]} intensity={1.8} color="#BFD6FF" />}
        {which === "astronaut" && <AstroScene sil={sil} />}
        {which === "wall" && <WallScene sil={sil} />}
        {which === "hair" && <HairScene sil={sil} />}
        {which === "scale" && <BrassScaleModel silhouette={sil} />}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const GreatWallCheckCompositions = () => (
  <Composition id="GW09Check" component={Check} durationInFrames={1} fps={30} width={1080} height={1350} defaultProps={{ which: "astronaut", silhouette: false } as Props} />
);
