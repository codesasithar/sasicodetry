import { useState } from "react";
import { ArrowUpRight, ExternalLink, Github, Info } from "lucide-react";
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

const Projects = () => {
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);

  return (
    <section id="projects" className="section-container">
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="mb-10 text-center sm:mb-14">
          <h2 className="mb-4 text-3xl font-bold sm:mb-5 sm:text-4xl md:text-5xl">
            <MobileTypingReveal>
              Featured <span className="text-primary">Projects</span>
            </MobileTypingReveal>
          </h2>
          <p className="glass-bg mx-auto mb-0 inline-block max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            <MobileTypingReveal startDelay={180}>
              Showcasing innovative solutions across AI/ML, mobile, web, AR/VR, and backend development
            </MobileTypingReveal>
          </p>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PORTFOLIO_PROJECTS.map((project, index) => {
            const Icon = project.icon;
            return (
              <div
                key={project.id}
                className="tech-card group h-full flex flex-col"
                style={{ animationDelay: `${index * 0.2}s` }}
              >
                {/* Project Icon */}
                <div className="flex items-center mb-4">
                  <div className="p-3 bg-primary/10 rounded-lg mr-4">
                    <Icon className="h-8 w-8 text-primary" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-medium text-accent bg-accent/10 px-3 py-1 rounded-full">
                    {project.category}
                  </span>
                </div>

                {/* Project Content */}
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">
                    {project.title}
                  </h3>
                  <p className="text-muted-foreground mb-4 leading-relaxed">
                    {project.description}
                  </p>
                  {project.media === "scanyou-gallery" && <ScanYouGallery />}
                  {project.media === "excelpro-gallery" && <ExcelProGallery />}
                  {project.media === "boys-video" && <GameProjectVideo />}
                </div>

                {/* Technologies */}
                {project.technologies.length > 0 && (
                  <div className="mb-6">
                    <div className="flex flex-wrap gap-2">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="text-xs bg-secondary px-3 py-1 rounded-full text-secondary-foreground"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Project Actions */}
                <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="inline-flex items-center text-primary hover:text-primary-glow transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                  >
                    <Info className="h-4 w-4 mr-2" aria-hidden="true" />
                    <span className="text-sm font-medium">View Details</span>
                  </button>

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-accent hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" aria-hidden="true" />
                      <span className="text-sm font-medium">Live App</span>
                    </a>
                  )}

                  {project.sourceUrl && (
                    <a
                      href={project.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      <Github className="h-4 w-4 mr-2" aria-hidden="true" />
                      <span className="text-sm font-medium">Source</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Dialog open={!!selectedProject} onOpenChange={(open) => { if (!open) setSelectedProject(null); }}>
        {selectedProject && (
          <DialogContent className="z-[100000] max-h-[85vh] max-w-2xl overflow-y-auto border-border/70 bg-card/95 backdrop-blur-xl">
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
              {selectedProject.highlights.length > 0 && (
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
