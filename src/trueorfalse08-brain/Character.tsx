import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, Composition } from "remotion";
import * as THREE from "three";
import { RoomEnv } from "../series/look";
import { CameraRig } from "../series/three";
import { BrainModel, REGION_COUNT } from "./Brain3D";
import { BrainLights, orbit } from "./World";

const NONE = { I: new Float32Array(REGION_COUNT), colors: Array.from({ length: REGION_COUNT }, () => new THREE.Color("#000")), tone: 1 };

/** Close-up of the brain in the studio light (out/brain-character.png). */
const Closeup: React.FC<{ az?: number; el?: number }> = ({ az = 62, el = 20 }) => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg, #EEE6FF 0%, #D9D6FF 45%, #B9D3FF 100%)" }}>
    <ThreeCanvas width={1080} height={1920} flat camera={{ fov: 30, position: [0, 0, 6], near: 0.1, far: 100 }}>
      <CameraRig pose={orbit(az, el, 7.4, [0, -0.3, 0], 30)} />
      <RoomEnv intensity={0.45} />
      <BrainLights />
      <BrainModel glow={NONE} />
    </ThreeCanvas>
  </AbsoluteFill>
);

/** Silhouette test: flat black brain on white, side view. */
const Silhouette: React.FC = () => {
  const black = useMemo(() => new THREE.MeshBasicMaterial({ color: "#000000" }), []);
  return (
    <AbsoluteFill style={{ background: "#FFFFFF" }}>
      <ThreeCanvas width={1000} height={800} camera={{ fov: 30, position: [6, 0, 0], near: 0.1, far: 100 }}>
        <CameraRig pose={orbit(90, 0, 6.2, [0, -0.3, 0], 30)} />
        <BrainModel silhouette={black} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const BrainStillCompositions = () => (
  <>
    <Composition id="BrainCloseup" component={Closeup} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ az: 62, el: 20 }} />
    <Composition id="BrainSilhouette" component={Silhouette} durationInFrames={1} fps={30} width={1000} height={800} />
  </>
);
