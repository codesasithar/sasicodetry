import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_THEME_ID,
  getThemeConfig,
  normalizeThemeId,
  type PencilPalette,
  type ThemeId,
} from "@/lib/themes";

export interface PencilWritingRevealProps {
  children: ReactNode;
  /** Delay in ms before the pencil touches down once ready and in view. */
  startDelay?: number;
  /** External readiness gate (e.g. Hero waiting for BootLoader exit). */
  ready?: boolean;
  /** Sketch a hand-drawn underline flourish after finishing the text. */
  underlineStroke?: boolean;
  /** Multiplier on writing speed (>1 faster, <1 slower). */
  speed?: number;
  /** Optional className applied to the outer inline-block wrapper. */
  className?: string;
}

interface VisualLine {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  spaceZones: Array<[number, number]>;
}

interface SparkState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const extractText = (node: ReactNode): string => {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (node && typeof node === "object" && "props" in node) {
    return extractText((node as { props?: { children?: ReactNode } }).props?.children);
  }
  return "";
};

/**
 * Measures the exact visual lines of arbitrary wrapped React children via Range.getClientRects(),
 * including normalized horizontal intervals of inter-word spaces for organic pencil lift-hops.
 */
const measureVisualLines = (container: HTMLElement): VisualLine[] => {
  const hostRect = container.getBoundingClientRect();
  if (hostRect.width <= 0 || hostRect.height <= 0) return [];

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const rawRects: Array<{ left: number; right: number; top: number; bottom: number }> = [];
  const textNodes: Text[] = [];

  let current = walker.nextNode();
  while (current) {
    const textNode = current as Text;
    if (textNode.data.length > 0) {
      textNodes.push(textNode);
      const range = document.createRange();
      range.selectNodeContents(textNode);
      const rects = range.getClientRects();
      for (let i = 0; i < rects.length; i += 1) {
        const r = rects[i];
        if (r.width < 0.5 || r.height < 0.5) continue;
        rawRects.push({
          left: r.left - hostRect.left,
          right: r.right - hostRect.left,
          top: r.top - hostRect.top,
          bottom: r.bottom - hostRect.top,
        });
      }
    }
    current = walker.nextNode();
  }

  if (rawRects.length === 0) {
    return [
      {
        left: 0,
        right: hostRect.width,
        top: 0,
        bottom: hostRect.height,
        width: hostRect.width,
        height: hostRect.height,
        spaceZones: [],
      },
    ];
  }

  rawRects.sort((a, b) => a.top - b.top || a.left - b.left);

  const lines: VisualLine[] = [];
  for (const r of rawRects) {
    const rCenter = (r.top + r.bottom) * 0.5;
    const rHeight = r.bottom - r.top;
    const match = lines.find((line) => {
      const lCenter = (line.top + line.bottom) * 0.5;
      return Math.abs(rCenter - lCenter) < Math.min(line.height, rHeight) * 0.58;
    });

    if (match) {
      match.left = Math.min(match.left, r.left);
      match.right = Math.max(match.right, r.right);
      match.top = Math.min(match.top, r.top);
      match.bottom = Math.max(match.bottom, r.bottom);
      match.width = match.right - match.left;
      match.height = match.bottom - match.top;
    } else {
      lines.push({
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        width: r.right - r.left,
        height: rHeight,
        spaceZones: [],
      });
    }
  }

  lines.sort((a, b) => a.top - b.top);

  // Measure inter-word space intervals so the pencil can subtly lift-skip between words.
  const totalChars = textNodes.reduce((sum, node) => sum + node.data.length, 0);
  if (totalChars <= 260) {
    const range = document.createRange();
    for (const node of textNodes) {
      const value = node.data;
      for (let i = 0; i < value.length; i += 1) {
        if (value[i] !== " ") continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const sr = range.getBoundingClientRect();
        if (sr.width < 1 || sr.height < 1) continue;
        const relLeft = sr.left - hostRect.left;
        const relRight = sr.right - hostRect.left;
        const relCenterY = (sr.top + sr.bottom) * 0.5 - hostRect.top;
        const line = lines.find(
          (candidate) => relCenterY >= candidate.top - 4 && relCenterY <= candidate.bottom + 4,
        );
        if (line && line.width > 4) {
          const s0 = clamp((relLeft - line.left) / line.width, 0, 1);
          const s1 = clamp((relRight - line.left) / line.width, 0, 1);
          if (s1 - s0 > 0.004) {
            line.spaceZones.push([s0, s1]);
          }
        }
      }
    }
  }

  return lines;
};

