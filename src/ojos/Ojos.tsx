import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  Freeze,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Captions } from "../hielo/Captions";
import { Background, SceneShell } from "../hielo/parts";
import { FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import { Narrator } from "../gamba/Narrator";
import {
  BuildScene,
  EyesScene,
  ExplainScene,
  HookScene,
  OutroScene,
  RecapScene,
  WrongScene,
} from "./scenes";
import { IMPACTS, LOOP_FADE, SCENES, SURPRISES } from "./timings";
import { TOKENS } from "./transcript";

const NARRATION = "ojos.mp3";

type Props = Record<string, unknown>;

/** Duration follows the narration exactly (26.04 s -> 782 frames). */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({
    formats: ALL_FORMATS,
    source: new UrlSource(staticFile(NARRATION)),
  });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return {
    durationInFrames: Math.ceil(durationInSeconds * FPS),
    defaultOutName: "ojos",
  };
};

export const OjosComposition = () => (
  <Composition
    id="Ojos"
    component={OjosVideo}
    durationInFrames={782}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const ORDER = [
  { name: "1. Hook – 3 vs 12", from: SCENES.hook, Scene: HookScene },
  { name: "2. Same punching shrimp", from: SCENES.recap, Scene: RecapScene },
  { name: "3. UV, polarized, eyes", from: SCENES.eyes, Scene: EyesScene },
  { name: "4. Millions of colors?", from: SCENES.build, Scene: BuildScene },
  { name: "5. Wrong", from: SCENES.wrong, Scene: WrongScene },
  { name: "6. Barcode scanner", from: SCENES.explain, Scene: ExplainScene },
  { name: "7. Comment", from: SCENES.outro, Scene: OutroScene },
];

/** Screen shake from all impacts that are still ringing out. */
const useShake = () => {
  const frame = useCurrentFrame();
  let x = 0;
  let y = 0;
  for (const [at, strength] of IMPACTS) {
    const t = frame - at;
    if (t < 0 || t > 24) continue;
    const decay = Math.exp(-t / 5);
    x += Math.sin(t * 2.7) * strength * decay;
    y += Math.cos(t * 3.1) * strength * 0.6 * decay;
  }
  return { x, y };
};

/** The first frame, faded in at the very end so the video loops seamlessly. */
const LoopBack: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ opacity: tween(frame, 0, LOOP_FADE - 1) }}>
      <Freeze frame={0}>
        <Background />
        <HookScene />
      </Freeze>
    </AbsoluteFill>
  );
};

export const OjosVideo: React.FC<Props> = () => {
  const { durationInFrames } = useVideoConfig();
  const shake = useShake();
  const loopStart = durationInFrames - LOOP_FADE;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px)` }}>
        <Background />
        {ORDER.map(({ name, from, Scene }, i) => {
          const duration = (ORDER[i + 1]?.from ?? durationInFrames) - from;
          return (
            <Sequence key={name} name={name} from={from} durationInFrames={duration}>
              <SceneShell duration={duration} enter={i > 0}>
                <Scene />
              </SceneShell>
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Sequence name="Loop back to first frame" from={loopStart}>
        <LoopBack />
      </Sequence>
      <Sequence name="Captions">
        <Captions tokens={TOKENS} hideAfterFrame={loopStart} />
      </Sequence>
      <Narrator tokens={TOKENS} surpriseAt={SURPRISES} quietAfter={loopStart} />
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
