import { Audio } from "@remotion/media";
import { ALL_FORMATS, Input, UrlSource } from "mediabunny";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { FPS, HEIGHT, WIDTH, tween } from "../hielo/theme";
import { ColdScene, FeelsScene, HighwayScene, HotScene, SameScene, SkinScene } from "./scenes";
import { BoldCaptions } from "./text";
import { COLD_TEXT, IMPACTS, SCENES } from "./timings";
import { TOKENS } from "./transcript";

const NARRATION = "metal.mp3";

type Props = Record<string, unknown>;

/** Duration = narration length exactly (25.73 s -> 772 frames). No intro/outro. */
const calculateMetadata: CalculateMetadataFunction<Props> = async () => {
  const input = new Input({ formats: ALL_FORMATS, source: new UrlSource(staticFile(NARRATION)) });
  const durationInSeconds = await input.computeDuration();
  input.dispose();
  return { durationInFrames: Math.ceil(durationInSeconds * FPS), defaultOutName: "metal" };
};

export const MetalComposition = () => (
  <Composition
    id="Metal"
    component={MetalVideo}
    durationInFrames={772}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    defaultProps={{}}
    calculateMetadata={calculateMetadata}
  />
);

const ORDER = [
  { name: "1. Same temperature?", from: SCENES.same, Scene: SameScene },
  { name: "2. Your skin lies", from: SCENES.skin, Scene: SkinScene },
  { name: "3. Heat leaving", from: SCENES.feels, Scene: FeelsScene },
  { name: "4. Highway vs traffic jam", from: SCENES.highway, Scene: HighwayScene },
  { name: "5. COLD!", from: SCENES.cold, Scene: ColdScene },
  { name: "6. Hot day", from: SCENES.hot, Scene: HotScene },
];

/** Every scene, including frame 0, starts with a quick punch-in zoom. */
const Punch: React.FC<{ children: React.ReactNode; amount: number }> = ({ children, amount }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ transform: `scale(${1 + amount - amount * tween(f, 0, 9)})` }}>{children}</AbsoluteFill>;
};

const useShake = () => {
  const frame = useCurrentFrame();
  let x = 0;
  let y = 0;
  for (const [at, strength] of IMPACTS) {
    const t = frame - at;
    if (t < 0 || t > 20) continue;
    const d = Math.exp(-t / 5);
    x += Math.sin(t * 2.7) * strength * d;
    y += Math.cos(t * 3.1) * strength * 0.6 * d;
  }
  return { x, y };
};

export const MetalVideo: React.FC<Props> = () => {
  const shake = useShake();
  const end = SCENES.hot + 1000;
  return (
    <AbsoluteFill style={{ backgroundColor: "#FFD84D", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${shake.x}px, ${shake.y}px) scale(1.03)` }}>
        {ORDER.map(({ name, from, Scene }, i) => {
          const next = ORDER[i + 1]?.from ?? end;
          return (
            <Sequence key={name} name={name} from={from} durationInFrames={next - from}>
              <Punch amount={i === 0 ? 0.05 : 0.1}>
                <Scene />
              </Punch>
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Sequence name="Captions">
        <BoldCaptions tokens={TOKENS} hide={[COLD_TEXT]} />
      </Sequence>
      <Audio name="Narration" src={staticFile(NARRATION)} />
    </AbsoluteFill>
  );
};
