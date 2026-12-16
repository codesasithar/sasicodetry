import type * as THREE from "three";
import { attachPixarEyes } from "./eyes";
import { attachPixarEyebrows } from "./facialGroom";
import { attachPixarHair, evaluateHairWaveField } from "./hairAndGroom";
import { createDetailedEar, createDetailedHeadGeometry } from "./headGeometry";
import {
  type DetailedHeadRig,
  HEAD_DIMS,
  PIXAR_PALETTE,
  type ThreeRuntime,
} from "./landmarks";
import {
  applyPixarHairShading,
  applyWarmSkinSubsurface,
  createPixarStudioEnvironment,
} from "./studioLighting";
import {
  createEyeballTexture,
  createEyebrowTextures,
  createEyelidTextures,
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
 *  - Precision 1536x768 photo-projected 360° PBR face textures + 19,000+ crisp beard/mustache fibers
 *  - Exact-proportion 160x120 anatomical head sculpt with recessed orbits, rounded button nose,
 *    sculpted nasolabial smile contours, and Duchenne smile/brow/blink morph targets
 *  - Multi-layer 3D glossy Pixar eyes & UV-textured supratarsal-crease almond eyelids matched 1:1
 *  - Two-layer 3D feathery groomed Pixar eyebrows animating in lockstep with expressions
 *  - Continuous ocean-wave 3D Pixar hair cloud + feathery wisp halo & AO-shaded 3D ears
 *  - Velvety Pixar matte-satin skin shader with skin-gated warm SSS & balanced studio softbox rig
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

  // 2. Balanced Velvety Pixar Studio Lighting (luminous creamy caramel, zero waxy glare!)
  scene.add(new THREE.HemisphereLight(0xfffbf6, 0xc89a7b, 1.38));

  const keyLight = new THREE.DirectionalLight(0xfff7ee, 0.68);
  keyLight.position.set(-2.9, 4.3, 5.8);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xffeede, 0.44);
  fillLight.position.set(3.8, 1.5, 4.3);
  scene.add(fillLight);

  // Subtle warm champagne rim for silky hair wave & ear separation
  const rimLight = new THREE.DirectionalLight(0xffe6ca, 0.64);
  rimLight.position.set(3.4, 3.4, -3.5);
  scene.add(rimLight);

  const eyeballTexture = createEyeballTexture(THREE);
  const lidMaps = createEyelidTextures(THREE, headMaps.orbitalSkinRgb);
  const browMaps = createEyebrowTextures(THREE);
  const hairMaps = createFlowFieldHairTextures(THREE, evaluateHairWaveField);
  const hairCardAtlas = createPixarHairCardAtlas(THREE);

  const textures: THREE.Texture[] = [
    bodyTexture,
    headMaps.albedoMap,
    headMaps.normalMap,
    headMaps.roughnessMap,
    eyeballTexture,
    lidMaps.upperMap,
    lidMaps.lowerMap,
    lidMaps.normalMap,
    browMaps.albedoMap,
    browMaps.normalMap,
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
    roughness: 0.78,
    metalness: 0.0,
    envMapIntensity: 0.2,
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

  // Velvety Pixar matte-satin face material with synchronized dermal pore/beard normals & skin-gated SSS
  const headMaterial = new THREE.MeshPhysicalMaterial({
    map: headMaps.albedoMap,
    normalMap: headMaps.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: headMaps.roughnessMap,
    roughness: 1.0,
    metalness: 0.0,
    clearcoat: 0.015,
    clearcoatRoughness: 0.72,
    sheen: 0.3,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0xffd2b8),
    envMapIntensity: 0.26,
  });
  applyWarmSkinSubsurface(headMaterial, 0.12);

  const headGeo = createDetailedHeadGeometry(THREE);
  const headMesh = new THREE.Mesh(headGeo, headMaterial);
  headMesh.morphTargetInfluences = [0, 0, 0];
  headCore.add(headMesh);

  // UV-textured skin-matched eyelid materials (supratarsal crease + lash root + shared velvety finish!)
  const upperLidSkinMat = new THREE.MeshPhysicalMaterial({
    map: lidMaps.upperMap,
    normalMap: lidMaps.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.015,
    clearcoatRoughness: 0.72,
    sheen: 0.3,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0xffd2b8),
    envMapIntensity: 0.26,
  });
  applyWarmSkinSubsurface(upperLidSkinMat, 0.12);

  const lowerLidSkinMat = new THREE.MeshPhysicalMaterial({
    map: lidMaps.lowerMap,
    normalMap: lidMaps.normalMap,
    normalScale: new THREE.Vector2(0.24, 0.24),
    roughness: 0.62,
    metalness: 0.0,
    clearcoat: 0.015,
    clearcoatRoughness: 0.72,
    sheen: 0.3,
    sheenRoughness: 0.76,
    sheenColor: new THREE.Color(0xffd2b8),
    envMapIntensity: 0.26,
  });
  applyWarmSkinSubsurface(lowerLidSkinMat, 0.12);

  // --- PRECISION-ALIGNED 3D PIXAR ALMOND EYES ---
  const { eyeballs, upperLids, lowerLids } = attachPixarEyes(
    THREE,
    headCore,
    eyeballTexture,
    upperLidSkinMat,
    lowerLidSkinMat,
  );

  // --- TWO-LAYER 3D FEATHERY GROOMED PIXAR EYEBROWS ---
  const eyebrowMat = new THREE.MeshStandardMaterial({
    map: browMaps.albedoMap,
    normalMap: browMaps.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.76,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 0.18,
  });
  applyPixarHairShading(eyebrowMat, 0.32);
  const eyebrows = attachPixarEyebrows(THREE, headCore, eyebrowMat);

  // --- ANATOMICAL 3D EARS (matched velvety golden-caramel + sculpted vertex AO + warm cartilage SSS!) ---
  const earSkinMat = new THREE.MeshPhysicalMaterial({
    color: PIXAR_PALETTE.earSkin,
    vertexColors: true,
    roughness: 0.6,
    metalness: 0.0,
    clearcoat: 0.015,
    clearcoatRoughness: 0.72,
    sheen: 0.32,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffbd9a),
    envMapIntensity: 0.26,
  });
  applyWarmSkinSubsurface(earSkinMat, 0.2);

  const earInnerMat = new THREE.MeshStandardMaterial({
    color: PIXAR_PALETTE.earInner,
    roughness: 0.82,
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
    eyebrows,
    textures,
    disposeExtra: () => {
      scene.environment = null;
      studioEnvRT.dispose();
    },
  };
};
