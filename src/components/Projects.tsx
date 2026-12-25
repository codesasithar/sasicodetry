import { useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink, Github, Info, Terminal } from "lucide-react";
import MobileTypingReveal from "@/components/MobileTypingReveal";
import PushPin, { getPinColorForTone } from "@/components/PushPin";
import GameProjectVideo from "@/components/GameProjectVideo";
import ExcelProGallery from "@/components/ExcelProGallery";
import ScanYouGallery from "@/components/ScanYouGallery";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PORTFOLIO_PROJECTS,
  type PortfolioProject,
  type ProjectCategory,
  type ProjectId,
} from "@/data/projects";

type StickyNoteTone = "gold" | "cyan" | "coral" | "mint" | "lavender" | "peach";
type FilterCategory = "All" | ProjectCategory;

const PROJECT_NOTE_TONES: Record<ProjectId, StickyNoteTone> = {
  scanyou: "cyan",
  "forex-api": "gold",
  excelpro: "mint",
  "angel-eyes": "coral",
  "indian-roads": "peach",
  "boys-game": "lavender",
  "oculus-vr": "gold",
};

const FILTER_CATEGORIES: FilterCategory[] = ["All", "AI/ML", "Mobile", "Backend", "AR/VR", "Gaming"];

const Projects = () => {
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("All");

  const visibleProjects = useMemo(
    () =>
      activeCategory === "All"
        ? PORTFOLIO_PROJECTS
        : PORTFOLIO_PROJECTS.filter((project) => project.category === activeCategory),
    [activeCategory],
  );

  const scrollToContact = () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("contact")?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <section id="projects" className="section-container">
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="mb-8 text-center sm:mb-10">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Selected builds / 2020—2026</span>
          </div>
          <h2 className="mb-4 text-3xl font-bold sm:mb-5 sm:text-4xl md:text-5xl">
            <MobileTypingReveal>
              Projects &amp; <span className="text-primary">Builds</span>
            </MobileTypingReveal>
          </h2>
          <p className="glass-bg mx-auto mb-0 inline-block max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            <MobileTypingReveal startDelay={180}>
              A working archive of AI/ML tools, mobile products, immersive AR/VR experiments, games, and backend systems
            </MobileTypingReveal>
          </p>
        </div>

        {/* Category Filter Bar */}
        <div
          className="mb-8 flex flex-wrap items-center justify-center gap-2 sm:mb-10"
          role="tablist"
          aria-label="Filter projects and builds by category"
        >
          {FILTER_CATEGORIES.map((category) => {
            const count =
              category === "All"
                ? PORTFOLIO_PROJECTS.length
                : PORTFOLIO_PROJECTS.filter((project) => project.category === category).length;
            const isSelected = activeCategory === category;

            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveCategory(category)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/70 bg-card/70 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                <span>{category}</span>
                <span
                  className={`font-mono text-[11px] ${
                    isSelected ? "opacity-85" : "text-muted-foreground/75"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Projects & Builds Sticky Notes Grid */}
        <div className="project-notes-grid grid grid-cols-1 gap-x-7 gap-y-9 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProjects.map((project, index) => {
            const Icon = project.icon;
            const tone = PROJECT_NOTE_TONES[project.id] ?? "gold";
            const originalIndex = PORTFOLIO_PROJECTS.findIndex((item) => item.id === project.id);
            const displayNumber = String(originalIndex + 1).padStart(2, "0");

            return (
              <article
                key={project.id}
                data-tone={tone}
                className="project-sticky-note group h-full flex flex-col"
                style={{ animationDelay: `${index * 0.08}s` }}
              >
                <PushPin
                  color={getPinColorForTone(tone, originalIndex)}
                  size={28}
                  className="project-note-pin"
                />

                {/* Project Icon & Category Stamp */}
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="project-note-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-lg">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <span className="project-note-category rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em]">
                      {project.category}
                    </span>
                  </div>
                  <span className="project-note-index font-mono text-xs font-semibold" aria-hidden="true">
                    {displayNumber}
                  </span>
                </div>

                {/* Project Content */}
                <div className="flex-1">
                  <h3 className="project-note-title mb-2.5 text-xl font-bold leading-snug">
                    {project.title}
                  </h3>
                  <p className="project-note-desc mb-3.5 text-sm leading-relaxed sm:text-[0.95rem]">
                    {project.description}
                  </p>
                  {project.cardFeatures && project.cardFeatures.length > 0 && (
                    <ul className="project-note-features mb-4 space-y-2 text-[0.82rem] leading-snug sm:text-[0.85rem]">
                      {project.cardFeatures.map((feature) => (
                        <li key={feature.title} className="flex items-start gap-2">
                          <span className="project-note-bullet mt-1 shrink-0 text-[10px]" aria-hidden="true">
                            ●
                          </span>
                          <span>
                            <strong className="project-note-feature-title font-bold">
                              {feature.title}:
                            </strong>{" "}
                            {feature.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {project.media === "scanyou-gallery" && <ScanYouGallery />}
                  {project.media === "excelpro-gallery" && <ExcelProGallery />}
                  {project.media === "boys-video" && <GameProjectVideo />}
                </div>

                {/* Technologies */}
                {project.technologies.length > 0 && (
                  <div className="mb-5 mt-2">
                    <div className="flex flex-wrap gap-1.5">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="project-note-tag rounded-full px-2.5 py-1 text-xs font-medium"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Project Actions */}
                <div className="project-note-actions flex flex-wrap items-center gap-3 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="project-note-action-btn inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  >
                    <Info className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    <span>View Details</span>
                  </button>

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-note-action-live inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                    >
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      <span>Live App</span>
                    </a>
                  )}

                  {project.sourceUrl && (
                    <a
                      href={project.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="project-note-action-source inline-flex items-center rounded-sm px-1 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                    >
                      <Github className="mr-1.5 h-4 w-4" aria-hidden="true" />
                      <span>Source</span>
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Footer Nudge */}
        <div className="mt-12 border-t border-border/70 pt-6 text-center text-sm text-muted-foreground">
          More experiments are always in progress.{" "}
          <button
            type="button"
            onClick={scrollToContact}
            className="font-medium text-primary transition-colors hover:text-primary-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            Let&apos;s build something useful.
          </button>
        </div>
      </div>

      <Dialog open={!!selectedProject} onOpenChange={(open) => { if (!open) setSelectedProject(null); }}>
        {selectedProject && (
          <DialogContent className="z-[100000] max-h-[85vh] max-w-2xl overflow-y-auto border-border bg-card text-card-foreground shadow-2xl">
            <DialogHeader>
              <div className="mb-2 flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <selectedProject.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent">
                  {selectedProject.category}
                </span>
              </div>
              <DialogTitle className="text-2xl font-bold text-foreground">
                {selectedProject.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {selectedProject.description}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 pt-2">
              {selectedProject.featureSections && selectedProject.featureSections.length > 0 ? (
                <div className="space-y-4">
                  {selectedProject.featureSections.map((section) => (
                    <div
                      key={section.heading}
                      className="rounded-xl border border-border/70 bg-secondary/35 p-4"
                    >
                      <h4 className="mb-2.5 text-xs font-bold uppercase tracking-[0.12em] text-primary">
                        {section.heading}
                      </h4>
                      <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                        {section.items.map((item) => (
                          <li key={item.title} className="flex items-start gap-2.5">
                            <span className="mt-1 shrink-0 text-primary" aria-hidden="true">
                              ▸
                            </span>
                            <span>
                              <strong className="font-semibold text-foreground">{item.title}:</strong>{" "}
                              {item.detail}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                selectedProject.highlights.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Key Highlights
                    </h4>
                    <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                      {selectedProject.highlights.map((highlight) => (
                        <li key={highlight} className="flex items-start gap-2.5">
                          <span className="mt-1 text-primary" aria-hidden="true">▸</span>
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              )}

              {selectedProject.media === "scanyou-gallery" && <ScanYouGallery compact={false} />}
              {selectedProject.media === "excelpro-gallery" && <ExcelProGallery />}
              {selectedProject.media === "boys-video" && <GameProjectVideo />}

              {selectedProject.technologies.length > 0 && (
                <div>
                  <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Tech Stack
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedProject.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(selectedProject.liveUrl || selectedProject.sourceUrl) && (
                <div className="flex flex-wrap gap-3 border-t border-border pt-4">
                  {selectedProject.liveUrl && (
                    <a
                      href={selectedProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tech inline-flex items-center gap-2 text-sm"
                    >
                      Open Live App
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  {selectedProject.sourceUrl && (
                    <a
                      href={selectedProject.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Github className="h-4 w-4" aria-hidden="true" />
                      View Source
                    </a>
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
};

export default Projects;