/**
 * Builds a non-self-intersecting staircase polygon that reveals all completed lines above `lineIndex`,
 * continuously sweeps left-to-right across the active line with a natural handwriting slant,
 * and keeps all upcoming lines hidden.
 */
const buildLineClipPath = (
  lines: VisualLine[],
  lineIndex: number,
  penX: number,
  hostW: number,
  hostH: number,
): string => {
  const padX = 28;
  const padY = 26;
  const line = lines[lineIndex];
  const slant = Math.min(10, line.height * 0.16);
  const yTop =
    lineIndex === 0 ? -padY : (lines[lineIndex - 1].bottom + line.top) * 0.5;
  const yBot =
    lineIndex === lines.length - 1
      ? hostH + padY
      : (line.bottom + lines[lineIndex + 1].top) * 0.5;

  const rightTop = penX + slant;
  const rightBot = penX - slant * 0.35;

  if (lineIndex === 0) {
    return `polygon(${-padX}px ${-padY}px, ${rightTop.toFixed(1)}px ${-padY}px, ${rightBot.toFixed(1)}px ${yBot.toFixed(1)}px, ${-padX}px ${yBot.toFixed(1)}px)`;
  }

  return `polygon(${-padX}px ${-padY}px, ${(hostW + padX).toFixed(1)}px ${-padY}px, ${(hostW + padX).toFixed(1)}px ${yTop.toFixed(1)}px, ${rightTop.toFixed(1)}px ${yTop.toFixed(1)}px, ${rightBot.toFixed(1)}px ${yBot.toFixed(1)}px, ${-padX}px ${yBot.toFixed(1)}px)`;
};

const buildCompletedLinesClipPath = (
  lines: VisualLine[],
  completedThroughIndex: number,
  hostW: number,
  hostH: number,
): string => {
  const padX = 28;
  const padY = 26;
  const yBot =
    completedThroughIndex >= lines.length - 1
      ? hostH + padY
      : (lines[completedThroughIndex].bottom + lines[completedThroughIndex + 1].top) * 0.5;

  return `polygon(${-padX}px ${-padY}px, ${(hostW + padX).toFixed(1)}px ${-padY}px, ${(hostW + padX).toFixed(1)}px ${yBot.toFixed(1)}px, ${-padX}px ${yBot.toFixed(1)}px)`;
};

const SPARK_COUNT = 5;

/**
 * Illustrated wooden #2 pencil SVG whose sharpened graphite nib sits cleanly at (0, 0).
 * Colors synchronize automatically with the active portfolio theme palette.
 */
