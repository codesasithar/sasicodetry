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
 * Generates a high-resolution (1280x640) precision photo-projected 360° Pixar PBR texture suite
 * directly from `sasibot-3d-mascot.png`:
 *  1. Builds a seamless 360° golden-caramel skin + groomed dark jawline beard + scalp backing map
 *  2. Projects `sasibot-3d-mascot.png` onto the exact sculpted 3D surface `evaluateHeadSurface(az, el)`
 *     so Sasithar's exact nose, warm smile, dimples, feathery eyebrows, cheeks, and beard align 1:1
 *  3. Surgically replaces ONLY the interior of the two eye openings (tucked strictly behind our
 *     real 3D eyeballs & contoured almond eyelids) with clean local orbital skin — ZERO smudge rings!
 *  4. Gently de-lights skin midtones so dynamic 3D lighting never double-darkens the face
 *  5. Derives crisp synchronized tangent-space micro-normals & anatomical roughness directly from
 *     the projected facial features + subtle skin pores.
 */
export const createProjectedHeadPBRTextures = async (
  THREE: ThreeRuntime,
  mascotUrl: string,
) => {
  const w = 1280;
  const h = 640;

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

  // --- 1. SEAMLESS 360° SKIN + GROOMED SIDE/UNDER-CHIN BEARD + SCALP BACKING CANVAS ---
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const aCtx = albedoCanvas.getContext("2d")!;

  const baseGrad = aCtx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, "#e5a272");
  baseGrad.addColorStop(0.35, "#e6a06e");
  baseGrad.addColorStop(0.6, "#dc905e");
  baseGrad.addColorStop(0.85, "#cb7e4e");
  baseGrad.addColorStop(1.0, "#b86d40");
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, w, h);

  // Seamless plush groomed jawline & under-chin beard backing matching our full U-shaped jaw!
  const rand = createRng(9017);
  const beardEdgeEl = (az: number) => {
    const absAz = Math.abs(az);
    // Curves gently from lower cheek up into the sideburns right in front of the ears
    const cheekRise = smoothstep(0.5, 1.32, absAz);
    const cheekLine = lerp(-0.54, -0.22, cheekRise);
    const behindEar = smoothstep(1.46, 2.0, absAz);
    return lerp(cheekLine, -0.74, behindEar);
  };

  for (let py = Math.floor(h * 0.48); py < h; py += 2) {
    const el = (0.5 - py / h) * Math.PI;
    for (let px = 0; px < w; px += 2) {
      const az = (px / w - 0.5) * Math.PI * 2;
      const edge = beardEdgeEl(az);
      if (el > edge + 0.11) continue;
      const d =
        smoothstep(edge + 0.11, edge - 0.16, el) *
        (1 - smoothstep(1.68, 2.28, Math.abs(az)) * 0.56);
      if (d <= 0.02) continue;
      aCtx.fillStyle = `rgba(28, 20, 15, ${d * 0.78})`;
      aCtx.fillRect(px, py, 2.6, 2.6);
    }
  }

  for (let i = 0; i < 4600; i += 1) {
    const az = (rand() - 0.5) * Math.PI * 1.72;
    const edge = beardEdgeEl(az);
    const el = edge + 0.045 - rand() * (edge + Math.PI * 0.49);
    if (el < -Math.PI * 0.495) continue;
    const fade = smoothstep(edge + 0.045, edge - 0.06, el);
    const [px, py] = azElToPx(az, el, w, h);
    const len = 5 + rand() * 8;
    const angle = Math.PI * 0.5 - Math.sign(az) * 0.25 + (rand() - 0.5) * 0.32;
    aCtx.strokeStyle =
      rand() < 0.7
        ? `rgba(18, 13, 10, ${(0.42 + rand() * 0.48) * fade})`
        : `rgba(38, 28, 21, ${(0.32 + rand() * 0.44) * fade})`;
    aCtx.lineWidth = 0.8 + rand() * 1.1;
    aCtx.lineCap = "round";
    aCtx.beginPath();
    aCtx.moveTo(px, py);
    aCtx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    aCtx.stroke();
  }

  // Softly feathered dark espresso scalp backing tucked INSIDE the 3D wavy hair perimeter
  // (multi-step feathered alpha + fine baby-hair strokes -> ZERO hard painted ski-mask rim!)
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
    aCtx.fillStyle = `rgba(20, 17, 15, ${alpha})`;
    aCtx.fill();
    aCtx.restore();
  }
  // Delicate wispy baby-hair roots along the feathered scalp edge
  for (let i = 0; i < 620; i += 1) {
    const az = (rand() - 0.5) * Math.PI * 1.45;
    const frontRecess = 0.065 * (1 - smoothstep(1.18, 1.48, Math.abs(az)));
    const el = evaluateHairlineEl(az) + frontRecess + (rand() - 0.35) * 0.045;
    const [px, py] = azElToPx(az, el, w, h);
    const angle = Math.PI * 0.5 + (az < 0 ? 0.28 : -0.22) + (rand() - 0.5) * 0.35;
    const len = 3.5 + rand() * 5.5;
    aCtx.strokeStyle = `rgba(26, 20, 16, ${0.22 + rand() * 0.32})`;
    aCtx.lineWidth = 0.7 + rand() * 0.8;
    aCtx.beginPath();
    aCtx.moveTo(px, py);
    aCtx.lineTo(px + Math.cos(angle) * len, py + Math.sin(angle) * len);
    aCtx.stroke();
  }

  // --- 2. EXACT GEOMETRIC FRONT-HEMISPHERE PROJECTION FROM sasibot-3d-mascot.png ---
  const albedoImg = aCtx.getImageData(0, 0, w, h);
  const dst = albedoImg.data;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext("2d")!;
  const roughImg = rCtx.createImageData(w, h);
  const rDst = roughImg.data;

  const heightBuf = new Float32Array(w * h);
  const sample: [number, number, number, number] = [0, 0, 0, 0];
  const poreRand = createRng(5521);

  for (let py = 0; py < h; py += 1) {
    const vTop = (py + 0.5) / h;
    const el = (0.5 - vTop) * Math.PI;
    const cosEl = Math.cos(el);
    const sinEl = Math.sin(el);

    for (let px = 0; px < w; px += 1) {
      const u = (px + 0.5) / w;
      const az = (u - 0.5) * Math.PI * 2;
      const absAz = Math.abs(az);
      const nz = Math.cos(az) * cosEl;

      const pIdx = py * w + px;
      const idx = pIdx * 4;

      let r = dst[idx];
      let g = dst[idx + 1];
      let b = dst[idx + 2];

      let hx = 0;
      let hy = 0;
      let isProjected = false;

      if (nz > 0.14 && absAz < 1.18) {
        const pt = evaluateHeadSurface(az, el);
        hx = pt[0];
        hy = pt[1];

        // Exact orthographic projection onto sasibot-3d-mascot.png (864x1152)!
        const sx = MASCOT_PROJ.srcCenterX + hx * MASCOT_PROJ.pxPerUnit;
        const sy = MASCOT_PROJ.srcCenterY - hy * MASCOT_PROJ.pxPerUnit;

        // Smooth azimuth, hairline-top, and chin-bottom mask so ONLY pure clean face/jaw/chin projects
        // (full bearded jawline & rounded chin preserved; seamless 3/4 side-beard blend!)
        const belowEars = smoothstep(410, 442, sy);
        const azEnd = lerp(1.14, 1.24, belowEars);
        const azMask = 1 - smoothstep(0.74, azEnd, absAz);
        const hairLimit = evaluateHairlineEl(az) + 0.015;
        const topMask = 1 - smoothstep(hairLimit - 0.045, hairLimit + 0.035, el);
        const chinMask = 1 - smoothstep(528, 540, sy);
        const leftEdge = lerp(294, 282, belowEars);
        const rightEdge = lerp(562, 574, belowEars);
        const sideClipMask =
          smoothstep(leftEdge, leftEdge + 18, sx) * (1 - smoothstep(rightEdge - 16, rightEdge, sx));
        let projW = azMask * topMask * chinMask * sideClipMask;

        if (projW > 0.01) {
          sampleBilinear(srcData, sw, sh, sx, sy, sample);
          if (sample[3] > 220) {
            let sr = sample[0];
            let sg = sample[1];
            let sb = sample[2];

            // --- SURGICAL EYE-SOCKET REPLACEMENT (STRICTLY BEHIND 3D EYEBALLS & ALMOND LIDS!) ---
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

            if (dEye < 1.1) {
              // Sample the exact surrounding cheek/upper-lid skin tone dynamically just outside
              // this eye ellipse so the transition under the 3D eyelids is 100% invisible!
              const eye = isLeft ? MASCOT_PROJ.leftEye : MASCOT_PROJ.rightEye;
              const angle = Math.atan2((sy - eye.cy) / eye.ry, (sx - eye.cx) / eye.rx);
              const rimX = eye.cx + Math.cos(angle) * eye.rx * 1.18;
              const rimY = eye.cy + Math.sin(angle) * eye.ry * 1.24;
              const rimSample: [number, number, number, number] = [212, 134, 86, 255];
              sampleBilinear(srcData, sw, sh, rimX, rimY, rimSample);
              const eyeCut = 1 - smoothstep(0.86, 1.1, dEye);
              const depthShade = lerp(0.76, 0.98, smoothstep(0.3, 1.05, dEye));
              sr = lerp(sr, rimSample[0] * depthShade, eyeCut);
              sg = lerp(sg, rimSample[1] * depthShade, eyeCut);
              sb = lerp(sb, rimSample[2] * depthShade, eyeCut);
            }

            // Gentle smart de-lighting on warm skin midtones (prevents double-darkening under
            // real 3D lighting while keeping rich dark charcoal-espresso contrast in beard & brows!)
            const lum = (sr * 0.299 + sg * 0.587 + sb * 0.114) / 255;
            const warmness = clamp((sr - sb) / 95, 0, 1);
            const skinLift = warmness * smoothstep(0.18, 0.42, lum);
            const gamma = lerp(1.0, 0.88, skinLift);
            sr = clamp(Math.pow(sr / 255, gamma) * 255 * (1 + 0.04 * skinLift), 0, 255);
            sg = clamp(Math.pow(sg / 255, gamma) * 255 * (1 + 0.03 * skinLift), 0, 255);
            sb = clamp(Math.pow(sb / 255, gamma) * 255 * (1 + 0.02 * skinLift), 0, 255);

            // Prevent dark 2D hair curls near the upper hairline from staining open forehead skin
            const rawLum = (sr * 0.299 + sg * 0.587 + sb * 0.114) / 255;
            if (el > hairLimit - 0.1 && rawLum < 0.35) {
              const hairReject = smoothstep(hairLimit - 0.1, hairLimit - 0.02, el) *
                (1 - smoothstep(0.16, 0.35, rawLum));
              projW *= 1 - hairReject;
            }

            // Alpha safety taper
            projW *= smoothstep(220, 250, sample[3]);

            r = lerp(r, sr, projW);
            g = lerp(g, sg, projW);
            b = lerp(b, sb, projW);
            isProjected = projW > 0.25;
          }
        }
      }

      dst[idx] = r;
      dst[idx + 1] = g;
      dst[idx + 2] = b;
      dst[idx + 3] = 255;

      // --- 3. ANATOMICAL ROUGHNESS & MICRO-DETAIL HEIGHTFIELD ---
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
      // Dark hair/beard/eyebrows get matte roughness (0.86); smooth skin gets velvety Pixar satin (0.48)
      let rough = lerp(0.86, 0.48, smoothstep(0.2, 0.46, lum));
      if (isProjected) {
        // Healthy satin sheen on forehead & nose tip T-zone
        const noseT = Math.exp(-((hx / 0.088) ** 2) - (((hy + 0.15) / 0.085) ** 2));
        const foreheadT = Math.exp(-((hx / 0.19) ** 2) - (((hy - 0.3) / 0.12) ** 2));
        const lipT = Math.exp(-((hx / 0.145) ** 2) - (((hy + 0.335) / 0.048) ** 2));
        rough -= noseT * 0.11 + foreheadT * 0.08 + lipT * 0.2;
      }
      const rByte = Math.round(clamp(rough, 0.24, 0.92) * 255);
      rDst[idx] = rByte;
      rDst[idx + 1] = rByte;
      rDst[idx + 2] = rByte;
      rDst[idx + 3] = 255;

      // Micro-relief height: blends subtle organic pores + crisp projected hair/beard luminance texture!
      const poreNoise = (poreRand() - 0.5) * 0.018 * (1 - Math.abs(sinEl) * 0.5);
      const hairRelief = (1 - smoothstep(0.18, 0.44, lum)) * (0.22 - lum * 0.35);
      heightBuf[pIdx] = 0.5 + lum * 0.26 + hairRelief + poreNoise;
    }
  }

  aCtx.putImageData(albedoImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);

  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nCtx = normalCanvas.getContext("2d")!;
  nCtx.putImageData(bakeNormalFromHeight(heightBuf, w, h, 1.35, true), 0, 0);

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

  return { albedoMap, normalMap, roughnessMap };
};

