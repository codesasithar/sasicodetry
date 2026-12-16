import type * as THREE from "three";
import {
  HEAD_DIMS,
  MASCOT_PROJ,
  PIXAR_PALETTE,
  type ThreeRuntime,
  clamp,
  createRng,
  evaluateHairlineEl,
  evaluateHeadSurface,
  lerp,
  smoothstep,
} from "./landmarks";

const loadHtmlImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

const bakeNormalFromHeight = (
  heightBuf: Float32Array,
  width: number,
  height: number,
  strength: number,
  wrapX: boolean,
): ImageData => {
  const out = new ImageData(width, height);
  const dst = out.data;

  for (let y = 0; y < height; y += 1) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(height - 1, y + 1);
    const rowM = ym * width;
    const rowC = y * width;
    const rowP = yp * width;

    for (let x = 0; x < width; x += 1) {
      const xm = wrapX ? (x - 1 + width) % width : Math.max(0, x - 1);
      const xp = wrapX ? (x + 1) % width : Math.min(width - 1, x + 1);

      const tl = heightBuf[rowM + xm];
      const tc = heightBuf[rowM + x];
      const tr = heightBuf[rowM + xp];
      const ml = heightBuf[rowC + xm];
      const mr = heightBuf[rowC + xp];
      const bl = heightBuf[rowP + xm];
      const bc = heightBuf[rowP + x];
      const br = heightBuf[rowP + xp];

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);

      const idx = (rowC + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  return out;
};

/** Bilinear pixel sampler on an RGBA ImageData buffer. */
const sampleBilinear = (
  data: Uint8ClampedArray,
  sw: number,
  sh: number,
  x: number,
  y: number,
  out: [number, number, number, number],
): void => {
  const cx = clamp(x, 0, sw - 1.001);
  const cy = clamp(y, 0, sh - 1.001);
  const x0 = Math.floor(cx);
  const y0 = Math.floor(cy);
  const x1 = Math.min(sw - 1, x0 + 1);
  const y1 = Math.min(sh - 1, y0 + 1);
  const fx = cx - x0;
  const fy = cy - y0;

  const i00 = (y0 * sw + x0) * 4;
  const i10 = (y0 * sw + x1) * 4;
  const i01 = (y1 * sw + x0) * 4;
  const i11 = (y1 * sw + x1) * 4;

  const w00 = (1 - fx) * (1 - fy);
  const w10 = fx * (1 - fy);
  const w01 = (1 - fx) * fy;
  const w11 = fx * fy;

  out[0] = data[i00] * w00 + data[i10] * w10 + data[i01] * w01 + data[i11] * w11;
  out[1] = data[i00 + 1] * w00 + data[i10 + 1] * w10 + data[i01 + 1] * w01 + data[i11 + 1] * w11;
  out[2] = data[i00 + 2] * w00 + data[i10 + 2] * w10 + data[i01 + 2] * w01 + data[i11 + 2] * w11;
  out[3] = data[i00 + 3] * w00 + data[i10 + 3] * w10 + data[i01 + 3] * w01 + data[i11 + 3] * w11;
};

const azElToPx = (az: number, el: number, w: number, h: number): [number, number] => [
  (0.5 + az / (Math.PI * 2)) * w,
  (0.5 - el / Math.PI) * h,
];

/**
 * Generates a high-resolution (1536x768) precision photo-projected 360° Pixar PBR texture suite
 * directly from `sasibot-3d-mascot.png`:
 *  1. Builds a seamless 360° velvety golden-caramel skin + razor-crisp 14,000-fiber groomed
 *     jawline/sideburn/under-chin beard + ear-socket AO + forehead hairline shadow + scalp backing
 *  2. Projects `sasibot-3d-mascot.png` onto the exact sculpted 3D surface `evaluateHeadSurface(az, el)`
 *     and dynamically samples the exact `orbitalSkinRgb` so 3D eyelids match pixel-for-pixel!
 *  3. Softens underlying 2D brows into natural root shading beneath our crisp 3D groomed eyebrows,
 *     refines the smile parting line, corner dimples, underside nostrils, lip satin, & apple blush
 *  4. Overlays mask-guided crisp directional micro-hairs across the projected mustache, soul patch
 *     and chin beard so macro close-ups & 3/4 turns transition seamlessly with crisp 3D hair relief!
 *  5. Derives velvety Pixar matte-satin roughness + multi-scale organic dermal pore & hair normals.
 */
export const createProjectedHeadPBRTextures = async (
  THREE: ThreeRuntime,
  mascotUrl: string,
) => {
  const w = 1536;
  const h = 768;

  const mascotImg = await loadHtmlImage(mascotUrl);
  const sw = mascotImg.naturalWidth || 864;
  const sh = mascotImg.naturalHeight || 1152;
  const srcCanvas = document.createElement("canvas");
  srcCanvas.width = sw;
  srcCanvas.height = sh;
  const srcCtx = srcCanvas.getContext("2d");
  if (!srcCtx) throw new Error("Unable to initialize 2D canvas for mascot projection");
  srcCtx.drawImage(mascotImg, 0, 0, sw, sh);
  const srcData = srcCtx.getImageData(0, 0, sw, sh).data;

  // Helper matching the exact gentle velvety skin de-lighting transform used during projection
  const delightSkin = (sr: number, sg: number, sb: number): [number, number, number] => {
    const lum = (sr * 0.299 + sg * 0.587 + sb * 0.114) / 255;
    const warmness = clamp((sr - sb) / 95, 0, 1);
    const skinLift = warmness * smoothstep(0.18, 0.44, lum);
    const gamma = lerp(1.0, 0.91, skinLift);
    return [
      clamp(Math.pow(sr / 255, gamma) * 255 * (1 + 0.025 * skinLift), 0, 255),
      clamp(Math.pow(sg / 255, gamma) * 255 * (1 + 0.025 * skinLift), 0, 255),
      clamp(Math.pow(sb / 255, gamma) * 255 * (1 + 0.02 * skinLift), 0, 255),
    ];
  };

  // Dynamically sample the exact orbital-rim skin tone around both eyes for 1:1 3D eyelid matching!
  let orbSumR = 0;
  let orbSumG = 0;
  let orbSumB = 0;
  let orbCount = 0;
  const tmpSample: [number, number, number, number] = [0, 0, 0, 0];
  for (const eye of [MASCOT_PROJ.leftEye, MASCOT_PROJ.rightEye]) {
    for (let k = 0; k < 20; k += 1) {
      const ang = (k / 20) * Math.PI * 2;
      const rx = eye.cx + Math.cos(ang) * eye.rx * 1.24;
      const ry = eye.cy + Math.sin(ang) * eye.ry * 1.28;
      sampleBilinear(srcData, sw, sh, rx, ry, tmpSample);
      if (tmpSample[3] > 230) {
        const [dr, dg, db] = delightSkin(tmpSample[0], tmpSample[1], tmpSample[2]);
        orbSumR += dr;
        orbSumG += dg;
        orbSumB += db;
        orbCount += 1;
      }
    }
  }
  const orbitalSkinRgb: [number, number, number] =
    orbCount > 0
      ? [Math.round(orbSumR / orbCount), Math.round(orbSumG / orbCount), Math.round(orbSumB / orbCount)]
      : [223, 152, 104];

  // --- 1. SEAMLESS 360° VELVETY SKIN + CRISP GROOMED SIDE/JAW BEARD + SCALP BACKING CANVAS ---
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const aCtx = albedoCanvas.getContext("2d")!;

  const baseGrad = aCtx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, "#e5a476");
  baseGrad.addColorStop(0.35, "#e5a070");
  baseGrad.addColorStop(0.6, "#db9160");
  baseGrad.addColorStop(0.85, "#c97e4f");
  baseGrad.addColorStop(1.0, "#b46c40");
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, w, h);

  // Subtle warm-terracotta ambient occlusion around ear attachment zones so 3D ears sit grounded!
  for (const side of [-1, 1] as const) {
    const [ex, ey] = azElToPx(side * 1.56, -0.06, w, h);
    const earAO = aCtx.createRadialGradient(ex, ey, 8, ex, ey, 62);
    earAO.addColorStop(0.0, "rgba(128, 62, 34, 0.34)");
    earAO.addColorStop(0.55, "rgba(148, 76, 44, 0.14)");
    earAO.addColorStop(1.0, "rgba(148, 76, 44, 0)");
    aCtx.fillStyle = earAO;
    aCtx.fillRect(ex - 68, ey - 68, 136, 136);
  }

  // Crisp anatomical 360° groomed side-cheek, jawline, sideburn & under-chin beard!
  const rand = createRng(9017);
  const beardEdgeEl = (az: number) => {
    const absAz = Math.abs(az);
    // Curves naturally from front lower cheek up cleanly into sideburns right in front of the ears
    const cheekRise = smoothstep(0.48, 1.3, absAz);
    const cheekLine = lerp(-0.53, -0.19, cheekRise);
    const behindEar = smoothstep(1.48, 1.98, absAz);
    return lerp(cheekLine, -0.76, behindEar);
  };

  // Subtle translucent skin-breathing beard root shadow (NEVER an opaque muddy brown paint slab!)
  const rootOverlay = aCtx.getImageData(0, 0, w, h);
  const roData = rootOverlay.data;
  for (let py = Math.floor(h * 0.44); py < h; py += 1) {
    const el = (0.5 - (py + 0.5) / h) * Math.PI;
    for (let px = 0; px < w; px += 1) {
      const az = ((px + 0.5) / w - 0.5) * Math.PI * 2;
      const absAz = Math.abs(az);
      const edge = beardEdgeEl(az);
      if (el > edge + 0.085) continue;
      // Clean barber-trimmed cheek border fade with deeper root density lower along the jaw & chin
      const upperFade = smoothstep(edge + 0.065, edge - 0.14, el);
      const deepJaw = smoothstep(edge - 0.04, edge - 0.32, el);
      const backFade = 1 - smoothstep(1.64, 2.24, absAz) * 0.68;
      const density = (upperFade * 0.42 + deepJaw * 0.34) * backFade;
      if (density <= 0.008) continue;
      const idx = (py * w + px) * 4;
      roData[idx] = Math.round(lerp(roData[idx], 22, density));
      roData[idx + 1] = Math.round(lerp(roData[idx + 1], 16, density));
      roData[idx + 2] = Math.round(lerp(roData[idx + 2], 12, density));
    }
  }
  aCtx.putImageData(rootOverlay, 0, 0);

  // Separate micro-relief buffer capturing crisp individual beard/mustache hair strands for the normal map!
  const strandReliefCanvas = document.createElement("canvas");
  strandReliefCanvas.width = w;
  strandReliefCanvas.height = h;
  const sCtx = strandReliefCanvas.getContext("2d")!;
  sCtx.fillStyle = "rgb(128,128,128)";
  sCtx.fillRect(0, 0, w, h);
  sCtx.lineCap = "round";
  aCtx.lineCap = "round";

  // 13,500 crisp individual tapered short beard & sideburn hairs wrapping seamlessly 360°!
  for (let i = 0; i < 13500; i += 1) {
    const az = (rand() - 0.5) * Math.PI * 1.76;
    const absAz = Math.abs(az);
    const edge = beardEdgeEl(az);
    const isTransitionStubble = i < 2600;
    const el = isTransitionStubble
      ? edge + (rand() - 0.52) * 0.064
      : edge + 0.01 - rand() * (edge + Math.PI * 0.495);
    if (el < -Math.PI * 0.495) continue;

    const fade = smoothstep(edge + 0.048, edge - 0.045, el);
    const backFade = 1 - smoothstep(1.66, 2.26, absAz) * 0.65;
    const alphaMult = fade * backFade;
    if (alphaMult < 0.06) continue;

    const [px, py] = azElToPx(az, el, w, h);
    const isSideburn = absAz > 1.24 && absAz < 1.54 && el > -0.35;
    const len = isTransitionStubble ? 1.8 + rand() * 2.4 : isSideburn ? 5.2 + rand() * 6.0 : 4.0 + rand() * 6.2;
    // Anatomical growth flow: sideburns straight down, 3/4 cheek/jaw sweeping slightly back-down
    const angle = isSideburn
      ? Math.PI * 0.5 + (rand() - 0.5) * 0.16
      : Math.PI * 0.5 + Math.sign(az) * (0.24 - 0.14 * smoothstep(-0.2, -0.85, el)) + (rand() - 0.5) * 0.24;

    const tone = rand();
    const alpha = (isTransitionStubble ? 0.28 + rand() * 0.36 : 0.52 + rand() * 0.44) * alphaMult;
    aCtx.strokeStyle =
      tone < 0.58
        ? `rgba(14, 10, 8, ${alpha.toFixed(2)})`
        : tone < 0.86
          ? `rgba(26, 19, 15, ${(alpha * 0.92).toFixed(2)})`
          : `rgba(46, 33, 24, ${(alpha * 0.78).toFixed(2)})`;
    const lw = isTransitionStubble ? 0.55 + rand() * 0.5 : 0.72 + rand() * 0.88;
    aCtx.lineWidth = lw;
    aCtx.beginPath();
    aCtx.moveTo(px, py);
    aCtx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    aCtx.stroke();

    const hShade = tone < 0.32 ? 94 : Math.round(154 + rand() * 72);
    sCtx.strokeStyle = `rgba(${hShade},${hShade},${hShade},${(alpha * 0.75).toFixed(2)})`;
    sCtx.lineWidth = lw;
    sCtx.beginPath();
    sCtx.moveTo(px, py);
    sCtx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    sCtx.stroke();
  }

  // Softly feathered dark espresso scalp backing tucked INSIDE the 3D wavy hair perimeter
  for (let pass = 0; pass < 4; pass += 1) {
    const offsetEl = (3 - pass) * 0.022;
    const alpha = pass === 3 ? 0.96 : 0.24 + pass * 0.18;
    aCtx.save();
    aCtx.beginPath();
    aCtx.moveTo(0, 0);
    for (let px = 0; px <= w; px += 6) {
      const az = (px / w - 0.5) * Math.PI * 2;
      const frontRecess = 0.065 * (1 - smoothstep(1.18, 1.48, Math.abs(az)));
      const py = (0.5 - (evaluateHairlineEl(az) + frontRecess + offsetEl) / Math.PI) * h;
      aCtx.lineTo(px, py);
    }
    aCtx.lineTo(w, 0);
    aCtx.closePath();
    aCtx.fillStyle = `rgba(18, 15, 13, ${alpha})`;
    aCtx.fill();
    aCtx.restore();
  }

  // Delicate wispy baby-hair roots along the feathered scalp edge
  for (let i = 0; i < 720; i += 1) {
    const az = (rand() - 0.5) * Math.PI * 1.48;
    const frontRecess = 0.065 * (1 - smoothstep(1.18, 1.48, Math.abs(az)));
    const el = evaluateHairlineEl(az) + frontRecess + (rand() - 0.35) * 0.045;
    const [px, py] = azElToPx(az, el, w, h);
    const angle = Math.PI * 0.5 + (az < 0 ? 0.28 : -0.22) + (rand() - 0.5) * 0.35;
    const len = 4.0 + rand() * 6.0;
    aCtx.strokeStyle = `rgba(24, 18, 14, ${(0.22 + rand() * 0.32).toFixed(2)})`;
    aCtx.lineWidth = 0.7 + rand() * 0.85;
    aCtx.beginPath();
    aCtx.moveTo(px, py);
    aCtx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    aCtx.stroke();
  }

  // --- 2. EXACT GEOMETRIC FRONT-HEMISPHERE PROJECTION FROM sasibot-3d-mascot.png ---
  const albedoImg = aCtx.getImageData(0, 0, w, h);
  const dst = albedoImg.data;
  // Store projected beard-mask confidence for post-projection crisp mustache/chin hair sharpening!
  const frontBeardMask = new Float32Array(w * h);

  const sample: [number, number, number, number] = [0, 0, 0, 0];
  const skinRefSample: [number, number, number, number] = [0, 0, 0, 0];

  for (let py = 0; py < h; py += 1) {
    const vTop = (py + 0.5) / h;
    const el = (0.5 - vTop) * Math.PI;
    const cosEl = Math.cos(el);
    const sinEl = Math.sin(el);

    for (let px = 0; px < w; px += 1) {
      const u = (px + 0.5) / w;
      const az = (u - 0.5) * Math.PI * 2;
      const absAz = Math.abs(az);
      const nx = Math.sin(az) * cosEl;
      const ny = sinEl;
      const nz = Math.cos(az) * cosEl;
      const absNx = Math.abs(nx);

      const pIdx = py * w + px;
      const idx = pIdx * 4;

      let r = dst[idx];
      let g = dst[idx + 1];
      let b = dst[idx + 2];

      if (nz > 0.14 && absAz < 1.2) {
        const pt = evaluateHeadSurface(az, el);
        const hx = pt[0];
        const hy = pt[1];

        const sx = MASCOT_PROJ.srcCenterX + hx * MASCOT_PROJ.pxPerUnit;
        const sy = MASCOT_PROJ.srcCenterY - hy * MASCOT_PROJ.pxPerUnit;

        // Smooth front-face projection blending naturally into our razor-crisp 360° 3/4 side beard!
        const belowEars = smoothstep(410, 442, sy);
        const azEnd = lerp(1.12, 1.18, belowEars);
        const azMask = 1 - smoothstep(0.7, azEnd, absAz);
        const hairLimit = evaluateHairlineEl(az) + 0.015;
        const topMask = 1 - smoothstep(hairLimit - 0.045, hairLimit + 0.035, el);
        const chinMask = 1 - smoothstep(528, 540, sy);
        const leftEdge = lerp(294, 284, belowEars);
        const rightEdge = lerp(562, 572, belowEars);
        const sideClipMask =
          smoothstep(leftEdge, leftEdge + 18, sx) * (1 - smoothstep(rightEdge - 16, rightEdge, sx));
        let projW = azMask * topMask * chinMask * sideClipMask;

        if (projW > 0.01) {
          sampleBilinear(srcData, sw, sh, sx, sy, sample);
          if (sample[3] > 220) {
            let sr = sample[0];
            let sg = sample[1];
            let sb = sample[2];

            // --- SURGICAL EYE-SOCKET REPLACEMENT (MATCHED SEAMLESSLY UNDER 3D EYELIDS!) ---
            const dL = Math.hypot(
              (sx - MASCOT_PROJ.leftEye.cx) / MASCOT_PROJ.leftEye.rx,
              (sy - MASCOT_PROJ.leftEye.cy) / MASCOT_PROJ.leftEye.ry,
            );
            const dR = Math.hypot(
              (sx - MASCOT_PROJ.rightEye.cx) / MASCOT_PROJ.rightEye.rx,
              (sy - MASCOT_PROJ.rightEye.cy) / MASCOT_PROJ.rightEye.ry,
            );
            const isLeft = dL < dR;
            const dEye = isLeft ? dL : dR;

            if (dEye < 1.12) {
              const eye = isLeft ? MASCOT_PROJ.leftEye : MASCOT_PROJ.rightEye;
              const angle = Math.atan2((sy - eye.cy) / eye.ry, (sx - eye.cx) / eye.rx);
              const rimX = eye.cx + Math.cos(angle) * eye.rx * 1.2;
              const rimY = eye.cy + Math.sin(angle) * eye.ry * 1.26;
              sampleBilinear(srcData, sw, sh, rimX, rimY, skinRefSample);
              const eyeCut = 1 - smoothstep(0.84, 1.12, dEye);
              const depthShade = lerp(0.74, 0.99, smoothstep(0.26, 1.06, dEye));
              sr = lerp(sr, skinRefSample[0] * depthShade, eyeCut);
              sg = lerp(sg, skinRefSample[1] * depthShade, eyeCut);
              sb = lerp(sb, skinRefSample[2] * depthShade, eyeCut);
            }

            // --- CLEAN 2D EYEBROW SKIN-INPAINTING BENEATH OUR RAZOR-CRISP 3D GROOMED EYEBROWS! ---
            // Cleanly replaces the blurry painted 2D brow band in mascot pixel space by interpolating
            // clean forehead skin above and clean upper-lid skin below (ZERO brown ghosting on lift!)
            const absDxMascot = Math.abs(sx - MASCOT_PROJ.srcCenterX);
            if (sy > 274 && sy < 322 && absDxMascot > 20 && absDxMascot < 122) {
              const tB = clamp((absDxMascot - 26) / 90, 0, 1);
              const browCy = lerp(304, 297, smoothstep(0.0, 0.55, tB)) + smoothstep(0.65, 1.0, tB) * 12;
              const browBand =
                Math.exp(-(((sy - browCy) / 14.5) ** 2)) *
                smoothstep(20, 32, absDxMascot) *
                (1 - smoothstep(106, 122, absDxMascot));
              if (browBand > 0.015) {
                const topSample: [number, number, number, number] = [218, 146, 98, 255];
                const botSample: [number, number, number, number] = [212, 138, 92, 255];
                sampleBilinear(srcData, sw, sh, sx, Math.max(248, browCy - 22), topSample);
                sampleBilinear(srcData, sw, sh, sx, Math.min(324, browCy + 20), botSample);
                const vMix = clamp((sy - (browCy - 18)) / 36, 0, 1);
                const cleanR = lerp(topSample[0], botSample[0], vMix);
                const cleanG = lerp(topSample[1], botSample[1], vMix);
                const cleanB = lerp(topSample[2], botSample[2], vMix);
                const inpaint = clamp(browBand * 1.15, 0, 0.96);
                sr = lerp(sr, cleanR, inpaint);
                sg = lerp(sg, cleanG, inpaint);
                sb = lerp(sb, cleanB, inpaint);
              }
            }

            // Velvety de-lighting matched to our bright soft Pixar studio rig
            [sr, sg, sb] = delightSkin(sr, sg, sb);

            // Prevent dark 2D hair curls near the upper hairline from staining open forehead skin
            const rawLum = (sr * 0.299 + sg * 0.587 + sb * 0.114) / 255;
            if (el > hairLimit - 0.1 && rawLum < 0.35) {
              const hairReject =
                smoothstep(hairLimit - 0.1, hairLimit - 0.02, el) * (1 - smoothstep(0.16, 0.35, rawLum));
              projW *= 1 - hairReject;
            }

            // Subtle Pixar warm peach-rose cheek apple & nose-tip life blush (only on warm skin!)
            const skinLumMask = smoothstep(0.32, 0.56, rawLum);
            const cheekBlush =
              (Math.exp(-(((nx + 0.47) / 0.19) ** 2) - (((ny + 0.21) / 0.14) ** 2)) +
                Math.exp(-(((nx - 0.47) / 0.19) ** 2) - (((ny + 0.21) / 0.14) ** 2))) *
              0.085 *
              skinLumMask;
            const noseBlush =
              Math.exp(-((nx / 0.12) ** 2) - (((ny - HEAD_DIMS.noseTipNy) / 0.085) ** 2)) *
              0.065 *
              skinLumMask;
            const totalBlush = cheekBlush + noseBlush;
            if (totalBlush > 0.002) {
              sr = clamp(sr + totalBlush * 32, 0, 255);
              sg = clamp(sg - totalBlush * 8, 0, 255);
              sb = clamp(sb - totalBlush * 6, 0, 255);
            }

            // Delicate warm supratarsal upper-lid crease shadow framing the sculpted orbital hood!
            const creaseArc =
              (Math.exp(-(((nx + 0.45) / 0.16) ** 2)) + Math.exp(-(((nx - 0.45) / 0.16) ** 2))) *
              Math.exp(-(((ny - 0.158) / 0.024) ** 2));
            if (creaseArc > 0.02) {
              const cShade = 1 - creaseArc * 0.13;
              sr *= cShade;
              sg *= cShade * 0.97;
              sb *= cShade * 0.94;
            }

            // Recessed underside anatomical nostril shadow tucked strictly underneath the alar wings!
            const nostrilShadow =
              (Math.exp(-(((nx + 0.106) / 0.04) ** 2)) + Math.exp(-(((nx - 0.106) / 0.04) ** 2))) *
              Math.exp(-(((ny + 0.376) / 0.016) ** 2));
            if (nostrilShadow > 0.02) {
              sr = lerp(sr, 76, nostrilShadow * 0.68);
              sg = lerp(sg, 34, nostrilShadow * 0.72);
              sb = lerp(sb, 19, nostrilShadow * 0.76);
            }

            // Crisp warm-mahogany closed smile parting line + corner dimple depth + warm lower lip satin tint!
            const smileT = clamp(absNx / HEAD_DIMS.mouthCornerNx, 0, 1.3);
            const smileCurveNy = HEAD_DIMS.mouthLineCenterNy + 0.066 * (smileT * smileT);
            const smileLine =
              Math.exp(-((nx / 0.375) ** 2)) * Math.exp(-(((ny - smileCurveNy) / 0.011) ** 2));
            const cornerDimple =
              (Math.exp(-(((nx + HEAD_DIMS.mouthCornerNx) / 0.044) ** 2)) +
                Math.exp(-(((nx - HEAD_DIMS.mouthCornerNx) / 0.044) ** 2))) *
              Math.exp(-(((ny - HEAD_DIMS.mouthCornerNy) / 0.034) ** 2));
            if (smileLine > 0.02 || cornerDimple > 0.02) {
              const sMix = clamp(smileLine * 0.56 + cornerDimple * 0.28, 0, 0.72);
              sr = lerp(sr, 84, sMix);
              sg = lerp(sg, 36, sMix);
              sb = lerp(sb, 24, sMix);
            }
            const lowerLipZone =
              Math.exp(-((nx / 0.245) ** 2) - (((ny - (smileCurveNy - 0.068)) / 0.036) ** 2)) *
              skinLumMask;
            if (lowerLipZone > 0.03) {
              // Subtle healthy Pixar warm-rose lip vitality
              sr = lerp(sr, clamp(sr * 1.04 + 10, 0, 255), lowerLipZone * 0.28);
              sg = lerp(sg, sr * 0.59, lowerLipZone * 0.16);
              sb = lerp(sb, sr * 0.47, lowerLipZone * 0.14);
            }

            // Track projected beard/mustache pixels (strictly excluding lips!) for crisp fiber sharpening!
            const isLipArea =
              Math.exp(-((nx / 0.29) ** 2) - (((ny - (smileCurveNy - 0.048)) / 0.062) ** 2)) > 0.28;
            if (ny < -0.34 && !isLipArea && rawLum < 0.39) {
              frontBeardMask[pIdx] = projW * (1 - smoothstep(0.14, 0.39, rawLum));
            }

            projW *= smoothstep(220, 250, sample[3]);
            r = lerp(r, sr, projW);
            g = lerp(g, sg, projW);
            b = lerp(b, sb, projW);
          }
        }
      }

      // Soft warm ambient occlusion drop-shadow right beneath the front wavy hair fringe!
      const frontHairlineEl = evaluateHairlineEl(az);
      if (absAz < 1.24 && el < frontHairlineEl + 0.04 && el > frontHairlineEl - 0.14) {
        const shadowBand =
          smoothstep(frontHairlineEl - 0.13, frontHairlineEl + 0.015, el) *
          (1 - smoothstep(frontHairlineEl + 0.01, frontHairlineEl + 0.05, el)) *
          (1 - smoothstep(0.92, 1.24, absAz));
        const shade = 1 - shadowBand * 0.17;
        r *= shade;
        g *= shade * 0.96;
        b *= shade * 0.93;
      }

      dst[idx] = clamp(Math.round(r), 0, 255);
      dst[idx + 1] = clamp(Math.round(g), 0, 255);
      dst[idx + 2] = clamp(Math.round(b), 0, 255);
      dst[idx + 3] = 255;
    }
  }

  aCtx.putImageData(albedoImg, 0, 0);

  // --- 3. MASK-GUIDED CRISP MICRO-HAIR SHARPENING ON PROJECTED MUSTACHE, SOUL PATCH & CHIN BEARD ---
  // Adds razor-crisp individual hairs right over the projected facial hair so even macro close-ups
  // show genuine fine groomed mustache & chin fibers instead of upscaled blurry pixels!
  const beardRand = createRng(33941);
  aCtx.lineCap = "round";
  sCtx.lineCap = "round";
  for (let i = 0; i < 6200; i += 1) {
    const az = (beardRand() - 0.5) * 1.9;
    const el = -0.34 - beardRand() * 1.12;
    const [px, py] = azElToPx(az, el, w, h);
    const ix = clamp(Math.floor(px), 0, w - 1);
    const iy = clamp(Math.floor(py), 0, h - 1);
    const mask = frontBeardMask[iy * w + ix];
    if (mask < 0.14) continue;

    const sinEl = Math.sin(el);
    const cosEl = Math.cos(el);
    const nx = Math.sin(az) * cosEl;
    const ny = sinEl;

    // Anatomical growth direction: mustache sweeps cleanly outward from philtrum around mouth corners;
    // soul patch & chin radiate cleanly downward!
    const isMustache = ny > -0.52 && Math.abs(nx) < 0.44;
    const isSoulPatch = ny <= -0.64 && ny > -0.78 && Math.abs(nx) < 0.18;
    const len = isMustache ? 4.0 + beardRand() * 5.2 : isSoulPatch ? 3.2 + beardRand() * 3.8 : 4.2 + beardRand() * 6.2;
    let angle: number;
    if (isMustache) {
      const dir = nx === 0 ? (beardRand() < 0.5 ? -1 : 1) : Math.sign(nx);
      angle = Math.PI * 0.5 - dir * lerp(0.55, 0.92, clamp(Math.abs(nx) / 0.36, 0, 1)) + (beardRand() - 0.5) * 0.25;
    } else {
      angle = Math.PI * 0.5 + nx * 0.26 + (beardRand() - 0.5) * 0.28;
    }

    const v = beardRand();
    const alpha = (0.34 + beardRand() * 0.42) * mask;
    aCtx.strokeStyle =
      v < 0.56
        ? `rgba(12, 9, 7, ${alpha.toFixed(2)})`
        : v < 0.85
          ? `rgba(25, 18, 14, ${(alpha * 0.88).toFixed(2)})`
          : `rgba(48, 35, 26, ${(alpha * 0.65).toFixed(2)})`;
    const lw = isMustache ? 0.68 + beardRand() * 0.72 : 0.72 + beardRand() * 0.85;
    aCtx.lineWidth = lw;
    aCtx.beginPath();
    aCtx.moveTo(px, py);
    aCtx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    aCtx.stroke();

    const hShade = v < 0.36 ? 90 : Math.round(156 + beardRand() * 76);
    sCtx.strokeStyle = `rgba(${hShade},${hShade},${hShade},${(alpha * 0.85).toFixed(2)})`;
    sCtx.lineWidth = lw;
    sCtx.beginPath();
    sCtx.moveTo(px, py);
    sCtx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    sCtx.stroke();
  }

  // --- 4. VELVETY PIXAR ROUGHNESS & MULTI-SCALE ORGANIC PORE / LIP / BEARD NORMAL MAP ---
  const finalAlbedo = aCtx.getImageData(0, 0, w, h).data;
  const strandRelief = sCtx.getImageData(0, 0, w, h).data;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext("2d")!;
  const roughImg = rCtx.createImageData(w, h);
  const rDst = roughImg.data;

  // Generate soft band-limited skin pore micro-grain (quarter-res smoothed -> zero noisy pixel grit!)
  const poreW = w >> 1;
  const poreH = h >> 1;
  const poreGrid = new Float32Array(poreW * poreH);
  const poreRand = createRng(5521);
  for (let i = 0; i < poreGrid.length; i += 1) {
    poreGrid[i] = poreRand() - 0.5;
  }

  const heightBuf = new Float32Array(w * h);
  for (let py = 0; py < h; py += 1) {
    const vTop = (py + 0.5) / h;
    const el = (0.5 - vTop) * Math.PI;
    const cosEl = Math.cos(el);
    const sinEl = Math.sin(el);
    const pgy = (py >> 1) * poreW;

    for (let px = 0; px < w; px += 1) {
      const u = (px + 0.5) / w;
      const az = (u - 0.5) * Math.PI * 2;
      const absAz = Math.abs(az);
      const nx = Math.sin(az) * cosEl;
      const ny = sinEl;
      const nz = Math.cos(az) * cosEl;

      const pIdx = py * w + px;
      const idx = pIdx * 4;
      const r = finalAlbedo[idx];
      const g = finalAlbedo[idx + 1];
      const b = finalAlbedo[idx + 2];
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;

      // Authentic velvety Pixar skin roughness (matte-satin 0.63 cheeks/forehead, soft 0.51 nose,
      // healthy satin 0.34 lower lip, rich matte 0.89 beard/mustache/scalp -> ZERO waxy plastic glare!)
      let rough = lerp(0.9, 0.63, smoothstep(0.18, 0.45, lum));
      let lipMicroCrease = 0;

      if (nz > 0.14 && absAz < 1.15) {
        const noseT = Math.exp(-((nx / 0.17) ** 2) - (((ny + 0.26) / 0.14) ** 2));
        const foreheadT = Math.exp(-((nx / 0.38) ** 2) - (((ny - 0.52) / 0.2) ** 2));
        const lowerLipT = Math.exp(-((nx / 0.24) ** 2) - (((ny + 0.61) / 0.055) ** 2));
        const upperLipT = Math.exp(-((nx / 0.22) ** 2) - (((ny + 0.5) / 0.032) ** 2));
        const skinOnly = smoothstep(0.26, 0.48, lum);
        rough -= (noseT * 0.11 + foreheadT * 0.05 + lowerLipT * 0.28 + upperLipT * 0.16) * skinOnly;
        // Ultra-delicate vertical Pixar lip micro-lines on the lower lip cushion!
        lipMicroCrease = lowerLipT * Math.sin(nx * 145.0) * 0.012 * skinOnly;
      }

      const rByte = Math.round(clamp(rough, 0.31, 0.94) * 255);
      rDst[idx] = rByte;
      rDst[idx + 1] = rByte;
      rDst[idx + 2] = rByte;
      rDst[idx + 3] = 255;

      // Soft organic dermal micro-pores + crisp directional beard hair relief + lip micro-creases
      const poreSample = poreGrid[pgy + (px >> 1)] * 0.014 * (1 - Math.abs(sinEl) * 0.5);
      const strandDelta = (strandRelief[idx] / 255 - 0.5) * 0.36;
      const hairRelief = (1 - smoothstep(0.16, 0.42, lum)) * (0.16 - lum * 0.25);
      heightBuf[pIdx] = 0.5 + lum * 0.18 + hairRelief + strandDelta + poreSample + lipMicroCrease;
    }
  }

  rCtx.putImageData(roughImg, 0, 0);

  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nCtx = normalCanvas.getContext("2d")!;
  nCtx.putImageData(bakeNormalFromHeight(heightBuf, w, h, 1.45, true), 0, 0);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = 4;
  albedoMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = 4;
  roughnessMap.needsUpdate = true;

  return { albedoMap, normalMap, roughnessMap, orbitalSkinRgb };
};

