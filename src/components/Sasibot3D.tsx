import { useEffect, useRef, type RefObject } from "react";
import type * as THREE from "three";
import bodyTextureUrl from "@/assets/sasibot-3d-body.png";
import headWrapUrl from "@/assets/sasibot-3d-head-wrap.png";
import headNormalUrl from "@/assets/sasibot-3d-head-normal.png";
import headRoughUrl from "@/assets/sasibot-3d-head-roughness.png";

type ThreeRuntime = typeof import("three");
type Vec3 = readonly [number, number, number];

interface Sasibot3DProps {
  buttonRef: RefObject<HTMLButtonElement>;
  onReady: (ready: boolean) => void;
}

interface DetailedHeadRig {
  root: THREE.Group;
  headPivot: THREE.Group;
  eyeballs: THREE.Group[];
  upperLids: Array<{ group: THREE.Group; restRotX: number }>;
  lowerLids: Array<{ group: THREE.Group; restRotX: number }>;
  eyebrows: Array<{ mesh: THREE.Mesh; baseY: number }>;
  textures: THREE.Texture[];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const loadTexture = (THREE: ThreeRuntime, url: string, srgb = true) =>
  new Promise<THREE.Texture>((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.needsUpdate = true;
        resolve(texture);
      },
      undefined,
      reject,
    );
  });

/**
 * Generates a high-resolution (1024x512, 2:1 equirectangular) Pixar eyeball texture:
 * warm porcelain sclera with soft rim AO, dark limbal ring, rich chestnut-amber
 * radial iris fibers, deep pupil, and crisp dual studio catchlights.
 */
const createEyeballTexture = (THREE: ThreeRuntime): THREE.CanvasTexture => {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Warm ivory sclera base with gentle ambient occlusion shadowing toward the back.
    const scleraGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 55, w * 0.5, h * 0.5, 290);
    scleraGrad.addColorStop(0, "#fdfaf6");
    scleraGrad.addColorStop(0.55, "#f7f1ea");
    scleraGrad.addColorStop(0.85, "#e6dad0");
    scleraGrad.addColorStop(1, "#ccb9ab");
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const irisR = 78;
    const pupilR = 39;

    // Soft subtle sclera shadow framing the iris edge.
    const outerHalo = ctx.createRadialGradient(cx, cy, irisR - 4, cx, cy, irisR + 12);
    outerHalo.addColorStop(0, "rgba(42, 24, 16, 0.25)");
    outerHalo.addColorStop(1, "rgba(42, 24, 16, 0)");
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR + 12, 0, Math.PI * 2);
    ctx.fill();

    // Rich dark chestnut-brown iris base gradient.
    const irisGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.7, cx, cy, irisR);
    irisGrad.addColorStop(0, "#241108");
    irisGrad.addColorStop(0.32, "#592e16");
    irisGrad.addColorStop(0.68, "#43200f");
    irisGrad.addColorStop(0.88, "#291208");
    irisGrad.addColorStop(1, "#140905");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Delicate radial iris fiber striations (deterministic warm amber & espresso fibers).
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, irisR - 3, 0, Math.PI * 2);
    ctx.clip();

    let seed = 107;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 140; i += 1) {
      const angle = (i / 140) * Math.PI * 2 + (rand() - 0.5) * 0.04;
      const rStart = pupilR + 2 + rand() * 8;
      const rEnd = irisR - 5 - rand() * 8;
      const bright = rand();
      ctx.strokeStyle =
        bright > 0.55
          ? `rgba(138, 76, 36, ${0.18 + rand() * 0.28})`
          : `rgba(26, 11, 5, ${0.22 + rand() * 0.26})`;
      ctx.lineWidth = 1.2 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * rStart, cy + Math.sin(angle) * rStart);
      ctx.lineTo(cx + Math.cos(angle) * rEnd, cy + Math.sin(angle) * rEnd);
      ctx.stroke();
    }

    // Subtle warm golden-amber lower bounce glow (classic Pixar eye warmth!).
    const bounceGrad = ctx.createRadialGradient(cx, cy + 36, 4, cx, cy + 34, 48);
    bounceGrad.addColorStop(0, "rgba(168, 96, 48, 0.42)");
    bounceGrad.addColorStop(1, "rgba(168, 96, 48, 0)");
    ctx.fillStyle = bounceGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper eyelid cast shadow across the top of the iris.
    const lidShadow = ctx.createLinearGradient(cx, cy - irisR, cx, cy + 10);
    lidShadow.addColorStop(0, "rgba(18, 9, 5, 0.46)");
    lidShadow.addColorStop(0.45, "rgba(18, 9, 5, 0.12)");
    lidShadow.addColorStop(1, "rgba(18, 9, 5, 0)");
    ctx.fillStyle = lidShadow;
    ctx.fillRect(cx - irisR, cy - irisR, irisR * 2, irisR * 1.3);
    ctx.restore();

    // Deep velvety pupil.
    const pupilGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, pupilR);
    pupilGrad.addColorStop(0, "#050404");
    pupilGrad.addColorStop(0.86, "#0b0706");
    pupilGrad.addColorStop(1, "rgba(14, 8, 6, 0.85)");
    ctx.fillStyle = pupilGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp Pixar dual specular catchlights.
    ctx.fillStyle = "rgba(255, 253, 250, 0.94)";
    ctx.beginPath();
    ctx.ellipse(cx - 24, cy - 22, 13.5, 11.5, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 248, 240, 0.62)";
    ctx.beginPath();
    ctx.arc(cx + 22, cy + 20, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
};

/**
 * Generates high-resolution directional hair-strand albedo and Sobel tangent-space
 * RGB normal maps so the 3D sculpted hair locks catch silky anisotropic highlights.
 */
