import { useEffect, useRef, type RefObject } from "react";
import type * as THREE from "three";
import headWrapUrl from "@/assets/sasibot-3d-head-wrap.png";

type ThreeRuntime = typeof import("three");
type Vec3 = readonly [number, number, number];

interface Sasibot3DProps {
  buttonRef: RefObject<HTMLButtonElement>;
  onReady: (ready: boolean) => void;
}

interface CaricatureRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  waveArm: THREE.Group;
  relaxArm: THREE.Group;
  textures: THREE.Texture[];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const loadTexture = (THREE: ThreeRuntime, url: string) =>
  new Promise<THREE.Texture>((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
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
 * Generates a crisp charcoal-and-black plaid shirt texture matching Sasithar's shirt.
 */
const createPlaidTexture = (THREE: ThreeRuntime): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#3b3f47";
    ctx.fillRect(0, 0, size, size);

    const bands = [
      { pos: 0, width: 64, color: "rgba(24, 26, 31, 0.62)" },
      { pos: 64, width: 64, color: "rgba(92, 97, 108, 0.34)" },
      { pos: 128, width: 64, color: "rgba(24, 26, 31, 0.62)" },
      { pos: 192, width: 64, color: "rgba(92, 97, 108, 0.34)" },
    ];

    for (const band of bands) {
      ctx.fillStyle = band.color;
      ctx.fillRect(band.pos, 0, band.width, size);
      ctx.fillRect(0, band.pos, size, band.width);
    }

    ctx.strokeStyle = "rgba(170, 178, 192, 0.14)";
    ctx.lineWidth = 2;
    for (const line of [64, 128, 192, 256]) {
      ctx.beginPath();
      ctx.moveTo(line, 0);
      ctx.lineTo(line, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, line);
      ctx.lineTo(size, line);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.4, 2.2);
  return texture;
};

/**
 * Builds a closed, high-resolution, anatomically sculpted 3D caricature head mesh
 * whose front-centered spherical UVs align precisely with sasibot-3d-head-wrap.png.
 */
const createSculptedHeadGeometry = (THREE: ThreeRuntime): THREE.BufferGeometry => {
  const cols = 72;
  const rows = 56;
  const vertexCount = (cols + 1) * (rows + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices: number[] = [];

  // Stylized Pixar bobblehead cranial radii (full volumetric depth on X, Y, Z).
  const baseRx = 0.6;
  const baseRy = 0.67;
  const baseRz = 0.58;

  let vIdx = 0;
  for (let iy = 0; iy <= rows; iy += 1) {
    const vTop = iy / rows;
    const el = (0.5 - vTop) * Math.PI; // +pi/2 (crown) to -pi/2 (under chin)
    const cosEl = Math.cos(el);
    const sinEl = Math.sin(el);

    for (let ix = 0; ix <= cols; ix += 1) {
      const u = ix / cols;
      const az = (u - 0.5) * 2 * Math.PI; // 0 at front (+Z), +-pi at back (-Z)

      const nx = Math.sin(az) * cosEl;
      const ny = sinEl;
      const nz = Math.cos(az) * cosEl;

      // Base ovoid skull shape: slightly fuller upper cranium, gently tapered bearded jaw/chin.
      const jawTaper = 1 - 0.14 * smoothstep(-0.18, -0.92, ny);
      const crownFullness = 1 + 0.04 * smoothstep(0.25, 0.85, ny);
      let x = nx * baseRx * jawTaper * crownFullness;
      let y = ny * baseRy;
      let z = nz * baseRz;

      // Sculpt real 3D facial relief on the front hemisphere aligned to the baked portrait map.
      if (nz > 0) {
        const frontMask = smoothstep(0.08, 0.45, nz);

        // 1. Projecting 3D caricature nose tip & bridge (aligned to ny ≈ -0.22).
        const noseTip = Math.exp(-((nx / 0.16) ** 2) - (((ny + 0.22) / 0.14) ** 2));
        const noseBridge =
          Math.exp(-((nx / 0.095) ** 2)) *
          smoothstep(-0.24, -0.06, ny) *
          (1 - smoothstep(0.02, 0.18, ny));
        const nostrilL = Math.exp(-(((nx + 0.155) / 0.09) ** 2) - (((ny + 0.245) / 0.08) ** 2));
        const nostrilR = Math.exp(-(((nx - 0.155) / 0.09) ** 2) - (((ny + 0.245) / 0.08) ** 2));
        z += (noseTip * 0.15 + noseBridge * 0.062 + (nostrilL + nostrilR) * 0.042) * frontMask;

        // 2. Softly sculpted brow ridge and subtle eye contour (eyes at nx ≈ ±0.41, ny ≈ +0.06).
        const browL = Math.exp(-(((nx + 0.38) / 0.24) ** 2) - (((ny - 0.28) / 0.12) ** 2));
        const browR = Math.exp(-(((nx - 0.38) / 0.24) ** 2) - (((ny - 0.28) / 0.12) ** 2));
        const eyeL = Math.exp(-(((nx + 0.41) / 0.17) ** 2) - (((ny - 0.055) / 0.12) ** 2));
        const eyeR = Math.exp(-(((nx - 0.41) / 0.17) ** 2) - (((ny - 0.055) / 0.12) ** 2));
        z += (browL + browR) * 0.032 * frontMask;
        z -= (eyeL + eyeR) * 0.022 * frontMask;

        // 3. Plump Pixar cheeks (nx ≈ ±0.56, ny ≈ -0.20).
        const cheekL = Math.exp(-(((nx + 0.54) / 0.26) ** 2) - (((ny + 0.2) / 0.22) ** 2));
        const cheekR = Math.exp(-(((nx - 0.54) / 0.26) ** 2) - (((ny + 0.2) / 0.22) ** 2));
        const cheekBoost = (cheekL + cheekR) * 0.048 * frontMask;
        x += Math.sign(nx) * cheekBoost * 0.55;
        z += cheekBoost;

        // 4. Sculpted smile/lips (ny ≈ -0.52) and rounded bearded chin (ny ≈ -0.82).
        const mouth = Math.exp(-((nx / 0.26) ** 2) - (((ny + 0.52) / 0.13) ** 2));
        const chin = Math.exp(-((nx / 0.28) ** 2) - (((ny + 0.80) / 0.18) ** 2));
        z += (mouth * 0.032 + chin * 0.052) * frontMask;
        y -= chin * 0.035 * frontMask;
      }

      // Subtle back-of-cranium rounding so turning sideways reveals a full natural head profile.
      if (nz < 0) {
        const backRound = smoothstep(0.0, -0.65, nz) * (1 - smoothstep(0.55, 0.95, Math.abs(ny)));
        z -= backRound * 0.04;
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

const createCaricatureRig = (THREE: ThreeRuntime, headWrapTexture: THREE.Texture): CaricatureRig => {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const plaidTexture = createPlaidTexture(THREE);
  const textures: THREE.Texture[] = [headWrapTexture, plaidTexture];

  const skin = new THREE.MeshPhysicalMaterial({
    color: 0xd08959,
    metalness: 0.0,
    roughness: 0.62,
    clearcoat: 0.05,
    clearcoatRoughness: 0.72,
  });
  const earInner = new THREE.MeshStandardMaterial({
    color: 0x9e5e38,
    roughness: 0.76,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: 0x171413,
    metalness: 0.04,
    roughness: 0.46,
    clearcoat: 0.24,
    clearcoatRoughness: 0.48,
  });
  const headMat = new THREE.MeshPhysicalMaterial({
    map: headWrapTexture,
    metalness: 0.0,
    roughness: 0.66,
    clearcoat: 0.08,
    clearcoatRoughness: 0.62,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    map: plaidTexture,
    roughness: 0.84,
    metalness: 0.02,
  });
  const shirtTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2b2f37,
    roughness: 0.82,
  });
  const buttonMat = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    roughness: 0.42,
    metalness: 0.16,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x2a2d33,
    roughness: 0.88,
  });
  const shoeUpperMat = new THREE.MeshPhysicalMaterial({
    color: 0x4f545d,
    roughness: 0.56,
    clearcoat: 0.08,
  });
  const shoeWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf1efe9,
    roughness: 0.64,
  });

  const sphereGeo = new THREE.SphereGeometry(1, 36, 28);

  const addSphere = (
    parent: THREE.Object3D,
    material: THREE.Material,
    position: Vec3,
    scale: Vec3,
    rotation?: Vec3,
  ) => {
    const mesh = new THREE.Mesh(sphereGeo, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    if (rotation) mesh.rotation.set(...rotation);
    parent.add(mesh);
    return mesh;
  };

  const addCapsule = (
    parent: THREE.Object3D,
    material: THREE.Material,
    start: Vec3,
    end: Vec3,
    radius: number,
  ) => {
    const from = new THREE.Vector3(...start);
    const to = new THREE.Vector3(...end);
    const dir = to.clone().sub(from);
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(radius, Math.max(dir.length() - radius * 2, 0.01), 8, 28),
      material,
    );
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parent.add(mesh);
    return mesh;
  };

  // Soft elliptical contact shadow under sneakers.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.76, 48),
    new THREE.MeshBasicMaterial({ color: 0x0b0f14, transparent: true, opacity: 0.24, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1, 0.42, 1);
  shadow.position.set(0, 0.04, 0);
  root.add(shadow);

  // --- TRUE 3D CARTOON BODY (Matching the charcoal plaid Pixar mascot) ---
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 0.62, 12, 40), shirtMat);
  torso.position.set(0, 1.46, 0);
  torso.scale.set(1.06, 1, 0.82);
  body.add(torso);

  // Shirt hem trim + waist transition into dark trousers.
  const shirtHem = new THREE.Mesh(new THREE.CylinderGeometry(0.465, 0.475, 0.1, 36), shirtMat);
  shirtHem.scale.z = 0.82;
  shirtHem.position.set(0, 1.04, 0);
  body.add(shirtHem);

  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.41, 0.18, 36), pantsMat);
  hips.scale.z = 0.8;
  hips.position.set(0, 0.94, 0);
  body.add(hips);

  // Open V-collar flaps, chest pocket, and 4 front buttons.
  for (const side of [-1, 1]) {
    addSphere(
      body,
      shirtTrimMat,
      [side * 0.21, 1.98, 0.16],
      [0.165, 0.115, 0.14],
      [0.22, side * 0.34, -side * 0.42],
    );
  }
  // Chest pocket on character's left side.
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.19, 0.03), shirtTrimMat);
  pocket.position.set(0.19, 1.62, 0.365);
  pocket.rotation.y = 0.24;
  body.add(pocket);

  for (const y of [1.76, 1.56, 1.36, 1.16]) {
    addSphere(body, buttonMat, [0, y, 0.378], [0.024, 0.024, 0.015]);
  }

  // Warm 3D neck cylinder bridging body to rotating 3D head.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.195, 0.36, 32), skin);
  neck.position.set(0, 2.1, 0.02);
  body.add(neck);

  // Relaxed right arm (viewer's left) with cuff and sculpted cartoon hand.
  const relaxArm = new THREE.Group();
  relaxArm.position.set(-0.48, 1.88, 0);
  body.add(relaxArm);
  addSphere(relaxArm, shirtMat, [0, 0, 0], [0.165, 0.165, 0.16]);
  addCapsule(relaxArm, shirtMat, [0, 0, 0], [-0.21, -0.7, 0.04], 0.135);
  const relaxCuff = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.024, 10, 24), shirtTrimMat);
  relaxCuff.position.set(-0.21, -0.69, 0.04);
  relaxCuff.rotation.set(Math.PI / 2, 0, -0.28);
  relaxArm.add(relaxCuff);
  addSphere(relaxArm, skin, [-0.23, -0.82, 0.06], [0.115, 0.125, 0.1]);
  addSphere(relaxArm, skin, [-0.14, -0.8, 0.12], [0.048, 0.06, 0.045], [0, 0, 0.35]);

  // Friendly waving left arm (viewer's right) matching the Pixar mascot pose!
  const waveArm = new THREE.Group();
  waveArm.position.set(0.46, 1.86, 0);
  body.add(waveArm);
  addSphere(waveArm, shirtMat, [0, 0, 0], [0.165, 0.165, 0.16]);
  addCapsule(waveArm, shirtMat, [0, 0, 0], [0.24, -0.31, 0.06], 0.13);
  addCapsule(waveArm, shirtMat, [0.24, -0.31, 0.06], [0.43, -0.08, 0.14], 0.12);
  const waveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.022, 10, 24), shirtTrimMat);
  waveCuff.position.set(0.42, -0.09, 0.14);
  waveCuff.rotation.set(0.4, 0.5, -0.8);
  waveArm.add(waveCuff);
  // Sculpted waving palm + thumb + 4 cute cartoon fingers.
  const handGroup = new THREE.Group();
  handGroup.position.set(0.52, 0.04, 0.18);
  handGroup.rotation.set(0.08, -0.18, -0.46);
  waveArm.add(handGroup);
  addSphere(handGroup, skin, [0, 0, 0], [0.115, 0.12, 0.075]);
  addCapsule(handGroup, skin, [-0.1, 0.01, 0.02], [-0.15, 0.12, 0.04], 0.036);
  const fingerOffsets: Array<{ x: number; len: number; rot: number }> = [
    { x: -0.075, len: 0.145, rot: 0.16 },
    { x: -0.025, len: 0.17, rot: 0.05 },
    { x: 0.028, len: 0.165, rot: -0.05 },
    { x: 0.075, len: 0.135, rot: -0.16 },
  ];
  for (const finger of fingerOffsets) {
    addCapsule(
      handGroup,
      skin,
      [finger.x, 0.06, 0],
      [finger.x - Math.sin(finger.rot) * finger.len, 0.06 + Math.cos(finger.rot) * finger.len, 0],
      0.028,
    );
  }

  // Compact dark trousers & grey/white-toe sneakers.
  for (const side of [-1, 1]) {
    addCapsule(body, pantsMat, [side * 0.2, 0.9, 0], [side * 0.21, 0.34, 0], 0.15);
    addSphere(body, shoeUpperMat, [side * 0.22, 0.22, 0.07], [0.165, 0.115, 0.26]);
    addSphere(body, shoeWhiteMat, [side * 0.22, 0.135, 0.085], [0.175, 0.052, 0.28]);
    // White rubber toe-cap + lace bars.
    addSphere(body, shoeWhiteMat, [side * 0.22, 0.2, 0.255], [0.125, 0.075, 0.1]);
    for (const lz of [0.12, 0.165, 0.205]) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.024), shoeWhiteMat);
      lace.position.set(side * 0.22, 0.285 + (0.16 - lz) * 0.22, lz);
      body.add(lace);
    }
  }

  // --- TRUE VOLUMETRIC 3D CARICATURE HEAD (Pivots cleanly at the neck!) ---
  const head = new THREE.Group();
  head.position.set(0, 2.26, 0.02);
  body.add(head);

  // Center the sculpted 3D head mesh above the neck pivot so head turns feel natural.
  const headCore = new THREE.Group();
  headCore.position.set(0, 0.56, 0);
  head.add(headCore);

  const headMesh = new THREE.Mesh(createSculptedHeadGeometry(THREE), headMat);
  headCore.add(headMesh);

  // Sculpted 3D ears sticking out on left and right sides of the head.
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.58, -0.05, -0.03);
    earGroup.rotation.set(0.04, -side * 0.24, -side * 0.08);
    headCore.add(earGroup);
    addSphere(earGroup, skin, [0, 0, 0], [0.11, 0.175, 0.095]);
    addSphere(earGroup, earInner, [side * 0.018, -0.005, 0.035], [0.062, 0.11, 0.055]);
    // Lower earlobe fullness.
    addSphere(earGroup, skin, [side * 0.01, -0.11, 0.01], [0.072, 0.075, 0.068]);
  }

  // Volumetric 3D wavy dark hair locks sculpting the Pixar crown, side sweeps, and full back hair!
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(1, 44, 32, 0, Math.PI * 2, 0, Math.PI * 0.44),
    hairMat,
  );
  hairCrown.scale.set(0.62, 0.58, 0.6);
  hairCrown.position.set(0, 0.24, -0.07);
  hairCrown.rotation.x = -0.38;
  headCore.add(hairCrown);

  // Back skull hair volume so side & 3/4 rotations look completely solid and lush.
  addSphere(headCore, hairMat, [0, 0.1, -0.26], [0.56, 0.54, 0.42]);

  // Layered wavy 3D hair curls sweeping left-to-right across the top (above the natural hairline).
  const hairWaves: Array<{ points: Vec3[]; radius: number }> = [
    {
      points: [[-0.44, 0.56, 0.16], [-0.14, 0.72, 0.24], [0.22, 0.71, 0.18], [0.46, 0.54, 0.06]],
      radius: 0.155,
    },
    {
      points: [[-0.38, 0.64, -0.02], [-0.04, 0.81, 0.05], [0.3, 0.76, -0.02], [0.48, 0.54, -0.12]],
      radius: 0.165,
    },
    {
      points: [[-0.3, 0.54, 0.34], [-0.04, 0.62, 0.37], [0.24, 0.62, 0.31]],
      radius: 0.115,
    },
    {
      points: [[-0.42, 0.6, -0.22], [0.0, 0.77, -0.22], [0.42, 0.58, -0.24]],
      radius: 0.175,
    },
    // Left & right temple sweeps above the ears.
    {
      points: [[-0.55, 0.46, 0.14], [-0.59, 0.26, 0.04], [-0.56, 0.08, -0.08]],
      radius: 0.115,
    },
    {
      points: [[0.55, 0.46, 0.14], [0.59, 0.26, 0.04], [0.56, 0.08, -0.08]],
      radius: 0.115,
    },
  ];
  for (const wave of hairWaves) {
    const curve = new THREE.CatmullRomCurve3(wave.points.map((pt) => new THREE.Vector3(...pt)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, wave.radius, 14, false), hairMat);
    headCore.add(tube);
    // Smooth rounded end-caps on each sculpted lock.
    addSphere(headCore, hairMat, wave.points[0], [wave.radius, wave.radius, wave.radius]);
    addSphere(
      headCore,
      hairMat,
      wave.points[wave.points.length - 1],
      [wave.radius, wave.radius, wave.radius],
    );
  }

  return { root, body, head, waveArm, relaxArm, textures };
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
        const headWrapTexture = await loadTexture(THREE, headWrapUrl);
        if (disposed || !canvasRef.current || !button) {
          headWrapTexture.dispose();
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
        renderer.toneMappingExposure = 1.0;

        scene = new THREE.Scene();

        // Warm studio portrait lighting calibrated for rich skin tones and crisp 3D shading.
        scene.add(new THREE.HemisphereLight(0xfff8f0, 0x2a2f3c, 1.35));
        const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.35);
        keyLight.position.set(-3.0, 4.8, 5.2);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight(0x9bc0ff, 1.15);
        rimLight.position.set(3.8, 3.2, -3.4);
        scene.add(rimLight);
        const fillLight = new THREE.DirectionalLight(0xffe6cf, 0.55);
        fillLight.position.set(3.5, 1.6, 3.2);
        scene.add(fillLight);

        const camera = new THREE.PerspectiveCamera(27, 9 / 16, 0.1, 40);
        camera.position.set(0, 1.94, 9.6);
        camera.lookAt(0, 1.94, 0);

        const rig = createCaricatureRig(THREE, headWrapTexture);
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
          const eyeLineY = bounds.top + bounds.height * 0.24;
          const horizontalDepth = Math.max(bounds.width * 2.1, window.innerWidth * 0.085);
          const verticalDepth = Math.max(bounds.height * 0.9, window.innerHeight * 0.085);

          // Blend gentle idle look-around when no recent pointer input, locking onto the cursor immediately on move.
          const idleSeconds = lastPointerMoveAt ? (performance.now() - lastPointerMoveAt) / 1000 : 10;
          const idleWeight = reducedMotion ? 0 : smoothstep(3.2, 5.2, idleSeconds);

          const cursorYaw = clamp(Math.atan2(pointerX - centerX, horizontalDepth), -0.72, 0.72);
          const cursorPitch = clamp(Math.atan2(pointerY - eyeLineY, verticalDepth), -0.45, 0.45);
          const idleYaw = Math.sin(elapsed * 0.85) * 0.34;
          const idlePitch = Math.sin(elapsed * 1.2) * 0.09;

          const lookYaw = cursorYaw * (1 - idleWeight) + idleYaw * idleWeight;
          const lookPitch = cursorPitch * (1 - idleWeight) + idlePitch * idleWeight;
          const smooth = reducedMotion ? 1 : 1 - Math.exp(-8.5 * delta);

          // Share rotation naturally across torso and neck so the 3D head turns smoothly toward the cursor.
          const bodyYaw = lookYaw * 0.24;
          const bodyPitch = lookPitch * 0.14;
          const headYaw = lookYaw - bodyYaw;
          const headPitch = lookPitch - bodyPitch;
          const headRoll = -lookYaw * 0.12;

          rig.body.rotation.y += (bodyYaw - rig.body.rotation.y) * smooth;
          rig.body.rotation.x += (bodyPitch - rig.body.rotation.x) * smooth;
          rig.head.rotation.y += (headYaw - rig.head.rotation.y) * smooth;
          rig.head.rotation.x += (headPitch - rig.head.rotation.x) * smooth;
          rig.head.rotation.z += (headRoll - rig.head.rotation.z) * smooth;

          if (!reducedMotion) {
            rig.body.position.y = Math.sin(elapsed * 2.1) * 0.028;
            const waveSpeed = hovering ? 6.5 : 2.3;
            const waveAmp = hovering ? 0.16 : 0.055;
            rig.waveArm.rotation.z = Math.sin(elapsed * waveSpeed) * waveAmp;
            rig.relaxArm.rotation.z = Math.sin(elapsed * 2.1 + 1.2) * 0.03;
          }

          rig.root.scale.setScalar(
            rig.root.scale.x + ((hovering ? 1.055 : 1) - rig.root.scale.x) * smooth,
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