/**
 * Generates matched UV-mapped procedural Pixar Eyelid PBR textures (`upperMap`, `lowerMap`,
 * `normalMap`) calibrated pixel-for-pixel to `orbitalSkinRgb`:
 *  - Upper lid carries a soft warm-terracotta supratarsal crease fold shadow, gentle lid-dome
 *    luminosity, velvety skin micro-grain, and feathered warm-espresso lashline root occlusion!
 *  - Lower lid carries a gentle warm-peach pretarsal highlight and smooth orbital rim blend!
 */
export const createEyelidTextures = (
  THREE: ThreeRuntime,
  orbitalSkinRgb: readonly [number, number, number],
) => {
  const size = 256;
  const [br, bg, bb] = orbitalSkinRgb;

  const buildLidCanvas = (isUpper: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const rand = createRng(isUpper ? 7101 : 7109);

    for (let py = 0; py < size; py += 1) {
      // Canvas py=0 is UV v=1 (lid margin / lashline), py=size-1 is UV v=0 (socket back)
      const v = 1 - (py + 0.5) / size;
      for (let px = 0; px < size; px += 1) {
        const u = (px + 0.5) / size;
        const cornerFade = 1 - smoothstep(0.32, 0.5, Math.abs(u - 0.5));
        const grain = (rand() - 0.5) * 3.5;

        let r = br + grain;
        let g = bg + grain * 0.85;
        let b = bb + grain * 0.72;

        if (isUpper) {
          // Subtle warm dome lift on the mid-tarsal cushion when closed
          const tarsalGlow = Math.exp(-(((v - 0.76) / 0.14) ** 2)) * cornerFade * 0.045;
          r *= 1 + tarsalGlow;
          g *= 1 + tarsalGlow * 0.92;
          b *= 1 + tarsalGlow * 0.84;

          // Authentic delicate warm-terracotta supratarsal upper eyelid fold crease!
          const creaseArch = 0.52 - 0.04 * Math.sin(u * Math.PI);
          const crease = Math.exp(-(((v - creaseArch) / 0.068) ** 2)) * (0.4 + 0.6 * cornerFade);
          r = lerp(r, r * 0.83, crease * 0.45);
          g = lerp(g, g * 0.77, crease * 0.48);
          b = lerp(b, b * 0.72, crease * 0.5);

          // Soft orbital socket ambient fade toward the back edge (v -> 0) for seamless closed-blink blend!
          const socketShade = (1 - smoothstep(0.08, 0.5, v)) * 0.14;
          r *= 1 - socketShade;
          g *= 1 - socketShade * 1.06;
          b *= 1 - socketShade * 1.12;

          // Feathered dark-espresso lashline root occlusion right along the lid margin (v -> 1)!
          const lashRoot = smoothstep(0.87, 0.995, v) * (0.35 + 0.65 * cornerFade);
          r = lerp(r, 44, lashRoot * 0.68);
          g = lerp(g, 24, lashRoot * 0.72);
          b = lerp(b, 16, lashRoot * 0.76);
        } else {
          // Gentle warm peach pretarsal highlight near lower lid roll
          const rollGlow = Math.exp(-(((v - 0.82) / 0.12) ** 2)) * cornerFade * 0.04;
          r *= 1 + rollGlow;
          g *= 1 + rollGlow * 0.9;
          b *= 1 + rollGlow * 0.82;

          // Subtle warm-umber lower waterline root shade right at v -> 1
          const lowerRoot = smoothstep(0.91, 0.995, v) * (0.25 + 0.75 * cornerFade);
          r = lerp(r, 108, lowerRoot * 0.36);
          g = lerp(g, 62, lowerRoot * 0.4);
          b = lerp(b, 44, lowerRoot * 0.42);
        }

        const idx = (py * size + px) * 4;
        data[idx] = clamp(Math.round(r), 0, 255);
        data[idx + 1] = clamp(Math.round(g), 0, 255);
        data[idx + 2] = clamp(Math.round(b), 0, 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };

  // Shared soft velvety eyelid micro-grain + subtle crease normal map
  const hBuf = new Float32Array(size * size);
  const nRand = createRng(7199);
  for (let py = 0; py < size; py += 1) {
    const v = 1 - (py + 0.5) / size;
    for (let px = 0; px < size; px += 1) {
      const u = (px + 0.5) / size;
      const crease = Math.exp(-(((v - (0.58 - 0.04 * Math.sin(u * Math.PI))) / 0.05) ** 2)) * 0.14;
      hBuf[py * size + px] = 0.5 - crease + (nRand() - 0.5) * 0.018;
    }
  }
  const nCanvas = document.createElement("canvas");
  nCanvas.width = size;
  nCanvas.height = size;
  nCanvas.getContext("2d")!.putImageData(bakeNormalFromHeight(hBuf, size, size, 1.0, false), 0, 0);
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  return {
    upperMap: buildLidCanvas(true),
    lowerMap: buildLidCanvas(false),
    normalMap,
  };
};

/**
 * Generates a studio-grade 512x512 2-band RGBA Pixar Eyebrow Strand Atlas + Sobel Normal Map:
 *  - Bottom band (UV v 0.00..0.50): Dense dark-espresso root volume layer hugging the brow ridge
 *  - Top band (UV v 0.50..1.00): ~340 razor-crisp individual tapered directional eyebrow hairs
 *    (upward-fanning feathered inner head, lush converging arch body, sleek tapered lateral tail!)
 */
export const createEyebrowTextures = (THREE: ThreeRuntime) => {
  const w = 512;
  const h = 512;
  const halfH = h / 2;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext("2d")!;

  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = w;
  alphaCanvas.height = h;
  const aCtx = alphaCanvas.getContext("2d")!;

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = w;
  heightCanvas.height = h;
  const hCtx = heightCanvas.getContext("2d")!;

  // Rich dark-espresso albedo fill so alpha mipmaps never bleed pale fringes!
  cCtx.fillStyle = "#17110d";
  cCtx.fillRect(0, 0, w, h);
  aCtx.fillStyle = "#000000";
  aCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = "rgb(104,104,104)";
  hCtx.fillRect(0, 0, w, h);

  cCtx.lineCap = "round";
  aCtx.lineCap = "round";
  hCtx.lineCap = "round";

  const rand = createRng(64207);

  // Helper to paint one eyebrow band (y0..y0+halfH in canvas coords)
  const paintBrowBand = (y0: number, isHeroLayer: boolean) => {
    const cy = y0 + halfH * 0.5;

    // Lush velvety root core strictly inside the root layer (dense plush masculine fullness, feathered edges!)
    if (!isHeroLayer) {
      const coreGrad = aCtx.createLinearGradient(0, y0, w, y0);
      coreGrad.addColorStop(0.0, "rgba(255,255,255,0)");
      coreGrad.addColorStop(0.1, "rgba(255,255,255,0.68)");
      coreGrad.addColorStop(0.55, "rgba(255,255,255,0.84)");
      coreGrad.addColorStop(0.86, "rgba(255,255,255,0.58)");
      coreGrad.addColorStop(1.0, "rgba(255,255,255,0)");
      aCtx.save();
      aCtx.beginPath();
      aCtx.ellipse(w * 0.46, cy, w * 0.44, halfH * 0.32, 0, 0, Math.PI * 2);
      aCtx.fillStyle = coreGrad;
      aCtx.fill();
      aCtx.restore();
    }

    const strandCount = isHeroLayer ? 540 : 420;
    for (let i = 0; i < strandCount; i += 1) {
      // Distribute u along [0.03..0.97] with rich fullness across medial-to-mid body
      const u = 0.03 + Math.pow(rand(), 0.92) * 0.94;
      const edgeTaper = Math.sin(clamp((u - 0.01) / 0.98, 0.01, 0.99) * Math.PI) ** 0.36;
      // Vertical offset from brow spine (-1 bottom .. +1 top)
      const s = (rand() + rand() - 1.0) * 0.9;
      const maxSpanY = halfH * (isHeroLayer ? 0.38 : 0.36) * (0.62 + 0.38 * edgeTaper);
      const startX = u * w;
      const startY = cy - s * maxSpanY;

      // Anatomical brow hair sweep angle (canvas +X = outward toward temple, -Y = upward):
      const headWeight = 1 - smoothstep(0.04, 0.24, u);
      const tailWeight = smoothstep(0.68, 0.96, u);
      const spineAngle = lerp(lerp(-0.18, 0.16, tailWeight), -1.12, headWeight);
      const convergeAngle = s * 0.34 * (1 - headWeight * 0.72);
      const angle = spineAngle + convergeAngle + (rand() - 0.5) * 0.16;

      const len = (isHeroLayer ? 28 + rand() * 28 : 24 + rand() * 24) * (0.6 + 0.4 * edgeTaper);
      const bend = (rand() - 0.35) * 7;
      const endX = clamp(startX + Math.cos(angle) * len, 6, w - 6);
      const endY = clamp(startY + Math.sin(angle) * len, y0 + 8, y0 + halfH - 8);
      const ctrlX = (startX + endX) * 0.5 - Math.sin(angle) * bend;
      const ctrlY = (startY + endY) * 0.5 + Math.cos(angle) * bend;

      const isSheen = rand() > 0.82;
      const isDark = rand() < 0.38;
      const shade = isSheen
        ? Math.round(36 + rand() * 18)
        : isDark
          ? Math.round(7 + rand() * 6)
          : Math.round(14 + rand() * 12);
      const warmR = Math.round(3.5 + rand() * 3.5);
      const warmG = Math.round(1.5 + rand() * 2.5);
      const baseLw = isHeroLayer ? 1.8 + rand() * 2.4 : 2.4 + rand() * 2.8;
      const headAlpha = smoothstep(0.02, 0.14, u) * (1 - smoothstep(0.88, 0.99, u) * 0.5);
      const strandAlpha = (isHeroLayer ? 0.72 + rand() * 0.26 : 0.68 + rand() * 0.28) * (0.58 + 0.42 * headAlpha);
      const hShade = Math.round(isDark ? 92 + rand() * 26 : 148 + rand() * 94);

      // Draw tapered multi-segment Bezier stroke so every individual brow hair tapers to a sharp fine tip!
      const segs = 5;
      let px0 = startX;
      let py0 = startY;
      for (let st = 1; st <= segs; st += 1) {
        const f = st / segs;
        const inv = 1 - f;
        const px1 = inv * inv * startX + 2 * inv * f * ctrlX + f * f * endX;
        const py1 = inv * inv * startY + 2 * inv * f * ctrlY + f * f * endY;
        const taper = 1 - smoothstep(0.35, 1.0, f) * 0.78;
        const lw = Math.max(0.75, baseLw * taper);
        const segAlpha = strandAlpha * (1 - smoothstep(0.55, 1.0, f) * 0.65);

        cCtx.strokeStyle = `rgb(${shade + warmR}, ${shade + warmG}, ${shade})`;
        cCtx.lineWidth = lw;
        cCtx.beginPath();
        cCtx.moveTo(px0, py0);
        cCtx.lineTo(px1, py1);
        cCtx.stroke();

        aCtx.strokeStyle = `rgba(255,255,255,${clamp(segAlpha, 0, 1).toFixed(3)})`;
        aCtx.lineWidth = lw * 1.08;
        aCtx.beginPath();
        aCtx.moveTo(px0, py0);
        aCtx.lineTo(px1, py1);
        aCtx.stroke();

        hCtx.strokeStyle = `rgb(${hShade},${hShade},${hShade})`;
        hCtx.lineWidth = lw * 1.1;
        hCtx.beginPath();
        hCtx.moveTo(px0, py0);
        hCtx.lineTo(px1, py1);
        hCtx.stroke();

        px0 = px1;
        py0 = py1;
      }
    }
  };

  // Top half of canvas = UV v 0.5..1.0 (hero feathery layer); bottom half = UV v 0.0..0.5 (root layer)
  paintBrowBand(0, true);
  paintBrowBand(halfH, false);

  // Merge alphaCanvas into colorCanvas RGBA!
  const cImg = cCtx.getImageData(0, 0, w, h);
  const aImg = aCtx.getImageData(0, 0, w, h);
  const cData = cImg.data;
  const aData = aImg.data;
  for (let i = 0; i < w * h; i += 1) {
    cData[i * 4 + 3] = aData[i * 4];
  }
  cCtx.putImageData(cImg, 0, 0);

  // Bake crisp Sobel brow-hair normal map
  const hData = hCtx.getImageData(0, 0, w, h).data;
  const heightBuf = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    heightBuf[i] = hData[i * 4] / 255;
  }
  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = w;
  normalCanvas.height = h;
  normalCanvas.getContext("2d")!.putImageData(bakeNormalFromHeight(heightBuf, w, h, 2.0, false), 0, 0);

  const albedoMap = new THREE.CanvasTexture(colorCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.ClampToEdgeWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = 4;
  albedoMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.ClampToEdgeWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  return { albedoMap, normalMap };
};

/**
 * Generates a high-resolution (1024x512, 2:1 equirectangular) Pixar studio eyeball texture
 * calibrated accurately to `sasibot-3d-mascot.png`'s soulful chestnut-amber iris & bright ivory sclera:
 *  - Natural upper-eyelid ambient shadow arching softly across BOTH sclera & top iris
 *  - Subtle corner scleral warmth + feathery dark limbal ring
 *  - Rich radial stroma fibers + undulating golden-chestnut collarette + warm lower bounce glow
 *  - ONE crisp iconic Pixar upper-left studio catchlight + ONE tiny opposite bounce dot!
 */
export const createEyeballTexture = (THREE: ThreeRuntime): THREE.CanvasTexture => {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    // Soulful warm Pixar iris proportion matching `sasibot-3d-mascot.png` with bright sclera on both sides!
    const irisR = 104;
    const pupilR = 51;

    // Warm creamy-ivory porcelain sclera with subtle radial depth AO
    const scleraGrad = ctx.createRadialGradient(cx, cy, irisR * 0.92, cx, cy, 320);
    scleraGrad.addColorStop(0.0, "#fffffe");
    scleraGrad.addColorStop(0.48, "#fdf9f4");
    scleraGrad.addColorStop(0.78, "#efe2d9");
    scleraGrad.addColorStop(1.0, "#d4beae");
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm rose corner tint far out in the sclera corners
    for (const dir of [-1, 1]) {
      const cornerGrad = ctx.createRadialGradient(cx + dir * 212, cy, 10, cx + dir * 212, cy, 92);
      cornerGrad.addColorStop(0, "rgba(216, 128, 112, 0.18)");
      cornerGrad.addColorStop(1, "rgba(216, 128, 112, 0)");
      ctx.fillStyle = cornerGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Soft ambient shadow halo framing the iris limbal border
    const limbusHalo = ctx.createRadialGradient(cx, cy, irisR - 4, cx, cy, irisR + 12);
    limbusHalo.addColorStop(0, "rgba(32, 16, 10, 0.28)");
    limbusHalo.addColorStop(1, "rgba(32, 16, 10, 0)");
    ctx.fillStyle = limbusHalo;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR + 12, 0, Math.PI * 2);
    ctx.fill();

    // Rich luminous warm chestnut-brown iris matching `sasibot-3d-mascot.png`!
    const irisGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.72, cx, cy, irisR);
    irisGrad.addColorStop(0.0, PIXAR_PALETTE.irisCenter);
    irisGrad.addColorStop(0.3, "#7a3f1d");
    irisGrad.addColorStop(0.62, "#653014");
    irisGrad.addColorStop(0.84, "#2d1308");
    irisGrad.addColorStop(0.93, PIXAR_PALETTE.irisRim);
    irisGrad.addColorStop(1.0, "#0b0401");
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, irisR - 3, 0, Math.PI * 2);
    ctx.clip();

    const rand = createRng(1103);

    // 260 fine radial chestnut, cinnamon & warm-amber stroma striations
    for (let i = 0; i < 260; i += 1) {
      const angle = (i / 260) * Math.PI * 2 + (rand() - 0.5) * 0.032;
      const rStart = pupilR + 1 + rand() * 8;
      const rEnd = irisR - 5 - rand() * 9;
      const v = rand();
      ctx.strokeStyle =
        v > 0.66
          ? `rgba(182, 98, 44, ${(0.22 + rand() * 0.28).toFixed(2)})`
          : v > 0.32
            ? `rgba(108, 52, 22, ${(0.24 + rand() * 0.26).toFixed(2)})`
            : `rgba(20, 8, 3, ${(0.28 + rand() * 0.28).toFixed(2)})`;
      ctx.lineWidth = 0.85 + rand() * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * rStart, cy + Math.sin(angle) * rStart);
      ctx.lineTo(cx + Math.cos(angle) * rEnd, cy + Math.sin(angle) * rEnd);
      ctx.stroke();
    }

    // Delicate organic undulating iris collarette ring around the pupil
    ctx.strokeStyle = "rgba(198, 114, 52, 0.34)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const collSteps = 64;
    for (let i = 0; i <= collSteps; i += 1) {
      const a = (i / collSteps) * Math.PI * 2;
      const rCol = pupilR + 16 + Math.sin(a * 9) * 3.5 + Math.cos(a * 5) * 2.5;
      const x = cx + Math.cos(a) * rCol;
      const y = cy + Math.sin(a) * rCol;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Warm golden-honey lower-right iris subsurface refraction glow (classic Pixar translucent eye warmth!)
    const bounceGrad = ctx.createRadialGradient(cx + 12, cy + 44, 6, cx + 10, cy + 40, 62);
    bounceGrad.addColorStop(0.0, "rgba(218, 128, 56, 0.62)");
    bounceGrad.addColorStop(0.55, "rgba(164, 82, 30, 0.28)");
    bounceGrad.addColorStop(1.0, "rgba(164, 82, 30, 0)");
    ctx.fillStyle = bounceGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Deep velvety pupil
    const pupilGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, pupilR);
    pupilGrad.addColorStop(0.0, "#020101");
    pupilGrad.addColorStop(0.84, "#070302");
    pupilGrad.addColorStop(1.0, "rgba(14, 6, 3, 0.92)");
    ctx.fillStyle = pupilGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
    ctx.fill();

    // Soft realistic upper-eyelid ambient cast shadow arching across BOTH top sclera & top iris!
    const upperCastShadow = ctx.createLinearGradient(cx, cy - 155, cx, cy - 18);
    upperCastShadow.addColorStop(0.0, "rgba(28, 14, 8, 0.42)");
    upperCastShadow.addColorStop(0.52, "rgba(32, 16, 10, 0.16)");
    upperCastShadow.addColorStop(1.0, "rgba(32, 16, 10, 0)");
    ctx.fillStyle = upperCastShadow;
    ctx.fillRect(cx - 260, cy - 155, 520, 145);

    // ONE clean crisp iconic Pixar studio softbox catchlight + ONE subtle opposite bounce dot!
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.ellipse(cx - 32, cy - 28, 18, 15, -0.32, 0, Math.PI * 2);
    ctx.fill();

    // Soft warm tiny opposite cornea bounce glint
    ctx.fillStyle = "rgba(255, 246, 236, 0.56)";
    ctx.beginPath();
    ctx.arc(cx + 30, cy + 28, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
};

/**
 * Generates silky, multi-layered espresso-black hair strand albedo & Sobel tangent-space normal maps
 * with authentic warm charcoal highlights matching `sasibot-3d-mascot.png`'s soft wavy hair sheen.
 */
export const createHairStrandTextures = (THREE: ThreeRuntime) => {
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
    // Rich deep velvety jet-espresso Pixar hair matching `sasibot-3d-mascot.png` & portrait
    cCtx.fillStyle = "#0e0c0a";
    cCtx.fillRect(0, 0, size, size);
    hCtx.fillStyle = "rgb(112,112,112)";
    hCtx.fillRect(0, 0, size, size);

    const rand = createRng(4253);

    for (let i = 0; i < 1250; i += 1) {
      const yBase = rand() * size;
      const amp = 1.2 + rand() * 6.5;
      const freq = (1 + Math.floor(rand() * 2)) * ((Math.PI * 2) / size);
      const phase = rand() * Math.PI * 2;
      const isSheen = rand() > 0.82;
      const isGroove = rand() < 0.28;
      const shade = isSheen
        ? Math.floor(42 + rand() * 30)
        : isGroove
          ? Math.floor(5 + rand() * 8)
          : Math.floor(11 + rand() * 14);
      const warmR = Math.floor(3 + rand() * 4);
      const warmG = Math.floor(1.5 + rand() * 3);
      const hVal = Math.floor(isGroove ? 54 + rand() * 35 : 122 + rand() * 116);
      const width = i < 240 ? 1.8 + rand() * 2.1 : 0.55 + rand() * 1.1;

      cCtx.strokeStyle = `rgb(${shade + warmR}, ${shade + warmG}, ${shade})`;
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

    const hImg = hCtx.getImageData(0, 0, size, size).data;
    const heightBuf = new Float32Array(size * size);
    for (let i = 0; i < size * size; i += 1) {
      heightBuf[i] = hImg[i * 4] / 255;
    }
    nCtx.putImageData(bakeNormalFromHeight(heightBuf, size, size, 1.95, true), 0, 0);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(2.4, 2.4);
  colorMap.anisotropy = 4;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(2.4, 2.4);
  normalMap.anisotropy = 4;

  return { colorMap, normalMap };
};

/**
 * Generates a studio-grade 1024x1024 4-column Pixar Hair Card Texture Atlas:
 *  - Col 0 (u 0.00..0.25): Dense primary wavy clump (dark rooted base + ~240 silky fine strands + spiky tips)
 *  - Col 1 (u 0.25..0.50): Medium tousled S-wave lock (~185 sinuous strands + feathery split tips)
 *  - Col 2 (u 0.50..0.75): Airy wispy flyaway / silhouette breakup strands (~80 crisp separated fibers)
 *  - Col 3 (u 0.75..1.00): Fine tapered temple / sideburn / hairline fade hairs (soft feathery roots & tips)
 * Produces an RGBA albedo+alpha CanvasTexture plus a synchronized Sobel tangent-space strand normalMap.
 */
export const createPixarHairCardAtlas = (THREE: ThreeRuntime) => {
  const w = 1024;
  const h = 1024;
  const colW = w / 4; // 256px per card variant

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext("2d")!;

  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = w;
  alphaCanvas.height = h;
  const aCtx = alphaCanvas.getContext("2d")!;

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = w;
  heightCanvas.height = h;
  const hCtx = heightCanvas.getContext("2d")!;

  // Start transparent on alpha, rich jet-espresso on albedo (zero pale mipmap bleeding!)
  cCtx.fillStyle = "#110e0c";
  cCtx.fillRect(0, 0, w, h);
  aCtx.fillStyle = "#000000";
  aCtx.fillRect(0, 0, w, h);
  hCtx.fillStyle = "rgb(96,96,96)";
  hCtx.fillRect(0, 0, w, h);

  const rand = createRng(88421);

  const drawHairColumn = (
    colIdx: number,
    strandCount: number,
    coreOpacity: number,
    coreHalfWidth: number,
    waveAmp: number,
    minWidth: number,
    maxWidth: number,
    tipSpread: number,
    rootFadeFrac: number,
  ) => {
    const x0 = colIdx * colW;
    const cx = x0 + colW * 0.5;

    // 1. Subtle recessed inner strand-bundle core (strictly narrower than strands -> feathery edges!)
    if (coreOpacity > 0.01) {
      const grad = aCtx.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0.0, `rgba(255,255,255,${coreOpacity * 0.45})`);
      grad.addColorStop(0.14, `rgba(255,255,255,${coreOpacity})`);
      grad.addColorStop(0.68, `rgba(255,255,255,${coreOpacity * 0.85})`);
      grad.addColorStop(0.86, "rgba(255,255,255,0)");
      grad.addColorStop(1.0, "rgba(255,255,255,0)");

      aCtx.save();
      aCtx.beginPath();
      for (let step = 0; step <= 24; step += 1) {
        const t = step / 24; // 0 = root (bottom), 1 = tip (top)
        const y = h * (1 - t);
        const taper = Math.sin(clamp(t, 0.02, 0.98) * Math.PI) ** 0.52 * (1 - 0.55 * t);
        const hw = coreHalfWidth * taper;
        const sway = Math.sin(t * Math.PI * 1.8 + colIdx * 0.9) * waveAmp * 0.45;
        if (step === 0) aCtx.moveTo(cx + sway - hw, y);
        else aCtx.lineTo(cx + sway - hw, y);
      }
      for (let step = 24; step >= 0; step -= 1) {
        const t = step / 24;
        const y = h * (1 - t);
        const taper = Math.sin(clamp(t, 0.02, 0.98) * Math.PI) ** 0.52 * (1 - 0.55 * t);
        const hw = coreHalfWidth * taper;
        const sway = Math.sin(t * Math.PI * 1.8 + colIdx * 0.9) * waveAmp * 0.45;
        aCtx.lineTo(cx + sway + hw, y);
      }
      aCtx.closePath();
      aCtx.fillStyle = grad;
      aCtx.fill();
      aCtx.restore();
    }

    // 2. Paint crisp individual flowing hair strands from root (y=h) to feathered wavy tips (y~20..240)!
    cCtx.lineCap = "round";
    aCtx.lineCap = "round";
    hCtx.lineCap = "round";

    for (let i = 0; i < strandCount; i += 1) {
      // Bell-curved horizontal distribution inside column margin (keeps x safely inside [x0+14 .. x0+colW-14])
      const uRand = (rand() + rand() - 1.0) * 0.88;
      const baseOffset = uRand * (colW * 0.41);
      const isFlyaway = Math.abs(uRand) > 0.68 || colIdx === 2;
      const startT = rand() * rootFadeFrac;
      // Shorter strands at edges, longer lush strands in center -> organic spiky tapered hair lock tip!
      const centerBonus = (1 - Math.min(1, Math.abs(uRand) * 1.08)) * 0.24;
      const endT = clamp(0.56 + centerBonus + rand() * 0.24, 0.48, 0.985);
      const freq = 1.15 + rand() * 1.1;
      const phase = rand() * Math.PI * 2;
      const amp = waveAmp * (0.45 + rand() * 0.75);
      const tipDrift = (uRand * tipSpread + (rand() - 0.5) * tipSpread * 0.65) * colW * 0.22;
      const baseWidth = lerp(minWidth, maxWidth, rand() ** 1.25);

      // Deep velvety jet-black Pixar fibers (capped strictly so outer wisps never glint white!)
      const isHighlightStrand = rand() > 0.82;
      const isDeepGroove = rand() < 0.32;
      const baseShade = isHighlightStrand
        ? 28 + rand() * 24
        : isDeepGroove
          ? 5 + rand() * 6
          : 10 + rand() * 14;
      const warmR = Math.round(2.5 + rand() * 3.5);
      const warmG = Math.round(1 + rand() * 2.5);
      const heightShade = Math.round(isDeepGroove ? 86 + rand() * 32 : 142 + rand() * 106);

      const segs = 14;
      for (let s = 0; s < segs; s += 1) {
        const f0 = s / segs;
        const f1 = (s + 1) / segs;
        const t0 = lerp(startT, endT, f0);
        const t1 = lerp(startT, endT, f1);
        const tMid = (t0 + t1) * 0.5;

        const evalX = (t: number, f: number) => {
          const widthPinch = 1 - 0.36 * f * f;
          const sway = Math.sin(t * Math.PI * freq + phase) * amp;
          const raw = cx + baseOffset * widthPinch + sway + tipDrift * f * f;
          return clamp(raw, x0 + 8, x0 + colW - 8);
        };

        const px0 = evalX(t0, f0);
        const py0 = h * (1 - t0);
        const px1 = evalX(t1, f1);
        const py1 = h * (1 - t1);

        // Taper smoothly into razor-fine tip & gentle root
        const tipTaper = 1 - smoothstep(0.62, 1.0, f1);
        const rootTaper = smoothstep(0.0, 0.14, f0 + 0.04);
        const segW = Math.max(0.85, baseWidth * (0.28 + 0.72 * tipTaper) * (0.55 + 0.45 * rootTaper));

        // Organic root darkening + subtle wave-crest sheen capped so fibers stay rich velvety black
        const rootDark = lerp(0.52, 1.0, smoothstep(0.0, 0.34, tMid));
        const crestGlow = 1.0 + 0.12 * Math.sin(tMid * Math.PI);
        const shade = Math.round(clamp(baseShade * rootDark * crestGlow, 5, 58));

        cCtx.strokeStyle = `rgb(${Math.min(255, shade + warmR)}, ${Math.min(255, shade + warmG)}, ${shade})`;
        cCtx.lineWidth = segW;
        cCtx.beginPath();
        cCtx.moveTo(px0, py0);
        cCtx.lineTo(px1, py1);
        cCtx.stroke();

        const alphaVal =
          (isFlyaway ? 0.92 : 0.96) *
          (1 - smoothstep(0.6, 1.0, f1) * 0.92) *
          smoothstep(0.0, 0.16, f0 + 0.04);
        aCtx.strokeStyle = `rgba(255,255,255,${clamp(alphaVal, 0, 1).toFixed(3)})`;
        aCtx.lineWidth = segW * 1.1;
        aCtx.beginPath();
        aCtx.moveTo(px0, py0);
        aCtx.lineTo(px1, py1);
        aCtx.stroke();

        hCtx.strokeStyle = `rgb(${heightShade},${heightShade},${heightShade})`;
        hCtx.lineWidth = segW * 1.15;
        hCtx.beginPath();
        hCtx.moveTo(px0, py0);
        hCtx.lineTo(px1, py1);
        hCtx.stroke();
      }
    }
  };

  // Col 0: Rich layered feathery fringe clump (crisp dark silky fibers + tapered ends!)
  drawHairColumn(0, 220, 0.36, 48, 12, 2.6, 5.0, 0.44, 0.12);
  // Col 1: Tousled medium wavy wisp bundle (expressive dark S-curve fibers breaking crests!)
  drawHairColumn(1, 175, 0.0, 0, 16, 2.4, 4.4, 0.62, 0.14);
  // Col 2: Airy outer silhouette flyaways (crisp scattered curving single hairs clearly visible!)
  drawHairColumn(2, 96, 0.0, 0, 19, 2.1, 3.8, 0.88, 0.16);
  // Col 3: Ultra-fine feathered forehead baby-hair & tapered sideburn strands!
  drawHairColumn(3, 185, 0.0, 0, 6, 1.9, 3.4, 0.26, 0.18);

  // Merge alphaCanvas brightness cleanly into colorCanvas's alpha channel (single RGBA texture!)
  const cImg = cCtx.getImageData(0, 0, w, h);
  const aImg = aCtx.getImageData(0, 0, w, h);
  const cData = cImg.data;
  const aData = aImg.data;
  for (let i = 0; i < w * h; i += 1) {
    cData[i * 4 + 3] = aData[i * 4];
  }
  cCtx.putImageData(cImg, 0, 0);

  // Bake crisp tangent-space cylindrical strand normal map from heightCanvas!
  const hData = hCtx.getImageData(0, 0, w, h).data;
  const heightBuf = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    heightBuf[i] = hData[i * 4] / 255;
  }
  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nCtx = normalCanvas.getContext("2d")!;
  nCtx.putImageData(bakeNormalFromHeight(heightBuf, w, h, 2.1, false), 0, 0);

  const albedoMap = new THREE.CanvasTexture(colorCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.ClampToEdgeWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = 4;
  albedoMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.ClampToEdgeWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  return { albedoMap, normalMap };
};

/**
 * Generates a high-resolution (1536x768) Flow-Field-Synchronized Pixar Hair Strand Texture Suite
 * by tracing ~9,500 crisp individual curving hair streamlines along the EXACT same 3D wave field
 * (`sampleWaveField(az, v)`) used to sculpt the `192x120` ocean-wave hair mesh!
 *  - Deep velvety jet-black crevice AO inside wave troughs
 *  - Razor-crisp silky individual curving fibers following every 3D wave ridge
 *  - Synchronized wrap-seamless Sobel tangent-space cylindrical strand normal map!
 */
export const createFlowFieldHairTextures = (
  THREE: ThreeRuntime,
  sampleWaveField: (az: number, v: number) => { height: number; flowAz: number; flowV: number },
) => {
  const w = 1536;
  const h = 768;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext("2d")!;

  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = w;
  heightCanvas.height = h;
  const hCtx = heightCanvas.getContext("2d")!;

  // 1. Bake base wave-trough cavity AO & wave-crest luminance directly from the 3D wave field!
  const cImg = cCtx.createImageData(w, h);
  const hImg = hCtx.createImageData(w, h);
  const cBuf = cImg.data;
  const hBuf = hImg.data;

  for (let py = 0; py < h; py += 1) {
    const v = (py + 0.5) / h; // 0 = crown apex (top of canvas), 1 = hairline (bottom of canvas)
    for (let px = 0; px < w; px += 1) {
      const u = (px + 0.5) / w;
      const az = (u - 0.5) * 2 * Math.PI;
      const sample = sampleWaveField(az, v);
      const crest = clamp(sample.height * 0.5 + 0.5, 0, 1);

      // Deep velvety jet-black in wave crevices (#040303), rich dark charcoal-espresso on crests (#13100e)
      const baseLum = lerp(3, 18, Math.pow(crest, 1.4));
      const idx = (py * w + px) * 4;
      cBuf[idx] = Math.round(baseLum + 2.5 * crest);
      cBuf[idx + 1] = Math.round(baseLum + 1.2 * crest);
      cBuf[idx + 2] = Math.round(baseLum);
      cBuf[idx + 3] = 255;

      const hVal = Math.round(lerp(56, 168, crest));
      hBuf[idx] = hVal;
      hBuf[idx + 1] = hVal;
      hBuf[idx + 2] = hVal;
      hBuf[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);

  // 2. Trace ~9,600 crisp fine flowing hair streamlines along the EXACT 3D wave flow field!
  const rand = createRng(51903);
  cCtx.lineCap = "round";
  hCtx.lineCap = "round";

  for (let i = 0; i < 9600; i += 1) {
    let u = rand();
    let v = 0.03 + rand() * 0.94;
    const azInit = (u - 0.5) * 2 * Math.PI;
    const initSample = sampleWaveField(azInit, v);
    const crest = clamp(initSample.height * 0.5 + 0.5, 0, 1);

    const isHighlight = rand() > 0.8 - crest * 0.14;
    const isDarkGroove = rand() < 0.32 + (1 - crest) * 0.26;
    const shade = isHighlight
      ? Math.round(lerp(20, 56, crest) + rand() * 14)
      : isDarkGroove
        ? Math.round(3 + rand() * 6)
        : Math.round(lerp(7, 22, crest) + rand() * 8);
    const warmR = Math.round(3 + rand() * 4);
    const warmG = Math.round(1.5 + rand() * 2.5);
    const hVal = Math.round(isDarkGroove ? 42 + rand() * 34 : 138 + rand() * 110);
    const lineW = isHighlight ? 0.8 + rand() * 1.15 : 1.0 + rand() * 1.65;

    cCtx.strokeStyle = `rgba(${Math.min(255, shade + warmR)}, ${Math.min(255, shade + warmG)}, ${shade}, ${(0.62 + rand() * 0.34).toFixed(2)})`;
    cCtx.lineWidth = lineW;
    hCtx.strokeStyle = `rgba(${hVal}, ${hVal}, ${hVal}, 0.82)`;
    hCtx.lineWidth = lineW * 1.05;

    const steps = 8 + Math.floor(rand() * 7);
    const stepSize = 0.0055 + rand() * 0.003;
    const microPhase = rand() * Math.PI * 2;
    const microAmp = 0.0018 + rand() * 0.0022;

    cCtx.beginPath();
    hCtx.beginPath();
    cCtx.moveTo(u * w, v * h);
    hCtx.moveTo(u * w, v * h);

    for (let s = 0; s < steps; s += 1) {
      const az = (u - 0.5) * 2 * Math.PI;
      const f = sampleWaveField(az, v);
      // Convert angular (flowAz, flowV) smoothly to UV step (wrap u seamlessly!)
      const du = (f.flowAz * stepSize) / (Math.PI * 0.85);
      const dv = f.flowV * stepSize * 1.45 + Math.sin(s * 0.75 + microPhase) * microAmp;
      const nextU = u + du;
      const nextV = clamp(v + dv, 0.01, 0.99);

      if (nextU < 0 || nextU > 1) {
        // Wrap cleanly across the back-of-head seam without drawing a line across the canvas!
        cCtx.stroke();
        hCtx.stroke();
        u = ((nextU % 1) + 1) % 1;
        v = nextV;
        cCtx.beginPath();
        hCtx.beginPath();
        cCtx.moveTo(u * w, v * h);
        hCtx.moveTo(u * w, v * h);
      } else {
        u = nextU;
        v = nextV;
        cCtx.lineTo(u * w, v * h);
        hCtx.lineTo(u * w, v * h);
      }
    }
    cCtx.stroke();
    hCtx.stroke();
  }

  // 3. Bake wrap-seamless high-res Sobel cylindrical strand normal map!
  const finalH = hCtx.getImageData(0, 0, w, h).data;
  const heightBuf = new Float32Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    heightBuf[i] = finalH[i * 4] / 255;
  }
  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nCtx = normalCanvas.getContext("2d")!;
  nCtx.putImageData(bakeNormalFromHeight(heightBuf, w, h, 2.25, true), 0, 0);

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.anisotropy = 4;
  colorMap.needsUpdate = true;

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.ClampToEdgeWrapping;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  return { colorMap, normalMap };
};
