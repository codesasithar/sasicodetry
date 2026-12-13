import type * as THREE from "three";
import {
  type ThreeRuntime,
  clamp,
  createRng,
  evaluateHairlineEl,
  evaluateHeadSurface,
  lerp,
  smoothstep,
} from "./landmarks";

export interface HairWaveSample {
  /** Sculpted 3D wave height in [-1, +1] (rounded crests, crisp deep crevices). */
  height: number;
  /** Local streamline flow tangent `(dAz, dV)` in hair UV space (unit-normalized). */
  flowAz: number;
  flowV: number;
  /** Unified smooth edge weld factor in [0, 1] (0 at hairline rim, 1 inside hair volume). */
  weld: number;
}

/**
 * Shared deterministic 3D Pixar Hair Wave & Streamline Flow Field used by BOTH:
 *  - The `192 x 120` continuously sculpted 3D hair cloud mesh (real 3D crests & V-troughs!)
 *  - The `1536 x 768` streamline-traced hair strand albedo, crevice AO & Sobel normal maps!
 * Guaranteeing 100% 1:1 geometric & visual lock between 3D sculpted waves and individual hair fibers.
 */
export const evaluateHairWaveField = (az: number, v: number): HairWaveSample => {
  const absAz = Math.abs(az);
  const sinAz = Math.sin(az);
  const cosAz = Math.cos(az);

  // Smooth planar projection over the top crown dome (pole-free, distortion-free!)
  const rad = Math.sin(clamp(v, 0, 1) * Math.PI * 0.52);
  const px = sinAz * rad; // -1 left .. +1 right
  const pz = cosAz * rad; // +1 front .. -1 back

  // Unified edge weld: carry bold rolling S-waves right up to the front hairline (0.91..1.0)!
  const weld = 1 - smoothstep(0.91, 1.0, v);
  const templeSmooth = 1 - 0.7 * smoothstep(1.14, 1.48, absAz) * smoothstep(0.45, 0.96, v);
  const backSmooth = 1 - 0.34 * smoothstep(1.65, 2.5, absAz) * smoothstep(0.42, 0.96, v);
  const waveMask = weld * templeSmooth * backSmooth;

  // --- MULTI-OCTAVE SWEEPING PIXAR S-WAVE TOPOGRAPHY ---
  // Matches `sasibot-3d-mascot.png` & `profile-hero-cutout.webp`: lush cascading horizontal-diagonal
  // S-waves rolling gracefully left-to-right across the forehead & crown (ZERO vertical ribs!).
  const sBend1 = Math.sin(px * 4.2 + v * 4.8 + 0.6) * 1.45;
  const sBend2 = Math.cos(px * 6.5 - v * 5.2 - 0.3) * 0.65;

  // Primary cascading sweeping S-wave ridges (stacked organically from forehead up over crown!)
  const pPhase = v * 15.2 - px * 2.6 + sBend1 + sBend2 * 0.55;
  const macroWave = Math.sin(pPhase);

  // Secondary interlocking organic diagonal S-waves creating natural tousled curl pockets
  const mPhase = v * 21.5 + px * 3.8 + Math.sin(px * 5.8 - pz * 4.6) * 1.55;
  const midWave = Math.sin(mPhase);

  // Tertiary fine sub-wave ripples flowing along the sweeping curl ridges
  const fPhase = v * 32.0 - px * 5.4 + midWave * 1.1;
  const fineWave = Math.cos(fPhase);

  const raw = 0.6 * macroWave + 0.26 * midWave + 0.14 * fineWave;
  // Asymmetric Pixar sculpt curve: plump rounded rolling wave crests, deep velvety crevices!
  const normalized = clamp(raw * 0.5 + 0.5, 0, 1);
  const sculpted = (Math.pow(normalized, 0.66) * 2 - 1) * waveMask;

  // --- STREAMLINE FLOW DIRECTION `(flowAz, flowV)` MATCHING REAL HAIR GROWTH ---
  // Crown/front: sweeps left-to-right & slightly back-up in undulating S-curves!
  // Sides/temples: sweeps cleanly downward & slightly backward toward ears/sideburns!
  // Back: sweeps smoothly downward & outward toward nape!
  const isSide = smoothstep(1.02, 1.42, absAz) * smoothstep(0.38, 0.82, v);
  const isBack = smoothstep(1.58, 2.25, absAz) * smoothstep(0.32, 0.78, v);

  // Crown sweeping S-flow (tangential to the macro S-wave crests!)
  const crownFlowAz = 0.92 + 0.14 * Math.cos(pPhase * 0.5);
  const crownFlowV = -0.34 + 0.28 * Math.cos(px * 5.2 + pz * 4.4);

  // Side temple downward-and-back groomed flow
  const sideFlowAz = Math.sign(az || 1) * 0.32;
  const sideFlowV = 0.94;

  // Back nape downward groomed flow
  const backFlowAz = Math.sign(az || 1) * 0.14;
  const backFlowV = 0.98;

  let flowAz = lerp(crownFlowAz, sideFlowAz, isSide);
  let flowV = lerp(crownFlowV, sideFlowV, isSide);
  flowAz = lerp(flowAz, backFlowAz, isBack);
  flowV = lerp(flowV, backFlowV, isBack);

  const fLen = Math.max(0.001, Math.hypot(flowAz, flowV));
  return {
    height: sculpted,
    flowAz: flowAz / fLen,
    flowV: flowV / fLen,
    weld,
  };
};

