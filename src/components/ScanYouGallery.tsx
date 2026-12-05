const screenshots = [
  {
    src: "/images/scanyou/workspace-landing.png",
    alt: "ScanYou private cloud workspace sign-in screen with 4 on-device AI studio launchers",
    label: "Workspace launcher",
  },
  {
    src: "/images/scanyou/alzheimer-studio.png",
    alt: "ScanYou Early Alzheimer's MRI Prediction studio with 3-model CNN ensemble and upload dropzone",
    label: "Alzheimer's MRI AI",
  },
  {
    src: "/images/scanyou/retinopathy-studio.png",
    alt: "ScanYou Diabetic Retinopathy Fundus AI studio with 5-stage ICDR grading and CAM overlay",
    label: "Retinopathy AI",
  },
  {
    src: "/images/scanyou/ckd-analysis.png",
    alt: "ScanYou live on-device CKD Kidney AI analysis showing score 1.000, eGFR 17 G4, and plain-language summary",
    label: "CKD live inference",
  },
  {
    src: "/images/scanyou/sepsis-analysis.png",
    alt: "ScanYou live on-device Sepsis ICU AI temporal analysis showing 3-model ensemble score and qSOFA/SIRS metrics",
    label: "Sepsis ICU AI",
  },
  {
    src: "/images/scanyou/how-it-works.png",
    alt: "ScanYou interactive How it works walkthrough with four feature guide cards",
    label: "How it works",
  },
];

const ScanYouGallery = ({ compact = true }: { compact?: boolean }) => (
  <section className={compact ? "mt-5 mb-5" : "mt-2"} aria-label="ScanYou app screenshots">
    <h4 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
      App screenshots
    </h4>
    <div className={compact ? "grid grid-cols-2 gap-2" : "grid grid-cols-2 sm:grid-cols-3 gap-3"}>
      {screenshots.map((screenshot) => (
        <figure
          key={screenshot.src}
          className="overflow-hidden rounded-lg border border-border/60 bg-card/70"
        >
          <a
            href={screenshot.src}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open full-size screenshot: ${screenshot.label}`}
            className="block overflow-hidden"
          >
            <img
              src={screenshot.src}
              alt={screenshot.alt}
              loading="lazy"
              decoding="async"
              className="aspect-[16/10] w-full object-cover object-top transition-transform duration-300 hover:scale-[1.03]"
            />
          </a>
          <figcaption className="truncate px-1.5 py-1.5 text-center text-[10px] font-medium leading-tight text-muted-foreground sm:px-2 sm:text-xs">
            {screenshot.label}
          </figcaption>
        </figure>
      ))}
    </div>
  </section>
);

export default ScanYouGallery;
