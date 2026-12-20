import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ExternalLink, Maximize2, X } from "lucide-react";

interface ScanYouScreenshot {
  src: string;
  alt: string;
  label: string;
  tag: string;
  caption: string;
}

const screenshots: ScanYouScreenshot[] = [
  {
    src: "/images/scanyou/anatomy-3d-body.png",
    alt: "ScanYou Three.js PBR 3D Écorché and Organ Studio showing 128 anatomical structures, layer toggles, and Left Kidney clinical details",
    label: "3D Écorché Studio",
    tag: "Three.js PBR",
    caption:
      "Full-body interactive 3D écorché & visceral organ studio with 128 BodyParts3D structures, layer toggles, and clinical structure details.",
  },
  {
    src: "/images/scanyou/scanai-auto.png",
    alt: "ScanYou ScanAI Auto universal on-device dropzone over a Clinical White MRI backdrop with five Health Checks and five 3D Atlases",
    label: "ScanAI Auto",
    tag: "Smart Intake",
    caption:
      "Universal on-device intake supporting brain MRIs, chest X-rays, retinal photos, lab reports, and ICU vitals with Patient/Clinician mode switching.",
  },
  {
    src: "/images/scanyou/brain-3d-atlas.png",
    alt: "ScanYou 3D Human Brain Atlas in Glass and Memory mode highlighting the Hippocampus with Cortex Opacity and Alzheimer's Stage Preview controls",
    label: "3D Brain Atlas",
    tag: "Neuroanatomy",
    caption:
      "Translucent Glass/Memory 3D neuroanatomy studio revealing the Hippocampus and limbic core alongside Alzheimer's stage progression previews.",
  },
  {
    src: "/images/scanyou/eye-3d-atlas.png",
    alt: "ScanYou 3D Human Eye Atlas in Sagittal Cut showing translucent sclera, extraocular muscles, DR Severity Preview, and Macula details",
    label: "3D Eye Atlas",
    tag: "Ophthalmology",
    caption:
      "Interactive 3D ophthalmology studio in Sagittal Cut with adjustable Sclera transparency, diabetic retinopathy severity stages, and macula inspection.",
  },
  {
    src: "/images/scanyou/chest-xray-ai.png",
    alt: "ScanYou Chest X-Ray Check studio with frontal radiograph upload alongside an on-device risk gauge, Patient and Clinician tabs, and Doctor-Ready PDF export",
    label: "Chest X-Ray AI",
    tag: "18 Patterns",
    caption:
      "On-device frontal Chest X-Ray screening across 18 lung, heart, and pleural patterns with plain-language guidance, doctor questions, and PDF export.",
  },
  {
    src: "/images/scanyou/care-plans.png",
    alt: "ScanYou personalized Care Plans workspace with Patient and Clinician tabs, medical solution pathways, confirmation tests, and a doctor checklist",
    label: "Care Plans",
    tag: "Care Path",
    caption:
      "Personalized clinical care pathways combining suggested medical solutions, confirmation tests, daily care habits, red flags, and a doctor checklist.",
  },
];

