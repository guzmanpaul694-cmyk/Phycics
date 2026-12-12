import React from "react";

export type Mood = "smile" | "wink" | "yawn" | "wow" | "happy" | "surprised" | "cold" | "grumpy";

/** Eye openness with a natural blink every ~2.5 s (per seed). */
export const blinkAt = (f: number, seed: number) => {
  const k = (((f + seed * 37) % 74) + 74) % 74;
  return k < 2 ? 0.12 : k < 4 ? 0.45 : 1;
};

const black = <meshStandardMaterial color="#1A1020" roughness={0.25} />;
const white = <meshBasicMaterial color="#FFFFFF" toneMapped={false} />;

/** Cute cartoon face on the front (+z) of a sphere of radius r. */
export const CuteFace: React.FC<{
  r: number;
  f: number;
  seed: number;
  mood: Mood;
  look?: [number, number];
  cheek?: string;
  sclera?: boolean;
}> = ({ r, f, seed, mood, look = [0, 0], cheek = "#FF7FA0", sclera = false }) => {
  const open = blinkAt(f, seed);
  const eye = (side: -1 | 1) => {
    const x = side * 0.34 * r;
    const y = 0.14 * r;
    const z = r * 0.93;
    const squint = mood === "happy" || mood === "yawn" || (mood === "wink" && side === 1);
    if (squint) {
      return (
        <mesh position={[x, y, z]}>
          <torusGeometry args={[0.11 * r, 0.035 * r, 6, 14, Math.PI]} />
          {black}
        </mesh>
      );
    }
    const big = mood === "wow" || mood === "surprised" ? 1.25 : 1;
    return (
      <group position={[x, y, z]} scale={[1, open, 1]}>
        {sclera && (
          <mesh scale={[1, 1.15, 0.45]}>
            <sphereGeometry args={[0.2 * r * big, 16, 12]} />
            {white}
          </mesh>
        )}
        <mesh position={[look[0] * 0.07 * r, look[1] * 0.07 * r, sclera ? 0.07 * r : 0]} scale={[1, 1.3, 0.5]}>
          <sphereGeometry args={[(sclera ? 0.1 : 0.12) * r * big, 14, 10]} />
          {black}
        </mesh>
        <mesh position={[look[0] * 0.07 * r + 0.04 * r, look[1] * 0.07 * r + 0.06 * r, (sclera ? 0.13 : 0.07) * r]}>
          <sphereGeometry args={[0.035 * r * big, 8, 6]} />
          {white}
        </mesh>
      </group>
    );
  };
  let mouth: React.ReactNode;
  if (mood === "yawn" || mood === "wow" || mood === "surprised") {
    const s = mood === "yawn" ? [1.1, 1.3] : mood === "wow" ? [0.75, 1.0] : [0.55, 0.7];
    mouth = (
      <group position={[0, -0.3 * r, 0.9 * r]}>
        <mesh scale={[0.2 * r * s[0], 0.2 * r * s[1], 0.08 * r]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#6B1630" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.09 * r * s[1], 0.04 * r]} scale={[0.12 * r * s[0], 0.06 * r, 0.05 * r]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#FF6F8E" roughness={0.6} />
        </mesh>
      </group>
    );
  } else if (mood === "cold") {
    // chattering wavy mouth
    mouth = (
      <group position={[0, -0.24 * r, 0.92 * r]} rotation={[0, 0, Math.sin(f * 1.7) * 0.15]}>
        {[-1, 0, 1].map((k) => (
          <mesh key={k} position={[k * 0.1 * r, (k % 2 ? 1 : -1) * 0.02 * r, 0]} rotation={[0, 0, k % 2 ? Math.PI : 0]}>
            <torusGeometry args={[0.055 * r, 0.025 * r, 6, 10, Math.PI]} />
            {black}
          </mesh>
        ))}
      </group>
    );
  } else if (mood === "grumpy") {
    // offended frown (an upside-down smile), a bit lower on the face
    mouth = (
      <mesh position={[0, -0.33 * r, 0.92 * r]} rotation={[-0.1, 0, 0]}>
        <torusGeometry args={[0.15 * r, 0.04 * r, 8, 18, Math.PI]} />
        {black}
      </mesh>
    );
  } else {
    const wide = mood === "happy" || mood === "wink" ? 1.25 : 1;
    mouth = (
      <mesh position={[0, -0.16 * r, 0.93 * r]} rotation={[0.15, 0, Math.PI]}>
        <torusGeometry args={[0.2 * r * wide, 0.04 * r, 8, 18, Math.PI]} />
        {black}
      </mesh>
    );
  }
  return (
    <group>
      {eye(-1)}
      {eye(1)}
      {mouth}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.56 * r, -0.08 * r, 0.8 * r]} scale={[1, 0.6, 0.3]}>
          <sphereGeometry args={[0.13 * r, 12, 8]} />
          <meshBasicMaterial color={cheek} transparent opacity={0.75} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};
