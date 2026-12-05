import { MyComposition } from "./Composition";
import { GambaComposition } from "./gamba/Gamba";
import { OjosComposition } from "./ojos/Ojos";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <GambaComposition />
      <OjosComposition />
    </>
  );
};
