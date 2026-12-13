import type * as THREE from "three";
import { HEAD_DIMS, PIXAR_PALETTE, type ThreeRuntime, clamp } from "./landmarks";

/**
 * Evaluates the sculpted Pixar almond contour offset (in polar theta radians) matching
 * `sasibot-3d-mascot.png`'s exact graceful 1.62:1 horizontal almond eye opening.
 */
const almondArchOffset = (phi: number, isUpper: boolean, side: -1 | 1): number => {
  const rel = clamp(phi / 1.0, -1, 1);
  const absRel = Math.abs(rel);
  const medialShift = rel * side;
  const cornerPinch = Math.pow(absRel, 1.85);
  if (isUpper) {
    // Graceful smooth upper almond curve kissing the top edge of the iris
    return -0.055 * (1 - cornerPinch) + 0.25 * cornerPinch - medialShift * 0.032;
  }
  // Gentle relaxed lower crescent cradling the bottom of the iris
  return 0.02 * (1 - cornerPinch) - 0.16 * cornerPinch - medialShift * 0.028;
};

/**
 * Builds a sleek, softly beveled Pixar almond eyelid shell with rounded lid thickness
 * that tucks smoothly into the orbital skin cavity with zero hard edge seams.
 */
const createContouredEyelidGeometry = (
  THREE: ThreeRuntime,
  innerRadius: number,
  thickness: number,
  isUpper: boolean,
  side: -1 | 1,
): THREE.BufferGeometry => {
  const phiSegs = 40;
  const thetaSegs = 16;
  const lipSegs = 4;
  const totalRows = thetaSegs + lipSegs;
  const vertexCount = (phiSegs + 1) * (totalRows + 1);

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  const outerRadius = innerRadius + thickness;

  let vIdx = 0;
  for (let ir = 0; ir <= totalRows; ir += 1) {
    const isLip = ir > thetaSegs;
    const tShell = isLip ? 1 : ir / thetaSegs;
    const tLip = isLip ? (ir - thetaSegs) / lipSegs : 0;

    for (let ip = 0; ip <= phiSegs; ip += 1) {
      const u = ip / phiSegs;
      const phi = (u - 0.5) * Math.PI * 1.44;
      const arch = almondArchOffset(phi, isUpper, side);

      let theta: number;
      let r: number;

      if (isUpper) {
        const thetaStart = 0.06;
        const thetaEdge = Math.PI * 0.5 + arch;
        if (!isLip) {
          theta = thetaStart + (thetaEdge - thetaStart) * tShell;
          const marginFullness = Math.sin(tShell * Math.PI) * 0.0042;
          r = outerRadius + marginFullness;
        } else {
          const curl = tLip * Math.PI * 0.85;
          theta = thetaEdge + Math.sin(curl) * 0.02;
          r = innerRadius + thickness * (0.5 + 0.5 * Math.cos(curl));
        }
      } else {
        const thetaStart = Math.PI - 0.14;
        const thetaEdge = Math.PI * 0.54 + arch;
        if (!isLip) {
          theta = thetaStart + (thetaEdge - thetaStart) * tShell;
          const marginFullness = Math.sin(tShell * Math.PI) * 0.0035;
          r = outerRadius + marginFullness;
        } else {
          const curl = tLip * Math.PI * 0.85;
          theta = thetaEdge - Math.sin(curl) * 0.016;
          r = innerRadius + thickness * (0.5 + 0.5 * Math.cos(curl));
        }
      }

      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      positions[vIdx * 3] = r * sinT * Math.sin(phi);
      positions[vIdx * 3 + 1] = r * cosT;
      positions[vIdx * 3 + 2] = r * sinT * Math.cos(phi);
      uvs[vIdx * 2] = u;
      uvs[vIdx * 2 + 1] = ir / totalRows;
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
 * Builds a sleek, refined dark-espresso lashline ribbon hugging the upper or lower lid edge
 * (delicate & natural like `sasibot-3d-mascot.png`, never a thick harsh black pipe).
 */
const createContouredLashGeometry = (
  THREE: ThreeRuntime,
  radius: number,
  maxThickness: number,
  isUpper: boolean,
  side: -1 | 1,
): THREE.BufferGeometry => {
  const segments = 32;
  const pts: THREE.Vector3[] = [];
  const phiMin = -0.92;
  const phiMax = 0.92;

  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const phi = phiMin + (phiMax - phiMin) * t;
    const arch = almondArchOffset(phi, isUpper, side);
    const theta = (isUpper ? Math.PI * 0.5 : Math.PI * 0.54) + arch + (isUpper ? 0.01 : -0.006);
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
    const taper = Math.pow(Math.sin(t * Math.PI), 0.54) * (0.78 + 0.3 * isOuterBias);
    const rx = maxThickness * taper;
    const ry = maxThickness * 0.68 * taper;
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
 * `sasibot-3d-mascot.png`'s exact position, warm almond ratio, bright porcelain sclera,
 * chestnut iris, skin-blended eyelids, delicate lashline, inner caruncle, and wet meniscus!
 */
export const attachPixarEyes = (
  THREE: ThreeRuntime,
  headCore: THREE.Group,
  eyeballTexture: THREE.Texture,
  lidSkinMat: THREE.Material,
): BuiltEyes => {
  const eyeballs: THREE.Group[] = [];
  const upperLids: BuiltEyes["upperLids"] = [];
  const lowerLids: BuiltEyes["lowerLids"] = [];

  const R = HEAD_DIMS.eyeballRadius;

  const eyeballMat = new THREE.MeshPhysicalMaterial({
    map: eyeballTexture,
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.025,
    ior: 1.42,
    reflectivity: 0.82,
    envMapIntensity: 0.65,
  });

  // Soft warm dark-espresso lash color (never harsh solid black!)
  const lashMat = new THREE.MeshStandardMaterial({
    color: 0x1e110b,
    roughness: 0.62,
    metalness: 0.02,
  });

  const caruncleMat = new THREE.MeshPhysicalMaterial({
    color: PIXAR_PALETTE.caruncle,
    roughness: 0.24,
    clearcoat: 0.6,
    clearcoatRoughness: 0.16,
  });

  const meniscusMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff5ee,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    envMapIntensity: 1.2,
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
    eyeSocket.rotation.y = side * 0.16;
    headCore.add(eyeSocket);

    // 1. Rotating glossy 3D Pixar Eyeball
    const eyeballPivot = new THREE.Group();
    const eyeballMesh = new THREE.Mesh(eyeballGeo, eyeballMat);
    eyeballMesh.rotation.y = -Math.PI / 2;
    eyeballPivot.add(eyeballMesh);
    eyeSocket.add(eyeballPivot);
    eyeballs.push(eyeballPivot);

    // 2. Skin-matched contoured almond Upper Eyelid + delicate natural espresso upper lashline
    const upperLidPivot = new THREE.Group();
    upperLidPivot.add(
      new THREE.Mesh(createContouredEyelidGeometry(THREE, R + 0.0035, 0.009, true, side), lidSkinMat),
    );
    upperLidPivot.add(
      new THREE.Mesh(createContouredLashGeometry(THREE, R + 0.01, 0.0072, true, side), lashMat),
    );

    const upperRestRotX = -0.49;
    upperLidPivot.rotation.x = upperRestRotX;
    eyeSocket.add(upperLidPivot);
    upperLids.push({ group: upperLidPivot, restRotX: upperRestRotX });

    // 3. Skin-matched contoured almond Lower Eyelid + subtle lower lash rim + wet tear meniscus
    const lowerLidPivot = new THREE.Group();
    lowerLidPivot.add(
      new THREE.Mesh(createContouredEyelidGeometry(THREE, R + 0.003, 0.008, false, side), lidSkinMat),
    );
    lowerLidPivot.add(
      new THREE.Mesh(createContouredLashGeometry(THREE, R + 0.0085, 0.0028, false, side), lashMat),
    );
    lowerLidPivot.add(
      new THREE.Mesh(createEyeArcTube(THREE, R + 0.0045, Math.PI * 0.535, 1.35, 0.0018, side, false), meniscusMat),
    );

    const lowerRestRotX = 0.37;
    lowerLidPivot.rotation.x = lowerRestRotX;
    eyeSocket.add(lowerLidPivot);
    lowerLids.push({ group: lowerLidPivot, restRotX: lowerRestRotX });

    // 4. Warm pink lacrimal caruncle tucked cleanly at the medial corner
    const caruncle = new THREE.Mesh(caruncleGeo, caruncleMat);
    caruncle.scale.set(0.013, 0.01, 0.01);
    caruncle.position.set(-side * (R * 0.8), -0.008, R * 0.58);
    eyeSocket.add(caruncle);
  }

  return { eyeballs, upperLids, lowerLids };
};
