import type * as THREE from "three";
import { HEAD_DIMS, PIXAR_PALETTE, type ThreeRuntime, clamp, smoothstep } from "./landmarks";

/**
 * Evaluates the sculpted Pixar almond contour offset (in polar theta radians) matching
 * `sasibot-3d-mascot.png`'s exact graceful horizontal almond eye opening.
 */
const almondArchOffset = (phi: number, isUpper: boolean, side: -1 | 1): number => {
  const rel = clamp(phi / 0.98, -1, 1);
  const absRel = Math.abs(rel);
  const medialShift = rel * side;
  const cornerPinch = Math.pow(absRel, 1.9);
  if (isUpper) {
    // Graceful smooth upper almond curve kissing the top edge of the iris, slightly lifted laterally
    return -0.052 * (1 - cornerPinch) + 0.255 * cornerPinch - medialShift * 0.036;
  }
  // Gentle relaxed lower crescent cradling the bottom of the iris
  return 0.024 * (1 - cornerPinch) - 0.165 * cornerPinch - medialShift * 0.03;
};

/**
 * Builds a sleek, anatomically contoured Pixar almond eyelid shell:
 *  - Softly rounded pretarsal lid thickness + inward waterline bevel hugging the eyeball
 *  - Delicate sculpted supratarsal crease indentation on the upper lid
 *  - Smooth radial tuck-in along the outer/back socket edge so the lid disappears seamlessly
 *    INSIDE the head mesh's sculpted orbital rim (ZERO bulging goggle seams in 3/4 or blink!)
 */
