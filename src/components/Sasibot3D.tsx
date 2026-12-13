import { useEffect, useRef, type RefObject } from "react";
import type * as THREE from "three";
import bodyTextureUrl from "@/assets/sasibot-3d-body.png";
import headWrapUrl from "@/assets/sasibot-3d-head-wrap.png";
import headBumpUrl from "@/assets/sasibot-3d-head-bump.png";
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
  eyelids: Array<{ mesh: THREE.Mesh; restRotX: number }>;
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
 * Generates high-resolution directional hair-strand albedo and bump textures
 * so the 3D sculpted hair catches realistic silky Pixar specular highlights.
 */
const createHairStrandTextures = (THREE: ThreeRuntime) => {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  if (cCtx && bCtx) {
    cCtx.fillStyle = "#161312";
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = "#808080";
    bCtx.fillRect(0, 0, size, size);

    // Deterministic strand drawing for crisp repeating anisotropic hair flow.
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 420; i += 1) {
      const yBase = rand() * size;
      const amp = 4 + rand() * 14;
      const freq = (1 + Math.floor(rand() * 2)) * ((Math.PI * 2) / size);
      const phase = rand() * Math.PI * 2;
      const shade = Math.floor(16 + rand() * 28);
      const warm = Math.floor(rand() * 6);
      const bump = Math.floor(78 + rand() * 112);
      const width = 0.9 + rand() * 2.1;

      cCtx.strokeStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.5)}, ${shade})`;
      cCtx.lineWidth = width;
      bCtx.strokeStyle = `rgb(${bump}, ${bump}, ${bump})`;
      bCtx.lineWidth = width;

      cCtx.beginPath();
      bCtx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const y = yBase + Math.sin(x * freq + phase) * amp;
        if (x === 0) {
          cCtx.moveTo(x, y);
          bCtx.moveTo(x, y);
        } else {
          cCtx.lineTo(x, y);
          bCtx.lineTo(x, y);
        }
      }
      cCtx.stroke();
      bCtx.stroke();
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(2.2, 2.2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);

  return { colorMap, bumpMap };
};

/**
 * Builds a high-resolution (96x72) closed, anatomically sculpted 3D Pixar caricature head
 * whose front-centered spherical UVs align precisely with sasibot-3d-head-wrap.png.
 */
const createDetailedHeadGeometry = (
  THREE: ThreeRuntime,
  baseRx: number,
  baseRy: number,
  baseRz: number,
): THREE.BufferGeometry => {
  const cols = 96;
  const rows = 72;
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

      // Stylized Pixar cranial silhouette: broad friendly cheeks, tapered bearded jaw/chin, fuller crown.
      const jawTaper = 1 - 0.145 * smoothstep(-0.16, -0.92, ny);
      const templeInset = 1 - 0.032 * Math.exp(-(((Math.abs(nx) - 0.72) / 0.22) ** 2) - (((ny - 0.34) / 0.22) ** 2));
      const crownFull = 1 + 0.045 * smoothstep(0.28, 0.85, ny);

      let x = nx * baseRx * jawTaper * templeInset * crownFull;
      let y = ny * baseRy;
      let z = nz * baseRz;

      if (nz > 0) {
        const frontMask = smoothstep(0.06, 0.42, nz);

        // 1. Detailed 3D Pixar nose: nasal bridge, plush rounded tip, flared alar nostrils & philtrum.
        const noseTip = Math.exp(-((nx / 0.155) ** 2) - (((ny + 0.215) / 0.13) ** 2));
        const noseBridge =
          Math.exp(-((nx / 0.088) ** 2)) *
          smoothstep(-0.22, -0.04, ny) *
          (1 - smoothstep(0.04, 0.2, ny));
        const nostrilL = Math.exp(-(((nx + 0.155) / 0.082) ** 2) - (((ny + 0.24) / 0.072) ** 2));
        const nostrilR = Math.exp(-(((nx - 0.155) / 0.082) ** 2) - (((ny + 0.24) / 0.072) ** 2));
        // Subtle crease framing the outer nostril wings.
        const alarCreaseL = Math.exp(-(((nx + 0.23) / 0.05) ** 2) - (((ny + 0.23) / 0.08) ** 2));
        const alarCreaseR = Math.exp(-(((nx - 0.23) / 0.05) ** 2) - (((ny + 0.23) / 0.08) ** 2));
        const philtrum = Math.exp(-((nx / 0.065) ** 2) - (((ny + 0.35) / 0.06) ** 2));
        z += (noseTip * 0.138 + noseBridge * 0.056 + (nostrilL + nostrilR) * 0.04) * frontMask;
        z -= ((alarCreaseL + alarCreaseR) * 0.015 + philtrum * 0.01) * frontMask;
        y -= noseTip * 0.012 * frontMask;

        // 2. Sculpted arched brow ridges, orbital eye recesses, and upper/lower eyelid cushions.
        const browL = Math.exp(-(((nx + 0.39) / 0.24) ** 2) - (((ny - 0.29) / 0.105) ** 2));
        const browR = Math.exp(-(((nx - 0.41) / 0.24) ** 2) - (((ny - 0.29) / 0.105) ** 2));
        const glabella = Math.exp(-((nx / 0.1) ** 2) - (((ny - 0.22) / 0.11) ** 2));

        const eyeOrbitL = Math.exp(-(((nx + 0.405) / 0.19) ** 2) - (((ny - 0.055) / 0.125) ** 2));
        const eyeOrbitR = Math.exp(-(((nx - 0.43) / 0.19) ** 2) - (((ny - 0.058) / 0.125) ** 2));
        // Slight convex eyeball volume inside the orbital recess so specular glints curve naturally!
        const eyeballL = Math.exp(-(((nx + 0.405) / 0.135) ** 2) - (((ny - 0.055) / 0.085) ** 2));
        const eyeballR = Math.exp(-(((nx - 0.43) / 0.135) ** 2) - (((ny - 0.058) / 0.085) ** 2));

        const upperLidL = Math.exp(-(((nx + 0.405) / 0.19) ** 2) - (((ny - 0.165) / 0.048) ** 2));
        const upperLidR = Math.exp(-(((nx - 0.43) / 0.19) ** 2) - (((ny - 0.168) / 0.048) ** 2));
        const lowerLidL = Math.exp(-(((nx + 0.405) / 0.18) ** 2) - (((ny + 0.042) / 0.045) ** 2));
        const lowerLidR = Math.exp(-(((nx - 0.43) / 0.18) ** 2) - (((ny + 0.04) / 0.045) ** 2));

        z +=
          ((browL + browR) * 0.032 -
            glabella * 0.01 -
            (eyeOrbitL + eyeOrbitR) * 0.03 +
            (eyeballL + eyeballR) * 0.024 +
            (upperLidL + upperLidR) * 0.018 +
            (lowerLidL + lowerLidR) * 0.012) *
          frontMask;

        // 3. Warm plump Pixar cheeks & gentle nasolabial smile folds.
        const cheekL = Math.exp(-(((nx + 0.54) / 0.25) ** 2) - (((ny + 0.19) / 0.21) ** 2));
        const cheekR = Math.exp(-(((nx - 0.54) / 0.25) ** 2) - (((ny + 0.19) / 0.21) ** 2));
        const cheekLift = (cheekL + cheekR) * 0.046 * frontMask;
        x += Math.sign(nx) * cheekLift * 0.52;
        z += cheekLift;

        // 4. Sculpted mustache/upper lip, recessed smile arc, lower lip cushion & bearded chin.
        const upperLip = Math.exp(-((nx / 0.27) ** 2) - (((ny + 0.425) / 0.068) ** 2));
        const smileCrease = Math.exp(-((nx / 0.26) ** 2) - (((ny + 0.505) / 0.036) ** 2));
        const lowerLip = Math.exp(-((nx / 0.2) ** 2) - (((ny + 0.575) / 0.068) ** 2));
        const chin = Math.exp(-((nx / 0.28) ** 2) - (((ny + 0.805) / 0.18) ** 2));

        z += (upperLip * 0.03 - smileCrease * 0.018 + lowerLip * 0.032 + chin * 0.048) * frontMask;
        y -= chin * 0.026 * frontMask;
      }

      // Full occipital skull curvature behind the ears.
      if (nz < 0) {
        const backCurve = smoothstep(0.0, -0.65, nz) * (1 - smoothstep(0.52, 0.96, Math.abs(ny)));
        z -= backCurve * 0.038;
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
 * Builds a single organic, continuously sculpted 3D wavy hair volume wrapping the crown,
 * temples, and back of the skull with directional wave ridges (no blocky uniform tubes).
 */
const createSculptedHairCrownGeometry = (
  THREE: ThreeRuntime,
  baseRx: number,
  baseRy: number,
  baseRz: number,
): THREE.BufferGeometry => {
  const cols = 72;
  const rows = 44;
  const vertexCount = (cols + 1) * (rows + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  let vIdx = 0;
  for (let iy = 0; iy <= rows; iy += 1) {
    const v = iy / rows; // 0 = crown top, 1 = hairline/nape edge
    for (let ix = 0; ix <= cols; ix += 1) {
      const u = ix / cols;
      const az = (u - 0.5) * 2 * Math.PI; // 0 at front center, +-pi at back
      const absAz = Math.abs(az);

      // Curved natural hairline edge: aligns precisely with the forehead hairline (+0.82 rad),
      // dipping cleanly around the temples above the 3D ears and wrapping low across the nape.
      const templeDip = smoothstep(0.62, 1.22, absAz);
      const backDrop = smoothstep(1.38, 2.25, absAz);
      const frontWavePart = 0.05 * Math.sin(az * 2.4 + 0.55) * (1 - templeDip);
      const edgeEl = 0.82 + frontWavePart - 0.78 * templeDip - 0.56 * backDrop;

      const el = (Math.PI / 2) * (1 - v) + edgeEl * v;
      const cosEl = Math.cos(el);
      const sinEl = Math.sin(el);

      const nx = Math.sin(az) * cosEl;
      const ny = sinEl;
      const nz = Math.cos(az) * cosEl;

      // Hair thickness swells lushly over the crown & upper sides, tapering smoothly to zero at the hairline edge.
      const edgeTaper = 1 - smoothstep(0.76, 1.0, v);
      const topLift = smoothstep(0.15, 0.92, ny);
      const sideFullness = smoothstep(0.55, 1.45, absAz) * (1 - smoothstep(0.65, 1.0, v));

      // Multi-frequency sculpted wavy lock ridges flowing left-to-right across the crown.
      const wave1 = Math.sin(az * 5.2 + v * 6.5 - 0.7) * 0.034;
      const wave2 = Math.sin(az * 11.5 - v * 8.2 + 1.2) * 0.016;
      const wave3 = Math.cos(nx * 9.5 + nz * 6.2) * 0.022 * topLift;
      const crownSwell = 0.045 + topLift * 0.135 + sideFullness * 0.048 + wave1 + wave2 + wave3;
      const thickness = crownSwell * edgeTaper + 0.008;

      const x = nx * (baseRx + thickness * 0.92);
      const y = ny * (baseRy + thickness * 1.18) + topLift * 0.045 * edgeTaper;
      const z = nz * (baseRz + thickness * 0.94) - 0.015;

      positions[vIdx * 3] = x;
      positions[vIdx * 3 + 1] = y;
      positions[vIdx * 3 + 2] = z;
      uvs[vIdx * 2] = u * 2.4;
      uvs[vIdx * 2 + 1] = v * 1.6;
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
 * Builds a sleek, tapered 3D sculpted wavy hair ribbon/lock (oval cross-section tapering
 * gracefully to fine points at both ends) to give unmistakable Pixar wavy silhouette locks.
 */
const createTaperedHairLockGeometry = (
  THREE: ThreeRuntime,
  controlPoints: Vec3[],
  maxRadiusX: number,
  maxRadiusY: number,
  lengthSegments = 28,
  radialSegments = 12,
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
    // Smooth organic taper: full body in the middle, feathered fine tips at both ends.
    const taper = Math.pow(Math.sin(t * Math.PI), 0.62);
    const rx = maxRadiusX * taper;
    const ry = maxRadiusY * taper;
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j += 1) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      offset
        .copy(N)
        .multiplyScalar(cosT * rx)
        .addScaledVector(B, sinT * ry);

      positions[vIdx * 3] = pt.x + offset.x;
      positions[vIdx * 3 + 1] = pt.y + offset.y;
      positions[vIdx * 3 + 2] = pt.z + offset.z;
      uvs[vIdx * 2] = t * 1.8;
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
      // Outward-facing CCW winding around the Frenet frame.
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
 * Builds an anatomically detailed stylized 3D ear (outer helix rim, antihelix ridge,
 * shaded concha bowl, tragus, and rounded earlobe).
 */
const createDetailedEar = (
  THREE: ThreeRuntime,
  side: -1 | 1,
  skinMat: THREE.Material,
  innerMat: THREE.Material,
  sphereGeo: THREE.BufferGeometry,
) => {
  const ear = new THREE.Group();

  // Backing pinna shell.
  const pinna = new THREE.Mesh(sphereGeo, skinMat);
  pinna.scale.set(0.068, 0.138, 0.056);
  pinna.position.set(0, 0, -0.008);
  ear.add(pinna);

  // Sculpted outer C-shaped helix rim.
  const helix = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 12, 24, Math.PI * 1.48), skinMat);
  helix.scale.set(0.74, 1.32, 0.72);
  helix.rotation.set(0.06, 0, side > 0 ? -Math.PI * 0.74 : Math.PI * 0.26);
  helix.position.set(side * 0.012, 0.006, 0.012);
  ear.add(helix);

  // Shaded recessed concha inner bowl.
  const concha = new THREE.Mesh(sphereGeo, innerMat);
  concha.scale.set(0.044, 0.086, 0.036);
  concha.position.set(side * 0.016, -0.004, 0.02);
  ear.add(concha);

  // Subtle inner antihelix ridge & tragus tab.
  const antihelix = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.016, 10, 18, Math.PI * 1.1), skinMat);
  antihelix.scale.set(0.65, 1.2, 0.65);
  antihelix.rotation.set(0.04, 0, side > 0 ? -Math.PI * 0.6 : Math.PI * 0.5);
  antihelix.position.set(side * 0.012, 0.005, 0.026);
  ear.add(antihelix);

  const tragus = new THREE.Mesh(sphereGeo, skinMat);
  tragus.scale.set(0.022, 0.034, 0.024);
  tragus.position.set(-side * 0.015, -0.026, 0.036);
  ear.add(tragus);

  // Soft rounded earlobe.
  const lobe = new THREE.Mesh(sphereGeo, skinMat);
  lobe.scale.set(0.056, 0.06, 0.05);
  lobe.position.set(side * 0.006, -0.098, 0.006);
  ear.add(lobe);

  return ear;
};

const createDetailedRig = (
  THREE: ThreeRuntime,
  bodyTexture: THREE.Texture,
  headColor: THREE.Texture,
  headBump: THREE.Texture,
  headRough: THREE.Texture,
): DetailedHeadRig => {
  const root = new THREE.Group();
  const { colorMap: hairColorMap, bumpMap: hairBumpMap } = createHairStrandTextures(THREE);
  const textures: THREE.Texture[] = [bodyTexture, headColor, headBump, headRough, hairColorMap, hairBumpMap];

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

  // Subtle 3D neck cylinder tucked inside the V-collar so head tilts never expose a gap.
  const neckMat = new THREE.MeshPhysicalMaterial({
    color: 0xa9683f,
    roughness: 0.68,
    metalness: 0.0,
  });
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.3, 28), neckMat);
  neckMesh.position.set(0.005, 0.16, -0.06);
  root.add(neckMesh);

  // --- HIGH-DETAIL VOLUMETRIC 3D HEAD (ONLY this pivots & rotates toward the cursor) ---
  const headPivot = new THREE.Group();
  // Pivot right at the neck join matching the Pixar mascot's exact head placement.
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
    bumpMap: headBump,
    bumpScale: 0.015,
    roughnessMap: headRough,
    roughness: 1.0,
    metalness: 0.0,
    clearcoat: 0.1,
    clearcoatRoughness: 0.52,
  });
  const headMesh = new THREE.Mesh(
    createDetailedHeadGeometry(THREE, baseRx, baseRy, baseRz),
    headMaterial,
  );
  headCore.add(headMesh);

  const sphereGeo = new THREE.SphereGeometry(1, 32, 24);
  const earSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xc98255,
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.06,
    clearcoatRoughness: 0.68,
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0x935330,
    roughness: 0.78,
  });

  // Anatomically detailed 3D ears on left & right sides.
  for (const side of [-1, 1] as const) {
    const ear = createDetailedEar(THREE, side, earSkinMat, earInnerMat, sphereGeo);
    ear.position.set(side * (baseRx - 0.012), -0.032, -0.028);
    ear.rotation.set(0.04, -side * 0.28, -side * 0.08);
    headCore.add(ear);
  }

  // Glossy 3D transparent cornea domes catching live specular glints as the head rotates.
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.055,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });
  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: 0xca8558,
    roughness: 0.62,
    metalness: 0.0,
  });
  const eyelids: DetailedHeadRig["eyelids"] = [];

  for (const side of [-1, 1]) {
    const eyeX = side === -1 ? -0.188 : 0.198;
    const eyeY = 0.034;

    const cornea = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
      corneaMat,
    );
    cornea.position.set(eyeX, eyeY, 0.352);
    cornea.rotation.set(Math.PI / 2, 0, side * 0.14);
    cornea.scale.set(1.12, 1.0, 0.78);
    headCore.add(cornea);

    // Flush curved skin eyelid tucked inside the upper orbital crease for natural blinks.
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.102, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
      eyelidMat,
    );
    lid.position.set(eyeX, eyeY + 0.004, 0.328);
    lid.scale.set(1.14, 0.88, 1.0);
    const restRotX = -0.35;
    lid.rotation.set(restRotX, side * 0.14, 0);
    lid.visible = false;
    headCore.add(lid);
    eyelids.push({ mesh: lid, restRotX });
  }

  // Lush sculpted 3D wavy dark hair with procedural strand bump & silky specular sheen.
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairColorMap,
    bumpMap: hairBumpMap,
    bumpScale: 0.018,
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.03,
    clearcoat: 0.28,
    clearcoatRoughness: 0.42,
  });

  const hairCrown = new THREE.Mesh(
    createSculptedHairCrownGeometry(THREE, baseRx, baseRy, baseRz),
    hairMat,
  );
  headCore.add(hairCrown);

  // Fine tapered 3D sculpted wavy locks creating the iconic Pixar layered top & forehead sweep.
  const sculptedLocks: Array<{ pts: Vec3[]; rx: number; ry: number }> = [
    // Iconic front-left-to-right wavy swoop cresting cleanly above the natural hairline.
    {
      pts: [[-0.41, 0.39, 0.2], [-0.18, 0.56, 0.3], [0.1, 0.59, 0.26], [0.36, 0.49, 0.14], [0.46, 0.31, 0.02]],
      rx: 0.095,
      ry: 0.068,
    },
    // High voluminous crown wave.
    {
      pts: [[-0.35, 0.51, 0.08], [-0.06, 0.69, 0.12], [0.22, 0.66, 0.06], [0.43, 0.48, -0.06]],
      rx: 0.11,
      ry: 0.08,
    },
    // Secondary front swept curl framing the upper-left forehead part.
    {
      pts: [[-0.34, 0.42, 0.3], [-0.14, 0.47, 0.36], [0.06, 0.51, 0.34], [0.22, 0.52, 0.28]],
      rx: 0.062,
      ry: 0.044,
    },
    // Mid-crown counter-wave adding layered depth from 3/4 and top-down angles.
    {
      pts: [[-0.39, 0.54, -0.1], [-0.08, 0.71, -0.08], [0.24, 0.65, -0.14], [0.44, 0.44, -0.2]],
      rx: 0.115,
      ry: 0.082,
    },
    // Upper-back wave lock for clean 3D silhouette when turned sharply sideways.
    {
      pts: [[-0.36, 0.44, -0.28], [0.0, 0.61, -0.32], [0.36, 0.42, -0.28]],
      rx: 0.11,
      ry: 0.075,
    },
    // Left & right tapered temple sweeps curving neatly down above the 3D ears.
    {
      pts: [[-0.44, 0.42, 0.14], [-0.51, 0.24, 0.08], [-0.48, 0.06, -0.02]],
      rx: 0.068,
      ry: 0.052,
    },
    {
      pts: [[0.44, 0.42, 0.14], [0.51, 0.24, 0.08], [0.48, 0.06, -0.02]],
      rx: 0.068,
      ry: 0.052,
    },
  ];

  for (const lock of sculptedLocks) {
    const lockMesh = new THREE.Mesh(
      createTaperedHairLockGeometry(THREE, lock.pts, lock.rx, lock.ry),
      hairMat,
    );
    headCore.add(lockMesh);
  }

  return { root, headPivot, eyelids, textures };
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
        const [bodyTex, headColorTex, headBumpTex, headRoughTex] = await Promise.all([
          loadTexture(THREE, bodyTextureUrl, true),
          loadTexture(THREE, headWrapUrl, true),
          loadTexture(THREE, headBumpUrl, false),
          loadTexture(THREE, headRoughUrl, false),
        ]);
        if (disposed || !canvasRef.current || !button) {
          bodyTex.dispose();
          headColorTex.dispose();
          headBumpTex.dispose();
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

        // Calibrated studio portrait lighting matching the Pixar body's warm soft illumination.
        scene.add(new THREE.HemisphereLight(0xfff9f2, 0x30333d, 1.4));
        const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.3);
        keyLight.position.set(-2.6, 4.6, 5.4);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0xa8c6ff, 1.1);
        rimLight.position.set(3.6, 3.0, -3.2);
        scene.add(rimLight);
        const fillLight = new THREE.DirectionalLight(0xffe7d1, 0.58);
        fillLight.position.set(3.2, 1.4, 3.4);
        scene.add(fillLight);

        const camera = new THREE.PerspectiveCamera(26, 9 / 16, 0.1, 40);
        camera.position.set(0, 0.04, 8.95);
        camera.lookAt(0, 0.04, 0);

        const rig = createDetailedRig(THREE, bodyTex, headColorTex, headBumpTex, headRoughTex);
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
        let nextBlink = 3.4;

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

          // Blend gentle idle look-around when idle; lock cleanly onto cursor the instant it moves.
          const idleSeconds = lastPointerMoveAt ? (performance.now() - lastPointerMoveAt) / 1000 : 10;
          const idleWeight = reducedMotion ? 0 : smoothstep(3.5, 5.5, idleSeconds);

          const cursorYaw = clamp(Math.atan2(pointerX - centerX, horizontalDepth), -0.66, 0.66);
          const cursorPitch = clamp(Math.atan2(pointerY - eyeLineY, verticalDepth), -0.42, 0.42);
          const idleYaw = Math.sin(elapsed * 0.85) * 0.3;
          const idlePitch = Math.sin(elapsed * 1.18) * 0.08;

          const headYaw = cursorYaw * (1 - idleWeight) + idleYaw * idleWeight;
          const headPitch = cursorPitch * (1 - idleWeight) + idlePitch * idleWeight;
          const headRoll = -headYaw * 0.13;
          const smooth = reducedMotion ? 1 : 1 - Math.exp(-9 * delta);

          // ONLY the 3D head rotates; the Pixar cartoon body stays rock-steady!
          rig.headPivot.rotation.y += (headYaw - rig.headPivot.rotation.y) * smooth;
          rig.headPivot.rotation.x += (headPitch - rig.headPivot.rotation.x) * smooth;
          rig.headPivot.rotation.z += (headRoll - rig.headPivot.rotation.z) * smooth;

          // Subtle natural 3D eyelid blink every few seconds.
          if (!reducedMotion) {
            const blinkTime = elapsed - nextBlink;
            if (blinkTime >= 0 && blinkTime <= 0.15) {
              const blink = Math.sin((blinkTime / 0.15) * Math.PI);
              for (const lid of rig.eyelids) {
                lid.mesh.visible = true;
                lid.mesh.rotation.x = lid.restRotX + blink * 0.78;
              }
            } else {
              for (const lid of rig.eyelids) {
                lid.mesh.visible = false;
                lid.mesh.rotation.x = lid.restRotX;
              }
              if (blinkTime > 0.15) {
                nextBlink = elapsed + 3.2 + Math.random() * 2.5;
              }
            }
          }

          rig.root.scale.setScalar(
            rig.root.scale.x + ((hovering ? 1.045 : 1) - rig.root.scale.x) * smooth,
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
