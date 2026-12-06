import { useLayoutEffect, useRef, useState } from "react";

export interface SketchStroke {
  id: string;
  d: string;
  start: number;
  end: number;
  strokeWidth?: number;
  tone?: "ink" | "soft" | "accent" | "accent2" | "hatch";
  dashed?: string;
  trackPencil?: boolean;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Illustrated wooden #2 pencil whose graphite tip sits exactly at (0, 0).
 * Translating this group to any (x, y) places the pencil nib right on the drawing point.
 */
const DrawnPencil = ({
  x,
  y,
  angle,
  scale = 1,
  lifted = false,
  visible = true,
}: {
  x: number;
  y: number;
  angle: number;
  scale?: number;
  lifted?: boolean;
  visible?: boolean;
}) => {
  if (!visible) return null;
  const liftOffsetX = lifted ? 10 : 0;
  const liftOffsetY = lifted ? -14 : 0;
  const liftRot = lifted ? 10 : 0;

  return (
    <g
      className="sketch-pencil-actor"
      transform={`translate(${(x + liftOffsetX).toFixed(1)}, ${(y + liftOffsetY).toFixed(1)}) rotate(${(angle + liftRot).toFixed(1)}) scale(${scale})`}
    >
      {/* Soft paper shadow cast beneath the nib */}
      <ellipse
        cx={lifted ? 16 : 9}
        cy={lifted ? 15 : 6}
        rx={lifted ? 14 : 11}
        ry={lifted ? 3.5 : 2.6}
        fill="var(--sketch-shadow)"
        opacity={lifted ? 0.2 : 0.34}
      />

      {/* Pencil shaft angled comfortably like a right hand holding it (~ -48deg) */}
      <g transform="rotate(-48)">
        {/* Sharpened graphite tip right at (0, 0) */}
        <path
          d="M 0 0 L 9 -3.2 L 9 3.2 Z"
          fill="var(--sketch-pencil-tip)"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Cedar wood cone */}
        <path
          d="M 8.5 -3 L 24 -7.6 L 24 7.6 L 8.5 3 Z"
          fill="var(--sketch-pencil-wood)"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Subtle wood grain lines */}
        <path
          d="M 12 -1.2 L 22 -3.4 M 12 1.6 L 22 3.8"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="0.7"
          opacity="0.35"
        />
        {/* Hexagonal painted barrel (3 facets for crisp hand-colored charm) */}
        <path
          d="M 24 -7.6 L 86 -7.6 L 86 -2.6 L 24 -2.6 Z"
          fill="var(--sketch-pencil-barrel-light)"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M 24 -2.6 L 86 -2.6 L 86 2.8 L 24 2.8 Z"
          fill="var(--sketch-pencil-barrel)"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M 24 2.8 L 86 2.8 L 86 7.6 L 24 7.6 Z"
          fill="var(--sketch-pencil-barrel-dark)"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Tiny "2B" stamp mark on the barrel */}
        <path
          d="M 65 -0.4 L 74 -0.4"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.45"
        />
        {/* Metal ferrule collar */}
        <rect
          x="86"
          y="-7.6"
          width="11"
          height="15.2"
          rx="1.2"
          fill="var(--sketch-pencil-ferrule)"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.35"
        />
        <path
          d="M 89.5 -7.4 L 89.5 7.4 M 93.2 -7.4 L 93.2 7.4"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="0.95"
          opacity="0.5"
        />
        {/* Soft pink rubber eraser */}
        <path
          d="M 97 -7.4 L 106 -7.4 C 110.5 -7.4 112 -4.2 112 0 C 112 4.2 110.5 7.4 106 7.4 L 97 7.4 Z"
          fill="var(--sketch-pencil-eraser)"
          stroke="var(--sketch-pencil-outline)"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
};

interface MeasuredStroke {
  length: number;
  startPt: { x: number; y: number };
  endPt: { x: number; y: number };
}