const createContouredEyelidGeometry = (
  THREE: ThreeRuntime,
  innerRadius: number,
  thickness: number,
  isUpper: boolean,
  side: -1 | 1,
): THREE.BufferGeometry => {
  const phiSegs = 44;
  const thetaSegs = 20;
  const lipSegs = 5;
  const totalRows = thetaSegs + lipSegs;
  const vertexCount = (phiSegs + 1) * (totalRows + 1);

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  let vIdx = 0;
  for (let ir = 0; ir <= totalRows; ir += 1) {
    const isLip = ir > thetaSegs;
    const tShell = isLip ? 1 : ir / thetaSegs; // 0 = recessed socket back, 1 = lid margin
    const tLip = isLip ? (ir - thetaSegs) / lipSegs : 0;

    for (let ip = 0; ip <= phiSegs; ip += 1) {
      const u = ip / phiSegs;
      const phi = (u - 0.5) * Math.PI * 1.38;
      const arch = almondArchOffset(phi, isUpper, side);
      // Taper outer corners gently inward so medial/lateral canthi tuck cleanly inside the face!
      const cornerTuck = smoothstep(0.76, 1.18, Math.abs(phi));

      let theta: number;
      let r: number;

      if (isUpper) {
        const thetaStart = 0.04;
        const thetaEdge = Math.PI * 0.5 + arch;
        if (!isLip) {
          theta = thetaStart + (thetaEdge - thetaStart) * tShell;
          // Smooth socket tuck-in near tShell -> 0, gentle crease dip at tShell ~ 0.58, plump margin near 0.9!
          const socketTuck = smoothstep(0.0, 0.44, tShell);
          const creaseIndent = Math.exp(-(((tShell - 0.58) / 0.11) ** 2)) * 0.0018 * (1 - cornerTuck * 0.7);
          const tarsalPlump = Math.exp(-(((tShell - 0.88) / 0.17) ** 2)) * 0.0028;
          const localThick = thickness * (0.42 + 0.58 * socketTuck) * (1 - cornerTuck * 0.42);
          r = innerRadius + localThick + tarsalPlump - creaseIndent;
        } else {
          const curl = tLip * Math.PI * 0.88;
          theta = thetaEdge + Math.sin(curl) * 0.017;
          const marginThick = thickness * (1 - cornerTuck * 0.4);
          r = innerRadius + marginThick * (0.5 + 0.5 * Math.cos(curl));
        }
      } else {
        const thetaStart = Math.PI - 0.12;
        const thetaEdge = Math.PI * 0.54 + arch;
        if (!isLip) {
          theta = thetaStart + (thetaEdge - thetaStart) * tShell;
          const socketTuck = smoothstep(0.0, 0.48, tShell);
          const pretarsalRoll = Math.exp(-(((tShell - 0.86) / 0.18) ** 2)) * 0.002;
          const localThick = thickness * (0.36 + 0.64 * socketTuck) * (1 - cornerTuck * 0.45);
          r = innerRadius + localThick + pretarsalRoll;
        } else {
          const curl = tLip * Math.PI * 0.88;
          theta = thetaEdge - Math.sin(curl) * 0.014;
          const marginThick = thickness * (1 - cornerTuck * 0.42);
          r = innerRadius + marginThick * (0.5 + 0.5 * Math.cos(curl));
        }
      }

      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      positions[vIdx * 3] = r * sinT * Math.sin(phi);
      positions[vIdx * 3 + 1] = r * cosT;
      positions[vIdx * 3 + 2] = r * sinT * Math.cos(phi);
      // UV: u across eye width [0..1], v from socket back (0) to lid margin / inner waterline (1)
      uvs[vIdx * 2] = u;
      uvs[vIdx * 2 + 1] = isLip ? 1 - tLip * 0.04 : tShell;
      vIdx += 1;
    }
  }

  for (let ir = 0; ir < totalRows; ir += 1) {
    for (let ip = 0; ip < phiSegs; ip += 1) {
      const a = ir * (phiSegs + 1) + ip;
      const b = (ir + 1) * (phiSegs + 1) + ip;
      const c = (ir + 1) * (phiSegs + 1) + (ip + 1);
      const d = ir * (phiSegs + 1) + (ip + 1);
      if (isUpper) {
        indices.push(a, b, d, b, c, d);
      } else {
        indices.push(a, d, b, b, d, c);
      }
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
 * Builds a sleek, organic, softly tapered dark-espresso lashline ribbon hugging the upper or
 * lower lid margin closely (flattened anatomical ribbon cross-section — never a stiff wire pipe!).
 */
const createContouredLashGeometry = (
  THREE: ThreeRuntime,
  radius: number,
  maxThickness: number,
  isUpper: boolean,
  side: -1 | 1,
): THREE.BufferGeometry => {
  const segments = 36;
  const pts: THREE.Vector3[] = [];
  const phiMin = -0.88;
  const phiMax = 0.88;

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const phi = phiMin + (phiMax - phiMin) * t;
    const arch = almondArchOffset(phi, isUpper, side);
    const theta = (isUpper ? Math.PI * 0.5 : Math.PI * 0.54) + arch + (isUpper ? 0.008 : -0.005);
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    pts.push(new THREE.Vector3(radius * sinT * Math.sin(phi), radius * cosT, radius * sinT * Math.cos(phi)));
  }

  const curve = new THREE.CatmullRomCurve3(pts);
  const frames = curve.computeFrenetFrames(segments, false);
  const radialSegs = 10;
  const vertexCount = (segments + 1) * (radialSegs + 1);
  const positions = new Float32Array(vertexCount * 3);
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const offset = new THREE.Vector3();

  let vIdx = 0;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    const isOuterBias = side > 0 ? t : 1 - t;
    const taper = Math.pow(Math.sin(t * Math.PI), 0.62) * (0.72 + 0.36 * isOuterBias);
    const rx = maxThickness * taper;
    const ry = maxThickness * 0.52 * taper;
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegs; j += 1) {
      const a = (j / radialSegs) * Math.PI * 2;
      offset.copy(N).multiplyScalar(Math.cos(a) * rx).addScaledVector(B, Math.sin(a) * ry);
      positions[vIdx * 3] = pt.x + offset.x;
      positions[vIdx * 3 + 1] = pt.y + offset.y;
      positions[vIdx * 3 + 2] = pt.z + offset.z;
      vIdx += 1;
    }
  }

  for (let i = 0; i < segments; i += 1) {
    for (let j = 0; j < radialSegs; j += 1) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
};

/**
 * Adds a few subtle, fine, tapered dark-espresso outer-corner micro-lashes curving gently
 * off the upper lashline for genuine Pixar softness (clean & natural, never mascara-heavy).
 */
const createOuterMicroLashes = (
  THREE: ThreeRuntime,
  radius: number,
  side: -1 | 1,
): THREE.BufferGeometry => {
  const posArr: number[] = [];
  const idxArr: number[] = [];
  const lashPhis = [0.42, 0.54, 0.65, 0.75, 0.83].map((p) => p * side);

  for (let k = 0; k < lashPhis.length; k += 1) {
    const phi = lashPhis[k];
    const arch = almondArchOffset(phi, true, side);
    const theta = Math.PI * 0.5 + arch + 0.008;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const base = new THREE.Vector3(radius * sinT * Math.sin(phi), radius * cosT, radius * sinT * Math.cos(phi));
    const len = 0.009 + (k / lashPhis.length) * 0.006;
    const mid = base
      .clone()
      .add(new THREE.Vector3(side * len * 0.42, len * 0.14, len * 0.45));
    const tip = base
      .clone()
      .add(new THREE.Vector3(side * len * 0.92, len * 0.44, len * 0.66));

    const curve = new THREE.CatmullRomCurve3([base, mid, tip]);
    const steps = 4;
    const baseIdx = posArr.length / 3;
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const perp = new THREE.Vector3();

    for (let s = 0; s <= steps; s += 1) {
      const f = s / steps;
      curve.getPointAt(f, pt);
      curve.getTangentAt(f, tan).normalize();
      perp.set(-tan.y, tan.x, 0).normalize();
      const hw = 0.0022 * (1 - f * 0.88);
      posArr.push(pt.x - perp.x * hw, pt.y - perp.y * hw, pt.z - perp.z * hw);
      posArr.push(pt.x + perp.x * hw, pt.y + perp.y * hw, pt.z + perp.z * hw);
    }

    for (let s = 0; s < steps; s += 1) {
      const a = baseIdx + s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      idxArr.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(posArr, 3));
  geo.setIndex(idxArr);
  geo.computeVertexNormals();
  return geo;
};

const createEyeArcTube = (
  THREE: ThreeRuntime,
  radius: number,
  thetaBase: number,
  phiSpan: number,
  tubeRadius: number,
  side: -1 | 1,
  isUpper: boolean,
): THREE.BufferGeometry => {
  const pts: THREE.Vector3[] = [];
  const steps = 22;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const phi = (t - 0.5) * phiSpan;
    const arch = almondArchOffset(phi, isUpper, side);
    const theta = thetaBase + arch * 0.82;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    pts.push(new THREE.Vector3(radius * sinT * Math.sin(phi), radius * cosT, radius * sinT * Math.cos(phi)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, tubeRadius, 8, false);
};

export interface BuiltEyes {
  eyeballs: THREE.Group[];
  upperLids: Array<{ group: THREE.Group; restRotX: number }>;
  lowerLids: Array<{ group: THREE.Group; restRotX: number }>;
}

/**
 * Builds the left & right precision-aligned Pixar 3D eyes directly matching
 * `sasibot-3d-mascot.png`'s exact position, calm warm almond ratio, bright porcelain sclera,
 * soulful luminous chestnut iris, converged eye-contact gaze, seamlessly tucked UV-textured
 * eyelids with supratarsal crease, delicate espresso lashline, tucked caruncle & wet meniscus!
 */
export const attachPixarEyes = (
  THREE: ThreeRuntime,
  headCore: THREE.Group,
  eyeballTexture: THREE.Texture,
  upperLidSkinMat: THREE.Material,
  lowerLidSkinMat: THREE.Material,
): BuiltEyes => {
  const eyeballs: THREE.Group[] = [];
  const upperLids: BuiltEyes["upperLids"] = [];
  const lowerLids: BuiltEyes["lowerLids"] = [];

  const R = HEAD_DIMS.eyeballRadius;

  // Glossy cornea coat tuned so studio env adds a crisp soft sheen WITHOUT duplicating catchlights!
  const eyeballMat = new THREE.MeshPhysicalMaterial({
    map: eyeballTexture,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.055,
    ior: 1.38,
    reflectivity: 0.6,
    envMapIntensity: 0.34,
  });

  // Soft warm dark-espresso upper lash color (never harsh flat black!)
  const upperLashMat = new THREE.MeshStandardMaterial({
    color: 0x20130d,
    roughness: 0.68,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // Ultra-subtle warm umber lower lash rim
  const lowerLashMat = new THREE.MeshStandardMaterial({
    color: 0x3b2418,
    roughness: 0.72,
    metalness: 0.0,
  });

  const caruncleMat = new THREE.MeshPhysicalMaterial({
    color: PIXAR_PALETTE.caruncle,
    roughness: 0.3,
    clearcoat: 0.45,
    clearcoatRoughness: 0.2,
  });

  const meniscusMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5ee,
    roughness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    envMapIntensity: 0.85,
  });

  const eyeballGeo = new THREE.SphereGeometry(R, 44, 32);
  const caruncleGeo = new THREE.SphereGeometry(1, 14, 12);

  for (const side of [-1, 1] as const) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(
      side * HEAD_DIMS.eyeSocketX,
      HEAD_DIMS.eyeSocketY,
      HEAD_DIMS.eyeSocketZ,
    );
    // Socket follows skull curvature gently outward so outer eye corners tuck cleanly in 3/4 view!
    eyeSocket.rotation.y = side * 0.145;
    headCore.add(eyeSocket);

    // 1. Rotating glossy 3D Pixar Eyeball (compensated by -side * 0.125 for focused direct eye contact!)
    const eyeballPivot = new THREE.Group();
    const eyeballMesh = new THREE.Mesh(eyeballGeo, eyeballMat);
    eyeballMesh.rotation.y = -Math.PI / 2 - side * 0.125;
    eyeballPivot.add(eyeballMesh);
    eyeSocket.add(eyeballPivot);
    eyeballs.push(eyeballPivot);

    // 2. Seamlessly tucked UV-textured Upper Eyelid + delicate natural espresso lashline + subtle outer lashes
    const upperLidPivot = new THREE.Group();
    upperLidPivot.add(
      new THREE.Mesh(createContouredEyelidGeometry(THREE, R + 0.0028, 0.0072, true, side), upperLidSkinMat),
    );
    upperLidPivot.add(
      new THREE.Mesh(createContouredLashGeometry(THREE, R + 0.0076, 0.0056, true, side), upperLashMat),
    );
    upperLidPivot.add(
      new THREE.Mesh(createOuterMicroLashes(THREE, R + 0.0078, side), upperLashMat),
    );

    const upperRestRotX = -0.445;
    upperLidPivot.rotation.x = upperRestRotX;
    eyeSocket.add(upperLidPivot);
    upperLids.push({ group: upperLidPivot, restRotX: upperRestRotX });

    // 3. Seamlessly tucked UV-textured Lower Eyelid + ultra-delicate lower rim + wet tear meniscus
    const lowerLidPivot = new THREE.Group();
    lowerLidPivot.add(
      new THREE.Mesh(createContouredEyelidGeometry(THREE, R + 0.0024, 0.0062, false, side), lowerLidSkinMat),
    );
    lowerLidPivot.add(
      new THREE.Mesh(createContouredLashGeometry(THREE, R + 0.0064, 0.0022, false, side), lowerLashMat),
    );
    lowerLidPivot.add(
      new THREE.Mesh(createEyeArcTube(THREE, R + 0.0038, Math.PI * 0.538, 1.28, 0.0015, side, false), meniscusMat),
    );

    const lowerRestRotX = 0.34;
    lowerLidPivot.rotation.x = lowerRestRotX;
    eyeSocket.add(lowerLidPivot);
    lowerLids.push({ group: lowerLidPivot, restRotX: lowerRestRotX });

    // 4. Warm pink lacrimal caruncle nestled neatly inside the medial canthus pocket
    const caruncle = new THREE.Mesh(caruncleGeo, caruncleMat);
    caruncle.scale.set(0.011, 0.0085, 0.0075);
    caruncle.position.set(-side * (R * 0.77), -0.008, R * 0.56);
    eyeSocket.add(caruncle);
  }

  return { eyeballs, upperLids, lowerLids };
};
