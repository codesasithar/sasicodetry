import type * as THREE from "three";
import {
  HEAD_DIMS,
  type ThreeRuntime,
  clamp,
  evaluateHeadSurface,
  smoothstep,
} from "./landmarks";

/**
 * Builds a high-resolution (144x108) anatomically sculpted 3D Pixar caricature head
 * aligned 1:1 with `sasibot-3d-mascot.png`, with 3 real Three.js Morph Targets:
 *  - index 0 ("smile"): Duchenne warm smile — lifts mouth corners & cheek apples, softens lower eye rim
 *  - index 1 ("browLift"): smoothly lifts & gently arches the brow ridge & projected feathery eyebrows!
 *  - index 2 ("blink"): subtle organic orbital skin squeeze during blinks
 */
export const createDetailedHeadGeometry = (THREE: ThreeRuntime): THREE.BufferGeometry => {
  const cols = 144;
  const rows = 108;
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

        // Morph 0: Warm Duchenne smile (lifts smile corners & apple cheeks!)
        const cornerPull =
          (Math.exp(-(((nx + HEAD_DIMS.mouthCornerNx) / 0.14) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.mouthCornerNx) / 0.14) ** 2))) *
          Math.exp(-(((ny - HEAD_DIMS.mouthCornerNy) / 0.12) ** 2));
        const cheekLift =
          (Math.exp(-(((nx + 0.46) / 0.22) ** 2)) + Math.exp(-(((nx - 0.46) / 0.22) ** 2))) *
          Math.exp(-(((ny + 0.22) / 0.16) ** 2));
        const lowerEyeSquint =
          (Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.19) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.19) ** 2))) *
          Math.exp(-(((ny + 0.08) / 0.075) ** 2));

        sx += Math.sign(nx) * (cornerPull * 0.011 + cheekLift * 0.007) * frontMask;
        sy += (cornerPull * 0.018 + cheekLift * 0.014 + lowerEyeSquint * 0.008) * frontMask;
        sz += (cheekLift * 0.015 + lowerEyeSquint * 0.007 - cornerPull * 0.005) * frontMask;

        // Morph 1: Expressive brow lift (physically elevates Sasithar's feathery projected eyebrows!)
        const browRegion =
          (Math.exp(-(((nx + 0.4) / 0.26) ** 2)) + Math.exp(-(((nx - 0.4) / 0.26) ** 2))) *
          Math.exp(-(((ny - HEAD_DIMS.browNyPeak) / 0.125) ** 2));
        by += browRegion * 0.022 * frontMask;
        bz += browRegion * 0.004 * frontMask;

        // Morph 2: Subtle orbital tissue squeeze during blinks
        const upperRim =
          (Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.19) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.19) ** 2))) *
          Math.exp(-(((ny - 0.2) / 0.07) ** 2));
        const lowerRim =
          (Math.exp(-(((nx + HEAD_DIMS.eyeNx) / 0.18) ** 2)) +
            Math.exp(-(((nx - HEAD_DIMS.eyeNx) / 0.18) ** 2))) *
          Math.exp(-(((ny + 0.07) / 0.06) ** 2));
        ky += (-upperRim * 0.007 + lowerRim * 0.004) * frontMask;
        kz += (upperRim * 0.003 + lowerRim * 0.002) * frontMask;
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

/**
 * Builds an anatomically sculpted, smooth Pixar 3D ear matching `sasibot-3d-mascot.png`:
 * cupped pinna shell, continuous C-helix rim, recessed warm concha bowl, antihelix ridge,
 * tragus flap, and rounded attached earlobe.
 */
export const createDetailedEar = (
  THREE: ThreeRuntime,
  side: -1 | 1,
  skinMat: THREE.Material,
  innerMat: THREE.Material,
): THREE.Group => {
  const ear = new THREE.Group();

  const pinnaGeo = new THREE.SphereGeometry(1, 28, 22);
  const pAttr = pinnaGeo.attributes.position;
  for (let i = 0; i < pAttr.count; i += 1) {
    const vx = pAttr.getX(i);
    const vy = pAttr.getY(i);
    const vz = pAttr.getZ(i);
    const lobeTaper = 1 + 0.14 * vy - 0.12 * Math.max(0, -vy);
    const cupZ = vz > 0 ? vz * 0.56 - 0.28 * (1 - vx * vx * 0.7 - vy * vy * 0.6) : vz * 0.72;
    pAttr.setXYZ(i, vx * 0.056 * lobeTaper, vy * 0.126, cupZ * 0.05 + Math.abs(vx) * 0.014);
  }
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
  const helixGeo = new THREE.TubeGeometry(helixCurve, 34, 0.021, 12, false);
  const hPos = helixGeo.attributes.position;
  const hCenter = new THREE.Vector3();
  for (let i = 0; i <= 34; i += 1) {
    const t = i / 34;
    helixCurve.getPointAt(t, hCenter);
    const scale =
      t < 0.12
        ? 0.55 + (t / 0.12) * 0.45
        : t > 0.72
          ? 1.0 + Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.42
          : 0.96;
    for (let j = 0; j <= 12; j += 1) {
      const idx = i * 13 + j;
      hPos.setXYZ(
        idx,
        hCenter.x + (hPos.getX(idx) - hCenter.x) * scale,
        hCenter.y + (hPos.getY(idx) - hCenter.y) * scale,
        hCenter.z + (hPos.getZ(idx) - hCenter.z) * scale * 0.85,
      );
    }
  }
  helixGeo.computeVertexNormals();
  ear.add(new THREE.Mesh(helixGeo, skinMat));

  const concha = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), innerMat);
  concha.scale.set(0.036, 0.072, 0.025);
  concha.position.set(side * 0.01, -0.008, 0.012);
  ear.add(concha);

  const antiCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.004, 0.072, 0.02),
    new THREE.Vector3(side * 0.028, 0.036, 0.024),
    new THREE.Vector3(side * 0.026, -0.024, 0.025),
    new THREE.Vector3(side * 0.006, -0.06, 0.024),
  ]);
  ear.add(new THREE.Mesh(new THREE.TubeGeometry(antiCurve, 20, 0.013, 10, false), skinMat));

  const tragus = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), skinMat);
  tragus.scale.set(0.016, 0.028, 0.018);
  tragus.position.set(-side * 0.018, -0.024, 0.028);
  ear.add(tragus);

  const lobe = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), skinMat);
  lobe.scale.set(0.036, 0.044, 0.03);
  lobe.position.set(side * 0.006, -0.094, 0.012);
  ear.add(lobe);

  return ear;
};