function useLiveSketchTracker(
  strokes: SketchStroke[],
  progress: number,
  reducedMotion: boolean
) {
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const [measured, setMeasured] = useState<MeasuredStroke[]>([]);

  useLayoutEffect(() => {
    const next: MeasuredStroke[] = strokes.map((_, index) => {
      const el = pathRefs.current[index];
      if (!el) {
        return { length: 1, startPt: { x: 0, y: 0 }, endPt: { x: 0, y: 0 } };
      }
      const length = Math.max(1, el.getTotalLength());
      const startPt = el.getPointAtLength(0);
      const endPt = el.getPointAtLength(length);
      return {
        length,
        startPt: { x: startPt.x, y: startPt.y },
        endPt: { x: endPt.x, y: endPt.y },
      };
    });
    setMeasured(next);
  }, [strokes]);

  const effectiveProgress = reducedMotion ? 1 : progress;

  // Compute live pencil coordinates by following the active tracked stroke
  // and smoothly lifting + gliding between strokes.
  const trackedIndices = strokes
    .map((s, idx) => (s.trackPencil !== false ? idx : -1))
    .filter((idx) => idx >= 0);

  let pencil = { x: 0, y: 0, angle: 0, lifted: false, visible: false };

  if (measured.length === strokes.length && trackedIndices.length > 0 && !reducedMotion) {
    let activeIdx = -1;
    for (const idx of trackedIndices) {
      const s = strokes[idx];
      if (effectiveProgress >= s.start && effectiveProgress <= s.end) {
        activeIdx = idx;
      }
    }

    if (activeIdx !== -1) {
      const s = strokes[activeIdx];
      const el = pathRefs.current[activeIdx];
      const m = measured[activeIdx];
      const localT = clamp01((effectiveProgress - s.start) / Math.max(0.0001, s.end - s.start));
      if (el) {
        const pt = el.getPointAtLength(m.length * localT);
        const wobble = Math.sin(effectiveProgress * 125) * 3.8;
        pencil = {
          x: pt.x,
          y: pt.y,
          angle: wobble,
          lifted: false,
          visible: true,
        };
      }
    } else {
      // Find surrounding tracked strokes for natural pen-lift transition
      let prevIdx = -1;
      let nextIdx = -1;
      for (const idx of trackedIndices) {
        if (strokes[idx].end < effectiveProgress) prevIdx = idx;
        if (nextIdx === -1 && strokes[idx].start > effectiveProgress) nextIdx = idx;
      }

      if (prevIdx !== -1 && nextIdx !== -1) {
        const gapStart = strokes[prevIdx].end;
        const gapEnd = strokes[nextIdx].start;
        const gapT = clamp01((effectiveProgress - gapStart) / Math.max(0.0001, gapEnd - gapStart));
        const a = measured[prevIdx].endPt;
        const b = measured[nextIdx].startPt;
        const liftArc = Math.sin(gapT * Math.PI) * 14;
        pencil = {
          x: a.x + (b.x - a.x) * gapT,
          y: a.y + (b.y - a.y) * gapT - liftArc,
          angle: 6 * Math.sin(gapT * Math.PI),
          lifted: true,
          visible: true,
        };
      } else if (prevIdx !== -1) {
        const endPt = measured[prevIdx].endPt;
        pencil = {
          x: endPt.x,
          y: endPt.y,
          angle: 4,
          lifted: true,
          visible: true,
        };
      } else if (nextIdx !== -1) {
        const startPt = measured[nextIdx].startPt;
        pencil = {
          x: startPt.x,
          y: startPt.y,
          angle: 0,
          lifted: true,
          visible: true,
        };
      }
    }
  }

  return { pathRefs, measured, effectiveProgress, pencil };
}

/* ============================================================================
   DESKTOP HAND-DRAWN STUDIO SCENE (540 x 400)
   A cozy hand-sketched desk spread: laptop with < /> code, glowing idea bulb,
   looping paper airplane, cross-hatched cloud, steaming coffee cup, and stars.
   ============================================================================ */
