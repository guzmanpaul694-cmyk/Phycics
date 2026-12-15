import React, { useMemo } from "react";
import * as THREE from "three";
import { EarthTex } from "./Earth3D";

/*
 * Astronaut. Recognisable features: white bulky suit with joint rings, round
 * helmet with a gold reflective visor that shows the Earth, backpack (life
 * support), red flag patch on the shoulder, gloves and boots; floats and bobs.
 */

let sd = 2024;
const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) => {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.4 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
};

const makeMats = (tex: EarthTex | null) => {
  const fabricBump = canvas(256, 256, (g) => {
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const x = (i / 4) % 256;
      const y = Math.floor(i / 4 / 256);
      const v = 150 + 30 * Math.sin(x * 0.8) * Math.sin(y * 0.8) + (rnd() - 0.5) * 30;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
  fabricBump.wrapS = fabricBump.wrapT = THREE.RepeatWrapping;
  fabricBump.repeat.set(3, 3);
  const flag = canvas(240, 160, (g) => {
    g.fillStyle = "#DE2910";
    g.fillRect(0, 0, 240, 160);
    g.fillStyle = "#FFDE00";
    star(g, 40, 40, 24);
    star(g, 80, 16, 8, 0.4);
    star(g, 96, 32, 8, 0.8);
    star(g, 96, 56, 8, 0);
    star(g, 80, 72, 8, 0.4);
    g.strokeStyle = "#FFFFFF";
    g.lineWidth = 10;
    g.strokeRect(0, 0, 240, 160);
  });
  const visor = canvas(512, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#FFE7A0");
    gr.addColorStop(0.45, "#E2A63A");
    gr.addColorStop(1, "#7A4A12");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    // the Earth reflected in the visor
    const img = tex?.day.image as HTMLImageElement | undefined;
    g.save();
    g.beginPath();
    g.ellipse(300, 250, 120, 150, 0, 0, Math.PI * 2);
    g.clip();
    if (img) g.drawImage(img, 1450, 180, 500, 600, 180, 100, 240, 300);
    else {
      g.fillStyle = "#2E7BD6";
      g.fillRect(0, 0, 512, 512);
    }
    const sh = g.createRadialGradient(330, 200, 20, 300, 250, 160);
    sh.addColorStop(0, "rgba(255,255,255,0.15)");
    sh.addColorStop(1, "rgba(0,0,40,0.55)");
    g.fillStyle = sh;
    g.fillRect(0, 0, 512, 512);
    g.restore();
    g.strokeStyle = "rgba(140,200,255,0.9)";
    g.lineWidth = 10;
    g.beginPath();
    g.ellipse(300, 250, 124, 154, 0, 0, Math.PI * 2);
    g.stroke();
    // window highlight streak
    g.fillStyle = "rgba(255,255,255,0.55)";
    g.beginPath();
    g.ellipse(150, 140, 70, 22, -0.6, 0, Math.PI * 2);
    g.fill();
  });
  const panel = canvas(256, 256, (g) => {
    g.fillStyle = "#9AA3B0";
    g.fillRect(0, 0, 256, 256);
    const cols = ["#FF4D4D", "#3DDC84", "#FFC93C", "#4DA3FF", "#FFFFFF"];
    for (let k = 0; k < 14; k++) {
      g.fillStyle = cols[k % cols.length];
      g.fillRect(30 + (k % 5) * 40, 40 + Math.floor(k / 5) * 60, 22, 16);
    }
    g.fillStyle = "#2B3340";
    g.fillRect(20, 200, 216, 36);
  });
  return {
    suit: new THREE.MeshStandardMaterial({ color: "#F4F5F7", roughness: 0.78, bumpMap: fabricBump, bumpScale: 1.2 }),
    joint: new THREE.MeshStandardMaterial({ color: "#B9C0CC", roughness: 0.5, metalness: 0.3 }),
    glove: new THREE.MeshStandardMaterial({ color: "#E4E6EA", roughness: 0.7 }),
    boot: new THREE.MeshStandardMaterial({ color: "#C9CDD4", roughness: 0.6 }),
    shell: new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
    visor: new THREE.MeshPhysicalMaterial({ color: "#FFD27A", map: visor, metalness: 0.75, roughness: 0.06, clearcoat: 1, emissive: new THREE.Color("#FFFFFF"), emissiveMap: visor, emissiveIntensity: 0.35 }),
    flag: new THREE.MeshStandardMaterial({ map: flag, roughness: 0.7 }),
    panel: new THREE.MeshStandardMaterial({ map: panel, roughness: 0.5, metalness: 0.2 }),
    pack: new THREE.MeshStandardMaterial({ color: "#E9EBEF", roughness: 0.6 }),
  };
};
export type AstroMats = ReturnType<typeof makeMats>;
export const useAstroMats = (tex: EarthTex | null) => useMemo(() => makeMats(tex), [tex]);

const Limb: React.FC<{ a: [number, number, number]; b: [number, number, number]; r: number; mats: AstroMats }> = ({ a, b, r, mats }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <group position={mid} quaternion={q}>
      <mesh material={mats.suit}>
        <capsuleGeometry args={[r, len, 8, 20]} />
      </mesh>
      {[-0.25, 0.05, 0.3].map((k) => (
        <mesh key={k} material={mats.joint} position={[0, k * len, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r * 1.02, r * 0.12, 8, 24]} />
        </mesh>
      ))}
    </group>
  );
};

