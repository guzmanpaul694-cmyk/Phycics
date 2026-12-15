import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { noiseTex, RoomEnv } from "../look";
import { CameraRig, Pose } from "../three";
import { AnswerButton } from "./AnswerButton";
import { MeterTiming, meterTilt } from "./TensionMeter";

/*
 * A 3D brass balance scale (TRUE pan left, FALSE pan right).
 * Recognisable features: round stepped brass foot, column with rings and a
 * finial, a beam with a pointer, three chains of real links per side, two
 * shallow pans that always hang level and swing.
 */

const TAU = Math.PI * 2;
const PIVOT = new THREE.Vector3(0, 1.95, 0);
const HALF = 1.15;
const CHAIN = 1.0;
const PAN_R = 0.42;
const LINKS = 14;

const POSE: Pose = { pos: [0, 1.3, 8.6], look: [0, 1.2, 0], fov: 28 };

const brass = () =>
  new THREE.MeshStandardMaterial({ color: "#D4A645", metalness: 1, roughness: 0.3, roughnessMap: noiseTex(60, 3), envMapIntensity: 1.2 });

const lathe = (pts: [number, number][], seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const FOOT = lathe([[0, 0], [0.62, 0], [0.64, 0.05], [0.58, 0.1], [0.42, 0.13], [0.4, 0.2], [0.24, 0.24], [0.14, 0.32], [0.1, 0.42], [0, 0.42]]);
const PAN = lathe([[0, 0], [0.18, 0.005], [0.34, 0.03], [PAN_R, 0.08], [PAN_R + 0.02, 0.1], [PAN_R - 0.01, 0.09], [0.32, 0.05], [0.17, 0.025], [0, 0.02]]);
const COLUMN = new THREE.CylinderGeometry(0.055, 0.075, 1.6, 24);
const RING = new THREE.TorusGeometry(0.09, 0.025, 10, 28);
const FINIAL = new THREE.SphereGeometry(0.11, 24, 16);
const SPIKE = new THREE.ConeGeometry(0.05, 0.22, 16);
const BEAM = new THREE.BoxGeometry(HALF * 2, 0.075, 0.075);
const END = new THREE.SphereGeometry(0.06, 16, 12);
const LINK = new THREE.TorusGeometry(0.034, 0.009, 6, 14);
const POINTER = new THREE.ConeGeometry(0.03, 0.42, 12);

/** Pan centre (world) for a beam tilt (deg, + = right side down) and side (-1 left, +1 right). */
const beamEnd = (tiltDeg: number, side: number) => {
  const a = (-tiltDeg * Math.PI) / 180;
  return new THREE.Vector3(PIVOT.x + side * HALF * Math.cos(a), PIVOT.y + side * HALF * Math.sin(a), 0);
};

const Model: React.FC<{ tilt: number; f: number; total: number; mat: THREE.Material; silhouette?: boolean }> = ({ tilt, f, total, mat }) => {
  const chains = useMemo(() => new THREE.InstancedMesh(LINK, mat, LINKS * 3 * 2), [mat]);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pans: { pos: THREE.Vector3; rot: number }[] = [];
  let li = 0;
  for (const side of [-1, 1]) {
    const top = beamEnd(tilt, side);
    const swing = 0.07 * Math.sin((TAU * 7 * f) / total + (side > 0 ? 1.7 : 0)) + 0.03 * Math.sin((TAU * 19 * f) / total + side);
    const dir = new THREE.Vector3(Math.sin(swing), -Math.cos(swing), 0);
    const pan = top.clone().addScaledVector(dir, CHAIN);
    pans.push({ pos: pan, rot: swing });
    for (let c = 0; c < 3; c++) {
      const ang = (c / 3) * TAU + 0.5;
      const rim = pan.clone().add(new THREE.Vector3(Math.cos(ang) * (PAN_R - 0.02), 0.09, Math.sin(ang) * (PAN_R - 0.02)));
      const seg = rim.clone().sub(top);
      const len = seg.length();
      const up = seg.clone().normalize();
      for (let k = 0; k < LINKS; k++) {
        const p = top.clone().addScaledVector(up, ((k + 0.5) / LINKS) * len);
        q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
        const spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k % 2 ? Math.PI / 2 : 0);
        const qq = q.clone().multiply(spin);
        m.compose(p, qq, new THREE.Vector3(0.8, 1.55, 1));
        chains.setMatrixAt(li++, m);
      }
    }
  }
  chains.instanceMatrix.needsUpdate = true;
  return (
    <group>
      <mesh geometry={FOOT} material={mat} />
      <mesh geometry={COLUMN} material={mat} position={[0, 0.42 + 0.8, 0]} />
      {[0.55, 1.0, 1.55].map((y) => (
        <mesh key={y} geometry={RING} material={mat} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      <mesh geometry={FINIAL} material={mat} position={[0, 2.12, 0]} />
      <mesh geometry={SPIKE} material={mat} position={[0, 2.3, 0]} />
      <group position={PIVOT} rotation={[0, 0, (-tilt * Math.PI) / 180]}>
        <mesh geometry={BEAM} material={mat} />
        <mesh geometry={END} material={mat} position={[HALF, 0, 0]} />
        <mesh geometry={END} material={mat} position={[-HALF, 0, 0]} />
        <mesh geometry={POINTER} material={mat} position={[0, -0.26, 0]} rotation={[Math.PI, 0, 0]} />
      </group>
      <primitive object={chains} />
      {pans.map((p, i) => (
        <mesh key={i} geometry={PAN} material={mat} position={p.pos} rotation={[0, 0, p.rot * 0.3]} />
      ))}
    </group>
  );
};

/** Project a world point of the scale to px inside its box. */
const toPx = (v: THREE.Vector3, w: number, h: number) => {
  const cam = new THREE.PerspectiveCamera(POSE.fov, w / h, 0.1, 50);
  cam.position.set(...POSE.pos);
  cam.lookAt(...POSE.look);
  cam.updateMatrixWorld();
  const p = v.clone().project(cam);
  return { x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h };
};

/**
 * The brass scale as an overlay box. Tilt follows the same script as the
 * TensionMeter (`m`), plus `shake` (0..1) for the tension beat.
 * Visible from `from` (pops in) to `to` (shrinks out).
 */
export const BrassScale: React.FC<{
  m: MeterTiming;
  left: number;
  top: number;
  width?: number;
  height?: number;
  from?: number;
  to?: number;
  shake?: (f: number) => number;
  /** Size of the TRUE / FALSE labels under the pans. */
  labelSize?: number;
}> = ({ m, left, top, width = 600, height = 480, from = 0, to = Infinity, shake, labelSize = 0.62 }) => {
  const f = useCurrentFrame();
  const { durationInFrames: total, fps } = useVideoConfig();
  const mat = useMemo(brass, []);
  if (f < from || f >= to) return null;
  const sh = shake ? shake(f) : 0;
  const tilt = meterTilt(f, total, m, fps) + sh * 7 * Math.sin(f * 2.3) + sh * 3 * Math.sin(f * 5.1);
  const k = f - from;
  const pop = k < 10 ? 1 - Math.pow(1 - k / 10, 3) * 1 + 0.12 * Math.sin((k / 10) * Math.PI) : 1;
  const out = Number.isFinite(to) ? Math.min(1, (to - f) / 6) : 1;
  const scale = Math.max(0.001, pop * out);
  const won = f >= m.reveal.at ? Math.min(1, (f - m.reveal.at) / 6) : 0;
  const labelAt = (side: number) => {
    const p = beamEnd(tilt, side).add(new THREE.Vector3(0, -CHAIN - 0.05, 0));
    return toPx(p, width, height);
  };
  const L = labelAt(-1);
  const R = labelAt(1);
  return (
    <div style={{ position: "absolute", left, top, width, height, transform: `scale(${scale})`, transformOrigin: "50% 60%" }}>
      <ThreeCanvas width={width} height={height} flat camera={{ fov: POSE.fov, position: POSE.pos, near: 0.1, far: 50 }}>
        <CameraRig pose={POSE} />
        <RoomEnv intensity={1.1} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 5, 6]} intensity={2.4} color="#FFF1D6" />
        <directionalLight position={[-4, 2, -5]} intensity={2.0} color="#BFD8FF" />
        <Model tilt={tilt} f={f} total={total} mat={mat} />
      </ThreeCanvas>
      {[
        { kind: "true" as const, p: L },
        { kind: "false" as const, p: R },
      ].map(({ kind, p }) => {
        const lose = m.reveal.answer !== kind ? won : 0;
        return (
          <div
            key={kind}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y + 16,
              transform: "translate(-50%, 0)",
              opacity: 1 - 0.5 * lose,
              filter: lose ? `grayscale(${lose})` : undefined,
            }}
          >
            <AnswerButton kind={kind} size={labelSize} win={m.reveal.answer === kind ? won : 0} />
          </div>
        );
      })}
    </div>
  );
};

/** For close-up / silhouette checks: the bare model in a canvas. */
export const BrassScaleModel: React.FC<{ tilt?: number; silhouette?: THREE.Material }> = ({ tilt = 8, silhouette }) => {
  const mat = useMemo(brass, []);
  return (
    <>
      <CameraRig pose={POSE} />
      <RoomEnv intensity={1.1} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 5, 6]} intensity={2.4} color="#FFF1D6" />
      <directionalLight position={[-4, 2, -5]} intensity={2.0} color="#BFD8FF" />
      <Model tilt={tilt} f={0} total={100} mat={silhouette ?? mat} />
    </>
  );
};
