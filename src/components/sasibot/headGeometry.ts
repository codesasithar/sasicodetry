import type * as THREE from "three";
import {
  HEAD_DIMS,
  type ThreeRuntime,
  clamp,
  evaluateHeadSurface,
  smoothstep,
} from "./landmarks";

/**
 * Builds a high-resolution (160x120) anatomically sculpted 3D Pixar caricature head
 * aligned 1:1 with `sasibot-3d-mascot.png`, with 3 real Three.js Morph Targets:
 *  - index 0 ("smile"): Duchenne warm smile — lifts mouth corners & cheek apples, softly deepens
 *    nasolabial laugh fold, and gently squints lower orbital rim ("smiling eyes"!)
 *  - index 1 ("browLift"): smoothly lifts & gently arches the brow ridge & upper hood in lockstep
 *    with the 3D groomed eyebrows!
 *  - index 2 ("blink"): subtle organic orbital skin squeeze during blinks
 */
export const createDetailedHeadGeometry = (THREE: ThreeRuntime): THREE.BufferGeometry => {
  const cols = 160;
  const rows = 120;
  const vertexCount = (cols + 1) * (rows + 1);

  const positions = new Float32Array(vertexCount * 3);
  const smilePositions = new Float32Array(vertexCount * 3);
  const browPositions = new Float32Array(vertexCount * 3);
  const blinkPositions = new Float32Array(vertexCount * 3);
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

      const [x, y, z] = evaluateHeadSurface(az, el);

      const i3 = vIdx * 3;
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      let sx = x;
      let sy = y;
      let sz = z;
      let bx = x;
      let by = y;
      let bz = z;
      let kx = x;
      let ky = y;
      let kz = z;

      if (nz > 0) {
        const frontMask = smoothstep(0.08, 0.42, nz);

        // Morph 0: Warm Duchenne smile (lifts smile corners, plumps cheek apples, gentle eye crinkle!)
        const cornerPull =
          (Math.exp(-(((nx + HEAD_DIMS.mouthCornerNx) / 0.145) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.mouthCornerNx) / 0.145) ** 2))) *
          Math.exp(-(((ny - HEAD_DIMS.mouthCornerNy) / 0.12) ** 2));
        const cheekLift =
          (Math.exp(-(((nx + 0.46) / 0.22) ** 2)) + Math.exp(-(((nx - 0.46) / 0.22) ** 2))) *
          Math.exp(-(((ny + 0.22) / 0.16) ** 2));
        const lowerEyeSquint =
          (Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.19) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.19) ** 2))) *
          Math.exp(-(((ny + 0.068) / 0.072) ** 2));
        const alarWiden =
          (Math.exp(-(((nx + 0.16) / 0.08) ** 2)) + Math.exp(-(((nx - 0.16) / 0.08) ** 2))) *
          Math.exp(-(((ny + 0.3) / 0.06) ** 2));

        sx += Math.sign(nx) * (cornerPull * 0.013 + cheekLift * 0.008 + alarWiden * 0.004) * frontMask;
        sy += (cornerPull * 0.022 + cheekLift * 0.016 + lowerEyeSquint * 0.01) * frontMask;
        sz += (cheekLift * 0.017 + lowerEyeSquint * 0.009 - cornerPull * 0.007) * frontMask;

        // Morph 1: Expressive brow lift (elevates brow ridge & upper hood cleanly with 3D brows!)
        const browRegion =
          (Math.exp(-(((nx + 0.42) / 0.26) ** 2)) + Math.exp(-(((nx - 0.42) / 0.26) ** 2))) *
          Math.exp(-(((ny - HEAD_DIMS.browNyPeak) / 0.13) ** 2));
        const hoodFollow =
          (Math.exp(-(((nx + 0.44) / 0.22) ** 2)) + Math.exp(-(((nx - 0.44) / 0.22) ** 2))) *
          Math.exp(-(((ny - 0.21) / 0.075) ** 2));
        by += (browRegion * 0.023 + hoodFollow * 0.01) * frontMask;
        bz += browRegion * 0.005 * frontMask;

        // Morph 2: Subtle orbital tissue squeeze during blinks
        const upperRim =
          (Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.19) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.19) ** 2))) *
          Math.exp(-(((ny - 0.2) / 0.07) ** 2));
        const lowerRim =
          (Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.18) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.18) ** 2))) *
          Math.exp(-(((ny + 0.068) / 0.06) ** 2));
        ky += (-upperRim * 0.008 + lowerRim * 0.005) * frontMask;
        kz += (upperRim * 0.004 + lowerRim * 0.003) * frontMask;
      }

      const poleFade = clamp(cosEl * 4, 0, 1);
      smilePositions[i3] = x + (sx - x) * poleFade;
      smilePositions[i3 + 1] = y + (sy - y) * poleFade;
      smilePositions[i3 + 2] = z + (sz - z) * poleFade;

      browPositions[i3] = x + (bx - x) * poleFade;
      browPositions[i3 + 1] = y + (by - y) * poleFade;
      browPositions[i3 + 2] = z + (bz - z) * poleFade;

      blinkPositions[i3] = x + (kx - x) * poleFade;
      blinkPositions[i3 + 1] = y + (ky - y) * poleFade;
      blinkPositions[i3 + 2] = z + (kz - z) * poleFade;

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

  geometry.morphAttributes.position = [
    new THREE.Float32BufferAttribute(smilePositions, 3),
    new THREE.Float32BufferAttribute(browPositions, 3),
    new THREE.Float32BufferAttribute(blinkPositions, 3),
  ];
  geometry.morphTargetsRelative = false;

  return geometry;
};

