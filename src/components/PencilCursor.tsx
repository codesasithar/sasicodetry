import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_THEME_ID,
  getThemeConfig,
  normalizeThemeId,
  type ThemeId,
} from "@/lib/themes";

interface TrailPoint {
  x: number;
  y: number;
  born: number;
  width: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
}

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="radio"], [role="tab"], summary, label[for], .cursor-pointer';
const TEXT_INPUT_SELECTOR = 'input, textarea, select, [contenteditable="true"]';
const TRAIL_LIFETIME_MS = 380;

const PencilCursor = () => {
  const [enabled, setEnabled] = useState(false);
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    if (typeof document === "undefined") return DEFAULT_THEME_ID;
    return normalizeThemeId(document.documentElement.getAttribute("data-theme"));
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pencilRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLSpanElement | null>(null);
  const paletteRef = useRef(getThemeConfig(themeId).pencil);

  useEffect(() => {
    paletteRef.current = getThemeConfig(themeId).pencil;
  }, [themeId]);

  useEffect(() => {
    const syncTheme = (event?: Event) => {
      const detail = (event as CustomEvent<ThemeId> | undefined)?.detail;
      const nextId = normalizeThemeId(
        detail ?? document.documentElement.getAttribute("data-theme")
      );
      setThemeId(nextId);
    };

    syncTheme();
    window.addEventListener("portfolio-theme-change", syncTheme);
    return () => window.removeEventListener("portfolio-theme-change", syncTheme);
  }, []);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine) and (hover: hover)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncPreference = () => {
      const active = finePointer.matches && !reducedMotion.matches;
      setEnabled(active);
      document.documentElement.classList.toggle("has-pencil-cursor", active);
    };

    syncPreference();
    finePointer.addEventListener("change", syncPreference);
    reducedMotion.addEventListener("change", syncPreference);
    return () => {
      finePointer.removeEventListener("change", syncPreference);
      reducedMotion.removeEventListener("change", syncPreference);
      document.documentElement.classList.remove("has-pencil-cursor");
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const pencil = pencilRef.current;
    const halo = haloRef.current;
    if (!canvas || !pencil || !halo) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let targetX = -120;
    let targetY = -120;
    let currentX = -120;
    let currentY = -120;
    let tiltAngle = 0;
    let visible = false;
    let isHovering = false;
    let isPressed = false;
    let frame = 0;

    const trail: TrailPoint[] = [];
    const sparks: SparkParticle[] = [];

    const scheduleRender = () => {
      if (!frame) frame = window.requestAnimationFrame(render);
    };

    const spawnSparks = (x: number, y: number, count: number) => {
      const now = performance.now();
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.65;
        const speed = 1.1 + Math.random() * 2.1;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          born: now,
          life: 280 + Math.random() * 190,
          size: 1.5 + Math.random() * 1.6,
        });
      }
      scheduleRender();
    };

    const render = (now: number) => {
      frame = 0;

      // Smoothly follow pointer while keeping the tip crisp & responsive
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.42;
      currentY += dy * 0.42;

      const targetTilt = Math.max(-18, Math.min(18, dx * 0.65));
      tiltAngle += (targetTilt - tiltAngle) * 0.24;

      const pressAngle = isPressed ? -11 : isHovering ? -5 : 0;
      const pressScale = isPressed ? 0.92 : isHovering ? 1.07 : 1;

      pencil.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) rotate(${(tiltAngle + pressAngle).toFixed(2)}deg) scale(${pressScale})`;
      pencil.dataset.visible = visible ? "true" : "false";
      pencil.dataset.hover = isHovering ? "true" : "false";
      pencil.dataset.pressed = isPressed ? "true" : "false";

      halo.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) scale(${isPressed ? 0.72 : isHovering ? 1.25 : 0.6})`;
      halo.dataset.visible = visible && (isHovering || isPressed) ? "true" : "false";

      // Clear & draw fading pencil sketch trail + click sparks
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      while (trail.length > 0 && now - trail[0].born > TRAIL_LIFETIME_MS) {
        trail.shift();
      }

      const palette = paletteRef.current;

      if (trail.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < trail.length; i += 1) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const age = (now - curr.born) / TRAIL_LIFETIME_MS;
          const alpha = Math.max(0, 1 - age);
          if (alpha <= 0.01) continue;

          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = palette.trail;
          ctx.globalAlpha = alpha * (isPressed ? 0.95 : 0.72);
          ctx.lineWidth = Math.max(0.8, curr.width * alpha);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const spark = sparks[i];
        const age = (now - spark.born) / spark.life;
        if (age >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vy += 0.06;
        ctx.beginPath();
        ctx.fillStyle = palette.spark;
        ctx.globalAlpha = 1 - age;
        ctx.arc(spark.x, spark.y, spark.size * (1 - age * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const stillMoving =
        Math.abs(dx) > 0.2 ||
        Math.abs(dy) > 0.2 ||
        Math.abs(tiltAngle) > 0.15 ||
        trail.length > 0 ||
        sparks.length > 0;

      if (stillMoving) {
        frame = window.requestAnimationFrame(render);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;

      if (target?.closest(TEXT_INPUT_SELECTOR)) {
        visible = false;
        isHovering = false;
        document.documentElement.classList.remove("has-pencil-cursor");
        scheduleRender();
        return;
      }

      document.documentElement.classList.add("has-pencil-cursor");
      targetX = event.clientX;
      targetY = event.clientY;
      isHovering = Boolean(target?.closest(INTERACTIVE_SELECTOR));

      if (!visible) {
        visible = true;
        currentX = targetX;
        currentY = targetY;
      }

      const last = trail[trail.length - 1];
      const dist = last ? Math.hypot(targetX - last.x, targetY - last.y) : 99;
      if (dist >= 3) {
        const strokeWidth = isPressed
          ? 3.4
          : Math.max(1.3, Math.min(2.6, 2.8 - dist * 0.03));
        trail.push({
          x: targetX,
          y: targetY,
          born: performance.now(),
          width: strokeWidth,
        });
        if (trail.length > 42) trail.shift();
      }

      scheduleRender();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest(TEXT_INPUT_SELECTOR)) return;
      isPressed = true;
      targetX = event.clientX;
      targetY = event.clientY;
      spawnSparks(event.clientX, event.clientY, 6);
      scheduleRender();
    };

    const onPointerUp = () => {
      isPressed = false;
      scheduleRender();
    };

    const onPointerLeave = () => {
      visible = false;
      isPressed = false;
      isHovering = false;
      scheduleRender();
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const palette = getThemeConfig(themeId).pencil;

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pencil-cursor-canvas"
        aria-hidden="true"
      />
      <span
        ref={haloRef}
        className="pencil-cursor-halo"
        style={{
          borderColor: palette.halo,
          boxShadow: `0 0 18px ${palette.halo}`,
        }}
        aria-hidden="true"
      />
      <div
        ref={pencilRef}
        className="pencil-cursor-pointer"
        aria-hidden="true"
      >
        {/* Tip sits cleanly at SVG (2, 34) which maps directly to pointer hotspot (0, 0) */}
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="pencil-cursor-svg"
        >
          {/* Subtle drop shadow under the pencil */}
          <g filter="url(#pencil-shadow)">
            {/* Eraser cap */}
            <path
              d="M27.6 3.2L32.8 8.4C33.8 9.4 33.8 11 32.8 12L30.4 14.4L21.6 5.6L24 3.2C25 2.2 26.6 2.2 27.6 3.2Z"
              fill={palette.eraser}
            />
            {/* Metallic ferrule */}
            <path
              d="M21.6 5.6L30.4 14.4L28.1 16.7L19.3 7.9L21.6 5.6Z"
              fill={palette.ferrule}
            />
            <path
              d="M20.4 6.8L29.2 15.6"
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="0.9"
            />
            {/* Faceted pencil barrel (3 shaded facets for tactile 3D look) */}
            <path
              d="M19.3 7.9L22.2 10.8L9.8 23.2L6.9 20.3L19.3 7.9Z"
              fill={palette.barrelLight}
            />
            <path
              d="M22.2 10.8L25.2 13.8L12.8 26.2L9.8 23.2L22.2 10.8Z"
              fill={palette.barrelMain}
            />
            <path
              d="M25.2 13.8L28.1 16.7L15.7 29.1L12.8 26.2L25.2 13.8Z"
              fill={palette.barrelDark}
            />
            {/* Sharpened wood cone */}
            <path
              d="M6.9 20.3L15.7 29.1L5.4 32.8L3.2 30.6L6.9 20.3Z"
              fill={palette.wood}
            />
            {/* Colored lead / graphite nib */}
            <path
              d="M3.2 30.6L5.4 32.8L1.8 34.2L3.2 30.6Z"
              fill={palette.tip}
            />
          </g>
          <defs>
            <filter id="pencil-shadow" x="0" y="0" width="36" height="36" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="rgba(0,0,0,0.35)" />
            </filter>
          </defs>
        </svg>
      </div>
    </>
  );
};

export default PencilCursor;