const DESKTOP_STROKES: SketchStroke[] = [
  // Stage 1: Hand-drawn desk line & creative laptop/canvas
  {
    id: "desk-ground",
    d: "M 34 334 C 148 330 264 337 378 332 C 428 330 470 333 508 330",
    start: 0.0,
    end: 0.06,
    strokeWidth: 2,
    tone: "soft",
  },
  {
    id: "laptop-screen",
    d: "M 164 192 C 216 188 278 189 330 193 C 334 230 333 266 329 298 C 276 301 214 300 162 297 C 159 262 160 226 164 192 Z",
    start: 0.05,
    end: 0.16,
    strokeWidth: 2.35,
    tone: "ink",
  },
  {
    id: "laptop-screen-pass2",
    d: "M 167 195 C 219 192 276 192 327 196 C 330 231 329 265 326 295",
    start: 0.11,
    end: 0.18,
    strokeWidth: 1.15,
    tone: "soft",
    trackPencil: false,
  },
  {
    id: "laptop-base",
    d: "M 160 298 L 136 327 C 198 332 292 332 356 326 L 331 298",
    start: 0.16,
    end: 0.23,
    strokeWidth: 2.3,
    tone: "ink",
  },
  {
    id: "laptop-keyboard-lines",
    d: "M 162 311 C 212 313 278 313 330 310 M 224 321 C 238 322 254 322 268 321",
    start: 0.20,
    end: 0.25,
    strokeWidth: 1.45,
    tone: "soft",
    trackPencil: false,
  },
  {
    id: "screen-code-glyphs",
    d: "M 222 230 L 202 246 L 222 261 M 251 224 L 238 267 M 266 230 L 286 246 L 266 261",
    start: 0.23,
    end: 0.32,
    strokeWidth: 2.4,
    tone: "accent",
  },
  {
    id: "screen-ui-dots",
    d: "M 176 206 C 178 205 179 208 176 208 M 186 206 C 188 205 189 208 186 208 M 196 206 C 198 205 199 208 196 208 M 176 278 L 224 277 M 234 277 L 262 278",
    start: 0.29,
    end: 0.34,
    strokeWidth: 1.6,
    tone: "soft",
    trackPencil: false,
  },

  // Stage 2: Hand-drawn glowing idea lightbulb (left-upper)
  {
    id: "bulb-contour",
    d: "M 116 56 C 85 57 71 81 77 104 C 81 120 93 128 96 144 L 136 144 C 139 128 151 120 155 104 C 161 81 147 56 116 56 Z",
    start: 0.34,
    end: 0.46,
    strokeWidth: 2.35,
    tone: "ink",
  },
  {
    id: "bulb-filament-and-base",
    d: "M 106 143 L 106 114 C 106 105 113 105 116 113 C 119 105 126 105 126 114 L 126 143 M 99 152 Q 116 155 133 152 M 101 160 Q 116 163 131 160 M 108 168 Q 116 171 124 168",
    start: 0.45,
    end: 0.53,
    strokeWidth: 1.9,
    tone: "ink",
  },
  {
    id: "bulb-sparks",
    d: "M 116 34 L 116 47 M 66 56 L 77 65 M 166 56 L 155 65 M 54 96 L 67 96 M 165 96 L 178 96",
    start: 0.52,
    end: 0.58,
    strokeWidth: 2.05,
    tone: "accent",
  },

  // Stage 3: Loopy dashed pencil flight trail + origami paper airplane
  {
    id: "flight-trail",
    d: "M 304 185 C 334 150 374 164 368 130 C 362 102 327 110 336 135 C 348 162 392 145 416 113",
    start: 0.58,
    end: 0.70,
    strokeWidth: 1.9,
    tone: "accent2",
    dashed: "6 6",
  },
  {
    id: "paper-plane-wings",
    d: "M 416 104 L 494 60 L 457 125 L 441 107 Z",
    start: 0.70,
    end: 0.77,
    strokeWidth: 2.35,
    tone: "ink",
  },
  {
    id: "paper-plane-fold",
    d: "M 494 60 L 441 107 L 439 129 L 453 115",
    start: 0.76,
    end: 0.80,
    strokeWidth: 1.85,
    tone: "ink",
  },

  // Stage 4: Fluffy cloud + graphite cross-hatching + cozy coffee cup
  {
    id: "cloud-outline",
    d: "M 218 92 C 202 91 198 76 210 68 C 210 53 229 46 242 53 C 253 40 282 41 292 54 C 308 49 326 59 325 74 C 340 77 341 92 324 93 Z",
    start: 0.80,
    end: 0.87,
    strokeWidth: 2.05,
    tone: "ink",
  },
  {
    id: "cloud-hatch",
    d: "M 224 89 L 231 81 M 238 90 L 245 81 M 252 90 L 259 81 M 266 90 L 273 81 M 280 90 L 287 82 M 294 90 L 301 82 M 308 90 L 314 83",
    start: 0.85,
    end: 0.89,
    strokeWidth: 1.15,
    tone: "hatch",
    trackPencil: false,
  },
  {
    id: "coffee-cup",
    d: "M 398 266 L 456 266 L 451 318 C 450 327 441 332 427 332 C 413 332 404 327 403 318 Z M 455 276 C 474 276 476 306 453 310",
    start: 0.87,
    end: 0.94,
    strokeWidth: 2.15,
    tone: "ink",
  },
  {
    id: "coffee-steam-and-hatch",
    d: "M 414 256 C 409 246 420 241 415 231 M 429 254 C 424 244 435 239 430 229 M 443 257 C 439 248 448 243 444 234 M 408 282 L 417 273 M 409 296 L 428 277 M 412 310 L 438 284",
    start: 0.91,
    end: 0.96,
    strokeWidth: 1.5,
    tone: "soft",
    trackPencil: false,
  },

  // Stage 5: Final playful doodles (stars, spiral, margin sparkles)
  {
    id: "finishing-doodles",
    d: "M 64 218 L 68 230 L 80 231 L 70 238 L 73 250 L 64 243 L 55 250 L 58 238 L 48 231 L 60 230 Z M 482 174 L 482 190 M 474 182 L 490 182 M 82 292 C 88 286 96 289 94 297 C 92 305 80 307 74 300 C 68 292 73 279 85 276",
    start: 0.94,
    end: 0.995,
    strokeWidth: 1.85,
    tone: "accent",
  },
];

