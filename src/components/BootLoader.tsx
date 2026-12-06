import { useCallback, useEffect, useRef, useState } from "react";
import { DesktopSketchScene, MobileSketchScene } from "./SketchLoaderArt";
import "./SketchLoader.css";

const CHECKLIST_ITEMS = [
  { label: "sharpening the 2B pencil", threshold: 18 },
  { label: "sketching ideas & pixels", threshold: 56 },
  { label: "opening the portfolio", threshold: 90 },
];

const SPIRAL_COILS = Array.from({ length: 11 }, (_, i) => i);

const BootLoader = ({ onDone }: { onDone?: () => void }) => {
  const [phase, setPhase] = useState<"loading" | "fading" | "gone">("loading");
  const [rawProgress, setRawProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  const finishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const triggerExit = useCallback((fast = false) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setRawProgress(1);
    setPhase("fading");

    const exitMs = fast ? 240 : reducedMotionRef.current ? 90 : 520;
    const t = window.setTimeout(() => {
      setPhase("gone");
      onDoneRef.current?.();
    }, exitMs);
    timersRef.current.push(t);
  }, []);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 767px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const syncMedia = () => {
      setIsMobile(mobileQuery.matches);
      setReducedMotion(motionQuery.matches);
    };

    syncMedia();
    mobileQuery.addEventListener("change", syncMedia);
    motionQuery.addEventListener("change", syncMedia);
    return () => {
      mobileQuery.removeEventListener("change", syncMedia);
      motionQuery.removeEventListener("change", syncMedia);
    };
  }, []);

  useEffect(() => {
    finishedRef.current = false;
    const isSmall = window.matchMedia("(max-width: 767px)").matches;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = prefersReduced ? 680 : isSmall ? 1900 : 2250;

    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      if (finishedRef.current) return;
      const linear = Math.min(1, (now - start) / duration);
      // Organic hand-drawing cadence: gentle speed variation like a real pen on paper
      const organic = prefersReduced
        ? linear
        : Math.max(0, Math.min(1, linear + 0.016 * Math.sin(linear * Math.PI * 3)));

      setRawProgress(organic);

      if (linear < 1) {
        frame = window.requestAnimationFrame(tick);
      } else {
        const settleDelay = prefersReduced ? 60 : 180;
        const t = window.setTimeout(() => triggerExit(false), settleDelay);
        timersRef.current.push(t);
      }
    };

    frame = window.requestAnimationFrame(tick);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") triggerExit(true);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
      window.removeEventListener("keydown", onKeyDown);
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [triggerExit]);

  if (phase === "gone") return null;

  const progress = Math.round(rawProgress * 100);

  const desktopStageLabel =
    progress < 32
      ? "Sharpening the 2B pencil..."
      : progress < 68
        ? "Sketching ideas onto paper..."
        : progress < 95
          ? "Adding the final doodles..."
          : "Notebook ready!";

  const mobileStageLabel =
    progress < 35
      ? "warming up the pencil..."
      : progress < 76
        ? "doodling the details..."
        : "flipping open the page!";

  const squiggleOffset = reducedMotion ? 0 : Math.max(0, 1 - Math.min(1, rawProgress * 1.45));
  const mobileWaveOffset = reducedMotion ? 0 : Math.max(0, 1 - rawProgress);

  return (
    <div
      className={`sketch-loader fixed inset-0 z-[10050] overflow-hidden ${
        isMobile ? "sketch-loader-is-mobile" : "sketch-loader-is-desktop"
      } ${phase === "fading" ? "sketch-loader-exit" : ""}`}
      role="status"
      aria-label="Preparing Sasithar's hand-drawn portfolio"
    >
      {/* Paper grain & subtle ruled notebook backdrop */}
      <div className="sketch-loader-paper" aria-hidden="true" />

      {!isMobile ? (
        /* ==================== DESKTOP STUDIO SKETCHBOOK SPREAD ==================== */
        <>
          <div className="sketch-loader-margin-rule" aria-hidden="true" />
          <div className="sketch-loader-binder" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          <div className="sketch-loader-shell">
            <header className="sketch-loader-header">
              <div className="sketch-loader-brand">
                <span className="sketch-loader-monogram" aria-hidden="true">
                  <svg viewBox="0 0 48 48" fill="none">
                    <path
                      d="M 24 5 C 36 4 44 13 43 24 C 44 35 35 44 23 43 C 11 44 4 35 5 24 C 4 13 13 5 24 5 Z"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 25 8 C 35 7 41 15 41 24 C 41 34 33 41 23 41"
                      stroke="currentColor"
                      strokeWidth="1.1"
                      strokeLinecap="round"
                      strokeDasharray="4 4"
                      opacity="0.55"
                    />
                  </svg>
                  <b>S</b>
                </span>
                <span className="sketch-loader-brand-copy">
                  <strong>SASITHAR</strong>
                  <span>sketchbook portfolio</span>
                </span>
              </div>

              <div className="sketch-loader-header-right">
                <span className="sketch-loader-live">
                  <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path
                      d="M 10 2 L 11.7 7.8 L 17.5 10 L 11.7 12.2 L 10 18 L 8.3 12.2 L 2.5 10 L 8.3 7.8 Z"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                  page 01 · drawing live
                </span>

                <button
                  type="button"
                  onClick={() => triggerExit(true)}
                  className="sketch-loader-skip"
                >
                  skip →
                </button>
              </div>
            </header>

            <main className="sketch-loader-main">
              <section className="sketch-loader-copy">
                <p className="sketch-loader-kicker">
                  <span className="sketch-loader-kicker-ring">01</span>
                  sketch · code · curiosity
                </p>

                <h1 className="sketch-loader-heading">
                  Ideas, drawn
                  <br />
                  to{" "}
                  <em className="sketch-loader-highlight">
                    <span
                      className="sketch-loader-highlight-wash"
                      style={{ transform: `scaleX(${reducedMotion ? 1 : Math.min(1, rawProgress * 1.4)})` }}
                      aria-hidden="true"
                    />
                    life.
                    <svg
                      className="sketch-loader-underline"
                      viewBox="0 0 180 22"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M 4 12 C 42 5 88 18 132 10 C 152 6 168 9 176 11"
                        pathLength={1}
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeDasharray={1}
                        strokeDashoffset={squiggleOffset}
                      />
                      <path
                        d="M 16 18 C 58 13 108 21 164 15"
                        pathLength={1}
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        opacity="0.6"
                        strokeDasharray={1}
                        strokeDashoffset={squiggleOffset}
                      />
                    </svg>
                  </em>
                </h1>

                <p className="sketch-loader-description">
                  Handmade mobile apps, playful AR worlds, and thoughtful code — sketched fresh from the desk.
                </p>

                <ul className="sketch-loader-checklist" aria-hidden="true">
                  {CHECKLIST_ITEMS.map((item) => {
                    const checked = reducedMotion || progress >= item.threshold;
                    return (
                      <li key={item.label} className={checked ? "is-checked" : ""}>
                        <span className="sketch-check-box">
                          <svg viewBox="0 0 22 22" fill="none">
                            <path
                              d="M 4 5 C 9 4 14 4 18 5 C 18.5 10 18 14 17.5 18 C 13 18.5 8 18 4.5 17.5 C 3.8 13 4 9 4 5 Z"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                            />
                            <path
                              className="sketch-check-tick"
                              d="M 6.5 11.5 L 10.2 15.2 L 17.5 6.5"
                              stroke="currentColor"
                              strokeWidth="2.3"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              pathLength={1}
                            />
                          </svg>
                        </span>
                        <span>{item.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <div className="sketch-loader-stage">
                <div className="sketch-loader-sheet">
                  <span className="sketch-tape sketch-tape-left" aria-hidden="true" />
                  <span className="sketch-tape sketch-tape-right" aria-hidden="true" />
                  <DesktopSketchScene progress={rawProgress} reducedMotion={reducedMotion} />
                  <span className="sketch-sheet-caption" aria-hidden="true">
                    fig. 01 — studio desk doodle
                  </span>
                </div>
              </div>
            </main>

            <footer className="sketch-loader-footer">
              <div className="sketch-loader-progress-heading">
                <span className="sketch-loader-stage-label">{desktopStageLabel}</span>
                <span className="sketch-loader-percent">
                  {String(progress).padStart(2, "0")}
                  <small>%</small>
                </span>
              </div>

              {/* Hand-sketched cross-hatched progress bar */}
              <div
                className="sketch-loader-bar-wrap"
                role="progressbar"
                aria-label="Portfolio loading progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <svg
                  className="sketch-loader-bar-svg"
                  viewBox="0 0 600 22"
                  preserveAspectRatio="none"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <pattern
                      id="sketch-hatch-fill"
                      width="10"
                      height="10"
                      patternUnits="userSpaceOnUse"
                      patternTransform="rotate(28)"
                    >
                      <rect width="10" height="10" fill="var(--sketch-bar-wash)" />
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="10"
                        stroke="var(--sketch-accent)"
                        strokeWidth="2.2"
                        opacity="0.72"
                      />
                    </pattern>
                    <clipPath id="sketch-bar-clip">
                      <rect x="4" y="4" width={Math.max(0, rawProgress * 592)} height="14" rx="5" />
                    </clipPath>
                  </defs>

                  {/* Filled hand-shaded pencil hatch */}
                  <rect
                    x="4"
                    y="4"
                    width="592"
                    height="14"
                    rx="5"
                    fill="url(#sketch-hatch-fill)"
                    clipPath="url(#sketch-bar-clip)"
                  />

                  {/* Wobbly hand-drawn outer bar outline (two loose pencil passes) */}
                  <path
                    d="M 6 6 C 148 3.5 320 6.5 468 4.5 C 520 4 566 5 595 6 C 597 10 596 14 594 17 C 446 19 294 16 148 18.5 C 94 19 42 18 6 17 C 4 13 4.5 9 6 6 Z"
                    stroke="var(--sketch-ink)"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 10 7.5 C 195 5.5 405 7.5 591 7"
                    stroke="var(--sketch-ink)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    opacity="0.35"
                  />
                </svg>
              </div>

              <div className="sketch-loader-footer-note">
                <span>drawn with intention · opened with curiosity</span>
                <span>sheet 01 / 01</span>
              </div>
            </footer>
          </div>
        </>
      ) : (
        /* ==================== MOBILE POCKET SPIRAL SKETCHPAD ==================== */
        <div className="sketch-mobile-shell">
          {/* Top coiled spiral notebook wire binding */}
          <div className="sketch-mobile-spiral" aria-hidden="true">
            <svg viewBox="0 0 360 32" preserveAspectRatio="none" fill="none">
              {SPIRAL_COILS.map((coil) => {
                const cx = 20 + coil * 32;
                return (
                  <g key={coil}>
                    <ellipse
                      cx={cx}
                      cy="22"
                      rx="5.2"
                      ry="4.2"
                      fill="var(--sketch-hole-fill)"
                      stroke="var(--sketch-ink-soft)"
                      strokeWidth="1.3"
                    />
                    <path
                      d={`M ${cx - 3.5} 21 C ${cx - 6} 9 ${cx + 5} 3 ${cx + 4.5} 13 C ${cx + 4} 18 ${cx + 1.5} 22 ${cx - 1} 23`}
                      stroke="var(--sketch-ink)"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <header className="sketch-mobile-header">
            <div className="sketch-mobile-brand">
              <span className="sketch-mobile-stamp" aria-hidden="true">
                S
              </span>
              <span className="sketch-mobile-brand-text">
                <strong>sasithar</strong>
                <span>pocket sketchbook</span>
              </span>
            </div>

            <div className="sketch-mobile-header-right">
              <span className="sketch-mobile-page">p. 01</span>
              <button
                type="button"
                onClick={() => triggerExit(true)}
                className="sketch-loader-skip sketch-mobile-skip"
              >
                skip →
              </button>
            </div>
          </header>

          <main className="sketch-mobile-main">
            <div className="sketch-mobile-art-frame">
              <MobileSketchScene progress={rawProgress} reducedMotion={reducedMotion} />
            </div>

            <div className="sketch-mobile-copy">
              <h1 className="sketch-mobile-heading">
                Drawing it{" "}
                <em className="sketch-loader-highlight">
                  <span
                    className="sketch-loader-highlight-wash"
                    style={{ transform: `scaleX(${reducedMotion ? 1 : Math.min(1, rawProgress * 1.35)})` }}
                    aria-hidden="true"
                  />
                  up...
                  <svg
                    className="sketch-loader-underline"
                    viewBox="0 0 120 18"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 4 10 C 32 4 68 15 114 8"
                      pathLength={1}
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={1}
                      strokeDashoffset={squiggleOffset}
                    />
                  </svg>
                </em>
              </h1>
              <p className="sketch-mobile-stage-note">{mobileStageLabel}</p>
            </div>
          </main>

          <footer className="sketch-mobile-footer">
            <div className="sketch-mobile-progress-meta">
              <span>sketch · code · craft</span>
              <span className="sketch-mobile-percent">
                {String(progress).padStart(2, "0")}
                <small>%</small>
              </span>
            </div>

            {/* Hand-drawn wavy scribble progress line for mobile */}
            <div
              className="sketch-mobile-wave-bar"
              role="progressbar"
              aria-label="Portfolio loading progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <svg viewBox="0 0 320 24" preserveAspectRatio="none" fill="none" aria-hidden="true">
                {/* Faint pencil guide line */}
                <path
                  d="M 6 13 Q 22 6 38 13 T 70 13 T 102 13 T 134 13 T 166 13 T 198 13 T 230 13 T 262 13 T 294 13 L 314 12"
                  stroke="var(--sketch-ink-faint)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                {/* Live-drawing colored pencil scribble wave */}
                <path
                  d="M 6 13 Q 22 6 38 13 T 70 13 T 102 13 T 134 13 T 166 13 T 198 13 T 230 13 T 262 13 T 294 13 L 314 12"
                  pathLength={1}
                  stroke="var(--sketch-accent)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray={1}
                  strokeDashoffset={mobileWaveOffset}
                />
              </svg>
            </div>

            <div className="sketch-mobile-footer-note">
              <span>hand-drawn on paper</span>
              <span>01 / 01</span>
            </div>
          </footer>

          {/* Decorative folded paper dog-ear corner */}
          <span className="sketch-mobile-dogear" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};

export default BootLoader;