/**
 * Generates a high-resolution (1024x512, 2:1 equirectangular) Pixar studio eyeball texture
 * calibrated accurately to `sasibot-3d-mascot.png`'s exact iris-to-sclera proportion:
 * bright creamy-ivory sclera clearly visible on BOTH sides of a rich chestnut-mahogany iris
 * (irisR=94, pupilR=48), radial stroma fibers, golden lower bounce crescent, and crisp catchlights!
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
    // Calibrated so crisp white sclera shows cleanly on both sides with warm soulful Pixar irises!
    const irisR = 104;
    const pupilR = 54;

    // Bright warm-ivory porcelain sclera with subtle radial depth AO
    const scleraGrad = ctx.createRadialGradient(cx, cy, irisR * 0.9, cx, cy, 320);
    scleraGrad.addColorStop(0.0, PIXAR_PALETTE.scleraCenter);
    scleraGrad.addColorStop(0.48, "#fdf8f3");
    scleraGrad.addColorStop(0.78, PIXAR_PALETTE.scleraEdge);
    scleraGrad.addColorStop(1.0, "#d7c0b0");
    ctx.fillStyle = scleraGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm rose corner tint far out in the sclera corners
    for (const dir of [-1, 1]) {
      const cornerGrad = ctx.createRadialGradient(cx + dir * 205, cy, 12, cx + dir * 205, cy, 90);
      cornerGrad.addColorStop(0, "rgba(218, 130, 112, 0.18)");
      cornerGrad.addColorStop(1, "rgba(218, 130, 112, 0)");
      ctx.fillStyle = cornerGrad;
      ctx.fillRect(0, 0, w, h);
    }

    // Soft ambient shadow halo framing the iris border
    const limbusHalo = ctx.createRadialGradient(cx, cy, irisR - 4, cx, cy, irisR + 11);
    limbusHalo.addColorStop(0, "rgba(32, 16, 10, 0.26)");
    limbusHalo.addColorStop(1, "rgba(32, 16, 10, 0)");
    ctx.fillStyle = limbusHalo;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR + 11, 0, Math.PI * 2);
    ctx.fill();

    // Rich warm chestnut-brown iris matching sasibot-3d-mascot.png!
    const irisGrad = ctx.createRadialGradient(cx, cy, pupilR * 0.72, cx, cy, irisR);
    irisGrad.addColorStop(0.0, PIXAR_PALETTE.irisCenter);
    irisGrad.addColorStop(0.32, "#633015");
    irisGrad.addColorStop(0.64, PIXAR_PALETTE.irisMid);
    irisGrad.addColorStop(0.84, "#271006");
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

    // 220 fine radial chestnut & warm-amber stroma striations
    for (let i = 0; i < 220; i += 1) {
      const angle = (i / 220) * Math.PI * 2 + (rand() - 0.5) * 0.035;
      const rStart = pupilR + 1 + rand() * 7;
      const rEnd = irisR - 6 - rand() * 8;
      const v = rand();
      ctx.strokeStyle =
        v > 0.65
          ? `rgba(168, 88, 38, ${0.22 + rand() * 0.28})`
          : v > 0.3
            ? `rgba(102, 48, 19, ${0.24 + rand() * 0.26})`
            : `rgba(20, 8, 3, ${0.28 + rand() * 0.3})`;
      ctx.lineWidth = 0.9 + rand() * 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * rStart, cy + Math.sin(angle) * rStart);
      ctx.lineTo(cx + Math.cos(angle) * rEnd, cy + Math.sin(angle) * rEnd);
      ctx.stroke();
    }

    // Warm golden-amber lower iris refraction glow (Pixar translucent eye warmth)
    const bounceGrad = ctx.createRadialGradient(cx + 8, cy + 42, 5, cx + 8, cy + 38, 54);
    bounceGrad.addColorStop(0.0, "rgba(196, 110, 48, 0.54)");
    bounceGrad.addColorStop(0.55, "rgba(148, 72, 26, 0.24)");
    bounceGrad.addColorStop(1.0, "rgba(148, 72, 26, 0)");
    ctx.fillStyle = bounceGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper eyelid ambient shadow across top of iris
    const lidShadow = ctx.createLinearGradient(cx, cy - irisR, cx, cy + 10);
    lidShadow.addColorStop(0.0, "rgba(14, 6, 3, 0.44)");
    lidShadow.addColorStop(0.46, "rgba(14, 6, 3, 0.14)");
    lidShadow.addColorStop(1.0, "rgba(14, 6, 3, 0)");
    ctx.fillStyle = lidShadow;
    ctx.fillRect(cx - irisR, cy - irisR, irisR * 2, irisR * 1.2);
    ctx.restore();

    // Deep velvety pupil
    const pupilGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, pupilR);
    pupilGrad.addColorStop(0.0, "#020101");
    pupilGrad.addColorStop(0.84, "#070302");
    pupilGrad.addColorStop(1.0, "rgba(14, 6, 3, 0.9)");
    ctx.fillStyle = pupilGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, pupilR, 0, Math.PI * 2);
    ctx.fill();

    // Crisp iconic Pixar catchlights matching sasibot-3d-mascot.png (clean single key sparkle + tiny rim dot)
    ctx.fillStyle = "rgba(255, 255, 255, 0.98)";
    ctx.beginPath();
    ctx.ellipse(cx - 28, cy - 26, 17, 15, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 250, 244, 0.62)";
    ctx.beginPath();
    ctx.arc(cx + 28, cy + 25, 5.4, 0, Math.PI * 2);
    ctx.fill();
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