/** Helper that paints subtle warm anatomical ambient occlusion onto ear mesh vertices. */
const applyUniformVertexAO = (
  THREE: ThreeRuntime,
  geo: THREE.BufferGeometry,
  r: number,
  g: number,
  b: number,
) => {
  const count = geo.attributes.position.count;
  const cols = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    cols[i * 3] = r;
    cols[i * 3 + 1] = g;
    cols[i * 3 + 2] = b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
};

/**
 * Builds an anatomically sculpted, smooth Pixar 3D ear matching `sasibot-3d-mascot.png`:
 * cupped pinna shell with warm interior cavity AO, continuous tapered C-helix rim, recessed
 * deep-terracotta concha bowl, smooth Y-fork antihelix ridge, tragus flap, and plump earlobe.
 */
export const createDetailedEar = (
  THREE: ThreeRuntime,
  side: -1 | 1,
  skinMat: THREE.Material,
  innerMat: THREE.Material,
): THREE.Group => {
  const ear = new THREE.Group();

  const pinnaGeo = new THREE.SphereGeometry(1, 32, 24);
  const pAttr = pinnaGeo.attributes.position;
  const pinnaColors = new Float32Array(pAttr.count * 3);
  for (let i = 0; i < pAttr.count; i += 1) {
    const vx = pAttr.getX(i);
    const vy = pAttr.getY(i);
    const vz = pAttr.getZ(i);
    const lobeTaper = 1 + 0.14 * vy - 0.12 * Math.max(0, -vy);
    const cupFactor = 1 - vx * vx * 0.72 - vy * vy * 0.62;
    const cupZ = vz > 0 ? vz * 0.56 - 0.3 * cupFactor : vz * 0.72;
    pAttr.setXYZ(i, vx * 0.056 * lobeTaper, vy * 0.126, cupZ * 0.05 + Math.abs(vx) * 0.014);

    // Rich warm Pixar crevice AO inside the anterior cupped bowl & slight warmth on lobe!
    const inBowl = vz > 0 ? clamp(cupFactor * 1.15, 0, 1) * smoothstep(0.0, 0.55, vz) : 0;
    const headJoinShade = clamp((-vx * side + 0.35) * 0.45, 0, 0.35);
    const shade = 1 - inBowl * 0.34 - headJoinShade * 0.28;
    // Slight warm rosy shift inside crevices so shadows glow terracotta, never muddy grey!
    pinnaColors[i * 3] = clamp(shade + inBowl * 0.06, 0.52, 1.04);
    pinnaColors[i * 3 + 1] = clamp(shade - inBowl * 0.05, 0.44, 1.0);
    pinnaColors[i * 3 + 2] = clamp(shade - inBowl * 0.08, 0.4, 0.98);
  }
  pinnaGeo.setAttribute("color", new THREE.BufferAttribute(pinnaColors, 3));
  pinnaGeo.computeVertexNormals();
  const pinna = new THREE.Mesh(pinnaGeo, skinMat);
  pinna.position.set(0, 0, -0.008);
  ear.add(pinna);

  const helixPts = [
    new THREE.Vector3(-side * 0.016, 0.036, 0.024),
    new THREE.Vector3(-side * 0.006, 0.104, 0.016),
    new THREE.Vector3(side * 0.032, 0.118, 0.006),
    new THREE.Vector3(side * 0.054, 0.068, 0.002),
    new THREE.Vector3(side * 0.05, -0.018, 0.006),
    new THREE.Vector3(side * 0.034, -0.088, 0.01),
    new THREE.Vector3(side * 0.004, -0.116, 0.014),
    new THREE.Vector3(-side * 0.022, -0.098, 0.016),
  ];
  const helixCurve = new THREE.CatmullRomCurve3(helixPts);
  const helixGeo = new THREE.TubeGeometry(helixCurve, 36, 0.021, 14, false);
  const hPos = helixGeo.attributes.position;
  const hColors = new Float32Array(hPos.count * 3);
  const hCenter = new THREE.Vector3();
  for (let i = 0; i <= 36; i += 1) {
    const t = i / 36;
    helixCurve.getPointAt(t, hCenter);
    const scale =
      t < 0.12
        ? 0.55 + (t / 0.12) * 0.45
        : t > 0.72
          ? 1.0 + Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.42
          : 0.96;
    const rimBright = 0.96 + 0.07 * Math.sin(t * Math.PI);
    for (let j = 0; j <= 14; j += 1) {
      const idx = i * 15 + j;
      const ox = hPos.getX(idx) - hCenter.x;
      const oy = hPos.getY(idx) - hCenter.y;
      const oz = hPos.getZ(idx) - hCenter.z;
      hPos.setXYZ(idx, hCenter.x + ox * scale, hCenter.y + oy * scale, hCenter.z + oz * scale * 0.85);
      // Softly shade the inner underside of the helix rim facing the concha
      const innerFace = clamp((-ox * side) / 0.024, 0, 1) * 0.16;
      hColors[idx * 3] = clamp(rimBright - innerFace * 0.7, 0.74, 1.05);
      hColors[idx * 3 + 1] = clamp(rimBright - innerFace * 1.15, 0.66, 1.02);
      hColors[idx * 3 + 2] = clamp(rimBright - innerFace * 1.3, 0.62, 1.0);
    }
  }
  helixGeo.setAttribute("color", new THREE.BufferAttribute(hColors, 3));
  helixGeo.computeVertexNormals();
  ear.add(new THREE.Mesh(helixGeo, skinMat));

  const concha = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), innerMat);
  concha.scale.set(0.036, 0.072, 0.022);
  concha.position.set(side * 0.01, -0.008, 0.011);
  ear.add(concha);

  // Sculpted Y-branch antihelix ridge (main stem + subtle upper crus)
  const antiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.004, 0.072, 0.02),
    new THREE.Vector3(side * 0.028, 0.036, 0.024),
    new THREE.Vector3(side * 0.026, -0.024, 0.025),
    new THREE.Vector3(side * 0.006, -0.06, 0.023),
  ]);
  const antiGeo = new THREE.TubeGeometry(antiCurve, 22, 0.0125, 10, false);
  applyUniformVertexAO(THREE, antiGeo, 0.94, 0.9, 0.88);
  ear.add(new THREE.Mesh(antiGeo, skinMat));

  const tragusGeo = new THREE.SphereGeometry(1, 14, 12);
  applyUniformVertexAO(THREE, tragusGeo, 0.97, 0.95, 0.94);
  const tragus = new THREE.Mesh(tragusGeo, skinMat);
  tragus.scale.set(0.016, 0.028, 0.017);
  tragus.position.set(-side * 0.018, -0.024, 0.026);
  ear.add(tragus);

  const lobeGeo = new THREE.SphereGeometry(1, 18, 14);
  applyUniformVertexAO(THREE, lobeGeo, 1.02, 0.96, 0.93);
  const lobe = new THREE.Mesh(lobeGeo, skinMat);
  lobe.scale.set(0.036, 0.044, 0.029);
  lobe.position.set(side * 0.006, -0.094, 0.012);
  ear.add(lobe);

  return ear;
};