/** The astronaut, ~2.6 tall, centred on the chest. `bob` (0..1 phase) moves the helmet. */
export const Astronaut: React.FC<{ mats: AstroMats; t: number; silhouette?: THREE.Material }> = ({ mats: m0, t, silhouette }) => {
  const mats: AstroMats = silhouette
    ? (Object.fromEntries(Object.keys(m0).map((k) => [k, silhouette])) as unknown as AstroMats)
    : m0;
  const head = 0.05 * Math.sin(t * 0.09);
  const nod = 0.06 * Math.sin(t * 0.07 + 1);
  const arm = 0.12 * Math.sin(t * 0.06);
  return (
    <group>
      {/* backpack */}
      <mesh material={mats.pack} position={[0, 0.15, -0.5]} scale={[0.62, 0.78, 0.32]}>
        <boxGeometry args={[1, 1, 1]} />
      </mesh>
      <mesh material={mats.joint} position={[0, 0.55, -0.5]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 0.66, 16]} />
      </mesh>
      {/* torso */}
      <mesh material={mats.suit} scale={[0.56, 0.68, 0.42]}>
        <sphereGeometry args={[1, 40, 28]} />
      </mesh>
      {/* chest control box */}
      <mesh material={mats.panel} position={[0, -0.05, 0.42]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[0.42, 0.26, 0.12]} />
      </mesh>
      {/* flag patch on the left shoulder */}
      <mesh material={mats.flag} position={[0.46, 0.34, 0.18]} rotation={[0, 1.0, 0]}>
        <planeGeometry args={[0.22, 0.15]} />
      </mesh>
      {/* neck ring + helmet */}
      <mesh material={mats.joint} position={[0, 0.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.05, 12, 32]} />
      </mesh>
      <group position={[0, 1.02 + head, 0.02]} rotation={[nod, 0.25, 0]}>
        <mesh material={mats.shell}>
          <sphereGeometry args={[0.42, 48, 32]} />
        </mesh>
        <mesh material={mats.visor} scale={1.012} rotation={[0, Math.PI / 2, 0]}>
          <sphereGeometry args={[0.42, 48, 32, -0.95, 1.9, 0.75, 1.35]} />
        </mesh>
        <mesh material={mats.joint} position={[0, 0.34, 0.12]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.16, 0.06, 0.1]} />
        </mesh>
      </group>
      {/* arms */}
      <Limb a={[0.52, 0.35, 0]} b={[0.82, -0.2 + arm, 0.25]} r={0.15} mats={mats} />
      <Limb a={[0.82, -0.2 + arm, 0.25]} b={[0.72, -0.62 + arm, 0.55]} r={0.13} mats={mats} />
      <mesh material={mats.glove} position={[0.7, -0.75 + arm, 0.62]} scale={[0.14, 0.17, 0.12]}>
        <sphereGeometry args={[1, 20, 16]} />
      </mesh>
      <Limb a={[-0.52, 0.35, 0]} b={[-0.88, -0.05 - arm, 0.15]} r={0.15} mats={mats} />
      <Limb a={[-0.88, -0.05 - arm, 0.15]} b={[-0.95, -0.55 - arm, 0.4]} r={0.13} mats={mats} />
      <mesh material={mats.glove} position={[-0.96, -0.7 - arm, 0.46]} scale={[0.14, 0.17, 0.12]}>
        <sphereGeometry args={[1, 20, 16]} />
      </mesh>
      {/* legs */}
      <Limb a={[0.24, -0.6, 0]} b={[0.32, -1.25, 0.12]} r={0.18} mats={mats} />
      <Limb a={[0.32, -1.25, 0.12]} b={[0.34, -1.85, -0.05]} r={0.16} mats={mats} />
      <Limb a={[-0.24, -0.6, 0]} b={[-0.3, -1.2, 0.2]} r={0.18} mats={mats} />
      <Limb a={[-0.3, -1.2, 0.2]} b={[-0.36, -1.8, 0.05]} r={0.16} mats={mats} />
      {[
        [0.35, -2.02, 0.03],
        [-0.37, -1.97, 0.12],
      ].map((p, i) => (
        <mesh key={i} material={mats.boot} position={p as [number, number, number]} scale={[0.2, 0.15, 0.3]}>
          <sphereGeometry args={[1, 20, 16]} />
        </mesh>
      ))}
    </group>
  );
};

