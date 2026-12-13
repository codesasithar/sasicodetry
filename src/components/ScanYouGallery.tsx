const screenshots = [
  {
    src: "/images/scanyou/workspace-home.png",
    alt: "ScanYou Clinical White workspace dashboard with ScanAI Auto uploader, summary cards, daily preventive habits, and 3D anatomy atlas entry",
    label: "Workspace home",
  },
  {
    src: "/images/scanyou/scanai-auto.png",
    alt: "ScanYou ScanAI Auto universal on-device dropzone for brain MRIs, eye photos, lab reports, and ICU vitals files",
    label: "ScanAI Auto",
  },
  {
    src: "/images/scanyou/anatomy-3d-body.png",
    alt: "ScanYou interactive 3D Human Anatomy full-body viewer with organ highlighting and scan localization panel",
    label: "3D Human Anatomy",
  },
  {
    src: "/images/scanyou/brain-3d-atlas.png",
    alt: "ScanYou interactive 3D Brain Atlas highlighting the Hippocampus and Temporal Lobe with condition walkthrough",
    label: "3D Brain Atlas",
  },
  {
    src: "/images/scanyou/ckd-analysis.png",
    alt: "ScanYou Kidney Health Check showing populated lab inputs alongside an on-device risk gauge and plain-language summary",
    label: "Kidney AI check",
  },
  {
    src: "/images/scanyou/retinopathy-studio.png",
    alt: "ScanYou Eye Scan Check studio with retinal photo upload and embedded interactive 3D Ophthalmology Atlas",
    label: "Eye AI & 3D Atlas",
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
