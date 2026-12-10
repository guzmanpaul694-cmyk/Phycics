import { MyComposition } from "./Composition";
import { GambaComposition } from "./gamba/Gamba";
import { GeckoComposition } from "./gecko/Gecko";
import { MirrorComposition } from "./mirror/Mirror";
import { CurtainComposition } from "./curtain/Curtain";
import { PopcornComposition } from "./popcorn/Popcorn";
import { CatEyesComposition } from "./cateyes/CatEyes";
import { ChalkboardComposition } from "./chalkboard/Chalkboard";
import { SkyComposition } from "./sciencelies01-sky/Sky";
import { MicrowaveComposition } from "./sciencelies02-microwave/Microwave";
import { BrainfreezeComposition } from "./sciencelies03-brainfreeze/Brainfreeze";
import { MentosComposition } from "./sciencelies04-mentos/Mentos";
import { MetalComposition } from "./metal/Metal";
import { OjosComposition } from "./ojos/Ojos";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <GambaComposition />
      <OjosComposition />
      <MetalComposition />
      <GeckoComposition />
      <MirrorComposition />
      <CurtainComposition />
      <PopcornComposition />
      <CatEyesComposition />
      <ChalkboardComposition />
      <SkyComposition />
      <MicrowaveComposition />
      <BrainfreezeComposition />
      <MentosComposition />
    </>
  );
};
