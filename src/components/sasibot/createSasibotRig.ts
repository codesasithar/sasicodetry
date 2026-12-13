import type * as THREE from "three";
import { attachPixarEyes } from "./eyes";
import { attachPixarHair, evaluateHairWaveField } from "./hairAndGroom";
import { createDetailedEar, createDetailedHeadGeometry } from "./headGeometry";
import {
  type DetailedHeadRig,
  HEAD_DIMS,
  PIXAR_PALETTE,
  type ThreeRuntime,
  projectFrontToHeadSurface,
} from "./landmarks";
import {
  applyPixarHairShading,
  applyWarmSkinSubsurface,
  createPixarStudioEnvironment,
} from "./studioLighting";
import {
  createEyeballTexture,
  createFlowFieldHairTextures,
  createPixarHairCardAtlas,
  createProjectedHeadPBRTextures,
} from "./textures";

const loadBodyTexture = (THREE: ThreeRuntime, url: string) =>
  new Promise<THREE.Texture>((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        texture.needsUpdate = true;
        resolve(texture);
      },
      undefined,
      reject,
    );
  });

/**
 * Assembles the high-accuracy 3D Pixar Sasibot rig:
 *  - Precision orthographic photo-projected 360° PBR face textures from `sasibot-3d-mascot.png`
 *  - Exact-proportion 144x108 anatomical head sculpt with smile/brow/blink morph targets
 *  - Multi-layer 3D glossy Pixar eyes & skin-matched almond eyelids aligned 1:1 with reference
 *  - Fluffy tousled S-wave 3D Pixar hair curls & anatomically sculpted 3D ears
 *  - Balanced bright studio softbox IBL + warm 3-point rig preventing double-shadow muddiness
 */
