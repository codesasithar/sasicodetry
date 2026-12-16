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
  earSkin: 0xde9363,
  earInner: 0x9b5130,
  hairDark: "#141210",
  hairMid: "#231e1b",
  hairHighlight: "#3b332d",
  beardDark: "#16110e",
  beardMid: "#261d17",
  irisCenter: "#160702",
  irisMid: "#5b2a11",
  irisRim: "#100602",
  scleraCenter: "#fffdfa",
  scleraEdge: "#e9dad0",
  caruncle: 0xcc7868,
} as const;

/**
 * Exact Pixar cranial proportions matched 1:1 to `sasibot-3d-mascot.png` bare skull:
 *  - Cute balanced broad Pixar head (`rx = 0.442, ry = 0.538, rz = 0.440`)
 *  - Eyes centered at (369.5, 346.5) & (506.5, 345.0) -> hy = +0.036, hx = +-0.203
 *  - Deeply recessed orbital sockets (`eyeSocketZ = 0.278`, `eyeballRadius = 0.108`) so eyelids
 *    nestle seamlessly inside the sculpted orbital rim with zero 3/4 bulging!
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
  // Exact eye socket placement recessed cleanly inside sculpted orbital rim
  eyeNx: 0.456,
  eyeNy: 0.066,
  eyeSocketX: 0.203,
  eyeSocketY: 0.036,
  eyeSocketZ: 0.284,
  eyeballRadius: 0.108,
  // Nose landmarks (normalized ny)
  noseTipNy: -0.276,
  // Mouth & smile landmarks (normalized ny)
  mustacheCenterNy: -0.434,
  mouthLineCenterNy: -0.534,
  mouthCornerNx: 0.392,
  mouthCornerNy: -0.468,
  lowerLipNy: -0.624,
  soulPatchNy: -0.715,
  // Eyebrow landmarks measured pixel-for-pixel from sasibot-3d-mascot.png
  browNyInner: 0.312,
  browNyPeak: 0.336,
  browNyOuter: 0.284,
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

    // 2. Precision recessed orbital sockets framed by sculpted upper hood, lateral rim & lower pillow
    //    so 0.108 Pixar eyeballs + contoured almond lids nestle seamlessly INSIDE the face (zero bulging!)
    const eyeDxL = (nx + HEAD_DIMS.eyeNx) / 0.195;
    const eyeDxR = (nx - HEAD_DIMS.eyeNx) / 0.195;
    const eyeDy = (ny - HEAD_DIMS.eyeNy) / 0.105;
    const orbitL = Math.exp(-(eyeDxL * eyeDxL) - eyeDy * eyeDy);
    const orbitR = Math.exp(-(eyeDxR * eyeDxR) - eyeDy * eyeDy);
    const orbitDeep =
      Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.145) ** 2) - (((ny - HEAD_DIMS.eyeNy) / 0.082) ** 2)) +
      Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.145) ** 2) - (((ny - HEAD_DIMS.eyeNy) / 0.082) ** 2));

    // Sculpted supraorbital brow ridge & smooth upper eyelid hood sheltering the top of the eye
    const browL = Math.exp(-(((nx + 0.44) / 0.26) ** 2) - (((ny - HEAD_DIMS.browNyPeak) / 0.095) ** 2));
    const browR = Math.exp(-(((nx - 0.44) / 0.26) ** 2) - (((ny - HEAD_DIMS.browNyPeak) / 0.095) ** 2));
    const upperHoodL = Math.exp(-(((nx + 0.44) / 0.21) ** 2) - (((ny - 0.205) / 0.064) ** 2));
    const upperHoodR = Math.exp(-(((nx - 0.44) / 0.21) ** 2) - (((ny - 0.205) / 0.064) ** 2));
    // Soft organic supratarsal eyelid crease (gentle fold, zero harsh canyon when eyes close!)
    const lidCreaseL = Math.exp(-(((nx + 0.45) / 0.165) ** 2) - (((ny - 0.158) / 0.028) ** 2));
    const lidCreaseR = Math.exp(-(((nx - 0.45) / 0.165) ** 2) - (((ny - 0.158) / 0.028) ** 2));
    // Lateral orbital rim fullness cradling the outer eye corner in 3/4 view!
    const latRimL = Math.exp(-(((nx + 0.675) / 0.095) ** 2) - (((ny - 0.072) / 0.115) ** 2));
    const latRimR = Math.exp(-(((nx - 0.675) / 0.095) ** 2) - (((ny - 0.072) / 0.115) ** 2));
    // Glabella (smooth gentle dip between inner eyebrows) + subtle radix indent at nose root
    const glabella = Math.exp(-((nx / 0.095) ** 2) - (((ny - 0.24) / 0.09) ** 2));
    const radixDip = Math.exp(-((nx / 0.078) ** 2) - (((ny - 0.105) / 0.065) ** 2));
    // Youthful smooth lower orbital transition into plump apple cheeks (zero puffy under-eye bags!)
    const lowerOrbL = Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.22) ** 2) - (((ny + 0.076) / 0.075) ** 2));
    const lowerOrbR = Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.22) ** 2) - (((ny + 0.076) / 0.075) ** 2));

    z +=
      ((browL + browR) * 0.032 +
        (upperHoodL + upperHoodR) * 0.02 -
        (lidCreaseL + lidCreaseR) * 0.008 +
        (latRimL + latRimR) * 0.022 -
        glabella * 0.008 -
        radixDip * 0.011 -
        (orbitL + orbitR) * 0.088 -
        orbitDeep * 0.066 +
        (lowerOrbL + lowerOrbR) * 0.012) *
      frontMask;

    // 3. Sculpted 3D Pixar button nose: slender bridge, soft rounded tip, cute alar wings & underside nostrils!
    const noseBridge =
      Math.exp(-((nx / 0.064) ** 2)) *
      smoothstep(-0.3, -0.04, ny) *
      (1 - smoothstep(0.06, 0.2, ny));
    const noseDorsumRound = Math.exp(-((nx / 0.082) ** 2) - (((ny + 0.16) / 0.13) ** 2));
    // Soft broad rounded Pixar button tip (super-Gaussian pillow rather than sharp triangle!)
    const tipR2 = (nx / 0.138) ** 2 + ((ny - HEAD_DIMS.noseTipNy) / 0.092) ** 2;
    const noseTip = Math.exp(-Math.pow(tipR2, 1.18));
    // Subtle rounded columella base dropping gently between the nostrils
    const columella = Math.exp(-((nx / 0.045) ** 2) - (((ny + 0.352) / 0.036) ** 2));
    // Plush rounded alar wings curling neatly into well-defined alar-facial creases
    const alarL = Math.exp(-(((nx + 0.152) / 0.084) ** 2) - (((ny + 0.304) / 0.058) ** 2));
    const alarR = Math.exp(-(((nx - 0.152) / 0.084) ** 2) - (((ny + 0.304) / 0.058) ** 2));
    const alarGrooveL = Math.exp(-(((nx + 0.236) / 0.042) ** 2) - (((ny + 0.296) / 0.068) ** 2));
    const alarGrooveR = Math.exp(-(((nx - 0.236) / 0.042) ** 2) - (((ny + 0.296) / 0.068) ** 2));
    // True recessed underside nostril dimples tucked cleanly beneath the alar wings
    const nostrilCavL = Math.exp(-(((nx + 0.106) / 0.042) ** 2) - (((ny + 0.376) / 0.018) ** 2));
    const nostrilCavR = Math.exp(-(((nx - 0.106) / 0.042) ** 2) - (((ny + 0.376) / 0.018) ** 2));
    // Soft philtrum dimple right below columella leading into mustache
    const philtrum = Math.exp(-((nx / 0.046) ** 2) - (((ny + 0.404) / 0.036) ** 2));

    z +=
      (noseBridge * 0.048 +
        noseDorsumRound * 0.022 +
        noseTip * 0.128 +
        columella * 0.024 +
        (alarL + alarR) * 0.058 -
        (alarGrooveL + alarGrooveR) * 0.02 -
        (nostrilCavL + nostrilCavR) * 0.024 -
        philtrum * 0.008) *
      frontMask;
    y -= (noseTip * 0.009 + columella * 0.006) * frontMask;

    // 4. Full, warm, plush Pixar cheeks + delicate nasolabial laugh fold contours!
    const zygomaL = Math.exp(-(((nx + 0.62) / 0.23) ** 2) - (((ny + 0.12) / 0.17) ** 2));
    const zygomaR = Math.exp(-(((nx - 0.62) / 0.23) ** 2) - (((ny + 0.12) / 0.17) ** 2));
    const cheekL = Math.exp(-(((nx + 0.49) / 0.24) ** 2) - (((ny + 0.29) / 0.19) ** 2));
    const cheekR = Math.exp(-(((nx - 0.49) / 0.24) ** 2) - (((ny + 0.29) / 0.19) ** 2));
    const lowerCheekL = Math.exp(-(((nx + 0.56) / 0.24) ** 2) - (((ny + 0.52) / 0.18) ** 2));
    const lowerCheekR = Math.exp(-(((nx - 0.56) / 0.24) ** 2) - (((ny + 0.52) / 0.18) ** 2));
    // Soft organic nasolabial fold arching from outer alar wing down toward smile corner
    const nlfT = clamp((-ny - 0.29) / 0.22, 0, 1);
    const nlfTargetX = lerp(0.245, 0.435, nlfT);
    const nlfEnv = smoothstep(-0.24, -0.32, ny) * (1 - smoothstep(-0.47, -0.56, ny));
    const nlfGroove = Math.exp(-(((absNx - nlfTargetX) / 0.045) ** 2)) * nlfEnv;
    const nlfPad = Math.exp(-(((absNx - (nlfTargetX + 0.068)) / 0.075) ** 2)) * nlfEnv;

    const cheekVol =
      ((zygomaL + zygomaR) * 0.03 +
        (cheekL + cheekR) * 0.048 +
        (lowerCheekL + lowerCheekR) * 0.024 +
        nlfPad * 0.014 -
        nlfGroove * 0.012) *
      frontMask;
    x += Math.sign(nx) * cheekVol * 0.28;
    z += cheekVol * 0.92;

    // 5. Sculpted 3D Smile, Mustache Cushion, Cupid's Bow, Plush Lower Lip & Bearded Chin!
    const smileT = clamp(absNx / HEAD_DIMS.mouthCornerNx, 0, 1.3);
    const smileCurveNy = HEAD_DIMS.mouthLineCenterNy + 0.066 * (smileT * smileT);
    const smileMask = Math.exp(-((nx / 0.385) ** 2));

    const mouthBarrel = Math.exp(-((nx / 0.38) ** 2) - (((ny + 0.53) / 0.145) ** 2));
    const mustachePad = Math.exp(-((nx / 0.365) ** 2) - (((ny - (smileCurveNy + 0.082)) / 0.048) ** 2));
    // Delicate upper vermilion cushion tucked right below mustache & above the smile line
    const upperLip =
      Math.exp(-((nx / 0.245) ** 2) - (((ny - (smileCurveNy + 0.03)) / 0.025) ** 2)) *
      (0.88 + 0.12 * Math.cos(clamp(nx / 0.09, -Math.PI, Math.PI)));
    // Crisp closed smile parting crease
    const lipParting = smileMask * Math.exp(-(((ny - smileCurveNy) / 0.017) ** 2));
    // Warm recessed cheek-corner smile dimples (modiolus pockets)
    const cornerL = Math.exp(
      -(((nx + HEAD_DIMS.mouthCornerNx) / 0.052) ** 2) -
        (((ny - HEAD_DIMS.mouthCornerNy) / 0.044) ** 2),
    );
    const cornerR = Math.exp(
      -(((nx - HEAD_DIMS.mouthCornerNx) / 0.052) ** 2) -
        (((ny - HEAD_DIMS.mouthCornerNy) / 0.044) ** 2),
    );
    // Plush rounded lower lip pillow catching soft Pixar satin specular!
    const lowerLip = Math.exp(-((nx / 0.255) ** 2) - (((ny - (smileCurveNy - 0.068)) / 0.044) ** 2));
    const mentolabial = Math.exp(-((nx / 0.21) ** 2) - (((ny + 0.695) / 0.038) ** 2));
    // Groomed short-beard chin pad & subtle jaw beard cushion
    const chinPad = Math.exp(-((nx / 0.365) ** 2) - (((ny + 0.845) / 0.13) ** 2));
    const jawRimL = Math.exp(-(((nx + 0.45) / 0.21) ** 2) - (((ny + 0.71) / 0.125) ** 2));
    const jawRimR = Math.exp(-(((nx - 0.45) / 0.21) ** 2) - (((ny + 0.71) / 0.125) ** 2));

    z +=
      (mouthBarrel * 0.024 +
        mustachePad * 0.025 +
        upperLip * 0.014 -
        lipParting * 0.025 -
        (cornerL + cornerR) * 0.024 +
        lowerLip * 0.038 -
        mentolabial * 0.018 +
        chinPad * 0.04 +
        (jawRimL + jawRimR) * 0.024) *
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
  eyebrows: Array<{ group: THREE.Group; restY: number; restZ: number; restRotZ: number; side: -1 | 1 }>;
  textures: THREE.Texture[];
  disposeExtra: () => void;
}