const ScanYouGallery = ({ compact = true }: { compact?: boolean }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activeShot = screenshots[activeIndex];
  const lightboxShot = lightboxIndex !== null ? screenshots[lightboxIndex] : null;

  const stepActive = useCallback((delta: number) => {
    setActiveIndex((prev) => (prev + delta + screenshots.length) % screenshots.length);
  }, []);

  const stepLightbox = useCallback((delta: number) => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev + delta + screenshots.length) % screenshots.length,
    );
  }, []);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setLightboxIndex(null);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        stepLightbox(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepLightbox(-1);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [lightboxIndex, stepLightbox]);

  const lightbox =
    lightboxShot !== null && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`ScanYou screenshot preview: ${lightboxShot.label}`}
            className="fixed inset-0 z-[100050] flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-md sm:p-6"
            onClick={() => setLightboxIndex(null)}
          >
            <div
              className="relative flex w-full max-w-5xl flex-col gap-3 rounded-2xl border border-white/15 bg-slate-950/95 p-3 text-slate-100 shadow-2xl sm:p-5"
              onClick={(event) => event.stopPropagation()}
            >
              {/* Lightbox Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="rounded-full border border-cyan-400/30 bg-cyan-400/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-200">
                    {lightboxShot.tag}
                  </span>
                  <h3 className="truncate text-sm font-semibold text-white sm:text-base">
                    {lightboxShot.label}
                  </h3>
                  <span className="shrink-0 font-mono text-xs text-slate-400">
                    {lightboxIndex + 1} / {screenshots.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={lightboxShot.src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Full image</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(null)}
                    aria-label="Close screenshot preview"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Lightbox Image Stage */}
              <div className="relative overflow-hidden rounded-xl border border-white/10 bg-slate-900">
                <img
                  src={lightboxShot.src}
                  alt={lightboxShot.alt}
                  width={1024}
                  height={640}
                  className="mx-auto aspect-[16/10] max-h-[65vh] w-full object-contain"
                />

                <button
                  type="button"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous screenshot"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => stepLightbox(1)}
                  aria-label="Next screenshot"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-slate-950/75 text-white shadow-lg backdrop-blur-sm transition-colors hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Caption + Filmstrip */}
              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                {lightboxShot.caption}
              </p>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {screenshots.map((shot, idx) => {
                  const isCurrent = idx === lightboxIndex;
                  return (
                    <button
                      key={shot.src}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`View ${shot.label}`}
                      aria-current={isCurrent ? "true" : undefined}
                      className={`group/thumb overflow-hidden rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        isCurrent
                          ? "border-cyan-400 ring-1 ring-cyan-400/60"
                          : "border-white/15 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={shot.src}
                        alt=""
                        width={1024}
                        height={640}
                        loading="lazy"
                        decoding="async"
                        className="aspect-[16/10] w-full object-cover object-top"
                      />
                      <span className="block truncate bg-slate-900/90 px-1.5 py-1 text-center text-[10px] font-medium text-slate-200">
                        {shot.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <section className={compact ? "mt-5 mb-5" : "mt-2 mb-4"} aria-label="ScanYou app screenshots">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          App screenshots
        </h4>
        <span className="font-mono text-[11px] font-medium text-muted-foreground/85">
          {compact ? `${activeIndex + 1} / ${screenshots.length}` : `${screenshots.length} live views`}
        </span>
      </div>

      {compact ? (
        <div className="space-y-2">
          {/* Interactive Featured Preview */}
          <figure className="overflow-hidden rounded-xl border border-border/60 bg-card/70">
            <div className="relative">
              <button
                type="button"
                onClick={() => setLightboxIndex(activeIndex)}
                aria-label={`Inspect ${activeShot.label} screenshot full size`}
                className="group/hero relative block w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <img
                  src={activeShot.src}
                  alt={activeShot.alt}
                  width={1024}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover object-top transition-transform duration-300 group-hover/hero:scale-[1.02] motion-reduce:transition-none motion-reduce:transform-none"
                />
                <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold text-white opacity-90 shadow-sm backdrop-blur-sm transition-opacity group-hover/hero:opacity-100">
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                  <span>Inspect</span>
                </span>
              </button>
            </div>

            <figcaption className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
              <span className="min-w-0 truncate">
                <span className="font-semibold">{activeShot.label}</span>
                <span className="mx-1.5 opacity-45">·</span>
                <span className="text-[11px] opacity-80">{activeShot.tag}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => stepActive(-1)}
                  aria-label="Previous ScanYou screenshot"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-current/15 bg-black/5 transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepActive(1)}
                  aria-label="Next ScanYou screenshot"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-current/15 bg-black/5 transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            </figcaption>
          </figure>

          {/* 3x2 Interactive Thumbnail Switcher */}
          <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Choose ScanYou screenshot">
            {screenshots.map((screenshot, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={screenshot.src}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  onDoubleClick={() => setLightboxIndex(idx)}
                  aria-label={`Show ${screenshot.label}`}
                  className={`group/mini overflow-hidden rounded-md border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/50 shadow-sm"
                      : "border-black/15 opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={screenshot.src}
                    alt=""
                    width={1024}
                    height={640}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/10] w-full object-cover object-top"
                  />
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {screenshots.map((screenshot, idx) => (
            <figure
              key={screenshot.src}
              className="group/shot overflow-hidden rounded-xl border border-border/60 bg-card/75 transition-colors hover:border-primary/40"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Open full-size screenshot: ${screenshot.label}`}
                className="relative block w-full overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <img
                  src={screenshot.src}
                  alt={screenshot.alt}
                  width={1024}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover object-top transition-transform duration-300 group-hover/shot:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                />
                <span className="pointer-events-none absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/75 text-white opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover/shot:opacity-100 group-focus-visible/shot:opacity-100">
                  <Maximize2 className="h-3 w-3" aria-hidden="true" />
                </span>
              </button>
              <figcaption className="flex flex-col gap-0.5 px-2.5 py-2 text-left">
                <span className="truncate text-xs font-semibold leading-tight text-foreground/90">
                  {screenshot.label}
                </span>
                <span className="truncate text-[10px] font-medium leading-tight text-muted-foreground">
                  {screenshot.tag}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {lightbox}
    </section>
  );
};

export default ScanYouGallery;
