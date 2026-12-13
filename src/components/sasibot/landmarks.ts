import type * as THREE from "three";

export type ThreeRuntime = typeof import("three");
export type Vec3 = readonly [number, number, number];

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deterministic fast PRNG for reproducible textures and micro-grooming. */
export const createRng = (seedInit: number) => {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
};

/**
 * Exact orthographic projection parameters mapping 3D head-local coordinates `(hx, hy)` onto
 * `sasibot-3d-mascot.png` (864x1152), centered on the true bare-skull center (`srcCenterY = 358`,
 * skull crown y=176 to chin y=540 -> ry=182px, cheek-to-cheek rx=148px -> 0.452 x 0.538!).
 */
export const MASCOT_PROJ = {
  srcCenterX: 438.5,
  srcCenterY: 358.0,
  pxPerUnit: 334.0,
  // Measured eye ellipses (+4px margin to cleanly clear outer 2D lash tips behind our 3D eyelids!)
  leftEye: { cx: 369.5, cy: 346.5, rx: 43.0, ry: 25.0 },
  rightEye: { cx: 506.5, cy: 345.0, rx: 40.5, ry: 24.5 },
} as const;

export const PIXAR_PALETTE = {
  skinBase: "#df9462",
  skinForehead: "#e9a878",
  skinShadow: "#bc6f42",
  earSkin: 0xdd9160,
  earInner: 0xa65836,
  hairDark: "#141210",
  hairMid: "#231e1b",
  hairHighlight: "#3b332d",
  beardDark: "#19130f",
  beardMid: "#292019",
  irisCenter: "#160702",
  irisMid: "#4d230e",
  irisRim: "#0e0502",
  scleraCenter: "#fffdfa",
  scleraEdge: "#ecded4",
  caruncle: 0xd07c6a,
} as const;

/**
 * Exact Pixar cranial proportions matched 1:1 to `sasibot-3d-mascot.png` bare skull:
 *  - Cute balanced broad Pixar head (`rx = 0.452, ry = 0.538, rz = 0.442`)
 *  - Eyes centered at (369.5, 346.5) & (506.5, 345.0) -> hy = +0.036, hx = +-0.203
 *  - Eyebrows at y=296 -> ny = +0.345
 *  - Nose tip at y=408 -> ny = -0.278
 *  - Mustache at y=436 -> ny = -0.434
 *  - Smile at y=454 -> ny = -0.534, corners at y=442 -> ny = -0.467
 *  - Lower lip at y=470 -> ny = -0.623
 *  - Chin bottom at y=538 -> ny = -1.00
 */
export const HEAD_DIMS = {
  rx: 0.442,
  ry: 0.538,
  rz: 0.44,
  // Exact eye socket placement matching mascot pixel centers
  eyeNx: 0.456,
  eyeNy: 0.066,
  eyeSocketX: 0.201,
  eyeSocketY: 0.035,
  eyeSocketZ: 0.298,
  eyeballRadius: 0.116,
  // Nose landmarks (normalized ny)
  noseTipNy: -0.278,
  // Mouth & smile landmarks (normalized ny)
  mustacheCenterNy: -0.434,
  mouthLineCenterNy: -0.534,
  mouthCornerNx: 0.392,
  mouthCornerNy: -0.468,
  lowerLipNy: -0.624,
  soulPatchNy: -0.715,
  // Eyebrow landmarks (normalized ny)
  browNyInner: 0.325,
  browNyPeak: 0.352,
  browNyOuter: 0.305,
} as const;

/**
 * Evaluates Sasithar's exact organic wide forehead / temple / sideburn / nape hairline elevation (rad)
 * measured from `sasibot-3d-mascot.png` (wide open forehead straight across x=302..562,
 * curving cleanly down vertically in front of the ears into slender sideburns).
 */
