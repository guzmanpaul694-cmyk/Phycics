import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, Composition, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoomEnv } from "../series/look";
import { CameraRig } from "../series/three";
import { FishPose, Goldfish, toFishLocal, useFishMats } from "./Fish3D";

/** Close-up of the goldfish (out/goldfish-character.png). */
const CharacterStill: React.FC = () => {
  const f = useCurrentFrame();
  const mats = useFishMats();
  const cam: [number, number, number] = [1.35, 0.55, 4.6];
  const rotY = -0.62;
  const p: FishPose = { t: 12 + f, swim: 0.7, speed: 1, mouth: 0.2, look: toFishLocal(cam, [0, 0, 0], rotY, 0.04, 0), wink: 0, happy: 0, seed: 1 };
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 35%, #BFF8FF 0%, #46D4E6 55%, #1FB0CF 100%)" }}>
      <ThreeCanvas width={1080} height={1080} flat camera={{ fov: 34, position: cam, near: 0.1, far: 100 }}>
        <CameraRig pose={{ pos: cam, look: [-0.05, 0.12, 0], fov: 34 }} />
        <RoomEnv intensity={0.55} />
        <hemisphereLight args={["#DFFBFF", "#FFC890", 0.7]} />
        <directionalLight position={[3, 6, 5]} intensity={1.7} color="#FFF4DC" />
        <directionalLight position={[-4, 2, -4]} intensity={1.2} color="#9FF0FF" />
        <group rotation={new THREE.Euler(0, rotY, 0.04, "YZX")}>
          <Goldfish p={p} mats={mats} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Silhouette test: the fish as a flat black shape on white, side view and 3/4 view. */
const SilhouetteStill: React.FC = () => {
  const mats = useFishMats();
  const black = useMemo(() => new THREE.MeshBasicMaterial({ color: "#000000", side: THREE.DoubleSide }), []);
  const p: FishPose = { t: 40, swim: 0.7, speed: 1, mouth: 0.3, look: null, wink: 0, happy: 0, seed: 1 };
  return (
    <AbsoluteFill style={{ background: "#FFFFFF" }}>
      <ThreeCanvas width={1600} height={800} camera={{ fov: 30, position: [0, 0, 11], near: 0.1, far: 100 }}>
        <CameraRig pose={{ pos: [0, 0.1, 11], look: [0, 0.1, 0], fov: 30 }} />
        <group position={[-2.1, 0, 0]}>
          <Goldfish p={p} mats={mats} silhouette={black} />
        </group>
        <group position={[2.4, 0, 0]} rotation={new THREE.Euler(0, -0.85, 0, "YZX")}>
          <Goldfish p={p} mats={mats} silhouette={black} />
        </group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

export const GoldfishCharacterCompositions = () => (
  <>
    <Composition id="GoldfishCharacter" component={CharacterStill} durationInFrames={60} fps={30} width={1080} height={1080} />
    <Composition id="GoldfishSilhouette" component={SilhouetteStill} durationInFrames={1} fps={30} width={1600} height={800} />
  </>
);
