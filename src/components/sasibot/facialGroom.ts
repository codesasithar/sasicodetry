import type * as THREE from "three";
import {
  HEAD_DIMS,
  type ThreeRuntime,
  clamp,
  lerp,
  projectFrontToHeadSurface,
  smoothstep,
} from "./landmarks";

export interface BuiltEyebrow {
  group: THREE.Group;
  restY: number;
  restZ: number;
  restRotZ: number;
  side: -1 | 1;
}

/**
 * Evaluates Sasithar's exact organic masculine Pixar eyebrow spine `(nx, ny)` and vertical
 * half-height `halfH` along normalized brow parameter `t` in `[0, 1]` (`0` = inner medial head,
 * `1` = outer lateral tail), calibrated pixel-for-pixel from `sasibot-3d-mascot.png`:
 *  - Starts cleanly just inside medial eye corner (`nx = 0.172, ny = 0.308`) with soft feathered head
 *  - Broad, warm, smoothly curved masculine arch (`ny = 0.332` around `t = 0.48`, zero sharp peak!)
 *  - Cleanly tapered groomed lateral tail curving gently around the temple (`nx = 0.745, ny = 0.284`)
 */
const evaluateBrowProfile = (side: -1 | 1, t: number) => {
  const nx = side * lerp(0.172, 0.745, t);
  // Warm, smooth, friendly Pixar horizontal arch (smooth broad curve, never a triangular peak!)
  const broadArch = Math.sin(Math.pow(clamp(t, 0, 1), 0.92) * Math.PI) * 0.024;
  const tailSlope = smoothstep(0.55, 1.0, t) * 0.028;
  const ny = HEAD_DIMS.browNyInner - 0.004 + broadArch - tailSlope;

  // Plush full masculine brow body across inner/mid 2/3, cleanly tapering into outer tail
  const headFeather = smoothstep(0.0, 0.12, t);
  const tailTaper = 1 - smoothstep(0.58, 1.0, t) * 0.66;
  const halfH = 0.066 * (0.78 + 0.22 * headFeather) * tailTaper;

  return { nx, ny, halfH };
};

/**
 * Builds a single curved 3D eyebrow strand-ribbon layer hugging the sculpted supraorbital brow ridge,
 * centered cleanly in local space around `(pivotX, pivotY, pivotZ)` so the brow group can lift,
 * arch, and tilt expressively without clipping into the forehead!
 */
