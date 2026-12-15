import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";

/*
 * The Earth from real textures (three.js example set, public/textures/earth):
 * day colour, normal map (bump), ocean specular mask, city lights on the night
 * side, a separate cloud layer that rotates, and a fresnel atmosphere glow.
 */

export type EarthTex = {
  day: THREE.Texture;
  normal: THREE.Texture;
  spec: THREE.Texture;
  lights: THREE.Texture;
  clouds: THREE.Texture;
};

let CACHE: EarthTex | null = null;
const FILES = {
  day: "textures/earth/earth_atmos_2048.jpg",
  normal: "textures/earth/earth_normal_2048.jpg",
  spec: "textures/earth/earth_specular_2048.jpg",
  lights: "textures/earth/earth_lights_2048.png",
  clouds: "textures/earth/earth_clouds_1024.png",
};

/** Loads the Earth textures once (render waits for them). */
export const useEarthTextures = () => {
  const [tex, setTex] = useState<EarthTex | null>(CACHE);
  const [handle] = useState(() => (CACHE ? null : delayRender("earth textures")));
  useEffect(() => {
    if (CACHE || !handle) return;
    const loader = new THREE.TextureLoader();
    const entries = Object.entries(FILES) as [keyof EarthTex, string][];
    Promise.all(entries.map(([, f]) => loader.loadAsync(staticFile(f)))).then((list) => {
      const out = {} as EarthTex;
      entries.forEach(([k], i) => {
        list[i].anisotropy = 8;
        out[k] = list[i];
      });
      CACHE = out;
      setTex(out);
      continueRender(handle);
    });
  }, [handle]);
  return tex;
};

/** Unit vector on the globe for a latitude / longitude (degrees), matching SphereGeometry's UVs. */
export const latLon = (lat: number, lon: number, r = 1): THREE.Vector3 => {
  const phi = ((lon + 180) * Math.PI) / 180;
  const th = ((90 - lat) * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(th) * r, Math.cos(th) * r, Math.sin(phi) * Math.sin(th) * r);
};

const earthVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNo;
  varying vec3 vPosW;
  varying vec3 vNw;
  varying vec3 vTw;
  varying vec3 vBw;
  void main() {
    vUv = uv;
    vNo = normal;
    vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), normal) + vec3(1e-5));
    vec3 B = cross(normal, T);
    vNw = normalize(mat3(modelMatrix) * normal);
    vTw = normalize(mat3(modelMatrix) * T);
    vBw = normalize(mat3(modelMatrix) * B);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPosW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const earthFrag = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D normalMap;
  uniform sampler2D specMap;
  uniform vec3 sunDir;
  uniform float lightsBoost;
  uniform float dayBoost;
  varying vec2 vUv;
  varying vec3 vNo;
  varying vec3 vPosW;
  varying vec3 vNw;
  varying vec3 vTw;
  varying vec3 vBw;
  void main() {
    vec3 Ng = normalize(vNw);
    vec3 nm = texture2D(normalMap, vUv).xyz * 2.0 - 1.0;
    vec3 N = normalize(normalize(vTw) * nm.x * 1.6 + normalize(vBw) * nm.y * 1.6 + Ng * nm.z);
    vec3 V = normalize(cameraPosition - vPosW);
    float ndl = dot(N, sunDir);
    float ndlG = dot(Ng, sunDir);
    vec3 day = texture2D(dayMap, vUv).rgb;
    // a little more saturated, bright blue oceans
    float l = dot(day, vec3(0.3, 0.55, 0.15));
    day = mix(vec3(l), day, 1.25) * vec3(0.98, 1.0, 1.08);
    float dayF = smoothstep(-0.18, 0.22, ndlG);
    vec3 lit = day * (0.32 + 1.15 * max(ndl, 0.0)) * dayBoost;
    float ocean = texture2D(specMap, vUv).r;
    vec3 R = reflect(-sunDir, N);
    float sp = pow(max(dot(R, V), 0.0), 28.0) * ocean * 0.75;
    vec3 lights = texture2D(nightMap, vUv).rgb;
    lights = pow(lights, vec3(0.85)) * vec3(1.25, 0.95, 0.6) * lightsBoost;
    vec3 night = day * 0.16 + vec3(0.03, 0.06, 0.16) + lights * (1.0 - smoothstep(-0.25, 0.08, ndlG));
    vec3 col = mix(night, lit + sp * vec3(1.0, 0.95, 0.85), dayF);
    float fres = pow(1.0 - max(dot(Ng, V), 0.0), 2.6);
    col += vec3(0.35, 0.62, 1.0) * fres * (0.35 + 0.75 * dayF);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const cloudFrag = /* glsl */ `
  uniform sampler2D cloudMap;
  uniform vec3 sunDir;
  uniform float opacity;
  varying vec2 vUv;
  varying vec3 vNw;
  varying vec3 vPosW;
  void main() {
    float a = texture2D(cloudMap, vUv).a;
    vec3 N = normalize(vNw);
    float ndl = dot(N, sunDir);
    float dayF = smoothstep(-0.2, 0.25, ndl);
    vec3 c = vec3(1.0) * (0.25 + 0.95 * max(ndl, 0.0));
    gl_FragColor = vec4(c, a * opacity * (0.25 + 0.75 * dayF));
  }
`;
const cloudVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNw;
  varying vec3 vPosW;
  void main() {
    vUv = uv;
    vNw = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPosW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const atmoVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vPosW;
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vPosW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const atmoFrag = /* glsl */ `
  uniform vec3 sunDir;
  uniform float strength;
  varying vec3 vN;
  varying vec3 vPosW;
  void main() {
    vec3 V = normalize(cameraPosition - vPosW);
    float rim = pow(clamp(1.0 + dot(normalize(vN), V) * 1.0, 0.0, 1.0), 3.0);
    float sun = 0.45 + 0.55 * smoothstep(-0.4, 0.5, dot(normalize(vN), sunDir));
    gl_FragColor = vec4(vec3(0.35, 0.65, 1.0) * rim * sun * strength, rim * sun * strength);
  }
`;

export type EarthLook = { sun: THREE.Vector3; lightsBoost?: number; dayBoost?: number; cloudOpacity?: number; atmo?: number };

export const useEarthMats = (tex: EarthTex | null) =>
  useMemo(() => {
    if (!tex) return null;
    const sun = { value: new THREE.Vector3(1, 0.3, 0.6).normalize() };
    const earth = new THREE.ShaderMaterial({
      uniforms: {
        dayMap: { value: tex.day },
        nightMap: { value: tex.lights },
        normalMap: { value: tex.normal },
        specMap: { value: tex.spec },
        sunDir: sun,
        lightsBoost: { value: 1.4 },
        dayBoost: { value: 1.1 },
      },
      vertexShader: earthVert,
      fragmentShader: earthFrag,
    });
    const clouds = new THREE.ShaderMaterial({
      uniforms: { cloudMap: { value: tex.clouds }, sunDir: sun, opacity: { value: 0.9 } },
      vertexShader: cloudVert,
      fragmentShader: cloudFrag,
      transparent: true,
      depthWrite: false,
    });
    const atmo = new THREE.ShaderMaterial({
      uniforms: { sunDir: sun, strength: { value: 1.2 } },
      vertexShader: atmoVert,
      fragmentShader: atmoFrag,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return { earth, clouds, atmo, sun };
  }, [tex]);

const SPHERE = new THREE.SphereGeometry(1, 160, 112);

/**
 * The globe (radius 1) with clouds and atmosphere. `spin` turns the Earth
 * (radians about y); clouds turn a little faster.
 */
export const Earth: React.FC<{ look: EarthLook; spin: number; cloudSpin: number; children?: React.ReactNode }> = ({ look, spin, cloudSpin, children }) => {
  const tex = useEarthTextures();
  const mats = useEarthMats(tex);
  if (!mats) return null;
  mats.sun.value.copy(look.sun).normalize();
  mats.earth.uniforms.lightsBoost.value = look.lightsBoost ?? 1.4;
  mats.earth.uniforms.dayBoost.value = look.dayBoost ?? 1.1;
  mats.clouds.uniforms.opacity.value = look.cloudOpacity ?? 0.9;
  mats.atmo.uniforms.strength.value = look.atmo ?? 1.2;
  return (
    <group>
      <group rotation={[0, spin, 0]}>
        <mesh geometry={SPHERE} material={mats.earth} />
        {children}
      </group>
      <mesh geometry={SPHERE} material={mats.clouds} rotation={[0, spin + cloudSpin, 0]} scale={1.012} />
      <mesh geometry={SPHERE} material={mats.atmo} scale={1.07} />
    </group>
  );
};

/** Distant stars that drift slowly (rotate with the loop clock). */
export const Stars: React.FC<{ t: number; count?: number }> = ({ t, count = 1400 }) => {
  const { geo, mat } = useMemo(() => {
    let s = 4242;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const u = rnd() * 2 - 1;
      const a = rnd() * Math.PI * 2;
      const r = 60;
      pos[i * 3] = Math.sqrt(1 - u * u) * Math.cos(a) * r;
      pos[i * 3 + 1] = u * r;
      pos[i * 3 + 2] = Math.sqrt(1 - u * u) * Math.sin(a) * r;
      const b = 0.55 + rnd() * 0.45;
      const warm = rnd();
      col[i * 3] = b * (0.85 + 0.15 * warm);
      col[i * 3 + 1] = b * 0.92;
      col[i * 3 + 2] = b * (1.0 - 0.15 * warm);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false });
    return { geo, mat };
  }, [count]);
  return <points geometry={geo} material={mat} rotation={[0.2, t * 0.0012, 0.05]} />;
};
