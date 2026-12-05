import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BookOpen,
  Briefcase,
  ChevronDown,
  Code2,
  Cpu,
  Film,
  Flame,
  FolderKanban,
  Gamepad2,
  Mail,
  Menu,
  PenTool,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import ThemeSwitcher from "@/components/ThemeSwitcher";

const navItems = [
  { id: "about", label: "About", icon: User },
  { id: "projects", label: "Projects", icon: Briefcase },
  { id: "builds", label: "Builds", icon: FolderKanban },
  { id: "writings", label: "Writings", icon: PenTool },
  { id: "bookshelf", label: "Library", icon: BookOpen },
  { id: "movies", label: "Movies", icon: Film },
  { id: "games", label: "Games", icon: Gamepad2 },
  { id: "role-models", label: "Inspiration", icon: Flame },
  { id: "achievements", label: "Awards", icon: Trophy },
  { id: "contact", label: "Contact", icon: Mail },
];

const SECTION_LABELS: Record<string, string> = {
  home: "Home",
  about: "About",
  projects: "Projects",
  builds: "Builds",
  writings: "Writings",
  bookshelf: "Library",
  movies: "Movies",
  games: "Games",
  "role-models": "Inspiration",
  achievements: "Awards",
  contact: "Contact",
};

const PILL_PATHS = [
  { tone: "red", label: "RED PILL", action: "Explore projects", section: "projects" },
  { tone: "blue", label: "BLUE PILL", action: "Meet the developer", section: "about" },
] as const;

type ScrollMetrics = {
  isScrolled: boolean;
  isReading: boolean;
  progress: number;
  minutesRemaining: number;
};

const INITIAL_METRICS: ScrollMetrics = {
  isScrolled: false,
  isReading: false,
  progress: 0,
  minutesRemaining: 0,
};

const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

const PillNavigation = ({
  onNavigate,
  compact = false,
  interactive = true,
  className = "",
}: {
  onNavigate: (section: string) => void;
  compact?: boolean;
  interactive?: boolean;
  className?: string;
}) => (
  <div className={`nav-pill-paths ${compact ? "nav-pill-paths-compact" : ""} ${className}`} aria-label="Choose a path">
    {PILL_PATHS.map((path) => (
      <button
        key={path.tone}
        type="button"
        tabIndex={interactive ? 0 : -1}
        onClick={() => onNavigate(path.section)}
        className={`nav-pill-path nav-pill-path-${path.tone} ${compact ? "nav-pill-path-compact" : ""}`}
        aria-label={`${path.label}: ${path.action}`}
        title={`${path.label} · ${path.action}`}
      >
        <span className="nav-capsule" aria-hidden="true"><span /></span>
        {!compact && (
          <span className="nav-pill-copy">
            <span className="nav-pill-label">{path.label}</span>
            <span className="nav-pill-action">{path.action}</span>
          </span>
        )}
      </button>
    ))}
  </div>
);

const Navigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [metrics, setMetrics] = useState<ScrollMetrics>(INITIAL_METRICS);
  const [activeSection, setActiveSection] = useState(() =>
    location.pathname === "/builds" ? "builds" : location.hash.slice(1) || "home"
  );
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  const activeSectionRef = useRef(activeSection);
  const linksShellRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuToggleRef = useRef<HTMLButtonElement | null>(null);
  const scrollCancelRef = useRef<(() => void) | null>(null);

  const isActive = useCallback(
    (id: string) =>
      id === "builds"
        ? location.pathname === "/builds"
        : location.pathname === "/" && activeSection === id,
    [activeSection, location.pathname]
  );

  // Lock body scroll while mobile drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Close drawer on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Escape key closes mobile menu and returns focus to menu toggle
  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        window.requestAnimationFrame(() => menuToggleRef.current?.focus());
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  // Lightweight unified scroll progress & active-section tracker (no subtree innerText reflows)
  useEffect(() => {
    let frame = 0;
    let totalWords = 600;
    let wordTimer = 0;

    const recomputeWordCount = () => {
      const main = document.querySelector<HTMLElement>(".site-main") ?? document.querySelector<HTMLElement>("main");
      if (!main) return;
      const hero = main.querySelector<HTMLElement>("#home");
      const allWords = countWords(main.textContent ?? "");
      const heroWords = hero ? countWords(hero.textContent ?? "") : 0;
      totalWords = Math.max(120, allWords - heroWords);
    };

    const scheduleWordCount = () => {
      window.clearTimeout(wordTimer);
      wordTimer = window.setTimeout(recomputeWordCount, 650);
    };

    const updateOnFrame = () => {
      frame = 0;
      const scrollY = window.scrollY;
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, scrollY / docHeight));

      const main = document.querySelector<HTMLElement>(".site-main") ?? document.querySelector<HTMLElement>("main");
      const hero = main?.querySelector<HTMLElement>("#home");
      const heroThreshold = hero ? Math.max(220, hero.offsetHeight * 0.65) : 180;
      const isScrolled = scrollY > 36;
      const isReading = scrollY > heroThreshold;
      const minutesRemaining = progress >= 0.985 ? 0 : Math.max(1, Math.ceil((totalWords * (1 - progress)) / 220));
      const roundedProgress = Math.round(progress * 1000) / 1000;

      setMetrics((prev) =>
        prev.isScrolled === isScrolled &&
        prev.isReading === isReading &&
        prev.progress === roundedProgress &&
        prev.minutesRemaining === minutesRemaining
          ? prev
          : { isScrolled, isReading, progress: roundedProgress, minutesRemaining }
      );

      if (location.pathname !== "/") {
        const nextSection = location.pathname === "/builds" ? "builds" : "home";
        if (activeSectionRef.current !== nextSection) {
          activeSectionRef.current = nextSection;
          setActiveSection(nextSection);
        }
        return;
      }

      if (!main) return;
      const sections = Array.from(main.querySelectorAll<HTMLElement>(":scope > section[id], :scope > .deferred-section-placeholder[id]"));
      const triggerY = Math.min(window.innerHeight * 0.34, 280);
      let currentId = "home";
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= triggerY) {
          currentId = section.id;
        } else {
          break;
        }
      }
      if (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40 && sections.length > 0) {
        currentId = sections[sections.length - 1].id;
      }

      if (activeSectionRef.current !== currentId) {
        activeSectionRef.current = currentId;
        setActiveSection(currentId);
      }
    };

    const scheduleFrame = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateOnFrame);
    };

    recomputeWordCount();
    scheduleFrame();

    window.addEventListener("scroll", scheduleFrame, { passive: true });
    window.addEventListener("resize", scheduleFrame, { passive: true });

    const main = document.querySelector<HTMLElement>(".site-main") ?? document.querySelector<HTMLElement>("main");
    const observer = main
      ? new MutationObserver(() => {
          scheduleWordCount();
          scheduleFrame();
        })
      : null;
    if (main && observer) observer.observe(main, { childList: true });

    return () => {
      window.removeEventListener("scroll", scheduleFrame);
      window.removeEventListener("resize", scheduleFrame);
      observer?.disconnect();
      window.clearTimeout(wordTimer);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [location.pathname]);

  // Glide the active indicator pill smoothly & keep active nav chip centered in horizontal scroll
  const syncActivePill = useCallback(() => {
    const shell = linksShellRef.current;
    if (!shell) return;
    const activeId = location.pathname === "/builds" ? "builds" : activeSection;
    const chip = linkRefs.current[activeId];
    if (!chip) {
      setPillStyle((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const left = chip.offsetLeft;
    const width = chip.offsetWidth;
    setPillStyle((prev) =>
      prev.left === left && prev.width === width && prev.visible
        ? prev
        : { left, width, visible: true }
    );

    if (shell.scrollWidth > shell.clientWidth + 4) {
      const targetScroll = left - shell.clientWidth / 2 + width / 2;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      shell.scrollTo({
        left: Math.max(0, targetScroll),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  }, [activeSection, location.pathname]);

  useLayoutEffect(() => {
    syncActivePill();
  }, [syncActivePill]);

  useEffect(() => {
    const shell = linksShellRef.current;
    if (!shell) return;
    const onResize = () => syncActivePill();
    window.addEventListener("resize", onResize, { passive: true });
    const resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(shell);
    return () => {
      window.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
    };
  }, [syncActivePill]);

  // Smooth scroll helper that stays accurate even when DeferredSections mount mid-scroll
  const smoothScrollToElement = useCallback((sectionId: string) => {
    scrollCancelRef.current?.();

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scrollToTarget = (behavior: ScrollBehavior) => {
      const target = document.getElementById(sectionId);
      if (!target) return false;
      target.scrollIntoView({ behavior, block: "start" });
      return true;
    };

    if (!scrollToTarget(prefersReducedMotion ? "auto" : "smooth")) return;

    // If a deferred section above or at the target mounts and shifts layout, gently realign once
    let cancelled = false;
    const cancel = () => {
      cancelled = true;
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.clearTimeout(realignTimer);
      window.clearTimeout(doneTimer);
    };

    window.addEventListener("wheel", cancel, { passive: true, once: true });
    window.addEventListener("touchstart", cancel, { passive: true, once: true });

    const realignTimer = window.setTimeout(() => {
      if (cancelled) return;
      const target = document.getElementById(sectionId);
      if (!target) return;
      const topOffset = target.getBoundingClientRect().top;
      if (Math.abs(topOffset - 92) > 90) {
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      }
    }, 520);

    const doneTimer = window.setTimeout(cancel, 950);
    scrollCancelRef.current = cancel;
  }, []);

  useEffect(() => () => scrollCancelRef.current?.(), []);

  // Hash navigation support (e.g. from /builds back to /#contact)
  useEffect(() => {
    if (location.pathname !== "/" || !location.hash) return;
    const sectionId = location.hash.slice(1);
    const frame = window.requestAnimationFrame(() => smoothScrollToElement(sectionId));
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname, location.hash, smoothScrollToElement]);

  const scrollToSection = (sectionId: string) => {
    setIsOpen(false);
    activeSectionRef.current = sectionId;
    setActiveSection(sectionId);

    if (sectionId === "builds") {
      navigate("/builds");
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    if (location.pathname !== "/") {
      navigate("/#" + sectionId);
      return;
    }
    if (sectionId === "home") {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }
    if (!document.getElementById(sectionId)) {
      navigate("/#" + sectionId);
      return;
    }
    smoothScrollToElement(sectionId);
  };

  const currentSectionLabel = SECTION_LABELS[activeSection] ?? "Sections";
  const progressPercent = Math.round(metrics.progress * 100);

  return (
    <>
      <nav
        aria-label="Main navigation"
        className={`site-navigation pointer-events-none fixed inset-x-3 top-3 z-[99999] h-14 sm:inset-x-4 sm:top-4 sm:h-[4.25rem] ${
          metrics.isScrolled ? "is-scrolled" : ""
        } ${metrics.isReading ? "is-reading" : ""}`}
      >
        <div className="nav-glass-shell pointer-events-auto relative mx-auto flex h-full w-full max-w-[96rem] items-center justify-between gap-2.5 rounded-full border border-border/55 px-3.5 sm:px-5 xl:px-7">
          {/* Brand */}
          <button
            type="button"
            onClick={() => scrollToSection("home")}
            aria-label="SasiCodes home"
            className="nav-brand group flex min-w-0 shrink-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="nav-brand-mark relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-primary/25 text-primary transition sm:h-10 sm:w-10">
              <Code2
                className="relative z-[1] h-[1.15rem] w-[1.15rem] transition-transform duration-300 group-hover:scale-110"
                strokeWidth={2.1}
                aria-hidden="true"
              />
              <span className="nav-brand-led" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-foreground sm:text-[0.95rem]">
                Sasi<span className="text-primary">Codes</span>
              </span>
              <span className="nav-brand-subtitle hidden text-[0.55rem] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:block">
                Developer <span className="text-primary/70">/</span> Builder
              </span>
            </span>
          </button>

          {/* Desktop fluid pill navigation (always visible & glides cleanly while scrolling) */}
          <div className="hidden min-w-0 flex-1 justify-center lg:flex">
            <div className="nav-links-viewport">
              <div
                ref={linksShellRef}
                className="nav-links-shell relative flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto rounded-full border border-border/60 bg-card/45 p-1 shadow-sm backdrop-blur-xl"
              >
                <span
                  className="nav-active-pill"
                  aria-hidden="true"
                  style={{
                    width: `${pillStyle.width}px`,
                    transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                    opacity: pillStyle.visible ? 1 : 0,
                  }}
                />
                <span
                  className="nav-shell-prompt hidden shrink-0 px-2 font-mono text-[0.65rem] font-semibold text-primary/75 2xl:inline"
                  aria-hidden="true"
                >
                  ~/
                </span>
                {navItems.map((item) => {
                  const active = isActive(item.id);
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      ref={(node) => {
                        linkRefs.current[item.id] = node;
                      }}
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      aria-current={active ? "location" : undefined}
                      aria-label={item.label}
                      title={item.label}
                      className="nav-link-chip group relative inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-transparent px-2 text-xs font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary xl:w-auto xl:px-2.5"
                    >
                      <Icon className="nav-link-icon h-[0.95rem] w-[0.95rem] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                      <span className="hidden whitespace-nowrap xl:inline">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Mobile/tablet quick section pill (tapping opens the smooth section drawer) */}
          <div className="flex min-w-0 flex-1 justify-center lg:hidden">
            <button
              type="button"
              onClick={() => setIsOpen((open) => !open)}
              aria-expanded={isOpen}
              aria-controls="mobile-site-nav"
              className="nav-mobile-section-trigger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="nav-mobile-section-dot" aria-hidden="true" />
              <span className="truncate">{currentSectionLabel}</span>
              {metrics.isReading && (
                <span className="font-mono text-[0.6rem] text-primary">{progressPercent}%</span>
              )}
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Right controls */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-2 lg:flex">
              <span className="nav-reading-pill hidden 2xl:inline-flex" aria-live="polite">
                <BookOpen className="h-3 w-3 text-primary" aria-hidden="true" />
                {metrics.minutesRemaining === 0 ? "100%" : `${metrics.minutesRemaining}m · ${progressPercent}%`}
              </span>
              <PillNavigation onNavigate={scrollToSection} compact className="hidden 2xl:flex" />
              <span className="hidden h-6 w-px bg-border/70 2xl:block" aria-hidden="true" />
              <ThemeSwitcher />
            </div>
            <div className="flex items-center gap-2 lg:hidden">
              <ThemeSwitcher />
              <button
                ref={menuToggleRef}
                type="button"
                onClick={() => setIsOpen((open) => !open)}
                aria-expanded={isOpen}
                aria-controls="mobile-site-nav"
                aria-label={isOpen ? "Close navigation" : "Open navigation"}
                className="nav-menu-toggle inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border/60 bg-card/55 text-foreground transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-95"
                data-open={isOpen}
              >
                <span className="nav-menu-toggle-icon" aria-hidden="true">
                  {isOpen ? <X className="h-[1.1rem] w-[1.1rem]" /> : <Menu className="h-[1.1rem] w-[1.1rem]" />}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* GPU-composited reading progress line */}
        <div
          className={`nav-reading-progress ${metrics.isScrolled ? "is-visible" : ""}`}
          role="progressbar"
          aria-label="Page reading progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          aria-hidden={!metrics.isScrolled}
        >
          <span style={{ transform: `scaleX(${metrics.progress})` }} />
        </div>
      </nav>

      {/* Mobile & tablet frosted-glass drawer */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close navigation menu"
        aria-hidden={!isOpen}
        onClick={() => setIsOpen(false)}
        className={`mobile-nav-backdrop fixed inset-0 z-[99997] bg-background/50 backdrop-blur-sm lg:hidden ${
          isOpen ? "mobile-nav-backdrop-open" : ""
        }`}
      />
      <div
        id="mobile-site-nav"
        role="dialog"
        aria-modal={isOpen || undefined}
        aria-hidden={!isOpen}
        aria-label="Site sections"
        className={`mobile-nav-panel fixed inset-x-3 bottom-3 top-[4.5rem] z-[99998] flex flex-col overflow-hidden rounded-[1.45rem] border border-border/70 bg-background/95 shadow-2xl backdrop-blur-2xl sm:inset-x-auto sm:right-5 sm:top-[5.25rem] sm:bottom-auto sm:max-h-[calc(100dvh-6.5rem)] sm:w-[min(92vw,27rem)] lg:hidden ${
          isOpen ? "mobile-nav-panel-open" : ""
        }`}
      >
        <div className="nav-mobile-header relative flex items-start justify-between gap-4 border-b border-border/60 px-5 pb-4 pt-5">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 font-mono text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-primary">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Section index <span className="text-muted-foreground/70">/ {String(navItems.length).padStart(2, "0")}</span>
            </p>
            <h2 className="m-0 text-lg font-semibold tracking-tight text-foreground sm:text-xl">Choose your path</h2>
          </div>
          <span className="nav-mobile-signal mt-1 hidden items-center gap-1.5 rounded-full border border-primary/15 bg-primary/5 px-2.5 py-1.5 font-mono text-[0.56rem] font-medium uppercase tracking-wider text-muted-foreground min-[360px]:inline-flex">
            <span className="nav-mobile-signal-dot" aria-hidden="true" /> {progressPercent}%
          </span>
          <button
            type="button"
            tabIndex={isOpen ? 0 : -1}
            onClick={() => {
              setIsOpen(false);
              window.requestAnimationFrame(() => menuToggleRef.current?.focus());
            }}
            aria-label="Close navigation"
            className="nav-mobile-close inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-card/60 text-muted-foreground transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <PillNavigation onNavigate={scrollToSection} interactive={isOpen} className="px-3.5 pt-3 sm:px-4" />

        <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto overscroll-contain p-3.5 pt-2.5 sm:p-4 sm:pt-2.5">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const active = isActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                tabIndex={isOpen ? 0 : -1}
                onClick={() => scrollToSection(item.id)}
                aria-current={active ? "location" : undefined}
                className={`nav-mobile-link group flex min-h-[3.35rem] items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? "is-active border-primary/30 bg-primary/[0.1] text-primary"
                    : "border-border/45 bg-card/40 text-muted-foreground hover:border-primary/25 hover:bg-card/80 hover:text-foreground"
                }`}
                style={{ animationDelay: `${Math.min(index, 9) * 24}ms` }}
              >
                <span
                  className={`nav-mobile-link-icon grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                    active ? "bg-primary/15 text-primary" : "bg-muted/55 text-muted-foreground"
                  }`}
                >
                  <Icon className="h-[0.95rem] w-[0.95rem]" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="min-w-0 truncate">{item.label}</span>
                {active && <span className="nav-mobile-active-dot ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};

export default Navigation;