/** Capsule wall with a round window (the Earth is seen through it). */
export const CapsuleWall: React.FC<{ mats: AstroMats }> = ({ mats }) => {
  const { wall, frame } = useMemo(() => {
    const alpha = document.createElement("canvas");
    alpha.width = alpha.height = 512;
    const g = alpha.getContext("2d")!;
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#000000";
    g.beginPath();
    g.arc(256, 256, 120, 0, Math.PI * 2);
    g.fill();
    const a = new THREE.CanvasTexture(alpha);
    const pc = document.createElement("canvas");
    pc.width = pc.height = 512;
    const p = pc.getContext("2d")!;
    p.fillStyle = "#C9D1DC";
    p.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128)
      for (let x = 0; x < 512; x += 128) {
        p.strokeStyle = "#8C97A6";
        p.lineWidth = 4;
        p.strokeRect(x + 4, y + 4, 120, 120);
        p.fillStyle = "#7E8896";
        for (const [dx, dy] of [[12, 12], [112, 12], [12, 112], [112, 112]]) {
          p.beginPath();
          p.arc(x + dx, y + dy, 4, 0, Math.PI * 2);
          p.fill();
        }
      }
    const pt = new THREE.CanvasTexture(pc);
    pt.colorSpace = THREE.SRGBColorSpace;
    return {
      wall: new THREE.MeshStandardMaterial({ map: pt, alphaMap: a, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide }),
      frame: new THREE.MeshStandardMaterial({ color: "#E8ECF2", metalness: 0.6, roughness: 0.3 }),
    };
  }, []);
  return (
    <group>
      <mesh material={wall}>
        <planeGeometry args={[8.5, 8.5]} />
      </mesh>
      <mesh material={frame} position={[0, 0, 0.05]}>
        <torusGeometry args={[2.0, 0.22, 24, 64]} />
      </mesh>
      <mesh material={frame} position={[0, 0, 0.12]}>
        <torusGeometry args={[2.3, 0.08, 16, 64]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} material={mats.joint} position={[Math.cos((i / 12) * Math.PI * 2) * 2.3, Math.sin((i / 12) * Math.PI * 2) * 2.3, 0.2]}>
          <sphereGeometry args={[0.07, 12, 8]} />
        </mesh>
      ))}
      <mesh material={mats.panel} position={[-3.1, -2.6, 0.2]}>
        <boxGeometry args={[1.6, 1.2, 0.2]} />
      </mesh>
    </group>
  );
};
