import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Accent, floatingCubeY, Headline, Vessel, WATER_Y } from "../parts";
import { BEATS } from "../timings";
import { COLORS, easeInOut, FONT, lerp, pop, tween } from "../theme";

const { sinks, waterOpposite } = BEATS.weird;

const WAX_DROP = sinks - 16;
const WAX_IMPACT = WAX_DROP + 14;
const ICE_DROP = waterOpposite - 6;
const ICE_IMPACT = ICE_DROP + 14;

const Label: React.FC<{ x: number; text: string; appear: number }> = ({
  x,
  text,
  appear,
}) => {
  const frame = useCurrentFrame();
  const p = pop(frame, appear, 13);
  return (
    <div
      style={{
        position: "absolute",
        top: 1060,
        left: x - 200,
        width: 400,
        textAlign: "center",
        fontFamily: FONT,
        fontWeight: 900,
        fontSize: 64,
        color: COLORS.white,
        opacity: Math.min(p, 1),
        transform: `scale(${p})`,
      }}
    >
      {text}
    </div>
  );
};

const Badge: React.FC<{
  x: number;
  text: string;
  color: string;
  appear: number;
  arrow: "up" | "down";
}> = ({ x, text, color, appear, arrow }) => {
  const frame = useCurrentFrame();
  const p = pop(frame, appear, 11);
  const bob = Math.sin(frame / 6) * 8 * (arrow === "up" ? -1 : 1);
  return (
    <div
      style={{
        position: "absolute",
        top: 470,
        left: x - 170,
        width: 340,
        display: "flex",
        justifyContent: "center",
        opacity: Math.min(p, 1),
        transform: `scale(${p}) translateY(${bob}px)`,
      }}
    >
      <div
        style={{
          backgroundColor: color,
          color: COLORS.bg,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 46,
          padding: "10px 28px",
          borderRadius: 40,
        }}
      >
        {text} {arrow === "up" ? "↑" : "↓"}
      </div>
    </div>
  );
};

/** 2. Split screen: wax sinks in molten wax, ice floats in water. */
export const WeirdScene: React.FC = () => {
  const frame = useCurrentFrame();

  // Wax: drops in, then slowly sinks to the bottom.
  const waxBottom = 612 - 150 - 12;
  const waxY =
    frame < WAX_IMPACT
      ? floatingCubeY(frame, WAX_DROP)
      : lerp(WATER_Y + 2, waxBottom, tween(frame, WAX_IMPACT, 40, easeInOut));
  const waxWave =
    frame < WAX_IMPACT ? 2 : 2 + 12 * Math.exp(-(frame - WAX_IMPACT) / 12);

  const iceWave =
    frame < ICE_IMPACT ? 2 : 2 + 14 * Math.exp(-(frame - ICE_IMPACT) / 12);
  const rightOn = tween(frame, waterOpposite - 8, 10);
  const divider = tween(frame, 0, 16);
  const focusRight = tween(frame, waterOpposite + 30, 40, easeInOut);

  return (
    <AbsoluteFill>
      <Headline from={4} to={waterOpposite} size={72}>
        Most solids <Accent color={COLORS.orange}>sink</Accent> in their own
        liquid
      </Headline>
      <Headline from={waterOpposite} size={76}>
        Water does the <Accent>opposite</Accent>
      </Headline>

      <AbsoluteFill
        style={{
          transform: `scale(${1 + focusRight * 0.06}) translateX(${-focusRight * 30}px)`,
          transformOrigin: "540px 800px",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 538,
            top: 520,
            width: 4,
            height: 620 * divider,
            backgroundColor: COLORS.white,
            opacity: 0.25,
            borderRadius: 2,
          }}
        />

        {/* Left: wax */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `translateX(${(1 - divider) * -300}px)`,
            opacity: divider * (1 - focusRight * 0.45),
          }}
        >
          <Vessel
            id="wax"
            width={380}
            liquid={COLORS.orange}
            liquidOpacity={0.55}
            solid="wax"
            solidY={waxY}
            waveAmp={waxWave}
            splashFrame={WAX_IMPACT}
            splashColor={COLORS.orange}
            style={{ position: "absolute", left: 80, top: 240 }}
          />
          <Label x={270} text="Wax" appear={8} />
          <Badge
            x={270}
            text="SINKS"
            color={COLORS.orange}
            appear={WAX_IMPACT + 24}
            arrow="down"
          />
        </div>

        {/* Right: water */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `translateX(${(1 - divider) * 300}px)`,
            opacity: divider * (0.35 + 0.65 * rightOn),
          }}
        >
          <Vessel
            id="water"
            width={380}
            liquid={COLORS.water}
            solid="ice"
            solidY={floatingCubeY(frame, ICE_DROP)}
            waveAmp={iceWave}
            splashFrame={ICE_IMPACT}
            style={{ position: "absolute", left: 620, top: 240 }}
          />
          <Label x={810} text="Water" appear={12} />
          <div
            style={{
              position: "absolute",
              left: 760,
              top: 640,
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 120,
              color: COLORS.white,
              opacity: 1 - rightOn,
            }}
          >
            ?
          </div>
          <Badge
            x={810}
            text="FLOATS"
            color={COLORS.gold}
            appear={ICE_IMPACT + 12}
            arrow="up"
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