const createEyebrowLayerGeometry = (
  THREE: ThreeRuntime,
  side: -1 | 1,
  pivot: readonly [number, number, number],
  baseOffset: number,
  crestLift: number,
  vMin: number,
  vMax: number,
  widthScale: number,
): THREE.BufferGeometry => {
  const uSegs = 22;
  const vSegs = 6;
  const vertexCount = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const colors = new Float32Array(vertexCount * 3);
  const tangents = new Float32Array(vertexCount * 3);
  const indices: number[] = [];

  let vIdx = 0;
  for (let iv = 0; iv <= vSegs; iv += 1) {
    const vf = iv / vSegs; // 0 = bottom brow edge, 1 = top brow edge
    const s = vf * 2 - 1; // -1..+1

    for (let iu = 0; iu <= uSegs; iu += 1) {
      const t = iu / uSegs; // 0 = inner medial head, 1 = outer lateral tail
      const { nx, ny, halfH } = evaluateBrowProfile(side, t);
      const localNy = ny + s * halfH * widthScale;

      // Smooth pillowed 3D volume: plush along the central spine, snugly hugging skin at edges!
      const crossArch = Math.max(0, 1 - s * s);
      const lengthArch = Math.sin(clamp(t, 0.02, 0.98) * Math.PI) ** 0.55;
      const radialLift = baseOffset + crestLift * crossArch * lengthArch;

      const [wx, wy, wz] = projectFrontToHeadSurface(nx, localNy, radialLift);
      const i3 = vIdx * 3;
      positions[i3] = wx - pivot[0];
      positions[i3 + 1] = wy - pivot[1];
      positions[i3 + 2] = wz - pivot[2];

      // Subtle natural ambient occlusion: darker velvety roots along bottom/center, crisp sheen on upper arch
      const ao = lerp(0.74, 0.98, 0.35 + 0.4 * vf + 0.25 * crossArch);
      colors[i3] = ao;
      colors[i3 + 1] = ao;
      colors[i3 + 2] = ao;

      // Hair growth tangent for Kajiya-Kay silky specular glint: fans upward at inner head, sweeps out along tail!
      const upwardBias = (1 - smoothstep(0.0, 0.38, t)) * 0.65;
      const tailDropBias = -smoothstep(0.65, 1.0, t) * 0.35;
      let tx = side * (0.92 - upwardBias * 0.38);
      let ty = upwardBias + tailDropBias - s * 0.16;
      let tz = -0.22 * t;
      const tLen = Math.max(0.001, Math.hypot(tx, ty, tz));
      tx /= tLen;
      ty /= tLen;
      tz /= tLen;
      tangents[i3] = tx;
      tangents[i3 + 1] = ty;
      tangents[i3 + 2] = tz;

      uvs[vIdx * 2] = t;
      uvs[vIdx * 2 + 1] = lerp(vMin, vMax, vf);
      vIdx += 1;
    }
  }

  for (let iv = 0; iv < vSegs; iv += 1) {
    for (let iu = 0; iu < uSegs; iu += 1) {
      const a = iv * (uSegs + 1) + iu;
      const b = (iv + 1) * (uSegs + 1) + iu;
      const c = (iv + 1) * (uSegs + 1) + (iu + 1);
      const d = iv * (uSegs + 1) + (iu + 1);
      // Keep front-facing winding consistent for both left (-1) and right (+1) eyebrows
      if (side > 0) {
        indices.push(a, d, b, b, d, c);
      } else {
        indices.push(a, b, d, b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("hairTangent", new THREE.BufferAttribute(tangents, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

/**
 * Attaches Sasithar's 2-layer 3D Feathery Groomed Pixar Eyebrows hugging the supraorbital ridges:
 *  - Inner root-volume layer (`v 0.02..0.48`) anchoring dense dark-espresso thickness onto the skin
 *  - Raised feathery hero-strand layer (`v 0.52..0.98`) giving razor-crisp individual hairs & 3/4 relief
 * Returns rig handles so `Sasibot3D.tsx` animates both brows smoothly in lockstep with facial expressions!
 */
export const attachPixarEyebrows = (
  THREE: ThreeRuntime,
  headCore: THREE.Group,
  browMaterial: THREE.Material,
): BuiltEyebrow[] => {
  const built: BuiltEyebrow[] = [];

  for (const side of [-1, 1] as const) {
    const mid = evaluateBrowProfile(side, 0.45);
    const pivot = projectFrontToHeadSurface(mid.nx, mid.ny, 0.004);

    const group = new THREE.Group();
    group.position.set(pivot[0], pivot[1], pivot[2]);

    // Layer 1: Dense hugged root-volume brow cushion (sits 1.6mm–5.0mm off brow ridge)
    const rootMesh = new THREE.Mesh(
      createEyebrowLayerGeometry(THREE, side, pivot, 0.0018, 0.0036, 0.02, 0.48, 0.96),
      browMaterial,
    );
    rootMesh.renderOrder = 3;
    group.add(rootMesh);

    // Layer 2: Crisp lifted feathery hero hair strands (sits 3.4mm–7.8mm off brow ridge, cleanly rooted in 3/4!)
    const heroMesh = new THREE.Mesh(
      createEyebrowLayerGeometry(THREE, side, pivot, 0.0034, 0.0044, 0.52, 0.98, 1.08),
      browMaterial,
    );
    heroMesh.renderOrder = 4;
    group.add(heroMesh);

    headCore.add(group);
    built.push({
      group,
      restY: pivot[1],
      restZ: pivot[2],
      restRotZ: 0,
      side,
    });
  }

  return built;
};