/**
 * Evaluates Sasithar's exact cozy, rounded-cloud Pixar hair outer envelope with UNIFIED `autoWeld`
 * directly from `(az, el)` so every element (sculpted hair cloud + wisps) shares one seamless
 * continuous surface with ZERO floating temple slivers or white background gaps!
 */
const evaluateHairCloudPoint = (
  az: number,
  el: number,
  extraLift = 0,
): [number, number, number] => {
  const [hx, hy, hz] = evaluateHeadSurface(az, el);
  const absAz = Math.abs(az);
  const sinAz = Math.sin(az);
  const cosAz = Math.cos(az);
  const sinEl = Math.sin(el);

  // Cozy, plush, rounded Pixar cloud matched directly to `sasibot-3d-mascot.png` & portrait:
  // full softly rounded upper-left & upper-right shoulders, flush with outer ear tips!
  const domeCx = -0.022;
  const domeCy = 0.27;
  const domeCz = -0.02;
  const domeRx = 0.52;
  const domeRy = 0.386;
  const domeRz = 0.494;

  const superCos = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(sinEl), 2.24)), 1 / 2.24);
  const dx = domeCx + sinAz * superCos * domeRx;
  const dy = domeCy + sinEl * domeRy;
  const dz = domeCz + cosAz * superCos * domeRz;

  const hairline = evaluateHairlineEl(az);
  // UNIFIED auto-weld strictly from elevation above hairline -> impossible for temples to separate!
  const autoWeld = smoothstep(hairline, hairline + 0.26, el);
  const sideburnTight = 1 - 0.86 * smoothstep(1.24, 1.54, absAz) * (1 - smoothstep(0.2, 0.56, el));
  const napeTight = 1 - 0.68 * smoothstep(1.74, 2.56, absAz) * (1 - smoothstep(0.18, 0.68, el));
  const cloudWeight = autoWeld * sideburnTight * napeTight;

  const bx = lerp(hx, dx, cloudWeight);
  const by = lerp(hy, dy, cloudWeight);
  const bz = lerp(hz, dz, cloudWeight);

  const len = Math.max(0.001, Math.hypot(bx, by, bz));
  // Welds smoothly -0.007 inside scalp right along the hairline perimeter!
  const baseLift = lerp(-0.007, 0.004, autoWeld) + extraLift;
  return [bx + (bx / len) * baseLift, by + (by / len) * baseLift, bz + (bz / len) * baseLift];
};

/**
 * Builds Layer 1: Ultra-high-resolution (`192 x 120`) Continuously Sculpted Pixar Ocean-Wave Hair Cloud!
 *  - ZERO intersecting clay-tube seams (every rolling S-wave flows seamlessly into the next!)
 *  - Genuine 3D wave crests (+22mm) & deep shadowed crevices (-14mm) with rich baked crevice AO!
 *  - Organic scalloped front-hairline fringe waves lifting naturally off Sasithar's wide open forehead
 *  - Exact per-vertex 3D `hairTangent` matching the streamline texture for crisp Kajiya-Kay sheen!
 */
