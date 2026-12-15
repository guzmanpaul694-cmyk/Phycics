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
import { MetalComposition } from "./metal/Metal";
import { OjosComposition } from "./ojos/Ojos";
import { BatsComposition } from "./sciencelies05-bats/Bats";
import { GoldfishCharacterCompositions } from "./sciencelies06-goldfish/Character";
import { GoldfishComposition } from "./sciencelies06-goldfish/Goldfish";
import { LightningComposition } from "./sciencelies07-lightning/Lightning";
import { EmpireStillCompositions } from "./sciencelies07-lightning/Character";
import { BrainStillCompositions } from "./trueorfalse08-brain/Character";
import { BrainComposition } from "./trueorfalse08-brain/Brain";
import { GreatWallComposition } from "./trueorfalse09-greatwall/GreatWall";
import { GreatWallCheckCompositions } from "./trueorfalse09-greatwall/Character";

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
      <BatsComposition />
      <GoldfishComposition />
      <GoldfishCharacterCompositions />
      <LightningComposition />
      <EmpireStillCompositions />
      <BrainComposition />
      <BrainStillCompositions />
      <GreatWallComposition />
      <GreatWallCheckCompositions />
    </>
  );
};
