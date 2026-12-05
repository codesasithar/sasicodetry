export type ThemeId = "matrix" | "cobalt" | "diary" | "daylight";

export interface PencilPalette {
  barrelLight: string;
  barrelMain: string;
  barrelDark: string;
  ferrule: string;
  eraser: string;
  wood: string;
  tip: string;
  trail: string;
  spark: string;
  halo: string;
}

export interface PortfolioTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  mode: "dark" | "light";
  themeColor: string;
  swatches: [string, string, string];
  matrixTrail: string;
  matrixGlyph: string;
  pencil: PencilPalette;
}

export const PORTFOLIO_THEMES: PortfolioTheme[] = [
  {
    id: "matrix",
    name: "Matrix",
    tagline: "Classic code rain, blue ink & lens cursor",
    mode: "dark",
    themeColor: "#06090f",
    swatches: ["#06090f", "#00ff41", "#5c85ff"],
    matrixTrail: "rgba(0, 0, 0, 0.04)",
    matrixGlyph: "#00ff00",
    pencil: {
      barrelLight: "#8aa8ff",
      barrelMain: "#5c85ff",
      barrelDark: "#3252c4",
      ferrule: "#cbd5e1",
      eraser: "#f472b6",
      wood: "#f3cfa4",
      tip: "#93c5fd",
      trail: "rgba(92, 133, 255, 0.72)",
      spark: "#93c5fd",
      halo: "rgba(92, 133, 255, 0.45)",
    },
  },
  {
    id: "cobalt",
    name: "Midnight Cobalt",
    tagline: "Standard matte graphite & cobalt",
    mode: "dark",
    themeColor: "#0c0f15",
    swatches: ["#0c0f15", "#151a24", "#5c85ff"],
    matrixTrail: "rgba(12, 15, 21, 0.08)",
    matrixGlyph: "rgba(92, 133, 255, 0.55)",
    pencil: {
      barrelLight: "#8aa8ff",
      barrelMain: "#5c85ff",
      barrelDark: "#3252c4",
      ferrule: "#cbd5e1",
      eraser: "#f472b6",
      wood: "#f3cfa4",
      tip: "#93c5fd",
      trail: "rgba(92, 133, 255, 0.72)",
      spark: "#93c5fd",
      halo: "rgba(92, 133, 255, 0.45)",
    },
  },
  {
    id: "diary",
    name: "Sketchbook Diary",
    tagline: "Handwritten notebook & pencil doodles",
    mode: "light",
    themeColor: "#fcf8ee",
    swatches: ["#fcf8ee", "#f3c64f", "#2d2a26"],
    matrixTrail: "rgba(252, 248, 238, 0)",
    matrixGlyph: "rgba(45, 42, 38, 0)",
    pencil: {
      barrelLight: "#fde068",
      barrelMain: "#f3c64f",
      barrelDark: "#c9921a",
      ferrule: "#d4b483",
      eraser: "#f29191",
      wood: "#ecc89b",
      tip: "#2c2a29",
      trail: "rgba(44, 42, 41, 0.52)",
      spark: "#4b4640",
      halo: "rgba(196, 82, 66, 0.34)",
    },
  },
  {
    id: "daylight",
    name: "Paper",
    tagline: "Crisp white paper & royal blue",
    mode: "light",
    themeColor: "#f4f7fb",
    swatches: ["#f4f7fb", "#ffffff", "#2854d0"],
    matrixTrail: "rgba(244, 247, 251, 0.14)",
    matrixGlyph: "rgba(40, 84, 208, 0.22)",
    pencil: {
      barrelLight: "#60a5fa",
      barrelMain: "#2854d0",
      barrelDark: "#1e3a8a",
      ferrule: "#cbd5e1",
      eraser: "#fda4af",
      wood: "#edc99b",
      tip: "#1d4ed8",
      trail: "rgba(40, 84, 208, 0.55)",
      spark: "#2563eb",
      halo: "rgba(40, 84, 208, 0.32)",
    },
  },
];

export const DEFAULT_THEME_ID: ThemeId = "diary";
export const THEME_STORAGE_KEY = "portfolio-theme";

export const normalizeThemeId = (raw: string | null | undefined): ThemeId => {
  if (!raw) return DEFAULT_THEME_ID;
  if (raw === "dark") return "cobalt";
  if (raw === "light") return "daylight";
  const match = PORTFOLIO_THEMES.find((theme) => theme.id === raw);
  return match ? match.id : DEFAULT_THEME_ID;
};

export const getThemeConfig = (id: ThemeId): PortfolioTheme =>
  PORTFOLIO_THEMES.find((theme) => theme.id === id) ?? PORTFOLIO_THEMES[2];

export const applyPortfolioTheme = (id: ThemeId) => {
  const theme = getThemeConfig(id);
  const root = document.documentElement;
  root.setAttribute("data-theme", theme.id);
  root.classList.toggle("light", theme.mode === "light");
  root.classList.toggle("dark", theme.mode === "dark");

  const metaTheme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (metaTheme) metaTheme.content = theme.themeColor;

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme.id);
  } catch {
    // Ignore storage failures in restricted browsing contexts.
  }

  window.dispatchEvent(new CustomEvent<ThemeId>("portfolio-theme-change", { detail: theme.id }));
};