export const evaluateHairlineEl = (az: number): number => {
  const absAz = Math.abs(az);
  // Wide, open, friendly rounded-square Pixar forehead measured from `sasibot-3d-mascot.png`:
  // stays cleanly horizontal across the forehead up to absAz ~ 1.12, then drops down temples!
  const templeDip = smoothstep(1.12, 1.4, absAz);
  const sideburnDrop = smoothstep(1.28, 1.46, absAz) * (1 - smoothstep(1.56, 1.78, absAz));
  const earCutout = smoothstep(1.48, 1.66, absAz) * (1 - smoothstep(1.86, 2.08, absAz));
  const backDrop = smoothstep(1.76, 2.48, absAz);
  // Subtle natural asymmetry from `sasibot-3d-mascot.png`: open right forehead, soft wave dip left
  const asymFront =
    (0.062 * Math.sin(az * 1.28 + 0.18) - 0.018 * Math.exp(-(((az + 0.36) / 0.36) ** 2))) *
    (1 - templeDip);
  return (
    0.85 +
    asymFront -
    0.74 * templeDip -
    0.26 * sideburnDrop +
    0.16 * earCutout -
    0.64 * backDrop
  );
};

/**
 * Evaluates the exact sculpted 3D head surface point `(x, y, z)` for spherical coordinates
 * `az` in [-PI, PI] (0 = +Z front, +PI/2 = +X right) and `el` in [-PI/2, PI/2] (+PI/2 = top).
 * Uses a smooth Pixar super-ellipsoid (squircle) profile calibrated 1:1 to pixel measurements of
 * `sasibot-3d-mascot.png` for wide forehead corners, plump full cheeks, U-shaped jawline & broad chin!
 */