export const createSasibotScene = async (
  THREE: ThreeRuntime,
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  bodyTextureUrl: string,
  mascotTextureUrl: string,
): Promise<DetailedHeadRig> => {
  const [bodyTexture, headMaps] = await Promise.all([
    loadBodyTexture(THREE, bodyTextureUrl),
    createProjectedHeadPBRTextures(THREE, mascotTextureUrl),
  ]);

  // 1. Studio Softbox PMREM Environment Map
  const studioEnvRT = createPixarStudioEnvironment(THREE, renderer);
  scene.environment = studioEnvRT.texture;

  // 2. Balanced Bright Studio Lighting (tuned for photo-projected Pixar albedo — luminous, zero double-shadow!)
  scene.add(new THREE.HemisphereLight(0xfffbf6, 0xc79979, 1.44));

  const keyLight = new THREE.DirectionalLight(0xfff7ee, 0.74);
  keyLight.position.set(-2.8, 4.4, 5.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffeede, 0.42);
  fillLight.position.set(3.8, 1.5, 4.2);
  scene.add(fillLight);

  // Subtle warm champagne rim for silky hair wave & ear separation
  const rimLight = new THREE.DirectionalLight(0xffe6ca, 0.68);
  rimLight.position.set(3.4, 3.4, -3.5);
  scene.add(rimLight);

  const eyeballTexture = createEyeballTexture(THREE);
  const hairMaps = createFlowFieldHairTextures(THREE, evaluateHairWaveField);
  const hairCardAtlas = createPixarHairCardAtlas(THREE);

  const textures: THREE.Texture[] = [
    bodyTexture,
    headMaps.albedoMap,
    headMaps.normalMap,
    headMaps.roughnessMap,
    eyeballTexture,
    hairMaps.colorMap,
    hairMaps.normalMap,
    hairCardAtlas.albedoMap,
    hairCardAtlas.normalMap,
  ];

  const root = new THREE.Group();

  // --- STATIONARY PIXAR WAVING PLAID-SHIRT BODY (NEVER rotates) ---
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

  // --- TUCKED SHADOWED ANATOMICAL NECK (cleanly recessed inside V-collar) ---
  const neckMat = new THREE.MeshPhysicalMaterial({
    color: 0x8e502e,
    roughness: 0.74,
    metalness: 0.0,
    envMapIntensity: 0.24,
  });
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.128, 0.23, 24), neckMat);
  neckMesh.position.set(-0.015, 0.132, -0.09);
  root.add(neckMesh);

  // --- HIGH-ACCURACY VOLUMETRIC 3D HEAD (snugly seated right over V-collar matching reference!) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.015, 0.13, 0.02);
  root.add(headPivot);

  const headCore = new THREE.Group();
  headCore.position.set(0, 0.51, 0);
  headCore.scale.setScalar(1.03);
  headPivot.add(headCore);

  // Precision photo-projected Pixar face material with synchronized micro-normals & warm SSS
  const headMaterial = new THREE.MeshPhysicalMaterial({
    map: headMaps.albedoMap,
    normalMap: headMaps.normalMap,
    normalScale: new THREE.Vector2(0.36, 0.36),
    roughnessMap: headMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    clearcoat: 0.04,
    clearcoatRoughness: 0.58,
    sheen: 0.22,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffcab0),
    envMapIntensity: 0.36,
  });
  applyWarmSkinSubsurface(headMaterial, 0.12);

  const headGeo = createDetailedHeadGeometry(THREE);
  const headMesh = new THREE.Mesh(headGeo, headMaterial);
  headMesh.morphTargetInfluences = [0, 0, 0];
  headCore.add(headMesh);

  // Subtle recessed anatomical nostrils tucked cleanly underneath the sculpted alar wings
  const nostrilMat = new THREE.MeshStandardMaterial({
    color: 0x5c2714,
    roughness: 0.92,
  });
  const nostrilGeo = new THREE.SphereGeometry(1, 14, 10);
  for (const side of [-1, 1] as const) {
    const [nx, ny, nz] = projectFrontToHeadSurface(side * 0.088, -0.345, -0.012);
    const nostril = new THREE.Mesh(nostrilGeo, nostrilMat);
    nostril.position.set(nx, ny, nz);
    nostril.scale.set(0.015, 0.006, 0.011);
    nostril.rotation.set(0.55, side * 0.24, -side * 0.18);
    headCore.add(nostril);
  }

  // Skin-matched eyelid material blending seamlessly into projected eye socket surroundings
  const lidSkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xda8f5e,
    roughness: 0.48,
    metalness: 0.0,
    clearcoat: 0.04,
    clearcoatRoughness: 0.58,
    sheen: 0.22,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffcab0),
    envMapIntensity: 0.34,
  });
  applyWarmSkinSubsurface(lidSkinMat, 0.12);

  // --- PRECISION-ALIGNED 3D PIXAR ALMOND EYES ---
  const { eyeballs, upperLids, lowerLids } = attachPixarEyes(
    THREE,
    headCore,
    eyeballTexture,
    lidSkinMat,
  );

  // --- ANATOMICAL 3D EARS (matched warm golden-caramel + subtle cartilage SSS!) ---
  const earSkinMat = new THREE.MeshPhysicalMaterial({
    color: PIXAR_PALETTE.earSkin,
    roughness: 0.48,
    metalness: 0.0,
    clearcoat: 0.04,
    clearcoatRoughness: 0.58,
    sheen: 0.28,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffb48e),
    envMapIntensity: 0.36,
  });
  applyWarmSkinSubsurface(earSkinMat, 0.22);

  const earInnerMat = new THREE.MeshStandardMaterial({
    color: PIXAR_PALETTE.earInner,
    roughness: 0.74,
  });

  for (const side of [-1, 1] as const) {
    const ear = createDetailedEar(THREE, side, earSkinMat, earInnerMat);
    ear.position.set(side * (HEAD_DIMS.rx - 0.008), -0.044, -0.018);
    ear.rotation.set(0.03, -side * 0.22, -side * 0.05);
    ear.scale.setScalar(1.06);
    headCore.add(ear);
  }

  // --- CONTINUOUS OCEAN-WAVE PIXAR HAIR CLOUD + CRISP FEATHERY 8-BIT ALPHA WISP HALO ---
  const hairCloudMat = new THREE.MeshStandardMaterial({
    map: hairMaps.colorMap,
    normalMap: hairMaps.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.64,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  applyPixarHairShading(hairCloudMat, 0.9);

  const hairWispMat = new THREE.MeshStandardMaterial({
    map: hairCardAtlas.albedoMap,
    normalMap: hairCardAtlas.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 0.2,
  });
  applyPixarHairShading(hairWispMat, 0.45);

  attachPixarHair(THREE, headCore, hairCloudMat, hairWispMat);

  scene.add(root);

  return {
    root,
    headPivot,
    headMesh,
    eyeballs,
    upperLids,
    lowerLids,
    textures,
    disposeExtra: () => {
      scene.environment = null;
      studioEnvRT.dispose();
    },
  };
};