const createHairStrandTextures = (THREE: ThreeRuntime) => {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext("2d");

  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext("2d");

  if (cCtx && hCtx && nCtx) {
    cCtx.fillStyle = "#151211";
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "#787878";
    hCtx.fillRect(0, 0, size, size);

    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Multi-layered hair strands (broad clumps + medium locks + fine glistening strands).
    for (let i = 0; i < 620; i += 1) {
      const yBase = rand() * size;
      const amp = 3 + rand() * 14;
      const freq = (1 + Math.floor(rand() * 2)) * ((Math.PI * 2) / size);
      const phase = rand() * Math.PI * 2;
      const isHighlight = rand() > 0.84;
      const shade = isHighlight ? Math.floor(42 + rand() * 22) : Math.floor(14 + rand() * 26);
      const warm = Math.floor(rand() * 7);
      const hVal = Math.floor(68 + rand() * 138);
      const width = i < 140 ? 2.4 + rand() * 2.6 : 0.75 + rand() * 1.65;

      cCtx.strokeStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.55)}, ${shade})`;
      cCtx.lineWidth = width;
      hCtx.strokeStyle = `rgb(${hVal}, ${hVal}, ${hVal})`;
      hCtx.lineWidth = width;

      cCtx.beginPath();
      hCtx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const y = yBase + Math.sin(x * freq + phase) * amp;
        if (x === 0) {
          cCtx.moveTo(x, y);
          hCtx.moveTo(x, y);
        } else {
          cCtx.lineTo(x, y);
          hCtx.lineTo(x, y);
        }
      }
      cCtx.stroke();
      hCtx.stroke();
    }

    // Bake tangent-space RGB normal map from the hair strand heightfield.
    const hImg = hCtx.getImageData(0, 0, size, size).data;
    const nImg = nCtx.createImageData(size, size);
    const strength = 2.4;

    for (let y = 0; y < size; y += 1) {
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;
      for (let x = 0; x < size; x += 1) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;

        const tl = hImg[(ym * size + xm) * 4] / 255;
        const tc = hImg[(ym * size + x) * 4] / 255;
        const tr = hImg[(ym * size + xp) * 4] / 255;
        const ml = hImg[(y * size + xm) * 4] / 255;
        const mr = hImg[(y * size + xp) * 4] / 255;
        const bl = hImg[(yp * size + xm) * 4] / 255;
        const bc = hImg[(yp * size + x) * 4] / 255;
        const br = hImg[(yp * size + xp) * 4] / 255;

        const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
        const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
        const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);

        const idx = (y * size + x) * 4;
        nImg.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(2.4, 2.4);

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2.4, 2.4);

  return { colorMap, normalMap };
};

/**
 * Builds a high-resolution (112x84) closed, anatomically sculpted 3D Pixar caricature head
 * with deep sculpted eye orbits (cradling real 3D eyeballs), projecting 3D nose + nostrils,
 * cheekbones, sculpted 3D mustache/lips/beard relief, and front-centered spherical UVs.
 */
const createDetailedHeadGeometry = (
  THREE: ThreeRuntime,
  baseRx: number,
  baseRy: number,
  baseRz: number,
): THREE.BufferGeometry => {
  const cols = 112;
  const rows = 84;
  const vertexCount = (cols + 1) * (rows + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  let vIdx = 0;
  for (let iy = 0; iy <= rows; iy += 1) {
    const vTop = iy / rows;
    const el = (0.5 - vTop) * Math.PI;
    const cosEl = Math.cos(el);
    const sinEl = Math.sin(el);

    for (let ix = 0; ix <= cols; ix += 1) {
      const u = ix / cols;
      const az = (u - 0.5) * 2 * Math.PI;

      const nx = Math.sin(az) * cosEl;
      const ny = sinEl;
      const nz = Math.cos(az) * cosEl;

      // Sculpted Pixar cranial silhouette: broad cheekbones, subtle temple planes, tapered jaw/chin.
      const jawTaper = 1 - 0.14 * smoothstep(-0.18, -0.92, ny);
      const templePlane =
        1 - 0.036 * Math.exp(-(((Math.abs(nx) - 0.74) / 0.22) ** 2) - (((ny - 0.34) / 0.22) ** 2));
      const crownFull = 1 + 0.042 * smoothstep(0.28, 0.86, ny);
      // Subtle mandibular jaw corner fullness below the ears for crisp 3/4 profile definition.
      const jawAngle =
        0.028 * Math.exp(-(((Math.abs(nx) - 0.76) / 0.18) ** 2) - (((ny + 0.44) / 0.22) ** 2));

      let x = nx * baseRx * jawTaper * templePlane * crownFull + Math.sign(nx) * jawAngle;
      let y = ny * baseRy;
      let z = nz * baseRz;

      if (nz > 0) {
        const frontMask = smoothstep(0.05, 0.38, nz);

        // 1. Deeply sculpted orbital eye sockets cradling our real 3D eyeballs cleanly!
        const orbitL = Math.exp(-(((nx + 0.4) / 0.175) ** 2) - (((ny - 0.048) / 0.11) ** 2));
        const orbitR = Math.exp(-(((nx - 0.4) / 0.175) ** 2) - (((ny - 0.048) / 0.11) ** 2));
        // Raised brow bone ridge & subtle lower orbital rim framing each 3D eye.
        const browL = Math.exp(-(((nx + 0.39) / 0.24) ** 2) - (((ny - 0.285) / 0.105) ** 2));
        const browR = Math.exp(-(((nx - 0.39) / 0.24) ** 2) - (((ny - 0.285) / 0.105) ** 2));
        const glabella = Math.exp(-((nx / 0.095) ** 2) - (((ny - 0.21) / 0.1) ** 2));
        const lowerOrbRimL = Math.exp(-(((nx + 0.4) / 0.19) ** 2) - (((ny + 0.075) / 0.052) ** 2));
        const lowerOrbRimR = Math.exp(-(((nx - 0.4) / 0.19) ** 2) - (((ny + 0.075) / 0.052) ** 2));

        z +=
          ((browL + browR) * 0.038 -
            glabella * 0.012 -
            (orbitL + orbitR) * 0.074 +
            (lowerOrbRimL + lowerOrbRimR) * 0.018) *
          frontMask;

        // 2. Crisp projecting 3D Pixar nose: nasal bridge, plush rounded tip, alar wings & philtrum.
        const noseTip = Math.exp(-((nx / 0.15) ** 2) - (((ny + 0.215) / 0.125) ** 2));
        const noseBridge =
          Math.exp(-((nx / 0.082) ** 2)) *
          smoothstep(-0.22, -0.03, ny) *
          (1 - smoothstep(0.06, 0.22, ny));
        const nostrilL = Math.exp(-(((nx + 0.155) / 0.082) ** 2) - (((ny + 0.24) / 0.068) ** 2));
        const nostrilR = Math.exp(-(((nx - 0.155) / 0.082) ** 2) - (((ny + 0.24) / 0.068) ** 2));
        const alarGrooveL = Math.exp(-(((nx + 0.23) / 0.048) ** 2) - (((ny + 0.23) / 0.075) ** 2));
        const alarGrooveR = Math.exp(-(((nx - 0.23) / 0.048) ** 2) - (((ny + 0.23) / 0.075) ** 2));
        const philtrum = Math.exp(-((nx / 0.06) ** 2) - (((ny + 0.355) / 0.058) ** 2));

        z += (noseTip * 0.162 + noseBridge * 0.068 + (nostrilL + nostrilR) * 0.048) * frontMask;
        z -= ((alarGrooveL + alarGrooveR) * 0.018 + philtrum * 0.012) * frontMask;
        y -= noseTip * 0.014 * frontMask;

        // 3. Sculpted cheekbones & warm rounded Pixar apple-cheeks.
        const zygomaL = Math.exp(-(((nx + 0.62) / 0.22) ** 2) - (((ny + 0.08) / 0.16) ** 2));
        const zygomaR = Math.exp(-(((nx - 0.62) / 0.22) ** 2) - (((ny + 0.08) / 0.16) ** 2));
        const cheekL = Math.exp(-(((nx + 0.5) / 0.24) ** 2) - (((ny + 0.22) / 0.2) ** 2));
        const cheekR = Math.exp(-(((nx - 0.5) / 0.24) ** 2) - (((ny + 0.22) / 0.2) ** 2));
        const cheekVolume = ((zygomaL + zygomaR) * 0.03 + (cheekL + cheekR) * 0.048) * frontMask;
        x += Math.sign(nx) * cheekVolume * 0.52;
        z += cheekVolume;

        // 4. Sculpted 3D mustache arch, recessed smile crease, corner dimples, lower lip & 3D bearded chin!
        const mustache = Math.exp(-((nx / 0.29) ** 2) - (((ny + 0.425) / 0.07) ** 2));
        const smileLine = Math.exp(-((nx / 0.265) ** 2) - (((ny + 0.505) / 0.035) ** 2));
        const cornerL = Math.exp(-(((nx + 0.275) / 0.055) ** 2) - (((ny + 0.485) / 0.055) ** 2));
        const cornerR = Math.exp(-(((nx - 0.275) / 0.055) ** 2) - (((ny + 0.485) / 0.055) ** 2));
        const lowerLip = Math.exp(-((nx / 0.195) ** 2) - (((ny + 0.575) / 0.068) ** 2));
        const soulPatch = Math.exp(-((nx / 0.115) ** 2) - (((ny + 0.675) / 0.065) ** 2));
        const chinBeard = Math.exp(-((nx / 0.34) ** 2) - (((ny + 0.81) / 0.19) ** 2));
        // Subtle 3D jawline beard thickness wrapping from chin back along cheeks.
        const jawBeardPad =
          (1 - smoothstep(-0.24, -0.44, ny)) *
          (1 - smoothstep(0.55, 0.92, Math.abs(nx))) *
          0.022;

        z +=
          (mustache * 0.036 -
            smileLine * 0.022 -
            (cornerL + cornerR) * 0.015 +
            lowerLip * 0.038 +
            soulPatch * 0.016 +
            chinBeard * 0.056 +
            jawBeardPad) *
          frontMask;
        y -= chinBeard * 0.03 * frontMask;
      }

      // Full occipital skull curve behind the ears.
      if (nz < 0) {
        const backCurve = smoothstep(0.0, -0.65, nz) * (1 - smoothstep(0.52, 0.96, Math.abs(ny)));
        z -= backCurve * 0.042;
      }

      positions[vIdx * 3] = x;
      positions[vIdx * 3 + 1] = y;
      positions[vIdx * 3 + 2] = z;
      uvs[vIdx * 2] = u;
      uvs[vIdx * 2 + 1] = 1 - vTop;
      vIdx += 1;
    }
  }

  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const a = iy * (cols + 1) + ix;
      const b = (iy + 1) * (cols + 1) + ix;
      const c = (iy + 1) * (cols + 1) + (ix + 1);
      const d = iy * (cols + 1) + (ix + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

/**
 * Continuously sculpted volumetric 3D wavy hair crown wrapping forehead hairline,
 * temples, and back nape with directional multi-frequency wave ridges.
 */
const createSculptedHairCrownGeometry = (
  THREE: ThreeRuntime,
  baseRx: number,
  baseRy: number,
  baseRz: number,
): THREE.BufferGeometry => {
  const cols = 80;
  const rows = 48;
  const vertexCount = (cols + 1) * (rows + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  let vIdx = 0;
  for (let iy = 0; iy <= rows; iy += 1) {
    const v = iy / rows;
    for (let ix = 0; ix <= cols; ix += 1) {
      const u = ix / cols;
      const az = (u - 0.5) * 2 * Math.PI;
      const absAz = Math.abs(az);

      // Curved natural hairline edge: aligns precisely with the forehead hairline (+0.82 rad),
      // dips cleanly around the temples above the 3D ears, and wraps low across the nape.
      const templeDip = smoothstep(0.62, 1.22, absAz);
      const backDrop = smoothstep(1.38, 2.25, absAz);
      const frontWavePart = 0.05 * Math.sin(az * 2.4 + 0.55) * (1 - templeDip);
      const edgeEl = 0.82 + frontWavePart - 0.78 * templeDip - 0.58 * backDrop;

      const el = (Math.PI / 2) * (1 - v) + edgeEl * v;
      const cosEl = Math.cos(el);
      const sinEl = Math.sin(el);

      const nx = Math.sin(az) * cosEl;
      const ny = sinEl;
      const nz = Math.cos(az) * cosEl;

      const edgeTaper = 1 - smoothstep(0.75, 1.0, v);
      const topLift = smoothstep(0.14, 0.92, ny);
      const sideFullness = smoothstep(0.55, 1.45, absAz) * (1 - smoothstep(0.64, 1.0, v));

      // Multi-frequency sculpted hair waves flowing organically left-to-right.
      const wave1 = Math.sin(az * 5.4 + v * 6.8 - 0.7) * 0.036;
      const wave2 = Math.sin(az * 12.0 - v * 8.4 + 1.2) * 0.017;
      const wave3 = Math.cos(nx * 10.2 + nz * 6.8) * 0.024 * topLift;
      const crownSwell = 0.044 + topLift * 0.135 + sideFullness * 0.052 + wave1 + wave2 + wave3;
      const thickness = crownSwell * edgeTaper + 0.008;

      const x = nx * (baseRx + thickness * 0.94);
      const y = ny * (baseRy + thickness * 1.18) + topLift * 0.042 * edgeTaper;
      const z = nz * (baseRz + thickness * 0.95) - 0.015;

      positions[vIdx * 3] = x;
      positions[vIdx * 3 + 1] = y;
      positions[vIdx * 3 + 2] = z;
      uvs[vIdx * 2] = u * 2.6;
      uvs[vIdx * 2 + 1] = v * 1.8;
      vIdx += 1;
    }
  }

  for (let iy = 0; iy < rows; iy += 1) {
    for (let ix = 0; ix < cols; ix += 1) {
      const a = iy * (cols + 1) + ix;
      const b = (iy + 1) * (cols + 1) + ix;
      const c = (iy + 1) * (cols + 1) + (ix + 1);
      const d = iy * (cols + 1) + (ix + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

/**
 * Builds a sleek, sculpted, tapered 3D hair lock or eyebrow with an organic ridged
 * oval cross-section and feathered pointed tips (outward CCW normals).
 */
const createTaperedHairLockGeometry = (
  THREE: ThreeRuntime,
  controlPoints: Vec3[],
  maxRadiusX: number,
  maxRadiusY: number,
  lengthSegments = 28,
  radialSegments = 14,
  twistTurns = 0.25,
): THREE.BufferGeometry => {
  const curve = new THREE.CatmullRomCurve3(controlPoints.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(lengthSegments, false);
  const vertexCount = (lengthSegments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const offset = new THREE.Vector3();

  let vIdx = 0;
  for (let i = 0; i <= lengthSegments; i += 1) {
    const t = i / lengthSegments;
    curve.getPointAt(t, pt);
    // Feathered taper at both ends, fuller sculpted body through the center.
    const taper = Math.pow(Math.sin(t * Math.PI), 0.58);
    const twist = t * Math.PI * 2 * twistTurns;
    const rx = maxRadiusX * taper;
    const ry = maxRadiusY * taper;
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j += 1) {
      const theta = (j / radialSegments) * Math.PI * 2;
      // Subtle fluted hair-clump groove along the cross-section so each lock catches crisp streaks!
      const flute = 1 + 0.1 * Math.cos(theta * 3);
      const a = theta + twist;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);

      offset
        .copy(N)
        .multiplyScalar(cosA * rx * flute)
        .addScaledVector(B, sinA * ry * flute);

      positions[vIdx * 3] = pt.x + offset.x;
      positions[vIdx * 3 + 1] = pt.y + offset.y;
      positions[vIdx * 3 + 2] = pt.z + offset.z;
      uvs[vIdx * 2] = t * 2.0;
      uvs[vIdx * 2 + 1] = j / radialSegments;
      vIdx += 1;
    }
  }

  for (let i = 0; i < lengthSegments; i += 1) {
    for (let j = 0; j < radialSegments; j += 1) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

/**
 * Anatomically detailed stylized 3D ear: outer C-helix, antihelix ridge,
 * shaded concha bowl, tragus, and rounded earlobe.
 */
const createDetailedEar = (
  THREE: ThreeRuntime,
  side: -1 | 1,
  skinMat: THREE.Material,
  innerMat: THREE.Material,
  sphereGeo: THREE.BufferGeometry,
) => {
  const ear = new THREE.Group();

  const pinna = new THREE.Mesh(sphereGeo, skinMat);
  pinna.scale.set(0.068, 0.142, 0.058);
  pinna.position.set(0, 0, -0.008);
  ear.add(pinna);

  const helix = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.029, 12, 26, Math.PI * 1.48), skinMat);
  helix.scale.set(0.74, 1.32, 0.72);
  helix.rotation.set(0.06, 0, side > 0 ? -Math.PI * 0.74 : Math.PI * 0.26);
  helix.position.set(side * 0.012, 0.006, 0.012);
  ear.add(helix);

  const concha = new THREE.Mesh(sphereGeo, innerMat);
  concha.scale.set(0.044, 0.088, 0.036);
  concha.position.set(side * 0.016, -0.004, 0.02);
  ear.add(concha);

  const antihelix = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.017, 10, 18, Math.PI * 1.12), skinMat);
  antihelix.scale.set(0.65, 1.2, 0.65);
  antihelix.rotation.set(0.04, 0, side > 0 ? -Math.PI * 0.6 : Math.PI * 0.5);
  antihelix.position.set(side * 0.012, 0.005, 0.026);
  ear.add(antihelix);

  const tragus = new THREE.Mesh(sphereGeo, skinMat);
  tragus.scale.set(0.023, 0.036, 0.025);
  tragus.position.set(-side * 0.015, -0.026, 0.036);
  ear.add(tragus);

  const lobe = new THREE.Mesh(sphereGeo, skinMat);
  lobe.scale.set(0.058, 0.062, 0.052);
  lobe.position.set(side * 0.006, -0.1, 0.006);
  ear.add(lobe);

  return ear;
};

const createDetailedRig = (
  THREE: ThreeRuntime,
  bodyTexture: THREE.Texture,
  headColor: THREE.Texture,
  headNormal: THREE.Texture,
  headRough: THREE.Texture,
): DetailedHeadRig => {
  const root = new THREE.Group();
  const { colorMap: hairColorMap, normalMap: hairNormalMap } = createHairStrandTextures(THREE);
  const eyeballTexture = createEyeballTexture(THREE);
  const textures: THREE.Texture[] = [
    bodyTexture,
    headColor,
    headNormal,
    headRough,
    hairColorMap,
    hairNormalMap,
    eyeballTexture,
  ];

  // --- STATIONARY PIXAR CARTOON BODY (Exact waving plaid-shirt body, NEVER rotates) ---
  const planeHeight = 3.72;
  const planeWidth = planeHeight * (864 / 1152);
  const bodyMaterial = new THREE.MeshBasicMaterial({
    map: bodyTexture,
    transparent: true,
    alphaTest: 0.015,
    toneMapped: false,
  });
  const bodyMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeWidth, planeHeight), bodyMaterial);
  bodyMesh.position.set(0, 0, -0.14);
  root.add(bodyMesh);

  // Subtle 3D neck cylinder inside the V-collar so head tilts never expose a gap.
  const neckMat = new THREE.MeshPhysicalMaterial({
    color: 0xa9683f,
    roughness: 0.68,
    metalness: 0.0,
  });
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.3, 28), neckMat);
  neckMesh.position.set(0.005, 0.16, -0.06);
  root.add(neckMesh);

  // --- ULTRA-DETAILED VOLUMETRIC 3D HEAD (ONLY this pivots & rotates toward the cursor) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0.006, 0.175, 0.02);
  root.add(headPivot);

  const headCore = new THREE.Group();
  headCore.position.set(0, 0.525, 0);
  headPivot.add(headCore);

  const baseRx = 0.48;
  const baseRy = 0.565;
  const baseRz = 0.465;

  const headMaterial = new THREE.MeshPhysicalMaterial({
    map: headColor,
    normalMap: headNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: headRough,
    roughness: 1.0,
    metalness: 0.0,
    clearcoat: 0.08,
    clearcoatRoughness: 0.58,
    sheen: 0.24,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color(0xffc2a3),
  });
  const headMesh = new THREE.Mesh(
    createDetailedHeadGeometry(THREE, baseRx, baseRy, baseRz),
    headMaterial,
  );
  headCore.add(headMesh);

  const sphereGeo = new THREE.SphereGeometry(1, 32, 24);

  // Subtle recessed 3D nostrils tucked under the sculpted nose tip (visible when looking up).
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x4a2414, roughness: 0.95 });
  for (const side of [-1, 1]) {
    const nostrilHole = new THREE.Mesh(sphereGeo, nostrilMat);
    nostrilHole.position.set(side * 0.044, -0.155, 0.53);
    nostrilHole.scale.set(0.024, 0.012, 0.022);
    nostrilHole.rotation.set(0.25, side * 0.25, -side * 0.2);
    headCore.add(nostrilHole);
  }

  // --- REAL 3D CURSOR-TRACKING PIXAR EYEBALLS + SCULPTED 3D EYELIDS & LASHES ---
  const eyeballMat = new THREE.MeshPhysicalMaterial({
    map: eyeballTexture,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });
  const lidSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc8557,
    roughness: 0.58,
    metalness: 0.0,
    sheen: 0.22,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffc2a3),
  });
  const lashMat = new THREE.MeshStandardMaterial({
    color: 0x171210,
    roughness: 0.62,
    metalness: 0.04,
  });

  const eyeballs: THREE.Group[] = [];
  const upperLids: DetailedHeadRig["upperLids"] = [];
  const lowerLids: DetailedHeadRig["lowerLids"] = [];

  for (const side of [-1, 1] as const) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.184, 0.03, 0.342);
    // Angle each socket slightly outward to follow the natural curve of the face.
    eyeSocket.rotation.y = side * 0.16;
    headCore.add(eyeSocket);

    // Real rotating 3D eyeball sphere (rotated -pi/2 so texture center u=0.5 faces +Z!).
    const eyeballPivot = new THREE.Group();
    const eyeballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 36, 28), eyeballMat);
    eyeballMesh.rotation.y = -Math.PI / 2;
    eyeballPivot.add(eyeballMesh);
    eyeSocket.add(eyeballPivot);
    eyeballs.push(eyeballPivot);

    // Sculpted 3D Upper Eyelid Hood + curved dark upper eyelash rim.
    const upperLidPivot = new THREE.Group();
    const upperLidGeo = new THREE.SphereGeometry(0.102, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const upperLidMesh = new THREE.Mesh(upperLidGeo, lidSkinMat);
    upperLidPivot.add(upperLidMesh);

    const upperLash = new THREE.Mesh(
      new THREE.TorusGeometry(0.101, 0.0085, 10, 28, Math.PI * 0.9),
      lashMat,
    );
    upperLash.rotation.set(Math.PI / 2, 0, Math.PI * 0.05);
    upperLash.position.set(0, -0.002, 0.004);
    upperLidPivot.add(upperLash);

    const upperRestRotX = -0.58;
    upperLidPivot.rotation.x = upperRestRotX;
    eyeSocket.add(upperLidPivot);
    upperLids.push({ group: upperLidPivot, restRotX: upperRestRotX });

    // Sculpted 3D Lower Eyelid Cushion cradling the bottom curve of the eyeball.
    const lowerLidPivot = new THREE.Group();
    const lowerLidGeo = new THREE.SphereGeometry(
      0.101,
      28,
      14,
      0,
      Math.PI * 2,
      Math.PI * 0.56,
      Math.PI * 0.36,
    );
    const lowerLidMesh = new THREE.Mesh(lowerLidGeo, lidSkinMat);
    lowerLidPivot.add(lowerLidMesh);

    const lowerLash = new THREE.Mesh(
      new THREE.TorusGeometry(0.099, 0.0042, 8, 24, Math.PI * 0.78),
      lashMat,
    );
    lowerLash.rotation.set(Math.PI / 2, 0, Math.PI * 0.11);
    lowerLash.position.set(0, -0.018, 0.002);
    lowerLidPivot.add(lowerLash);

    const lowerRestRotX = 0.36;
    lowerLidPivot.rotation.x = lowerRestRotX;
    eyeSocket.add(lowerLidPivot);
    lowerLids.push({ group: lowerLidPivot, restRotX: lowerRestRotX });
  }

  // --- DETAILED 3D EARS ---
  const earSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc98255,
    roughness: 0.6,
    metalness: 0.0,
    clearcoat: 0.06,
    clearcoatRoughness: 0.68,
    sheen: 0.28,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffb48e),
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0x91512e,
    roughness: 0.78,
  });

  for (const side of [-1, 1] as const) {
    const ear = createDetailedEar(THREE, side, earSkinMat, earInnerMat, sphereGeo);
    ear.position.set(side * (baseRx - 0.012), -0.032, -0.028);
    ear.rotation.set(0.04, -side * 0.28, -side * 0.08);
    headCore.add(ear);
  }

  // --- ULTRA-DETAILED MULTI-LAYER 3D WAVY HAIR & SCULPTED 3D EYEBROWS ---
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairColorMap,
    normalMap: hairNormalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    color: 0xffffff,
    roughness: 0.4,
    metalness: 0.04,
    clearcoat: 0.32,
    clearcoatRoughness: 0.4,
  });

  // Sculpted 3D arched eyebrows that lift subtly on hover!
  const eyebrows: DetailedHeadRig["eyebrows"] = [];
  for (const side of [-1, 1] as const) {
    const browPts: Vec3[] = [
      [side * 0.085, 0.168, 0.448],
      [side * 0.185, 0.182, 0.428],
      [side * 0.282, 0.166, 0.376],
      [side * 0.335, 0.145, 0.322],
    ];
    const browGeo = createTaperedHairLockGeometry(THREE, browPts, 0.026, 0.014, 18, 10, 0.05);
    const browMesh = new THREE.Mesh(browGeo, hairMat);
    headCore.add(browMesh);
    eyebrows.push({ mesh: browMesh, baseY: 0 });
  }

  // Continuous sculpted wavy hair crown cap.
  const hairCrown = new THREE.Mesh(
    createSculptedHairCrownGeometry(THREE, baseRx, baseRy, baseRz),
    hairMat,
  );
  headCore.add(hairCrown);

  // 16 tapered, fluted, multi-layered sculpted 3D wavy locks forming Sasithar's rich hairstyle!
  const sculptedLocks: Array<{ pts: Vec3[]; rx: number; ry: number; twist?: number }> = [
    // Front hairline wavy swoop layers (sweeping left-to-right above natural forehead hairline)
    {
      pts: [[-0.42, 0.38, 0.22], [-0.18, 0.56, 0.31], [0.1, 0.59, 0.27], [0.36, 0.49, 0.15], [0.46, 0.31, 0.02]],
      rx: 0.088,
      ry: 0.062,
      twist: 0.35,
    },
    {
      pts: [[-0.36, 0.42, 0.3], [-0.15, 0.47, 0.37], [0.06, 0.51, 0.35], [0.24, 0.52, 0.28]],
      rx: 0.056,
      ry: 0.04,
      twist: 0.3,
    },
    {
      pts: [[-0.24, 0.46, 0.35], [-0.04, 0.56, 0.34], [0.18, 0.57, 0.29], [0.38, 0.46, 0.17]],
      rx: 0.062,
      ry: 0.044,
      twist: 0.28,
    },
    {
      pts: [[-0.44, 0.35, 0.16], [-0.28, 0.49, 0.28], [-0.08, 0.52, 0.33]],
      rx: 0.052,
      ry: 0.038,
      twist: 0.25,
    },
    // Voluminous layered crown waves
    {
      pts: [[-0.38, 0.5, 0.1], [-0.08, 0.69, 0.14], [0.22, 0.67, 0.08], [0.44, 0.48, -0.05]],
      rx: 0.102,
      ry: 0.074,
      twist: 0.32,
    },
    {
      pts: [[-0.3, 0.58, 0.04], [0.02, 0.72, 0.03], [0.3, 0.62, -0.04], [0.45, 0.42, -0.12]],
      rx: 0.095,
      ry: 0.068,
      twist: 0.28,
    },
    {
      pts: [[-0.41, 0.52, -0.08], [-0.1, 0.71, -0.08], [0.22, 0.66, -0.14], [0.44, 0.45, -0.2]],
      rx: 0.108,
      ry: 0.076,
      twist: 0.3,
    },
    {
      pts: [[-0.22, 0.64, 0.18], [0.06, 0.71, 0.17], [0.31, 0.59, 0.1]],
      rx: 0.068,
      ry: 0.048,
      twist: 0.24,
    },
    {
      pts: [[-0.44, 0.44, 0.02], [-0.26, 0.64, -0.02], [0.04, 0.7, -0.12]],
      rx: 0.076,
      ry: 0.055,
      twist: 0.25,
    },
    // Back-crown & occipital waves (rich 3D thickness during sideways turns!)
    {
      pts: [[-0.38, 0.46, -0.26], [0.0, 0.63, -0.32], [0.38, 0.44, -0.26]],
      rx: 0.106,
      ry: 0.074,
      twist: 0.25,
    },
    {
      pts: [[-0.42, 0.28, -0.32], [0.0, 0.44, -0.4], [0.42, 0.26, -0.32]],
      rx: 0.095,
      ry: 0.068,
      twist: 0.2,
    },
    {
      pts: [[-0.36, 0.1, -0.36], [0.0, 0.22, -0.43], [0.36, 0.08, -0.36]],
      rx: 0.088,
      ry: 0.062,
      twist: 0.18,
    },
    // Sculpted left & right temple waves & tapered sideburns tucking cleanly around the 3D ears
    {
      pts: [[-0.44, 0.42, 0.15], [-0.51, 0.25, 0.09], [-0.48, 0.07, 0.02]],
      rx: 0.062,
      ry: 0.046,
      twist: 0.18,
    },
    {
      pts: [[0.44, 0.42, 0.15], [0.51, 0.25, 0.09], [0.48, 0.07, 0.02]],
      rx: 0.062,
      ry: 0.046,
      twist: 0.18,
    },
    {
      pts: [[-0.46, 0.34, -0.02], [-0.52, 0.16, -0.14], [-0.46, -0.06, -0.22]],
      rx: 0.064,
      ry: 0.048,
      twist: 0.15,
    },
    {
      pts: [[0.46, 0.34, -0.02], [0.52, 0.16, -0.14], [0.46, -0.06, -0.22]],
      rx: 0.064,
      ry: 0.048,
      twist: 0.15,
    },
  ];

  for (const lock of sculptedLocks) {
    const lockMesh = new THREE.Mesh(
      createTaperedHairLockGeometry(THREE, lock.pts, lock.rx, lock.ry, 26, 12, lock.twist ?? 0.25),
      hairMat,
    );
    headCore.add(lockMesh);
  }

  return { root, headPivot, eyeballs, upperLids, lowerLids, eyebrows, textures };
};

const Sasibot3D = ({ buttonRef, onReady }: Sasibot3DProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let disposed = false;
    let animationFrame = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let threeRuntime: ThreeRuntime | null = null;
    let loadedTextures: THREE.Texture[] = [];
    let resizeObserver: ResizeObserver | null = null;
    let removeInputListeners: (() => void) | undefined;
    let resumeAnimation: (() => void) | undefined;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    let idleHandle: number | undefined;
    let fallbackTimer: number | undefined;
    const button = buttonRef.current;
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let lastPointerMoveAt = 0;
    let hovering = false;

    const initialize = async () => {
      try {
        const THREE = await import("three");
        const [bodyTex, headColorTex, headNormalTex, headRoughTex] = await Promise.all([
          loadTexture(THREE, bodyTextureUrl, true),
          loadTexture(THREE, headWrapUrl, true),
          loadTexture(THREE, headNormalUrl, false),
          loadTexture(THREE, headRoughUrl, false),
        ]);
        if (disposed || !canvasRef.current || !button) {
          bodyTex.dispose();
          headColorTex.dispose();
          headNormalTex.dispose();
          headRoughTex.dispose();
          return;
        }
        threeRuntime = THREE;

        const canvas = canvasRef.current;
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        });
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.02;

        scene = new THREE.Scene();

        // Warm Pixar 3-point studio lighting + crisp blue rim highlight on the 3D hair & ears.
        scene.add(new THREE.HemisphereLight(0xfff9f2, 0x30333d, 1.38));
        const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.35);
        keyLight.position.set(-2.6, 4.6, 5.4);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0xa8c6ff, 1.2);
        rimLight.position.set(3.6, 3.0, -3.2);
        scene.add(rimLight);
        const fillLight = new THREE.DirectionalLight(0xffe7d1, 0.56);
        fillLight.position.set(3.2, 1.4, 3.4);
        scene.add(fillLight);

        const camera = new THREE.PerspectiveCamera(26, 9 / 16, 0.1, 40);
        camera.position.set(0, 0.04, 8.95);
        camera.lookAt(0, 0.04, 0);

        const rig = createDetailedRig(THREE, bodyTex, headColorTex, headNormalTex, headRoughTex);
        loadedTextures = rig.textures;
        scene.add(rig.root);

        const resize = () => {
          if (!renderer || !canvasRef.current) return;
          const { width, height } = canvasRef.current.getBoundingClientRect();
          if (width <= 0 || height <= 0) return;
          const maxPixelRatio = window.matchMedia("(pointer: coarse)").matches ? 1.35 : 2;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPixelRatio));
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };

        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        window.addEventListener("resize", resize);
        resize();

        const updatePointer = (event: PointerEvent) => {
          pointerX = event.clientX;
          pointerY = event.clientY;
          lastPointerMoveAt = performance.now();
        };
        const updateTouch = (event: TouchEvent) => {
          const touch = event.touches[0] ?? event.changedTouches[0];
          if (!touch) return;
          pointerX = touch.clientX;
          pointerY = touch.clientY;
          lastPointerMoveAt = performance.now();
        };
        const onEnter = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          hovering = true;
          updatePointer(event);
        };
        const onLeave = (event: PointerEvent) => {
          if (event.pointerType === "mouse") hovering = false;
        };
        window.addEventListener("pointermove", updatePointer, { passive: true });
        window.addEventListener("pointerdown", updatePointer, { passive: true });
        window.addEventListener("touchstart", updateTouch, { passive: true });
        window.addEventListener("touchmove", updateTouch, { passive: true });
        window.addEventListener("touchend", updateTouch, { passive: true });
        button.addEventListener("pointerenter", onEnter);
        button.addEventListener("pointerleave", onLeave);
        removeInputListeners = () => {
          window.removeEventListener("resize", resize);
          window.removeEventListener("pointermove", updatePointer);
          window.removeEventListener("pointerdown", updatePointer);
          window.removeEventListener("touchstart", updateTouch);
          window.removeEventListener("touchmove", updateTouch);
          window.removeEventListener("touchend", updateTouch);
          button.removeEventListener("pointerenter", onEnter);
          button.removeEventListener("pointerleave", onLeave);
        };

        const clock = new THREE.Clock();
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let elapsed = 0;
        let nextBlink = 3.2;

        const animate = () => {
          if (!renderer || !scene || disposed || document.hidden) {
            animationFrame = 0;
            return;
          }
          animationFrame = window.requestAnimationFrame(animate);
          const delta = Math.min(clock.getDelta(), 0.05);
          elapsed += delta;

          const bounds = button.getBoundingClientRect();
          const centerX = bounds.left + bounds.width / 2;
          const eyeLineY = bounds.top + bounds.height * 0.28;
          const horizontalDepth = Math.max(bounds.width * 2.1, window.innerWidth * 0.085);
          const verticalDepth = Math.max(bounds.height * 0.9, window.innerHeight * 0.085);

          // Blend gentle idle look-around when idle; lock cleanly onto cursor on pointer move.
          const idleSeconds = lastPointerMoveAt ? (performance.now() - lastPointerMoveAt) / 1000 : 10;
          const idleWeight = reducedMotion ? 0 : smoothstep(3.5, 5.5, idleSeconds);

          const cursorYaw = clamp(Math.atan2(pointerX - centerX, horizontalDepth), -0.68, 0.68);
          const cursorPitch = clamp(Math.atan2(pointerY - eyeLineY, verticalDepth), -0.42, 0.42);
          const idleYaw = Math.sin(elapsed * 0.85) * 0.32;
          const idlePitch = Math.sin(elapsed * 1.18) * 0.085;

          const lookYaw = cursorYaw * (1 - idleWeight) + idleYaw * idleWeight;
          const lookPitch = cursorPitch * (1 - idleWeight) + idlePitch * idleWeight;
          const headRoll = -lookYaw * 0.12;

          const headSmooth = reducedMotion ? 1 : 1 - Math.exp(-8.5 * delta);
          const eyeSmooth = reducedMotion ? 1 : 1 - Math.exp(-15 * delta);

          // ONLY the 3D head rotates; the Pixar cartoon body remains stationary!
          rig.headPivot.rotation.y += (lookYaw * 0.78 - rig.headPivot.rotation.y) * headSmooth;
          rig.headPivot.rotation.x += (lookPitch * 0.78 - rig.headPivot.rotation.x) * headSmooth;
          rig.headPivot.rotation.z += (headRoll - rig.headPivot.rotation.z) * headSmooth;

          // 3D eyeballs dart smoothly ahead of the head turn to lock directly onto your cursor!
          const targetEyeYaw = clamp(lookYaw * 0.36, -0.28, 0.28);
          const targetEyePitch = clamp(lookPitch * 0.34, -0.2, 0.2);
          for (const eyeball of rig.eyeballs) {
            eyeball.rotation.y += (targetEyeYaw - eyeball.rotation.y) * eyeSmooth;
            eyeball.rotation.x += (targetEyePitch - eyeball.rotation.x) * eyeSmooth;
          }

          // Subtle expressive 3D eyebrow raise when hovering or glancing upward.
          const targetBrowLift = (hovering ? 0.011 : 0) + Math.max(0, -lookPitch) * 0.014;
          for (const brow of rig.eyebrows) {
            brow.mesh.position.y += (brow.baseY + targetBrowLift - brow.mesh.position.y) * headSmooth;
          }

          // Natural coordinated 3D eyelid blink (upper lid sweeps down, lower lid nudges up slightly).
          let blink = 0;
          if (!reducedMotion) {
            const blinkTime = elapsed - nextBlink;
            if (blinkTime >= 0 && blinkTime <= 0.16) {
              blink = Math.sin((blinkTime / 0.16) * Math.PI);
            } else if (blinkTime > 0.16) {
              nextBlink = elapsed + 3.0 + Math.random() * 2.6;
            }
          }
          // Upper lid also subtly follows vertical gaze (opens wider looking up, relaxes looking down).
          const gazeLidOffset = targetEyePitch * 0.42;
          for (const lid of rig.upperLids) {
            lid.group.rotation.x = lid.restRotX + gazeLidOffset + blink * 0.92;
          }
          for (const lid of rig.lowerLids) {
            lid.group.rotation.x = lid.restRotX + gazeLidOffset * 0.25 - blink * 0.18;
          }

          rig.root.scale.setScalar(
            rig.root.scale.x + ((hovering ? 1.045 : 1) - rig.root.scale.x) * headSmooth,
          );

          renderer.render(scene, camera);
        };

        resumeAnimation = () => {
          if (animationFrame || document.hidden) return;
          animationFrame = window.requestAnimationFrame(animate);
        };
        renderer.render(scene, camera);
        onReady(true);
        resumeAnimation();
      } catch {
        // Keep the transparent 3D caricature fallback visible if WebGL is unavailable.
      }
    };

    const cancelPendingInitialization = () => {
      if (idleHandle !== undefined) idleWindow.cancelIdleCallback?.(idleHandle);
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
      idleHandle = undefined;
      fallbackTimer = undefined;
    };
    const scheduleInitialization = () => {
      cancelPendingInitialization();
      if (renderer && scene) {
        onReady(true);
        resumeAnimation?.();
        return;
      }
      if (idleWindow.requestIdleCallback) {
        idleHandle = idleWindow.requestIdleCallback(() => {
          idleHandle = undefined;
          void initialize();
        }, { timeout: 2000 });
      } else {
        fallbackTimer = window.setTimeout(() => {
          fallbackTimer = undefined;
          void initialize();
        }, 800);
      }
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      } else {
        resumeAnimation?.();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    scheduleInitialization();

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cancelPendingInitialization();
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      removeInputListeners?.();
      loadedTextures.forEach((texture) => texture.dispose());
      if (scene && threeRuntime) {
        const geometries = new Set<THREE.BufferGeometry>();
        const materials = new Set<THREE.Material>();
        scene.traverse((object) => {
          if (!(object instanceof threeRuntime!.Mesh)) return;
          geometries.add(object.geometry);
          const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
          objectMaterials.forEach((material) => materials.add(material));
        });
        geometries.forEach((geometry) => geometry.dispose());
        materials.forEach((material) => material.dispose());
      }
      renderer?.dispose();
    };
  }, [buttonRef, onReady]);

  return <canvas ref={canvasRef} className="scroll-robot-canvas" aria-hidden="true" />;
};

export default Sasibot3D;