export const evaluateHeadSurface = (az: number, el: number): [number, number, number] => {
  const cosEl = Math.cos(el);
  const sinEl = Math.sin(el);
  const sinAz = Math.sin(az);
  const cosAz = Math.cos(az);
  const nx = sinAz * cosEl;
  const ny = sinEl;
  const nz = cosAz * cosEl;
  const absNx = Math.abs(nx);
  const absNy = Math.abs(ny);

  const { rx: baseRx, ry: baseRy, rz: baseRz } = HEAD_DIMS;

  // 1. Exact Pixar squircle (super-ellipsoid) cranial silhouette matched pixel-for-pixel to
  //    `sasibot-3d-mascot.png`: full plump cheeks, broad U-shaped jawline & friendly rounded chin!
  //    (Eliminates spherical egg-pinching while keeping the bottom chin softly curved, never boxy.)
  const p = lerp(2.3, 2.26, smoothstep(-0.18, 0.18, ny));
  const superCos = Math.pow(Math.max(0, 1 - Math.pow(absNy, p)), 1 / p);
  // Subtle rounded-chin taper only near the very bottom while keeping jawline full & U-shaped
  const chinRound = 1 - 0.085 * smoothstep(-0.74, -0.96, ny);
  // Clean rounded gonial jaw-angle fullness so 3/4 turns show a crisp, solid Pixar jawline!
  const jawAngleFull =
    1 + 0.018 * Math.exp(-(((Math.abs(sinAz) - 0.82) / 0.28) ** 2) - (((ny + 0.62) / 0.2) ** 2));
  // Subtle under-jaw neck taper strictly at the back-under-jaw so jawline separates crisply in 3/4 view
  const underJawClean =
    1 - 0.06 * smoothstep(0.05, -0.55, cosAz) * smoothstep(-0.56, -0.88, ny);

  let x = sinAz * superCos * baseRx * chinRound * jawAngleFull * underJawClean;
  let y = ny * baseRy;
  let z = cosAz * superCos * baseRz * chinRound * underJawClean;

  // Gently soften the very bottom tip of the chin (friendly Pixar rounded-U chin, never boxy or pointy!)
  if (ny < -0.86) {
    const chinBottomFlat = smoothstep(-0.86, -1.0, ny);
    y += chinBottomFlat * 0.008;
  }

  if (nz > 0) {
    const frontMask = smoothstep(0.04, 0.36, nz);

    // 2. Precision recessed orbital sockets sized cleanly for 0.116 Pixar eyeballs + almond lids
    const eyeDxL = (nx + HEAD_DIMS.eyeNx) / 0.21;
    const eyeDxR = (nx - HEAD_DIMS.eyeNx) / 0.21;
    const eyeDy = (ny - HEAD_DIMS.eyeNy) / 0.132;
    const orbitL = Math.exp(-(eyeDxL * eyeDxL) - eyeDy * eyeDy);
    const orbitR = Math.exp(-(eyeDxR * eyeDxR) - eyeDy * eyeDy);
    const orbitDeep =
      Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.148) ** 2) - (((ny - HEAD_DIMS.eyeNy) / 0.095) ** 2)) +
      Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.148) ** 2) - (((ny - HEAD_DIMS.eyeNy) / 0.095) ** 2));

    const browL = Math.exp(-(((nx + 0.4) / 0.25) ** 2) - (((ny - HEAD_DIMS.browNyPeak) / 0.095) ** 2));
    const browR = Math.exp(-(((nx - 0.4) / 0.25) ** 2) - (((ny - HEAD_DIMS.browNyPeak) / 0.095) ** 2));
    const glabella = Math.exp(-((nx / 0.1) ** 2) - (((ny - 0.24) / 0.1) ** 2));
    const lowerOrbL = Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.2) ** 2) - (((ny + 0.085) / 0.06) ** 2));
    const lowerOrbR = Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.2) ** 2) - (((ny + 0.085) / 0.06) ** 2));

    z +=
      ((browL + browR) * 0.032 -
        glabella * 0.008 -
        (orbitL + orbitR) * 0.078 -
        orbitDeep * 0.055 +
        (lowerOrbL + lowerOrbR) * 0.024) *
      frontMask;

    // 3. Sculpted 3D Pixar nose matching Sasithar's broad-winged friendly button nose!
    const noseBridge =
      Math.exp(-((nx / 0.076) ** 2)) *
      smoothstep(-0.3, -0.02, ny) *
      (1 - smoothstep(0.08, 0.24, ny));
    const noseTip = Math.exp(-((nx / 0.145) ** 2) - (((ny - HEAD_DIMS.noseTipNy) / 0.098) ** 2));
    const alarL = Math.exp(-(((nx + 0.155) / 0.088) ** 2) - (((ny + 0.305) / 0.06) ** 2));
    const alarR = Math.exp(-(((nx - 0.155) / 0.088) ** 2) - (((ny + 0.305) / 0.06) ** 2));
    const alarGrooveL = Math.exp(-(((nx + 0.24) / 0.044) ** 2) - (((ny + 0.295) / 0.07) ** 2));
    const alarGrooveR = Math.exp(-(((nx - 0.24) / 0.044) ** 2) - (((ny + 0.295) / 0.07) ** 2));

    z +=
      (noseBridge * 0.058 +
        noseTip * 0.148 +
        (alarL + alarR) * 0.056 -
        (alarGrooveL + alarGrooveR) * 0.016) *
      frontMask;
    y -= noseTip * 0.008 * frontMask;

    // 4. Full, warm, plush Pixar cheeks (apple cheeks + smooth lower cheek curve down to jawline!)
    const zygomaL = Math.exp(-(((nx + 0.62) / 0.24) ** 2) - (((ny + 0.12) / 0.18) ** 2));
    const zygomaR = Math.exp(-(((nx - 0.62) / 0.24) ** 2) - (((ny + 0.12) / 0.18) ** 2));
    const cheekL = Math.exp(-(((nx + 0.5) / 0.26) ** 2) - (((ny + 0.3) / 0.2) ** 2));
    const cheekR = Math.exp(-(((nx - 0.5) / 0.26) ** 2) - (((ny + 0.3) / 0.2) ** 2));
    const lowerCheekL = Math.exp(-(((nx + 0.56) / 0.24) ** 2) - (((ny + 0.52) / 0.18) ** 2));
    const lowerCheekR = Math.exp(-(((nx - 0.56) / 0.24) ** 2) - (((ny + 0.52) / 0.18) ** 2));
    const cheekVol =
      ((zygomaL + zygomaR) * 0.03 +
        (cheekL + cheekR) * 0.048 +
        (lowerCheekL + lowerCheekR) * 0.024) *
      frontMask;
    x += Math.sign(nx) * cheekVol * 0.3;
    z += cheekVol * 0.92;

    // 5. Sculpted 3D Smile, Mustache Cushion, Plush Lower Lip & Broad Rounded Bearded Chin!
    const smileT = clamp(absNx / HEAD_DIMS.mouthCornerNx, 0, 1.3);
    const smileCurveNy = HEAD_DIMS.mouthLineCenterNy + 0.064 * (smileT * smileT);
    const smileMask = Math.exp(-((nx / 0.38) ** 2));

    const mouthBarrel = Math.exp(-((nx / 0.38) ** 2) - (((ny + 0.53) / 0.145) ** 2));
    const mustachePad = Math.exp(-((nx / 0.36) ** 2) - (((ny - (smileCurveNy + 0.078)) / 0.048) ** 2));
    const lipParting = smileMask * Math.exp(-(((ny - smileCurveNy) / 0.021) ** 2));
    const cornerL = Math.exp(
      -(((nx + HEAD_DIMS.mouthCornerNx) / 0.055) ** 2) -
        (((ny - HEAD_DIMS.mouthCornerNy) / 0.048) ** 2),
    );
    const cornerR = Math.exp(
      -(((nx - HEAD_DIMS.mouthCornerNx) / 0.055) ** 2) -
        (((ny - HEAD_DIMS.mouthCornerNy) / 0.048) ** 2),
    );
    const lowerLip = Math.exp(-((nx / 0.26) ** 2) - (((ny - (smileCurveNy - 0.072)) / 0.046) ** 2));
    const mentolabial = Math.exp(-((nx / 0.22) ** 2) - (((ny + 0.7) / 0.042) ** 2));
    const chinPad = Math.exp(-((nx / 0.36) ** 2) - (((ny + 0.85) / 0.13) ** 2));
    const jawRimL = Math.exp(-(((nx + 0.44) / 0.2) ** 2) - (((ny + 0.72) / 0.12) ** 2));
    const jawRimR = Math.exp(-(((nx - 0.44) / 0.2) ** 2) - (((ny + 0.72) / 0.12) ** 2));

    z +=
      (mouthBarrel * 0.024 +
        mustachePad * 0.024 -
        lipParting * 0.02 -
        (cornerL + cornerR) * 0.018 +
        lowerLip * 0.034 -
        mentolabial * 0.014 +
        chinPad * 0.038 +
        (jawRimL + jawRimR) * 0.022) *
      frontMask;
  }

  if (nz < 0) {
    const backCurve = smoothstep(0.0, -0.68, nz) * (1 - smoothstep(0.54, 0.96, absNy));
    z -= backCurve * 0.03;
  }

  return [x, y, z];
};

export const projectFrontToHeadSurface = (
  nx: number,
  ny: number,
  radialOffset = 0,
): [number, number, number] => {
  const el = Math.asin(clamp(ny, -0.995, 0.995));
  const cosEl = Math.max(0.02, Math.cos(el));
  const sinAz = clamp(nx / cosEl, -0.999, 0.999);
  const az = Math.asin(sinAz);
  const [x, y, z] = evaluateHeadSurface(az, el);
  const nz = Math.cos(az) * cosEl;
  return [x + nx * radialOffset, y + ny * radialOffset, z + nz * radialOffset];
};

export interface DetailedHeadRig {
  root: THREE.Group;
  headPivot: THREE.Group;
  headMesh: THREE.Mesh;
  eyeballs: THREE.Group[];
  upperLids: Array<{ group: THREE.Group; restRotX: number }>;
  lowerLids: Array<{ group: THREE.Group; restRotX: number }>;
  textures: THREE.Texture[];
  disposeExtra: () => void;
}
