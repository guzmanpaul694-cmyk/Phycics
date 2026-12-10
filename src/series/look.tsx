import { useThree } from "@react-three/fiber";
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/* ------------------------------------------------------------------ */
/* Procedural textures (no downloads). Cached per key.                 */
/* ------------------------------------------------------------------ */
const cache = new Map<string, THREE.Texture>();
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const make = (key: string, size: number, draw: (ctx: CanvasRenderingContext2D, rnd: () => number) => void, repeat = 1) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  draw(ctx, seeded(1234 + key.length * 77));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  cache.set(key, t);
  return t;
};

/** Fine grey noise around mid-grey: roughness / bump variation. */
export const noiseTex = (amount = 40, repeat = 2) =>
  make(`noise${amount}-${repeat}`, 256, (ctx, rnd) => {
    const img = ctx.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 150 + (rnd() - 0.5) * amount;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // a few soft blotches: tiny imperfections
    for (let k = 0; k < 18; k++) {
      ctx.fillStyle = `rgba(${rnd() > 0.5 ? 255 : 0},${rnd() > 0.5 ? 255 : 0},0,0)`;
      const g = ctx.createRadialGradient(rnd() * 256, rnd() * 256, 0, rnd() * 256, rnd() * 256, 30);
      g.addColorStop(0, `rgba(120,120,120,${0.12 * rnd()})`);
      g.addColorStop(1, "rgba(120,120,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
  }, repeat);

/** Brushed-metal streaks (horizontal). */
export const brushedTex = (repeat = 1) =>
  make(`brushed${repeat}`, 256, (ctx, rnd) => {
    ctx.fillStyle = "#8c8c8c";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 120 + rnd() * 50;
      ctx.fillStyle = `rgba(${v},${v},${v},${0.35 + rnd() * 0.4})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }, repeat);

/** Soft round shadow blob: put under objects (fake contact shadow). */
export const shadowTex = () =>
  make("shadow", 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(40,25,10,0.55)");
    g.addColorStop(0.45, "rgba(40,25,10,0.3)");
    g.addColorStop(1, "rgba(40,25,10,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

/** Kitchen wall: vertical gradient with faint tiles and noise. */
export const wallTex = (top: string, bottom: string, tile = 64) =>
  make(`wall${top}${bottom}${tile}`, 512, (ctx, rnd) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += tile) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    for (let k = 0; k < 4000; k++) {
      ctx.fillStyle = `rgba(255,255,255,${rnd() * 0.08})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }
  });

/* ------------------------------------------------------------------ */
/* Lighting helpers                                                    */
/* ------------------------------------------------------------------ */
/** Image-based lighting generated in code, so metals and glazes reflect. */
export const RoomEnv: React.FC<{ intensity?: number }> = ({ intensity = 1 }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  scene.environment = env;
  scene.environmentIntensity = intensity;
  return null;
};

/** Warm key, cool fill, rim from behind, plus soft ambient. Bright. */
export const StudioLights: React.FC<{ target?: [number, number, number]; scale?: number }> = ({
  target = [0, 0, 0],
  scale = 1,
}) => {
  const [x, y, z] = target;
  return (
    <>
      <ambientLight intensity={0.45 * scale} color="#FFF6EA" />
      <directionalLight position={[x + 4, y + 6, z + 6]} intensity={2.2 * scale} color="#FFE3B8" />
      <directionalLight position={[x - 6, y + 2, z + 4]} intensity={0.9 * scale} color="#BFE4FF" />
      <directionalLight position={[x - 2, y + 4, z - 7]} intensity={2.0 * scale} color="#FFFFFF" />
    </>
  );
};

/** Fake contact shadow: a soft dark blob on the surface under an object. */
export const SoftShadow: React.FC<{ position: [number, number, number]; size: [number, number]; opacity?: number }> = ({
  position,
  size,
  opacity = 1,
}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={shadowTex()} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
  </mesh>
);
