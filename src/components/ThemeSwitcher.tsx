import { useEffect, useState } from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DEFAULT_THEME_ID,
  PORTFOLIO_THEMES,
  THEME_STORAGE_KEY,
  applyPortfolioTheme,
  getThemeConfig,
  normalizeThemeId,
  type ThemeId,
} from "@/lib/themes";

const readStoredTheme = (): ThemeId => {
  if (typeof window === "undefined") return DEFAULT_THEME_ID;
  try {
    return normalizeThemeId(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME_ID;
  }
};

const ThemeSwitcher = () => {
  const [themeId, setThemeId] = useState<ThemeId>(readStoredTheme);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const initial = readStoredTheme();
    setThemeId(initial);
    applyPortfolioTheme(initial);

    const onThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeId>;
      if (customEvent.detail) setThemeId(customEvent.detail);
    };

    window.addEventListener("portfolio-theme-change", onThemeChange);
    return () => window.removeEventListener("portfolio-theme-change", onThemeChange);
  }, []);

  const activeTheme = getThemeConfig(themeId);
  const darkThemes = PORTFOLIO_THEMES.filter((theme) => theme.mode === "dark");
  const lightThemes = PORTFOLIO_THEMES.filter((theme) => theme.mode === "light");

  const selectTheme = (nextId: ThemeId) => {
    setThemeId(nextId);
    applyPortfolioTheme(nextId);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="nav-theme-toggle group relative inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/60 bg-card/55 px-2.5 text-muted-foreground transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`Choose theme (current: ${activeTheme.name})`}
          title={`Theme: ${activeTheme.name}`}
        >
          <Palette className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full border border-foreground/20 shadow-sm"
            style={{ backgroundColor: activeTheme.swatches[2] }}
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="z-[100001] w-[min(92vw,20rem)] rounded-2xl border border-border/75 bg-popover/95 p-3 text-popover-foreground shadow-2xl backdrop-blur-2xl"
      >
        <div className="mb-2.5 flex items-center justify-between border-b border-border/60 pb-2">
          <div>
            <p className="mb-0 text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Appearance
            </p>
            <p className="mb-0 text-[11px] text-muted-foreground">
              Pick a theme that suits your eyes
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] font-medium text-secondary-foreground">
            {activeTheme.mode === "dark" ? (
              <Moon className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Sun className="h-3 w-3" aria-hidden="true" />
            )}
            {activeTheme.mode}
          </span>
        </div>

        <div className="space-y-3" role="radiogroup" aria-label="Color themes">
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Moon className="h-3 w-3" aria-hidden="true" />
              Dark Themes
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {darkThemes.map((theme) => {
                const selected = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => selectTheme(theme.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selected
                        ? "border-primary/50 bg-primary/10 text-foreground shadow-sm"
                        : "border-transparent bg-card/50 text-foreground/90 hover:border-border/80 hover:bg-card"
                    }`}
                  >
                    <span className="flex shrink-0 items-center -space-x-1" aria-hidden="true">
                      {theme.swatches.map((color, idx) => (
                        <span
                          key={`${theme.id}-${idx}`}
                          className="h-4 w-4 rounded-full border border-white/20 shadow-sm"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-xs font-semibold leading-tight">
                        <span className="truncate">{theme.name}</span>
                        {theme.id === "cobalt" && (
                          <span className="shrink-0 rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-secondary-foreground">
                            Standard
                          </span>
                        )}
                        {theme.id === "matrix" && (
                          <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-primary">
                            Lens
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                        {theme.tagline}
                      </span>
                    </span>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-1.5 flex items-center gap-1.5 px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              <Sun className="h-3 w-3" aria-hidden="true" />
              Light Themes
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {lightThemes.map((theme) => {
                const selected = theme.id === themeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => selectTheme(theme.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      selected
                        ? "border-primary/50 bg-primary/10 text-foreground shadow-sm"
                        : "border-transparent bg-card/50 text-foreground/90 hover:border-border/80 hover:bg-card"
                    }`}
                  >
                    <span className="flex shrink-0 items-center -space-x-1" aria-hidden="true">
                      {theme.swatches.map((color, idx) => (
                        <span
                          key={`${theme.id}-${idx}`}
                          className="h-4 w-4 rounded-full border border-black/15 shadow-sm"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-xs font-semibold leading-tight">
                        <span className="truncate">{theme.name}</span>
                        {theme.id === "diary" && (
                          <span className="shrink-0 rounded-full bg-primary/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-primary">
                            Default
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                        {theme.tagline}
                      </span>
                    </span>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ThemeSwitcher;
