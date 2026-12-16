import type * as THREE from "three";
import type { ThreeRuntime } from "./landmarks";

/**
 * Generates a balanced procedural Pixar Photo-Studio Environment Map via PMREMGenerator.
 * Tuned so warm golden-caramel skin holds rich 3D modeling contrast while wet eyes catch
 * crisp studio softbox highlights and dark wavy hair catches subtle silky warmth.
 */
export const createPixarStudioEnvironment = (
  THREE: ThreeRuntime,
  renderer: THREE.WebGLRenderer,
): THREE.WebGLRenderTarget => {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1f1915);

  const domeMat = new THREE.MeshBasicMaterial({
    color: 0x2c241e,
    side: THREE.BackSide,
  });
  const domeGeo = new THREE.SphereGeometry(18, 20, 14);
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const addSoftbox = (
    color: number,
    intensity: number,
    pos: [number, number, number],
    scale: [number, number, number],
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
    });
    const geo = new THREE.PlaneGeometry(1, 1);
    const panel = new THREE.Mesh(geo, mat);
    panel.position.set(...pos);
    panel.scale.set(...scale);
    panel.lookAt(0, 0, 0);
    envScene.add(panel);
  };

  // Warm key softbox upper-left-front (clean velvety Pixar lighting without harsh waxy glare!)
  addSoftbox(0xfff6eb, 2.0, [-6.5, 6.5, 9.5], [7.0, 5.8, 1]);
  // Gentle fill softbox right
  addSoftbox(0xffe9d4, 1.18, [9, 3, 7], [7.8, 6.2, 1]);
  // Soft overhead studio skylight
  addSoftbox(0xfff8f0, 1.0, [0, 11, 2], [8.5, 6.8, 1]);
  // Subtle warm champagne rim behind-right for silky hair & ear separation
  addSoftbox(0xffe2c2, 1.48, [7, 5, -9], [5.4, 6.5, 1]);
  // Gentle warm bounce floor
  addSoftbox(0xdca880, 0.86, [0, -9, 3], [11, 11, 1]);

  const envRT = pmrem.fromScene(envScene, 0.04);

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  pmrem.dispose();

  return envRT;
};

/**
 * Adds subtle Pixar-style warm peach-terracotta subsurface scattering (SSS) wrap-lighting
 * gated strictly to warm skin areas (leaving dark beard & brows velvety deep!) so cheeks,
 * nose tip, eyelids, and ears glow organically without looking waxy or flat.
 */
export const applyWarmSkinSubsurface = (material: THREE.MeshPhysicalMaterial, strength = 0.14): void => {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `
      float sssNdotV = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
      float sssSkinMask = smoothstep(0.06, 0.28, diffuseColor.r - diffuseColor.b * 0.72);
      float sssRim = pow(1.0 - sssNdotV, 2.4) * ${(strength * 0.44).toFixed(3)};
      vec3 sssTint = vec3(1.0, 0.46, 0.24);
      gl_FragColor.rgb += diffuseColor.rgb * sssTint * sssSkinMask * (${(strength * 0.18).toFixed(3)} + sssRim);
      #include <dithering_fragment>
      `,
    );
  };
  material.customProgramCacheKey = () => `pixar-warm-sss-v2-${strength.toFixed(2)}`;
};

/**
 * Adds dual-lobe Scheuermann / Kajiya-Kay anisotropic hair specular highlighting, warm
 * internal hair scatter, and soft backlit studio rim fuzz driven by per-vertex `hairTangent`
 * attributes along every hair card!
 */
export const applyPixarHairShading = (
  material: THREE.MeshStandardMaterial,
  specStrength = 1.0,
): void => {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `
        #include <common>
        attribute vec3 hairTangent;
        varying vec3 vHairTangent;
        varying float vHairShift;
        `,
      )
      .replace(
        "#include <beginnormal_vertex>",
        `
        #include <beginnormal_vertex>
        vHairTangent = normalize(normalMatrix * hairTangent);
        vHairShift = fract(sin(dot(position.xy * 19.3 + position.z * 7.1, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        `,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `
        #include <common>
        varying vec3 vHairTangent;
        varying float vHairShift;
        `,
      )
      .replace(
        "#include <dithering_fragment>",
        `
        vec3 hN = normalize(normal);
        vec3 hV = normalize(vViewPosition);
        vec3 hTBase = normalize(vHairTangent);
        // Studio key (upper-left-front) & warm champagne rim (upper-right-back) in view space
        vec3 hLKey = normalize(vec3(-0.34, 0.58, 0.74));
        vec3 hLTop = normalize(vec3(0.18, 0.86, 0.46));
        vec3 hLRim = normalize(vec3(0.54, 0.56, -0.62));

        float strandLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float shiftTex = (strandLum * 3.0 - 0.35) + vHairShift * 0.14;

        // Primary crisp narrow silky anisotropic ribbon highlight tracing the raised 3D wave crests
        vec3 hT1 = normalize(hTBase + hN * (0.14 + shiftTex * 0.16));
        vec3 hHalf1 = normalize(hLKey + hV);
        float tDotH1 = dot(hT1, hHalf1);
        float sinTH1 = sqrt(max(0.0, 1.0 - tDotH1 * tDotH1));
        float keyWrap = smoothstep(-0.14, 0.52, dot(hN, hLKey));
        float kkPrimary = pow(sinTH1, 88.0) * keyWrap;

        // Secondary subtle warm espresso-chestnut scatter along upper wave curves (rich depth, never grey!)
        vec3 hT2 = normalize(hTBase + hN * (-0.18 + shiftTex * 0.22));
        vec3 hHalf2 = normalize(hLTop + hV);
        float tDotH2 = dot(hT2, hHalf2);
        float sinTH2 = sqrt(max(0.0, 1.0 - tDotH2 * tDotH2));
        float kkSecondary = pow(sinTH2, 28.0) * smoothstep(-0.24, 0.42, dot(hN, hLTop));

        // Subtle warm studio rim light grazing outer hair waves & silhouette wisps
        float hNdotV = clamp(abs(dot(hN, hV)), 0.0, 1.0);
        float rimFuzz = pow(1.0 - hNdotV, 3.2) * (0.28 + 0.72 * max(0.0, dot(hN, hLRim) * 0.5 + 0.5));

        float hairAO = 1.0;
        #ifdef USE_COLOR
          hairAO = clamp((vColor.r + vColor.g + vColor.b) / 3.0, 0.0, 1.0);
        #endif
        // Strong crevice gating: shadowed wave troughs stay rich velvety jet-black!
        float aoMask = pow(smoothstep(0.14, 0.96, hairAO), 1.65);

        vec3 kkColor =
          vec3(0.94, 0.90, 0.86) * kkPrimary * ${(0.22 * specStrength).toFixed(3)} +
          vec3(0.38, 0.24, 0.16) * kkSecondary * ${(0.15 * specStrength).toFixed(3)} +
          vec3(0.48, 0.35, 0.26) * rimFuzz * ${(0.17 * specStrength).toFixed(3)};

        gl_FragColor.rgb += kkColor * aoMask;
        #include <dithering_fragment>
        `,
      );
  };
  material.customProgramCacheKey = () => `pixar-kajiya-kay-hair-${specStrength.toFixed(2)}`;
};