const createOceanWaveHairCloudGeometry = (THREE: ThreeRuntime): THREE.BufferGeometry => {
  const cols = 192;
  const rows = 120;
  const vertexCount = (cols + 1) * (rows + 1);

  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const tangents = new Float32Array(vertexCount * 3);
  const indices: number[] = [];

  let vIdx = 0;
  for (let iy = 0; iy <= rows; iy += 1) {
    const v = iy / rows; // 0 = crown apex, 1 = welded hairline edge
    for (let ix = 0; ix <= cols; ix += 1) {
      const u = ix / cols;
      const az = (u - 0.5) * 2 * Math.PI;
      const absAz = Math.abs(az);

      // Relaxed, organic wavy front hairline matching `sasibot-3d-mascot.png` (soft left wave dip,
      // gentle sweeping lift toward open right forehead — never a straight ruler-cut lineup!)
      const frontScallop =
        (0.032 * Math.sin(az * 4.6 + 0.9) -
          0.034 * Math.exp(-(((az + 0.34) / 0.32) ** 2)) +
          0.022 * Math.exp(-(((az - 0.42) / 0.38) ** 2))) *
        (1 - smoothstep(0.88, 1.24, absAz));
      const edgeEl = evaluateHairlineEl(az) + frontScallop;
      const el = (Math.PI / 2) * (1 - v) + edgeEl * v;

      const wave = evaluateHairWaveField(az, v);

      // Bold 3D sculpted Pixar wave relief rolling ALL the way to the front hairline (ZERO flat front patch!)
      const frontWaveBoost = 1 + 0.36 * (1 - smoothstep(0.65, 1.22, absAz)) * smoothstep(0.18, 0.9, v);
      const waveDisp = wave.height * 0.028 * frontWaveBoost;

      // Subtle plush upper-left & upper-right rounded cloud shoulders matching `sasibot-3d-mascot.png`
      const leftShoulder =
        Math.exp(-(((az + 0.78) / 0.52) ** 2)) * Math.sin(v * Math.PI) * 0.014;
      const rightShoulder =
        Math.exp(-(((az - 0.76) / 0.48) ** 2)) * Math.sin(v * Math.PI) * 0.01;
      const silhouetteBillow =
        (leftShoulder + rightShoulder + 0.007 * Math.cos(az * 6.0 + v * 5.0)) * wave.weld;

      const [x, y, z] = evaluateHairCloudPoint(az, el, waveDisp + silhouetteBillow);

      const i3 = vIdx * 3;
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      // Deep dramatic velvety Pixar crevice AO: troughs drop to jet-black (0.14), raised crests pop (0.96)!
      const crestT = clamp(wave.height * 0.5 + 0.5, 0, 1);
      const rootShade = lerp(1.0, 0.52, smoothstep(0.84, 1.0, v));
      const ao = clamp(lerp(0.14, 0.96, Math.pow(crestT, 1.25)) * rootShade, 0.12, 0.98);
      colors[i3] = ao;
      colors[i3 + 1] = ao;
      colors[i3 + 2] = ao;

      // Exact 3D streamline hair tangent via finite difference along `(flowAz, flowV)`!
      const eps = 0.015;
      const az2 = az + wave.flowAz * eps * 1.4;
      const v2 = clamp(v + wave.flowV * eps * 0.8, 0.002, 0.998);
      const el2 = (Math.PI / 2) * (1 - v2) + evaluateHairlineEl(az2) * v2;
      const [x2, y2, z2] = evaluateHairCloudPoint(az2, el2, waveDisp);
      const tx = x2 - x;
      const ty = y2 - y;
      const tz = z2 - z;
      const tLen = Math.max(0.0001, Math.hypot(tx, ty, tz));
      tangents[i3] = tx / tLen;
      tangents[i3 + 1] = ty / tLen;
      tangents[i3 + 2] = tz / tLen;

      uvs[vIdx * 2] = u;
      uvs[vIdx * 2 + 1] = 1 - v;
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

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("hairTangent", new THREE.BufferAttribute(tangents, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Gently smooth computed sculpted wave normals by 18% toward the proxy dome so crests read
  // ultra-plush and organic while keeping 82% crisp 3D wave ridge/valley relief!
  const nAttr = geo.attributes.normal;
  for (let i = 0; i < nAttr.count; i += 1) {
    const vx = positions[i * 3] + 0.018;
    const vy = positions[i * 3 + 1] - 0.24;
    const vz = positions[i * 3 + 2] + 0.02;
    const dLen = Math.max(0.001, Math.hypot(vx, vy, vz));
    const nx = lerp(nAttr.getX(i), vx / dLen, 0.18);
    const ny = lerp(nAttr.getY(i), vy / dLen, 0.18);
    const nz = lerp(nAttr.getZ(i), vz / dLen, 0.18);
    const nLen = Math.max(0.001, Math.hypot(nx, ny, nz));
    nAttr.setXYZ(i, nx / nLen, ny / nLen, nz / nLen);
  }
  nAttr.needsUpdate = true;

  return geo;
};

interface FeatheryWispSpec {
  pts: Array<readonly [number, number, number]>;
  width: number;
  arch: number;
  atlasCol: 0 | 1 | 2 | 3;
  useHeadSurface?: boolean;
  waveAmp?: number;
  wavePhase?: number;
  tipFlick?: number;
  ao?: number;
  flipU?: boolean;
}

/**
 * Appends a crisp, smooth 8-bit alpha-blended feathery hair strand card into the Pass 2
 * merged wisp/fringe/sideburn BufferGeometry (`transparent: true, depthWrite: false`).
 */
const appendFeatheryWispCard = (
  THREE: ThreeRuntime,
  spec: FeatheryWispSpec,
  posArr: number[],
  normArr: number[],
  colArr: number[],
  uvArr: number[],
  tanArr: number[],
  idxArr: number[],
): void => {
  const lenSegs = 12;
  const widthSegs = 4;
  const controlVecs = spec.pts.map(([az, el, lift]) => {
    if (spec.useHeadSurface) {
      const [hx, hy, hz] = evaluateHeadSurface(az, el);
      const len = Math.max(0.001, Math.hypot(hx, hy, hz));
      return new THREE.Vector3(hx + (hx / len) * lift, hy + (hy / len) * lift, hz + (hz / len) * lift);
    }
    const [x, y, z] = evaluateHairCloudPoint(az, el, lift);
    return new THREE.Vector3(x, y, z);
  });
  const curve = new THREE.CatmullRomCurve3(controlVecs);

  const baseVertexIndex = posArr.length / 3;
  const uStart = spec.atlasCol * 0.25 + 0.005;
  const uEnd = (spec.atlasCol + 1) * 0.25 - 0.005;
  const domeCenter = new THREE.Vector3(-0.018, 0.24, -0.02);

  const pt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const radialOut = new THREE.Vector3();
  const sideAxis = new THREE.Vector3();
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();

  const waveAmp = spec.waveAmp ?? 0.012;
  const wavePhase = spec.wavePhase ?? 0;
  const tipFlick = spec.tipFlick ?? 0.014;
  const ao = spec.ao ?? 0.9;

  for (let i = 0; i <= lenSegs; i += 1) {
    const t = i / lenSegs;
    curve.getPointAt(t, pt);
    curve.getTangentAt(t, tangent).normalize();

    radialOut.subVectors(pt, domeCenter);
    radialOut.addScaledVector(tangent, -radialOut.dot(tangent));
    if (radialOut.lengthSq() < 1e-4) radialOut.set(0, 1, 0);
    else radialOut.normalize();
    sideAxis.crossVectors(tangent, radialOut).normalize();

    const sway = Math.sin(t * Math.PI * 1.9 + wavePhase) * waveAmp * Math.sin(t * Math.PI);
    pt.addScaledVector(sideAxis, sway).addScaledVector(radialOut, tipFlick * t * t);

    const halfW = spec.width * 0.5 * (0.7 + 0.36 * Math.sin(t * Math.PI));
    const archH = spec.arch * Math.sin(t * Math.PI);

    for (let j = 0; j <= widthSegs; j += 1) {
      const wf = j / widthSegs;
      const s = wf * 2 - 1;
      vPos
        .copy(pt)
        .addScaledVector(sideAxis, s * halfW)
        .addScaledVector(radialOut, (1 - s * s) * archH);
      posArr.push(vPos.x, vPos.y, vPos.z);

      vNorm.subVectors(vPos, domeCenter).normalize();
      normArr.push(vNorm.x, vNorm.y, vNorm.z);

      const vAO = lerp(ao * 0.68, ao, smoothstep(0.0, 0.5, t));
      colArr.push(vAO, vAO, vAO);
      tanArr.push(tangent.x, tangent.y, tangent.z);

      const uCoord = spec.flipU ? lerp(uEnd, uStart, wf) : lerp(uStart, uEnd, wf);
      uvArr.push(uCoord, t);
    }
  }

  for (let i = 0; i < lenSegs; i += 1) {
    for (let j = 0; j < widthSegs; j += 1) {
      const a = baseVertexIndex + i * (widthSegs + 1) + j;
      const b = baseVertexIndex + (i + 1) * (widthSegs + 1) + j;
      const c = baseVertexIndex + (i + 1) * (widthSegs + 1) + (j + 1);
      const d = baseVertexIndex + i * (widthSegs + 1) + (j + 1);
      idxArr.push(a, b, d, b, c, d);
    }
  }
};

/**
 * Attaches Sasithar's Studio-Grade 2-Pass Pixar Hair Groom (ONLY 2 draw calls total!):
 *  - Pass 1 (`hairCloudMat`, opaque `depthWrite: true`): Ultra-high-res (`192 x 120`) continuously
 *    sculpted ocean-wave Pixar hair cloud with synchronized `1536 x 768` streamline-traced hair
 *    strand albedo, wave-trough crevice AO, crisp strand normal map, and exact per-vertex
 *    `hairTangent` Kajiya-Kay dual-lobe anisotropic specular highlights! ZERO clay-tube seams,
 *    ZERO temple gaps, ZERO sawtooth artifacts!
 *  - Pass 2 (`hairWispMat`, smooth 8-bit `transparent: true, depthWrite: false`): 88 crisp feathery
 *    hair-strand cards framing the outer silhouette, soft forehead hairline & loose left forelock,
 *    and flush tapered temples/sideburns!
 */
export const attachPixarHair = (
  THREE: ThreeRuntime,
  headCore: THREE.Group,
  hairCloudMat: THREE.Material,
  hairWispMat: THREE.Material,
): void => {
  // Pass 1: Continuous Ocean-Wave Sculpted Pixar Hair Cloud
  headCore.add(new THREE.Mesh(createOceanWaveHairCloudGeometry(THREE), hairCloudMat));

  // Pass 2: 88 Crisp Feathery 8-Bit Alpha Strand Cards (Silhouette Wisps + Forehead Fringe + Sideburns)
  const rand = createRng(62411);
  const jitter = (n: number) => (rand() - 0.5) * 2 * n;

  const wPos: number[] = [];
  const wNorm: number[] = [];
  const wCol: number[] = [];
  const wUv: number[] = [];
  const wTan: number[] = [];
  const wIdx: number[] = [];

  const wisps: FeatheryWispSpec[] = [];

  const makeCurve = (
    az0: number,
    el0: number,
    dAz: number,
    dEl: number,
    l0: number,
    l1: number,
    l2: number,
    bow = 0.032,
  ): Array<readonly [number, number, number]> => [
    [az0, el0, l0],
    [az0 + dAz * 0.48, el0 + dEl * 0.5 + bow, l1],
    [az0 + dAz, el0 + dEl, l2],
  ];

  // --- A. 40 OUTER SILHOUETTE FEATHERY CURL & FLYAWAY CARDS (Soft real-hair silhouette!) ---
  const silhouetteCards: Array<[number, number, number, number, number, 0 | 1 | 2]> = [
    // Left fluffy temple-to-shoulder airy curls (full soft rounded left edge like reference!)
    [-1.34, 0.44, 0.22, 0.28, 0.016, 1],
    [-1.34, 0.56, 0.26, 0.3, 0.022, 2],
    [-1.3, 0.68, 0.3, 0.3, 0.026, 1],
    [-1.24, 0.8, 0.34, 0.28, 0.028, 2],
    [-1.14, 0.92, 0.38, 0.24, 0.03, 1],
    [-1.02, 1.02, 0.42, 0.2, 0.032, 2],
    [-0.88, 1.12, 0.44, 0.16, 0.034, 1],
    [-0.72, 1.18, 0.46, 0.14, 0.034, 2],
    // Soft wavy top-crown crest wisps (airy organic silhouette breakup across the dome!)
    [-0.56, 1.24, 0.48, 0.1, 0.034, 1],
    [-0.4, 1.28, 0.48, 0.06, 0.035, 2],
    [-0.22, 1.31, 0.5, 0.04, 0.035, 1],
    [-0.04, 1.32, 0.5, 0.0, 0.035, 2],
    [0.14, 1.3, 0.48, -0.04, 0.035, 1],
    [0.32, 1.26, 0.46, -0.08, 0.035, 2],
    [0.5, 1.2, 0.42, -0.14, 0.034, 1],
    // Iconic playful outward-flicking upper-right curls & airy wisps (`sasibot-3d-mascot.png`!)
    [0.66, 1.12, 0.36, -0.16, 0.026, 2],
    [0.8, 1.02, 0.32, -0.2, 0.028, 1],
    [0.92, 0.92, 0.28, -0.22, 0.028, 2],
    [1.04, 0.8, 0.24, -0.22, 0.024, 1],
    [1.14, 0.68, 0.2, -0.22, 0.02, 2],
    [1.22, 0.56, 0.16, -0.2, 0.016, 2],
    [1.28, 0.44, 0.14, -0.18, 0.014, 2],
    // Mid-crown layered silky wave-crest feathery toppers (adds extra 3D depth over sculpted waves!)
    [-0.92, 0.86, 0.48, 0.22, 0.026, 1],
    [-0.64, 0.92, 0.52, 0.2, 0.028, 1],
    [-0.32, 0.98, 0.54, 0.18, 0.028, 1],
    [0.02, 1.04, 0.52, 0.14, 0.028, 1],
    [0.36, 1.04, 0.48, 0.04, 0.026, 1],
    [-0.78, 1.06, 0.54, 0.16, 0.028, 1],
    [-0.3, 1.16, 0.54, 0.1, 0.028, 1],
    [0.2, 1.16, 0.5, -0.02, 0.028, 1],
    // 3/4 Back-crown & occipital soft silhouette breakup wisps!
    [-1.52, 0.72, -0.4, 0.24, 0.022, 2],
    [-1.78, 0.92, -0.46, 0.2, 0.024, 2],
    [-2.08, 1.06, -0.48, 0.14, 0.024, 2],
    [-2.42, 1.16, -0.48, 0.08, 0.022, 2],
    [-1.62, 0.46, -0.38, 0.18, 0.018, 2],
    [1.52, 0.72, 0.4, 0.24, 0.022, 2],
    [1.78, 0.92, 0.46, 0.2, 0.024, 2],
    [2.08, 1.06, 0.48, 0.14, 0.024, 2],
    [2.42, 1.16, 0.48, 0.08, 0.022, 2],
    [1.62, 0.46, 0.38, 0.18, 0.018, 2],
  ];

  for (let k = 0; k < silhouetteCards.length; k += 1) {
    const [az0, el0, dAz, dEl, lift, col] = silhouetteCards[k];
    wisps.push({
      pts: makeCurve(
        az0,
        el0,
        dAz,
        dEl,
        lift * 0.2,
        lift * 0.82,
        lift * 0.96,
        0.032 * (k % 2 === 0 ? 1 : -1),
      ),
      width: (col === 2 ? 0.066 : 0.084) + jitter(0.008),
      arch: 0.011,
      atlasCol: col,
      waveAmp: 0.012,
      wavePhase: k * 1.18,
      tipFlick: col === 2 ? 0.012 : 0.008,
      ao: col === 2 ? 0.84 : 0.8,
      flipU: k % 2 === 1,
    });
  }

  // --- B. 24 SOFT FOREHEAD HAIRLINE FRINGE & SIGNATURE CURVED FORELOCK WISPS ---
  // Smoothly feathers the entire open forehead hairline & adds Sasithar's signature curved upper-left S-wisp!
  const hairlineAz = [
    -1.08, -0.94, -0.8, -0.66, -0.52, -0.38, -0.24, -0.1, 0.04, 0.18, 0.32, 0.48, 0.64, 0.8, 0.94,
    1.08,
  ];
  for (let k = 0; k < hairlineAz.length; k += 1) {
    const az0 = hairlineAz[k];
    const el0 = evaluateHairlineEl(az0) - 0.022;
    const isLeftWave = az0 > -0.85 && az0 < 0.08;
    wisps.push({
      pts: makeCurve(
        az0,
        el0,
        isLeftWave ? 0.34 : 0.26,
        isLeftWave ? 0.05 : 0.15,
        0.004,
        0.012,
        0.014,
        isLeftWave ? -0.026 : 0.016,
      ),
      width: 0.07,
      arch: 0.008,
      atlasCol: isLeftWave ? 1 : 3,
      useHeadSurface: true,
      waveAmp: 0.008,
      wavePhase: k * 0.85,
      tipFlick: 0.006,
      ao: 0.76,
      flipU: k % 2 === 0,
    });
  }
  // 10 Hero feathery cascading front-hairline S-wave fringe cards sweeping cleanly across front & center!
  const frontFringeHero: Array<[number, number, number, number, number, 0 | 1 | 2]> = [
    [-0.92, 0.78, 0.42, 0.04, 0.018, 1],
    [-0.74, 0.82, 0.44, -0.06, 0.02, 0],
    [-0.56, 0.8, 0.44, -0.02, 0.02, 0],
    [-0.36, 0.82, 0.46, 0.08, 0.022, 0],
    [-0.18, 0.84, 0.46, 0.12, 0.022, 0],
    [0.02, 0.88, 0.46, 0.12, 0.022, 1],
    [0.24, 0.9, 0.44, 0.08, 0.02, 1],
    [0.48, 0.92, 0.4, 0.02, 0.018, 1],
    [-0.64, 0.84, 0.46, -0.09, 0.022, 2], // delicate single-strand forelock wisp!
    [-0.26, 0.86, 0.44, 0.04, 0.022, 2], // center-left wispy overhang!
  ];
  for (let k = 0; k < frontFringeHero.length; k += 1) {
    const [az0, el0, dAz, dEl, lift, col] = frontFringeHero[k];
    wisps.push({
      pts: makeCurve(az0, el0, dAz, dEl, 0.006, lift, lift * 0.88, -0.022),
      width: col === 2 ? 0.062 : 0.086,
      arch: 0.012,
      atlasCol: col,
      waveAmp: 0.012,
      wavePhase: k * 1.1,
      tipFlick: 0.008,
      ao: 0.8,
      flipU: k % 2 === 1,
    });
  }

  // --- C. 24 FLUSH TAPERED TEMPLE & SIDEBURN STRAND CARDS (Hugs bare skull cleanly — ZERO floating slits!) ---
  for (const side of [-1, 1] as const) {
    const templeFades: Array<[number, number, number, number]> = [
      // Tapered vertical sideburns feathering smoothly down in front of the ear into the beard!
      [side * 1.32, 0.36, side * 0.05, -0.44],
      [side * 1.38, 0.34, side * 0.06, -0.44],
      [side * 1.44, 0.32, side * 0.06, -0.42],
      [side * 1.5, 0.28, side * 0.06, -0.38],
      // Soft mid-temple downward-sweeping hairs blending cheek skin into side hair
      [side * 1.14, 0.68, side * 0.14, -0.3],
      [side * 1.22, 0.6, side * 0.14, -0.32],
      [side * 1.3, 0.54, side * 0.14, -0.32],
      [side * 1.04, 0.78, side * 0.18, -0.22],
      // Clean behind-ear & back nape tapered strands
      [side * 1.68, 0.24, side * 0.16, -0.34],
      [side * 1.94, 0.14, side * 0.18, -0.34],
      [side * 2.26, 0.06, side * 0.2, -0.34],
      [side * 2.64, 0.0, side * 0.2, -0.34],
    ];
    for (let k = 0; k < templeFades.length; k += 1) {
      const [az0, el0, dAz, dEl] = templeFades[k];
      wisps.push({
        pts: makeCurve(az0, el0, dAz, dEl, 0.002, 0.005, 0.002, 0.006),
        width: 0.058,
        arch: 0.005,
        atlasCol: 3,
        useHeadSurface: true,
        waveAmp: 0.004,
        wavePhase: k * 0.75,
        tipFlick: 0.002,
        ao: 0.78,
        flipU: side < 0,
      });
    }
  }

  for (const w of wisps) {
    appendFeatheryWispCard(THREE, w, wPos, wNorm, wCol, wUv, wTan, wIdx);
  }

  const wispGeo = new THREE.BufferGeometry();
  wispGeo.setAttribute("position", new THREE.Float32BufferAttribute(wPos, 3));
  wispGeo.setAttribute("normal", new THREE.Float32BufferAttribute(wNorm, 3));
  wispGeo.setAttribute("color", new THREE.Float32BufferAttribute(wCol, 3));
  wispGeo.setAttribute("uv", new THREE.Float32BufferAttribute(wUv, 2));
  wispGeo.setAttribute("hairTangent", new THREE.Float32BufferAttribute(wTan, 3));
  wispGeo.setIndex(wIdx);

  const wispMesh = new THREE.Mesh(wispGeo, hairWispMat);
  wispMesh.renderOrder = 2;
  headCore.add(wispMesh);
};