const WritingPencilSvg = ({
  size,
  palette,
}: {
  size: number;
  palette: PencilPalette;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="pencil-writer-svg"
    aria-hidden="true"
  >
    {/* Soft graphite contact shadow right under the tip */}
    <ellipse cx="4.5" cy="38.2" rx="4.2" ry="1.25" fill="rgba(18, 15, 12, 0.28)" />
    {/* Tip sits at (1.6, 38.4), anchored to hotspot via CSS transform */}
    <g>
      {/* Eraser cap */}
      <path
        d="M31.0 3.0L36.8 8.8C37.9 9.9 37.9 11.7 36.8 12.8L34.1 15.5L24.3 5.7L27.0 3.0C28.1 1.9 29.9 1.9 31.0 3.0Z"
        fill={palette.eraser}
        stroke="rgba(22, 18, 14, 0.45)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Metallic ferrule */}
      <path
        d="M24.3 5.7L34.1 15.5L31.4 18.2L21.6 8.4L24.3 5.7Z"
        fill={palette.ferrule}
        stroke="rgba(22, 18, 14, 0.45)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M23.0 7.0L32.8 16.8"
        stroke="rgba(0,0,0,0.28)"
        strokeWidth="0.9"
      />
      {/* 3-faceted hexagonal barrel */}
      <path
        d="M21.6 8.4L24.9 11.7L10.8 25.8L7.5 22.5L21.6 8.4Z"
        fill={palette.barrelLight}
      />
      <path
        d="M24.9 11.7L28.2 15.0L14.1 29.1L10.8 25.8L24.9 11.7Z"
        fill={palette.barrelMain}
      />
      <path
        d="M28.2 15.0L31.4 18.2L17.3 32.3L14.1 29.1L28.2 15.0Z"
        fill={palette.barrelDark}
      />
      <path
        d="M21.6 8.4L31.4 18.2L17.3 32.3L7.5 22.5Z"
        stroke="rgba(22, 18, 14, 0.42)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Sharpened cedar wood cone */}
      <path
        d="M7.5 22.5L17.3 32.3L5.6 36.8L3.0 34.2L7.5 22.5Z"
        fill={palette.wood}
        stroke="rgba(22, 18, 14, 0.42)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      {/* Graphite nib */}
      <path
        d="M3.0 34.2L5.6 36.8L1.6 38.4L3.0 34.2Z"
        fill={palette.tip}
      />
    </g>
  </svg>
);

const PencilWritingReveal = ({
  children,
  startDelay = 0,
  ready = true,
  underlineStroke = false,
  speed = 1,
  className = "",
}: PencilWritingRevealProps) => {
  const hostRef = useRef<HTMLSpanElement>(null);
  const visualRef = useRef<HTMLSpanElement>(null);
  const pencilRef = useRef<HTMLSpanElement>(null);
  const sparkRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const underlineSvgRef = useRef<SVGSVGElement>(null);
  const underlinePrimaryRef = useRef<SVGPathElement>(null);
  const underlineSecondaryRef = useRef<SVGPathElement>(null);

  const fullText = extractText(children);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [inView, setInView] = useState(false);
  const [phase, setPhase] = useState<"idle" | "writing" | "done">(() =>
    prefersReducedMotion() ? "done" : "idle",
  );
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    if (typeof document === "undefined") return DEFAULT_THEME_ID;
    return normalizeThemeId(document.documentElement.getAttribute("data-theme"));
  });

  // Track theme palette so the writing pencil matches Diary, Paper, Cobalt, and Matrix.
  useEffect(() => {
    const syncTheme = (event?: Event) => {
      const detail = (event as CustomEvent<ThemeId> | undefined)?.detail;
      setThemeId(
        normalizeThemeId(detail ?? document.documentElement.getAttribute("data-theme")),
      );
    };
    syncTheme();
    window.addEventListener("portfolio-theme-change", syncTheme);
    return () => window.removeEventListener("portfolio-theme-change", syncTheme);
  }, []);

  // Respect prefers-reduced-motion live.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setPhase("done");
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Trigger once when scrolled into view.
  useEffect(() => {
    if (reducedMotion || inView || !ready) return;
    const node = hostRef.current;
    if (!node) return;

    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [inView, ready, reducedMotion]);

  // Move from idle -> writing after startDelay once ready & visible.
  useEffect(() => {
    if (reducedMotion || !ready || !inView || phase !== "idle") return;
    const timer = window.setTimeout(() => {
      setPhase("writing");
    }, Math.max(0, startDelay));
    return () => window.clearTimeout(timer);
  }, [inView, phase, ready, reducedMotion, startDelay]);

  // Run the 60fps continuous pencil-writing animation via direct DOM refs (zero per-frame React renders).
  useLayoutEffect(() => {
    if (reducedMotion || phase !== "writing") return;
    const visual = visualRef.current;
    const pencil = pencilRef.current;
    if (!visual || !pencil) return;

    const setClip = (el: HTMLElement, value: string) => {
      el.style.clipPath = value;
      (el.style as CSSStyleDeclaration & { webkitClipPath?: string }).webkitClipPath = value;
    };

    // Prevent any single-frame flash while waiting for fonts/RAF to begin
    setClip(visual, "inset(0 100% 0 0)");
    pencil.style.opacity = "0";

    let cancelled = false;
    let rafId = 0;

    const startAnimation = () => {
      if (cancelled) return;
      const visualEl = visualRef.current;
      const pencilEl = pencilRef.current;
      if (!visualEl || !pencilEl) return;

      const computedStyle = window.getComputedStyle(visualEl);
      const fontSize = parseFloat(computedStyle.fontSize) || 18;
      const nextPencilSize = Math.round(clamp(fontSize * 0.92, 24, 56));
      const svgEl = pencilEl.querySelector("svg");
      if (svgEl) {
        svgEl.setAttribute("width", String(nextPencilSize));
        svgEl.setAttribute("height", String(nextPencilSize));
      }

      let hostRect = visualEl.getBoundingClientRect();
      let lines = measureVisualLines(visualEl);
      if (lines.length === 0) {
        setPhase("done");
        return;
      }

      // Compute natural writing durations per line based on visual width & typography scale.
      const totalWidth = Math.max(
        1,
        lines.reduce((sum, line) => sum + line.width, 0),
      );
      const isDisplay = fontSize >= 44;
      const isHeading = fontSize >= 26;
      const baseMs = isDisplay
        ? clamp(540 + totalWidth * 1.05, 760, 1080)
        : isHeading
          ? clamp(440 + totalWidth * 1.15, 560, 920)
          : clamp(520 + totalWidth * 1.25, 680, 1850);
      const totalWriteMs = baseMs / Math.max(0.4, speed);

      const returnMs = lines.length > 1 ? 125 : 0;
      const landMs = 85;
      const underlineReturnMs = underlineStroke ? 115 : 0;
      const underlineDrawMs = underlineStroke ? 280 : 0;
      const liftOffMs = 175;

      // Build timeline segments: write line 0 -> (return -> write line 1) ... -> (underline) -> liftOff
      interface Segment {
        kind: "land" | "write" | "return" | "underlineReturn" | "underline" | "lift";
        lineIdx: number;
        start: number;
        end: number;
      }

      const segments: Segment[] = [];
      let cursorMs = 0;
      segments.push({ kind: "land", lineIdx: 0, start: cursorMs, end: cursorMs + landMs });
      cursorMs += landMs;

      for (let i = 0; i < lines.length; i += 1) {
        const lineDur = Math.max(170, totalWriteMs * (lines[i].width / totalWidth));
        segments.push({ kind: "write", lineIdx: i, start: cursorMs, end: cursorMs + lineDur });
        cursorMs += lineDur;
        if (i < lines.length - 1) {
          segments.push({ kind: "return", lineIdx: i, start: cursorMs, end: cursorMs + returnMs });
          cursorMs += returnMs;
        }
      }

      if (underlineStroke) {
        segments.push({
          kind: "underlineReturn",
          lineIdx: lines.length - 1,
          start: cursorMs,
          end: cursorMs + underlineReturnMs,
        });
        cursorMs += underlineReturnMs;
        segments.push({
          kind: "underline",
          lineIdx: lines.length - 1,
          start: cursorMs,
          end: cursorMs + underlineDrawMs,
        });
        cursorMs += underlineDrawMs;
      }

      segments.push({
        kind: "lift",
        lineIdx: lines.length - 1,
        start: cursorMs,
        end: cursorMs + liftOffMs,
      });
      const totalDurationMs = cursorMs + liftOffMs;

      // Lightweight pooled graphite micro-sparks
      const sparks: SparkState[] = [];
      let nextSparkAt = 0;

      // Re-measure lines if the container resizes mid-animation
      const resizeObserver =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              if (!visualRef.current) return;
              hostRect = visualRef.current.getBoundingClientRect();
              const nextLines = measureVisualLines(visualRef.current);
              if (nextLines.length > 0) lines = nextLines;
            })
          : null;
      resizeObserver?.observe(visualEl);

      // Initialize underline strokes hidden
      if (underlinePrimaryRef.current) {
        underlinePrimaryRef.current.style.strokeDashoffset = "1";
      }
      if (underlineSecondaryRef.current) {
        underlineSecondaryRef.current.style.strokeDashoffset = "1";
      }

      const startTime = performance.now();

      const placePencil = (
        x: number,
        y: number,
        tiltDeg: number,
        scale: number,
        opacity: number,
      ) => {
        pencilEl.style.opacity = opacity.toFixed(3);
        pencilEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      };

      const updateSparks = (
        now: number,
        emit: boolean,
        tipX: number,
        tipY: number,
      ) => {
        if (emit && now >= nextSparkAt) {
          nextSparkAt = now + 48 + Math.random() * 44;
          if (sparks.length >= SPARK_COUNT) sparks.shift();
          sparks.push({
            x: tipX - 1.5,
            y: tipY + (Math.random() - 0.5) * 3,
            vx: -0.45 - Math.random() * 0.65,
            vy: -0.35 - Math.random() * 0.55,
            born: now,
            life: 210 + Math.random() * 120,
            size: clamp(fontSize * 0.06, 2.2, 4.2),
          });
        }

        for (let i = 0; i < SPARK_COUNT; i += 1) {
          const el = sparkRefs.current[i];
          if (!el) continue;
          const sp = sparks[i];
          if (!sp) {
            el.style.opacity = "0";
            continue;
          }
          const age = (now - sp.born) / sp.life;
          if (age >= 1) {
            el.style.opacity = "0";
            continue;
          }
          const px = sp.x + sp.vx * age * 14;
          const py = sp.y + sp.vy * age * 14 + age * age * 5;
          el.style.opacity = ((1 - age) * 0.72).toFixed(3);
          el.style.width = `${sp.size.toFixed(1)}px`;
          el.style.height = `${sp.size.toFixed(1)}px`;
          el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${(1 - age * 0.45).toFixed(2)})`;
        }
      };

      let lastTipX = lines[0].left;
      let lastTipY = lines[0].top + lines[0].height * 0.62;

      const tick = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;

        if (elapsed >= totalDurationMs) {
          setClip(visualEl, "none");
          pencilEl.style.opacity = "0";
          if (underlinePrimaryRef.current) {
            underlinePrimaryRef.current.style.strokeDashoffset = "0";
          }
          if (underlineSecondaryRef.current) {
            underlineSecondaryRef.current.style.strokeDashoffset = "0";
          }
          resizeObserver?.disconnect();
          setPhase("done");
          return;
        }

        const seg =
          segments.find((candidate) => elapsed >= candidate.start && elapsed <= candidate.end) ??
          segments[segments.length - 1];
        const segT = clamp(
          (elapsed - seg.start) / Math.max(1, seg.end - seg.start),
          0,
          1,
        );

        const safeLineIdx = Math.min(seg.lineIdx, lines.length - 1);
        const line = lines[safeLineIdx];

        if (seg.kind === "land") {
          const ease = easeOutCubic(segT);
          const startX = line.left;
          const startY = line.top + line.height * 0.62;
          const dropLift = (1 - ease) * Math.min(14, line.height * 0.45);
          setClip(
            visualEl,
            buildLineClipPath(
              lines,
              0,
              line.left - 10,
              hostRect.width,
              hostRect.height,
            ),
          );
          lastTipX = startX + dropLift * 0.55;
          lastTipY = startY - dropLift;
          placePencil(lastTipX, lastTipY, 10 * (1 - ease), 1.04 - 0.04 * ease, ease);
          updateSparks(now, false, lastTipX, lastTipY);
        } else if (seg.kind === "write") {
          // Slight natural speed variation across the line (faster middle, delicate start/end)
          const smoothT = segT * 0.86 + easeInOutCubic(segT) * 0.14;
          const cycles = Math.max(3, line.width / Math.max(9, line.height * 0.4));
          const strokePhase = smoothT * cycles * Math.PI * 2;
          const penX = line.left - 2 + (line.width + 6) * smoothT;

          // Check if the pencil is crossing an inter-word space to perform a micro-hop
          let spaceHop = 0;
          for (let s = 0; s < line.spaceZones.length; s += 1) {
            const [s0, s1] = line.spaceZones[s];
            if (smoothT >= s0 && smoothT <= s1) {
              const local = (smoothT - s0) / Math.max(0.001, s1 - s0);
              spaceHop = Math.sin(local * Math.PI);
              break;
            }
          }

          const yBase = line.top + line.height * 0.63;
          const bobAmp = line.height * 0.16;
          const letterBob =
            (Math.sin(strokePhase) * bobAmp +
              Math.sin(strokePhase * 1.85 + 0.8) * bobAmp * 0.42) *
            (1 - spaceHop * 0.75);
          const hopLift = spaceHop * Math.min(6.5, line.height * 0.24);
          const wiggleX =
            Math.cos(strokePhase) * Math.min(2.2, line.height * 0.05) * (1 - spaceHop);
          const tilt =
            -5 + Math.sin(strokePhase * 0.7) * 6.5 + spaceHop * 8;

          setClip(
            visualEl,
            buildLineClipPath(
              lines,
              safeLineIdx,
              penX,
              hostRect.width,
              hostRect.height,
            ),
          );

          lastTipX = penX + wiggleX;
          lastTipY = yBase + letterBob - hopLift;
          placePencil(lastTipX, lastTipY, tilt, 1 + spaceHop * 0.03, 1);
          updateSparks(now, spaceHop < 0.25, lastTipX, lastTipY);
        } else if (seg.kind === "return") {
          const ease = easeInOutCubic(segT);
          const nextLine = lines[Math.min(safeLineIdx + 1, lines.length - 1)];
          const fromX = line.right + 4;
          const fromY = line.top + line.height * 0.62;
          const toX = nextLine.left;
          const toY = nextLine.top + nextLine.height * 0.62;
          const arcLift = Math.sin(segT * Math.PI) * Math.min(18, line.height * 0.65);

          setClip(
            visualEl,
            buildCompletedLinesClipPath(
              lines,
              safeLineIdx,
              hostRect.width,
              hostRect.height,
            ),
          );

          lastTipX = fromX + (toX - fromX) * ease + arcLift * 0.35;
          lastTipY = fromY + (toY - fromY) * ease - arcLift;
          placePencil(
            lastTipX,
            lastTipY,
            13 * Math.sin(segT * Math.PI),
            1 + 0.06 * Math.sin(segT * Math.PI),
            1,
          );
          updateSparks(now, false, lastTipX, lastTipY);
        } else if (seg.kind === "underlineReturn") {
          const ease = easeInOutCubic(segT);
          const uRect = underlineSvgRef.current?.getBoundingClientRect();
          const uLeft = uRect ? uRect.left - hostRect.left + 2 : line.left + 2;
          const uY = uRect ? uRect.top - hostRect.top + uRect.height * 0.56 : line.bottom + 5;
          const fromX = line.right + 4;
          const fromY = line.top + line.height * 0.64;
          const arcLift = Math.sin(segT * Math.PI) * Math.min(18, line.height * 0.35);

          setClip(visualEl, "none");
          lastTipX = fromX + (uLeft - fromX) * ease + arcLift * 0.3;
          lastTipY = fromY + (uY - fromY) * ease - arcLift;
          placePencil(
            lastTipX,
            lastTipY,
            12 * Math.sin(segT * Math.PI),
            1 + 0.05 * Math.sin(segT * Math.PI),
            1,
          );
          updateSparks(now, false, lastTipX, lastTipY);
        } else if (seg.kind === "underline") {
          const ease = easeOutCubic(segT);
          setClip(visualEl, "none");
          if (underlinePrimaryRef.current) {
            underlinePrimaryRef.current.style.strokeDashoffset = (1 - ease).toFixed(4);
          }
          if (underlineSecondaryRef.current) {
            const sec = clamp((segT - 0.14) / 0.86, 0, 1);
            underlineSecondaryRef.current.style.strokeDashoffset = (1 - easeOutCubic(sec)).toFixed(4);
          }

          const uRect = underlineSvgRef.current?.getBoundingClientRect();
          const uLeft = uRect ? uRect.left - hostRect.left + 2 : line.left + 2;
          const uWidth = uRect ? Math.max(10, uRect.width - 4) : Math.max(10, line.width - 4);
          const uBaseY = uRect ? uRect.top - hostRect.top + uRect.height * 0.56 : line.bottom + 5;
          const uX = uLeft + uWidth * ease;
          const waveY = -Math.sin(ease * Math.PI) * (uRect ? uRect.height * 0.16 : 3);
          lastTipX = uX;
          lastTipY = uBaseY + waveY;
          placePencil(lastTipX, lastTipY, -9 + Math.sin(ease * Math.PI) * 5, 1, 1);
          updateSparks(now, true, lastTipX, lastTipY);
        } else if (seg.kind === "lift") {
          const ease = easeOutCubic(segT);
          setClip(visualEl, "none");
          if (underlinePrimaryRef.current) {
            underlinePrimaryRef.current.style.strokeDashoffset = "0";
          }
          if (underlineSecondaryRef.current) {
            underlineSecondaryRef.current.style.strokeDashoffset = "0";
          }
          const liftX = lastTipX + ease * 16;
          const liftY = lastTipY - ease * 18;
          placePencil(liftX, liftY, -3 + ease * 15, 1 + ease * 0.05, 1 - ease);
          updateSparks(now, false, liftX, liftY);
        }

        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);

      return () => {
        resizeObserver?.disconnect();
      };
    };

    let cleanupInner: (() => void) | undefined;
    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      let started = false;
      const fallbackId = window.setTimeout(() => {
        if (!started && !cancelled) {
          started = true;
          cleanupInner = startAnimation();
        }
      }, 180);
      void fontsReady.then(() => {
        window.clearTimeout(fallbackId);
        if (!started && !cancelled) {
          started = true;
          cleanupInner = startAnimation();
        }
      });
    } else {
      cleanupInner = startAnimation();
    }

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      cleanupInner?.();
    };
  }, [phase, reducedMotion, speed, underlineStroke]);

  const palette = getThemeConfig(themeId).pencil;

  // Instant native rendering for reduced-motion users.
  if (reducedMotion) {
    return (
      <span className={`pencil-reveal-static ${className}`}>
        {children}
        {underlineStroke && (
          <svg
            className="pencil-reveal-underline"
            viewBox="0 0 220 18"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M 3 11 C 54 4 118 14 176 7 C 194 5 208 6 217 8"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              pathLength={1}
            />
            <path
              d="M 18 15 C 74 11 136 16 202 12"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.52"
              pathLength={1}
            />
          </svg>
        )}
      </span>
    );
  }

  return (
    <span
      ref={hostRef}
      className={`pencil-reveal ${underlineStroke ? "pencil-reveal-has-underline" : ""} ${className}`}
      data-phase={phase}
    >
      {/* Reserves exact multi-line layout space to prevent any layout shift */}
      <span className="pencil-reveal-reserve" aria-hidden="true">
        {children}
      </span>

      {/* Real styled text smoothly revealed behind the moving pencil nib */}
      <span
        ref={visualRef}
        className="pencil-reveal-visual"
        style={phase === "idle" ? { clipPath: "inset(0 100% 0 0)" } : undefined}
        aria-hidden="true"
      >
        {children}
      </span>

      {/* Optional hand-drawn graphite/accent underline sketched by the pencil */}
      {underlineStroke && (
        <svg
          ref={underlineSvgRef}
          className="pencil-reveal-underline"
          viewBox="0 0 220 18"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <path
            ref={underlinePrimaryRef}
            d="M 3 11 C 54 4 118 14 176 7 C 194 5 208 6 217 8"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={phase === "done" ? 0 : 1}
          />
          <path
            ref={underlineSecondaryRef}
            d="M 18 15 C 74 11 136 16 202 12"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.52"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={phase === "done" ? 0 : 1}
          />
        </svg>
      )}

      {/* Animated pencil + subtle graphite dust sparks (mounted only while actively writing) */}
      {phase === "writing" && (
        <>
          <span className="pencil-reveal-sparks" aria-hidden="true">
            {Array.from({ length: SPARK_COUNT }, (_, idx) => (
              <span
                key={idx}
                ref={(el) => {
                  sparkRefs.current[idx] = el;
                }}
                className="pencil-reveal-spark"
                style={{ backgroundColor: palette.spark }}
              />
            ))}
          </span>
          <span ref={pencilRef} className="pencil-writer-actor" aria-hidden="true">
            <WritingPencilSvg size={32} palette={palette} />
          </span>
        </>
      )}

      {/* Screen-reader accessible text always available immediately */}
      <span className="pencil-reveal-accessible">{fullText}</span>
    </span>
  );
};

export default PencilWritingReveal;
