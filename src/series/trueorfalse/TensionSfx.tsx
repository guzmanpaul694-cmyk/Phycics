import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, staticFile } from "remotion";

/**
 * Heartbeat frames: one beat every `startGap` frames at `from`, speeding up
 * to every `endGap` frames by `to`.
 */
export const heartbeatFrames = (from: number, to: number, startGap = 27, endGap = 11) => {
  const out: number[] = [];
  let f = from;
  while (f < to) {
    out.push(Math.round(f));
    const p = (f - from) / (to - from);
    f += startGap + (endGap - startGap) * p ** 0.8;
  }
  return out;
};

/**
 * Tension sound: a soft synthesized heartbeat (sfx/heartbeat.wav) that speeds
 * up from `from` and stops dead at `to` (the last beat is cut at `to`).
 */
export const Heartbeat: React.FC<{ from: number; to: number; volume?: number }> = ({ from, to, volume = 0.3 }) => (
  <>
    {heartbeatFrames(from, to).map((at, i, all) => (
      <Sequence key={at} name="Heartbeat" from={at} durationInFrames={Math.max(1, Math.min(16, to - at))}>
        <Audio src={staticFile("sfx/heartbeat.wav")} volume={volume * (0.75 + 0.35 * (i / Math.max(1, all.length - 1)))} />
      </Sequence>
    ))}
  </>
);

/** Big hit on the reveal (sfx/reveal-hit.wav) and a thump on each clue stamp (sfx/stamp.wav). */
export const TofSfx: React.FC<{ reveal: number; clues: ReadonlyArray<number>; hitVolume?: number; stampVolume?: number }> = ({
  reveal,
  clues,
  hitVolume = 0.5,
  stampVolume = 0.3,
}) => (
  <>
    <Sequence name="Reveal hit" from={reveal} durationInFrames={60}>
      <Audio src={staticFile("sfx/reveal-hit.wav")} volume={hitVolume} />
    </Sequence>
    {clues.map((c) => (
      <Sequence key={c} name="Clue stamp" from={c} durationInFrames={12}>
        <Audio src={staticFile("sfx/stamp.wav")} volume={stampVolume} />
      </Sequence>
    ))}
  </>
);
