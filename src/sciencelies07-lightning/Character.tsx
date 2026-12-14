import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, Composition } from "remotion";
import * as THREE from "three";
import { RoomEnv } from "../series/look";
import { CameraRig } from "../series/three";
import { EmpireState, useEmpireMats } from "./Empire3D";

/** Close-up of the skyscraper in the storm light (out/empire-closeup.png). */
const Closeup: React.FC = () => {
  const mats = useEmpireMats();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #4A22C8 0%, #7B3CF2 40%, #3E8CFF 75%, #FF8FD6 100%)" }}>
      <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 30, position: [3, 6, 15], near: 0.1, far: 100 }}>
        <CameraRig pose={{ pos: [3.2, 5.2, 17], look: [0, 5.9, 0], fov: 36 }} />
        <RoomEnv intensity={0.4} />
        <hemisphereLight args={["#C8B0FF", "#5A4AC0", 1.3]} />
        <directionalLight position={[8, 10, 14]} intensity={1.3} color="#D8D0FF" />
        <directionalLight position={[-10, 6, 6]} intensity={0.8} color="#7FC8FF" />
        <EmpireState mats={mats} t={10} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Silhouette test: flat black building on white. */
const Silhouette: React.FC = () => {
  const mats = useEmpireMats();
  const black = useMemo(() => new THREE.MeshBasicMaterial({ color: "#000000" }), []);
  return (
    <AbsoluteFill style={{ background: "#FFFFFF" }}>
      <ThreeCanvas width={800} height={1200} camera={{ fov: 30, position: [0, 5.5, 30], near: 0.1, far: 100 }}>
        <CameraRig pose={{ pos: [0, 5.5, 30], look: [0, 5.5, 0], fov: 25 }} />
        <EmpireState mats={mats} t={0} silhouette={black} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const EmpireStillCompositions = () => (
  <>
    <Composition id="EmpireCloseup" component={Closeup} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EmpireSilhouette" component={Silhouette} durationInFrames={1} fps={30} width={800} height={1200} />
  </>
);
