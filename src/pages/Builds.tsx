import { useState } from "react";
import { ArrowUpRight, ExternalLink, Github, Info, Terminal } from "lucide-react";
import { Link } from "react-router-dom";
import Navigation from "@/components/Navigation";
import MatrixBackground from "@/components/MatrixBackground";
import ScrollToTop from "@/components/ScrollToTop";
import ScrollRobot from "@/components/ScrollRobot";
import MobileTypingReveal from "@/components/MobileTypingReveal";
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
import { PORTFOLIO_PROJECTS, type PortfolioProject } from "@/data/projects";

const Builds = () => {
  const [selectedBuild, setSelectedBuild] = useState<PortfolioProject | null>(null);

  return (
    <>
      <MatrixBackground />
      <div className="relative z-10 min-h-screen">
        <Navigation />
        <ScrollToTop />
        <ScrollRobot />

        <main className="px-4 pb-28 pt-28 sm:px-6 sm:pt-32 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            <header className="mb-14 max-w-3xl sm:mb-20">
              <div className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                <Terminal className="h-4 w-4" aria-hidden="true" />
                <span>Selected builds / 2020—2026</span>
              </div>
              <h1 className="mb-6 text-5xl font-bold leading-[0.98] sm:text-7xl">
                <MobileTypingReveal>
                  Things I&apos;ve <span className="text-primary">built.</span>
                </MobileTypingReveal>
              </h1>
              <p className="glass-bg max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                <MobileTypingReveal startDelay={180}>
                  A working archive of AI tools, mobile products, immersive experiments, games, and systems shaped by curiosity and careful craft.
                </MobileTypingReveal>
              </p>
            </header>

            <section id="builds" aria-label="Project builds" className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {PORTFOLIO_PROJECTS.map((build, index) => {
                const Icon = build.buildsIcon ?? build.icon;
                const displayNumber = String(index + 1).padStart(2, "0");
                const displayTitle = build.buildsTitle ?? build.title;

                return (
                  <article
                    key={build.id}
                    className={`group tech-card relative flex min-h-[330px] flex-col overflow-hidden ${index === 0 ? "lg:col-span-2" : ""}`}
                  >
                    <div className="pointer-events-none absolute right-5 top-3 select-none text-7xl font-black text-primary/[0.06]">
                      {displayNumber}
                    </div>
                    <div className="mb-8 flex items-start justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        {build.buildsCategory}
                      </span>
                    </div>
                    <h2 className="mb-4 text-2xl font-semibold leading-tight sm:text-3xl">{displayTitle}</h2>
                    <p className="mb-8 max-w-xl flex-1 leading-relaxed text-muted-foreground">{build.buildsDescription}</p>
                    {build.media === "scanyou-gallery" && <ScanYouGallery compact={index !== 0} />}
                    {build.media === "excelpro-gallery" && <ExcelProGallery />}
                    {build.media === "boys-video" && <GameProjectVideo />}
                    {build.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-2 border-t border-border pt-5">
                        {build.technologies.map((technology) => (
                          <span key={technology} className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                            {technology}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border/70 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedBuild(build)}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        <Info className="h-4 w-4" aria-hidden="true" />
                        Details
                      </button>
                      {build.liveUrl && (
                        <a
                          href={build.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                        >
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          Open Live App
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                      {build.sourceUrl && (
                        <a
                          href={build.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                        >
                          <Github className="h-4 w-4" aria-hidden="true" />
                          Source
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>

            <div className="mt-14 border-t border-border pt-7 text-sm text-muted-foreground sm:mt-20">
              More experiments are always in progress.{" "}
              <Link to="/#contact" className="text-primary transition-colors hover:text-primary-glow">
                Let&apos;s build something useful.
              </Link>
            </div>
          </div>
        </main>
      </div>

      <Dialog open={!!selectedBuild} onOpenChange={(open) => { if (!open) setSelectedBuild(null); }}>
        {selectedBuild && (
          <DialogContent className="z-[100000] max-h-[85vh] max-w-2xl overflow-y-auto border-border/70 bg-card/95 backdrop-blur-xl">
            <DialogHeader>
              <div className="mb-2 flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <selectedBuild.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-accent/15 px-3 py-1 text-xs font-medium text-accent">
                  {selectedBuild.buildsCategory}
                </span>
              </div>
              <DialogTitle className="text-2xl font-bold text-foreground">
                {selectedBuild.buildsTitle ?? selectedBuild.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {selectedBuild.description}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 pt-2">
              {selectedBuild.highlights.length > 0 && (
                <div>
                  <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Key Highlights
                  </h4>
                  <ul className="space-y-2 text-sm leading-relaxed text-muted-foreground">
                    {selectedBuild.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2.5">
                        <span className="mt-1 text-primary" aria-hidden="true">▸</span>
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedBuild.media === "scanyou-gallery" && <ScanYouGallery compact={false} />}
              {selectedBuild.media === "excelpro-gallery" && <ExcelProGallery />}
              {selectedBuild.media === "boys-video" && <GameProjectVideo />}

              {selectedBuild.technologies.length > 0 && (
                <div>
                  <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Tech Stack
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedBuild.technologies.map((tech) => (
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

              {(selectedBuild.liveUrl || selectedBuild.sourceUrl) && (
                <div className="flex flex-wrap gap-3 border-t border-border pt-4">
                  {selectedBuild.liveUrl && (
                    <a
                      href={selectedBuild.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tech inline-flex items-center gap-2 text-sm"
                    >
                      Open Live App
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  {selectedBuild.sourceUrl && (
                    <a
                      href={selectedBuild.sourceUrl}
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
    </>
  );
};

export default Builds;