export const DesktopSketchScene = ({
  progress,
  reducedMotion,
}: {
  progress: number;
  reducedMotion: boolean;
}) => {
  const { pathRefs, measured, effectiveProgress, pencil } = useLiveSketchTracker(
    DESKTOP_STROKES,
    progress,
    reducedMotion
  );

  // Soft watercolor washes bloom gently as the ink takes shape
  const bulbWashOpacity = clamp01((effectiveProgress - 0.38) / 0.25) * 0.42;
  const screenWashOpacity = clamp01((effectiveProgress - 0.14) / 0.28) * 0.28;
  const planeWashOpacity = clamp01((effectiveProgress - 0.7) / 0.22) * 0.34;
  const noteOpacity = clamp01((effectiveProgress - 0.88) / 0.12);

  return (
    <svg
      className="sketch-scene-svg sketch-scene-desktop"
      viewBox="0 0 540 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        {/* Subtle graphite paper-tooth roughening */}
        <filter id="sketch-pencil-tooth" x="-4%" y="-4%" width="108%" height="108%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.038"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        {/* Mask so dashed flight trail draws smoothly dash-by-dash */}
        {DESKTOP_STROKES.map((stroke, idx) => {
          if (!stroke.dashed) return null;
          const len = measured[idx]?.length ?? 400;
          const t = clamp01((effectiveProgress - stroke.start) / Math.max(0.0001, stroke.end - stroke.start));
          return (
            <mask key={`mask-${stroke.id}`} id={`desktop-mask-${stroke.id}`}>
              <path
                d={stroke.d}
                stroke="white"
                strokeWidth={(stroke.strokeWidth ?? 2) + 4}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - t)}
              />
            </mask>
          );
        })}
      </defs>

      {/* Soft hand-painted watercolor/highlighter washes behind the graphite lines */}
      <g className="sketch-watercolor-layer">
        <ellipse
          cx="116"
          cy="100"
          rx="48"
          ry="44"
          fill="var(--sketch-wash-yellow)"
          opacity={bulbWashOpacity}
          transform="rotate(-8 116 100)"
        />
        <path
          d="M 166 202 C 218 195 278 198 326 203 C 330 238 328 270 324 294 C 268 299 210 296 164 292 Z"
          fill="var(--sketch-wash-blue)"
          opacity={screenWashOpacity}
        />
        <ellipse
          cx="456"
          cy="94"
          rx="42"
          ry="28"
          fill="var(--sketch-wash-coral)"
          opacity={planeWashOpacity}
          transform="rotate(-18 456 94)"
        />
      </g>

      {/* Primary hand-drawn graphite strokes */}
      <g filter="url(#sketch-pencil-tooth)">
        {DESKTOP_STROKES.map((stroke, idx) => {
          const len = measured[idx]?.length ?? 400;
          const t = clamp01((effectiveProgress - stroke.start) / Math.max(0.0001, stroke.end - stroke.start));
          const toneClass = `sketch-stroke-${stroke.tone ?? "ink"}`;

          if (stroke.dashed) {
            return (
              <g key={stroke.id}>
                {/* Hidden measurement path */}
                <path
                  ref={(el) => {
                    pathRefs.current[idx] = el;
                  }}
                  d={stroke.d}
                  stroke="none"
                />
                <path
                  d={stroke.d}
                  className={`sketch-stroke ${toneClass}`}
                  strokeWidth={stroke.strokeWidth ?? 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={stroke.dashed}
                  mask={`url(#desktop-mask-${stroke.id})`}
                  opacity={t > 0 ? 1 : 0}
                />
              </g>
            );
          }

          return (
            <path
              key={stroke.id}
              ref={(el) => {
                pathRefs.current[idx] = el;
              }}
              d={stroke.d}
              className={`sketch-stroke ${toneClass}`}
              strokeWidth={stroke.strokeWidth ?? 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={len}
              strokeDashoffset={len * (1 - t)}
              opacity={t > 0 ? 1 : 0}
            />
          );
        })}
      </g>

      {/* Playful handwritten margin annotation that fades in near completion */}
      <g className="sketch-annotation" opacity={noteOpacity}>
        <text
          x="36"
          y="174"
          className="sketch-hand-caption"
          transform="rotate(-7 36 174)"
        >
          idea!
        </text>
        <text
          x="374"
          y="214"
          className="sketch-hand-caption"
          transform="rotate(5 374 214)"
        >
          fueled by coffee
        </text>
      </g>

      {/* Animated wooden #2 pencil drawing live */}
      <DrawnPencil
        x={pencil.x}
        y={pencil.y}
        angle={pencil.angle}
        scale={0.96}
        lifted={pencil.lifted}
        visible={pencil.visible}
      />
    </svg>
  );
};

