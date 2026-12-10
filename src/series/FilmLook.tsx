import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

const GRAIN =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>`,
  );

/**
 * Light colour grade (a bit more contrast and saturation) for whatever is
 * inside, plus a very faint moving film grain on top.
 * `grade={false}` skips the full-screen CSS filter: it costs ~20 % render time
 * with software WebGL, so heavy 3D episodes grade their materials instead.
 */
export const FilmLook: React.FC<{ children: React.ReactNode; grain?: number; grade?: boolean }> = ({
  children,
  grain = 0.06,
  grade = true,
}) => {
  const f = useCurrentFrame();
  const ox = (f * 97) % 240;
  const oy = (f * 61) % 240;
  return (
    <>
      <AbsoluteFill style={{ filter: grade ? "contrast(1.07) saturate(1.14)" : undefined }}>{children}</AbsoluteFill>
      <AbsoluteFill
        style={{
          backgroundImage: `url("${GRAIN}")`,
          backgroundPosition: `${ox}px ${oy}px`,
          opacity: grain,
          pointerEvents: "none",
        }}
      />
    </>
  );
};
