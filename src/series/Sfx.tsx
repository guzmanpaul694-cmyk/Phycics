import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, staticFile } from "remotion";

/**
 * Series sound effects, synthesized by scripts/sfx.py:
 * a short whoosh on each scene change and a soft pop on caption keywords.
 * Volumes sit at 15-25 % under the narration.
 */
export const SeriesSfx: React.FC<{
  whooshes: ReadonlyArray<number>;
  pops: ReadonlyArray<number>;
  whooshVolume?: number;
  popVolume?: number;
}> = ({ whooshes, pops, whooshVolume = 0.22, popVolume = 0.16 }) => (
  <>
    {whooshes.map((at) => (
      <Sequence key={`w${at}`} name="Whoosh" from={Math.max(0, at - 5)} durationInFrames={14}>
        <Audio src={staticFile("sfx/whoosh.wav")} volume={whooshVolume} />
      </Sequence>
    ))}
    {pops.map((at) => (
      <Sequence key={`p${at}`} name="Pop" from={at} durationInFrames={4}>
        <Audio src={staticFile("sfx/pop.wav")} volume={popVolume} />
      </Sequence>
    ))}
  </>
);