/* ============================================================================
   MOBILE HAND-DRAWN POCKET SKETCHPAD SCENE (340 x 260)
   A vertical-first pocket-notebook illustration: tilted hand-drawn phone/card
   launching a soaring origami paper plane along a loopy trail into sketched
   clouds, crescent moon, and stars — optimized for 60fps mobile GPUs.
   ============================================================================ */
const MOBILE_STROKES: SketchStroke[] = [
  // Stage 1: Hand-drawn vertical pocket smartphone frame with slight organic tilt
  {
    id: "m-card-outer",
    d: "M 122 122 C 154 118 190 119 220 123 C 225 162 224 205 220 244 C 188 248 154 247 120 243 C 116 204 117 162 122 122 Z",
    start: 0.0,
    end: 0.22,
    strokeWidth: 2.35,
    tone: "ink",
  },
  {
    id: "m-card-pass2",
    d: "M 125 125 C 156 121 189 122 217 126 C 221 163 220 203 217 241",
    start: 0.14,
    end: 0.24,
    strokeWidth: 1.15,
    tone: "soft",
    trackPencil: false,
  },
  {
    id: "m-card-details",
    d: "M 157 132 Q 171 131 185 132 M 157 234 Q 171 235 185 234 M 146 176 L 132 188 L 146 199 M 176 171 L 166 203 M 196 176 L 210 188 L 196 199",
    start: 0.22,
    end: 0.34,
    strokeWidth: 2.05,
    tone: "accent",
  },

  // Stage 2: Loopy flight trail bursting upward from the phone + origami plane
  {
    id: "m-loop-trail",
    d: "M 166 192 C 146 154 186 138 168 106 C 154 84 126 96 138 118 C 152 140 198 118 214 78",
    start: 0.34,
    end: 0.54,
    strokeWidth: 1.95,
    tone: "accent2",
    dashed: "6 5.5",
  },
  {
    id: "m-plane-wings",
    d: "M 212 68 L 284 28 L 249 88 L 234 71 Z",
    start: 0.54,
    end: 0.65,
    strokeWidth: 2.4,
    tone: "ink",
  },
  {
    id: "m-plane-fold",
    d: "M 284 28 L 234 71 L 232 91 L 245 78",
    start: 0.64,
    end: 0.70,
    strokeWidth: 1.85,
    tone: "ink",
  },

  // Stage 3: Fluffy sketched cloud (left) + crescent moon + small cloud (right)
  {
    id: "m-cloud-left",
    d: "M 34 100 C 20 99 17 85 28 78 C 28 65 44 59 56 66 C 65 54 90 55 98 67 C 111 63 126 72 125 85 C 136 87 137 100 123 101 Z",
    start: 0.70,
    end: 0.81,
    strokeWidth: 2.0,
    tone: "ink",
  },
  {
    id: "m-cloud-hatch",
    d: "M 42 97 L 48 90 M 55 98 L 61 90 M 68 98 L 74 90 M 82 98 L 88 90 M 96 98 L 102 91 M 109 98 L 114 91",
    start: 0.78,
    end: 0.83,
    strokeWidth: 1.1,
    tone: "hatch",
    trackPencil: false,
  },
  {
    id: "m-moon",
    d: "M 74 20 C 58 24 52 42 62 54 C 72 64 89 62 96 50 C 83 53 72 45 71 34 C 70 28 71 23 74 20 Z",
    start: 0.81,
    end: 0.89,
    strokeWidth: 2.0,
    tone: "accent",
  },

  // Stage 4: Twinkling stars, playful spiral & finishing sparkles
  {
    id: "m-stars-and-doodles",
    d: "M 288 118 L 291 127 L 301 128 L 293 134 L 296 143 L 288 138 L 280 143 L 283 134 L 275 128 L 285 127 Z M 56 178 L 56 194 M 48 186 L 64 186 M 284 196 C 290 191 297 194 295 201 C 293 208 282 209 277 203 C 272 196 276 184 287 182",
    start: 0.89,
    end: 0.995,
    strokeWidth: 1.9,
    tone: "ink",
  },
];

