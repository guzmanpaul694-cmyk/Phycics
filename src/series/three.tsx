import { Text3D, useFont } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import * as THREE from "three";
import font from "./fonts/inter-black.typeface.json";
import { IMPACT, SAFE_CENTER_X } from "./layout";
import { bounceIn } from "./motion";

/** A camera pose: where it is, what it looks at, its vertical fov. */
export type Pose = { pos: [number, number, number]; look: [number, number, number]; fov: number };

export const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * t) as Pose["pos"],
  look: a.look.map((v, i) => v + (b.look[i] - v) * t) as Pose["look"],
  fov: a.fov + (b.fov - a.fov) * t,
});

/** Puts the R3F camera at a pose (set in render, so every frame is exact). */
export const CameraRig: React.FC<{ pose: Pose }> = ({ pose }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...pose.pos);
  camera.lookAt(...pose.look);
  if (camera.fov !== pose.fov) {
    camera.fov = pose.fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

const HUD_DIST = 1.4;
const m4 = new THREE.Matrix4();

/**
 * A group glued to the camera: children placed in screen pixels via
 * <ImpactText3D>. Use the same pose as <CameraRig>.
 */
export const Hud: React.FC<{ pose: Pose; children: React.ReactNode; lights?: boolean }> = ({
  pose,
  children,
  lights = true,
}) => {
  const eye = new THREE.Vector3(...pose.pos);
  m4.lookAt(eye, new THREE.Vector3(...pose.look), new THREE.Vector3(0, 1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m4);
  // World units per screen pixel at HUD_DIST for this fov.
  const upp = (2 * HUD_DIST * Math.tan(((pose.fov / 2) * Math.PI) / 180)) / 1920;
  return (
    <group position={eye} quaternion={q}>
      <group position={[0, 0, -HUD_DIST]} scale={upp}>
        {/* Strong light just for the text so it is never dark. Point lights
            shade every pixel of the scene: pass lights={false} in heavy
            scenes that already have bright key/fill lights. */}
        {lights && <pointLight position={[-300, 500, 700]} intensity={3} decay={0} />}
        {lights && <pointLight position={[400, -200, 500]} intensity={1.4} decay={0} color="#FFF3D6" />}
        {children}
      </group>
    </group>
  );
};

type Glyphs = Record<string, { ha: number }>;
const glyphs = (font as unknown as { glyphs: Glyphs }).glyphs;
/** Width of a line in font units (size 1000). */
const lineWidth = (s: string, spacing: number) =>
  [...s].reduce((w, c) => w + (glyphs[c]?.ha ?? 600) + spacing, -spacing);

const SPACING = 30;

/**
 * Bold, beveled, glossy 3D text for impact words, in screen pixels inside the
 * safe zone. Must be a child of <Hud>. Pops in with a bounce at `from`;
 * `appear` overrides the 0..1 pop (used for the loop ending).
 */
export const ImpactText3D: React.FC<{
  lines: string[];
  frame: number;
  from: number;
  to?: number;
  color: string;
  side?: string;
  centerY?: number;
  maxWidth?: number;
  maxLineHeight?: number;
  tilt?: number;
  appear?: number;
}> = ({
  lines,
  frame,
  from,
  to = Infinity,
  color,
  side = "#7A2C00",
  centerY = IMPACT.centerY,
  maxWidth = IMPACT.maxWidth,
  maxLineHeight = IMPACT.maxLineHeight,
  tilt = -4,
  appear,
}) => {
  if (appear === undefined && (frame < from || frame >= to)) return null;
  let p = appear ?? (from <= 0 ? 1 : bounceIn(frame, from));
  if (appear === undefined && from <= 0) p = 1; // visible fully on frame 0
  // Exit: quick shrink in the last 5 frames.
  const out = Number.isFinite(to) ? Math.min(1, Math.max(0, (to - frame) / 5)) : 1;
  const pxPerUnit = 1000; // text size in font units -> px at scale 1
  const widest = Math.max(...lines.map((l) => lineWidth(l, SPACING)));
  const sizePx = Math.min(maxLineHeight / 0.73, (maxWidth / widest) * pxPerUnit);
  const capPx = sizePx * 0.73;
  const gap = capPx * 0.3;
  const total = lines.length * capPx + (lines.length - 1) * gap;
  const local = frame - from;
  const wobble = Math.sin(local * 0.09) * 3;
  const punch = from <= 0 && appear === undefined ? 1.08 - 0.08 * bounceIn(frame, 0) : 1;
  // In `appear` mode (loop ending) grow from nothing to the frame-0 size.
  const scale = Math.max(0.001, appear !== undefined ? (appear * 1.08) / 1.093 : (0.25 + 0.75 * p) * out * punch);
  const front = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const sides = new THREE.MeshStandardMaterial({ color: side, roughness: 0.5, emissive: side, emissiveIntensity: 0.2 });
  const shadow = new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.4 });
  return (
    <group
      position={[SAFE_CENTER_X - 540, 960 - centerY, 0]}
      rotation={[
        ((-8 + wobble * 0.6) * Math.PI) / 180,
        ((wobble * 2) * Math.PI) / 180,
        ((tilt + (1 - p) * -10) * Math.PI) / 180,
      ]}
      scale={scale}
    >
      {lines.map((line, i) => {
        const w = (lineWidth(line, SPACING) / pxPerUnit) * sizePx;
        const y = total / 2 - capPx - i * (capPx + gap);
        const common = {
          font: font as never,
          size: sizePx,
          height: sizePx * 0.32,
          bevelEnabled: true,
          bevelThickness: sizePx * 0.06,
          bevelSize: sizePx * 0.035,
          bevelSegments: 3,
          curveSegments: 6,
          letterSpacing: (SPACING / 1000) * sizePx,
        };
        return (
          <group key={i} position={[-w / 2, y, 0]}>
            <Text3D {...common} position={[sizePx * 0.06, -sizePx * 0.08, -sizePx * 0.2]} material={shadow}>
              {line}
            </Text3D>
            <Text3D {...common} material={[front, sides]}>
              {line}
            </Text3D>
          </group>
        );
      })}
    </group>
  );
};

/**
 * Wrap the <ThreeCanvas> (outside it) in this: the canvas mounts only after
 * the font is parsed, so drei's Text3D never suspends (a suspended or
 * late-updating R3F tree renders blank in Remotion).
 */
export const FontGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender("3D font"));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    useFont.preload(font as never);
    const id = setTimeout(() => {
      setReady(true);
      continueRender(handle);
    }, 60);
    return () => clearTimeout(id);
  }, [handle]);
  if (!ready) return null;
  return <>{children}</>;
};