export const MobileSketchScene = ({
  progress,
  reducedMotion,
}: {
  progress: number;
  reducedMotion: boolean;
}) => {
  const { pathRefs, measured, effectiveProgress, pencil } = useLiveSketchTracker(
    MOBILE_STROKES,
    progress,
    reducedMotion
  );

  const cardWashOpacity = clamp01((effectiveProgress - 0.16) / 0.25) * 0.28;
  const planeWashOpacity = clamp01((effectiveProgress - 0.56) / 0.24) * 0.36;
  const moonWashOpacity = clamp01((effectiveProgress - 0.8) / 0.16) * 0.42;

  return (
    <svg
      className="sketch-scene-svg sketch-scene-mobile"
      viewBox="0 0 340 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        {MOBILE_STROKES.map((stroke, idx) => {
          if (!stroke.dashed) return null;
          const len = measured[idx]?.length ?? 320;
          const t = clamp01((effectiveProgress - stroke.start) / Math.max(0.0001, stroke.end - stroke.start));
          return (
            <mask key={`m-mask-${stroke.id}`} id={`mobile-mask-${stroke.id}`}>
              <path
                d={stroke.d}
                stroke="white"
                strokeWidth={(stroke.strokeWidth ?? 2) + 4}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - t)}
              />
            </mask>
          );
        })}
      </defs>

      {/* Soft watercolor splashes */}
      <g className="sketch-watercolor-layer">
        <path
          d="M 125 132 C 155 127 189 128 216 133 C 220 168 219 205 216 238 C 186 242 154 241 124 237 Z"
          fill="var(--sketch-wash-blue)"
          opacity={cardWashOpacity}
        />
        <ellipse
          cx="248"
          cy="60"
          rx="36"
          ry="24"
          fill="var(--sketch-wash-coral)"
          opacity={planeWashOpacity}
          transform="rotate(-18 248 60)"
        />
        <circle
          cx="74"
          cy="41"
          r="22"
          fill="var(--sketch-wash-yellow)"
          opacity={moonWashOpacity}
        />
      </g>

      {/* Crisp organic double-pass mobile strokes (zero heavy filter overhead) */}
      <g>
        {MOBILE_STROKES.map((stroke, idx) => {
          const len = measured[idx]?.length ?? 320;
          const t = clamp01((effectiveProgress - stroke.start) / Math.max(0.0001, stroke.end - stroke.start));
          const toneClass = `sketch-stroke-${stroke.tone ?? "ink"}`;

          if (stroke.dashed) {
            return (
              <g key={stroke.id}>
                <path
                  ref={(el) => {
                    pathRefs.current[idx] = el;
                  }}
                  d={stroke.d}
                  stroke="none"
                />
                <path
                  d={stroke.d}
                  className={`sketch-stroke ${toneClass}`}
                  strokeWidth={stroke.strokeWidth ?? 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={stroke.dashed}
                  mask={`url(#mobile-mask-${stroke.id})`}
                  opacity={t > 0 ? 1 : 0}
                />
              </g>
            );
          }

          return (
            <path
              key={stroke.id}
              ref={(el) => {
                pathRefs.current[idx] = el;
              }}
              d={stroke.d}
              className={`sketch-stroke ${toneClass}`}
              strokeWidth={stroke.strokeWidth ?? 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={len}
              strokeDashoffset={len * (1 - t)}
              opacity={t > 0 ? 1 : 0}
            />
          );
        })}
      </g>

      {/* Animated wooden #2 pencil drawing live on the pocket pad */}
      <DrawnPencil
        x={pencil.x}
        y={pencil.y}
        angle={pencil.angle}
        scale={0.78}
        lifted={pencil.lifted}
        visible={pencil.visible}
      />
    </svg>
  );
};
