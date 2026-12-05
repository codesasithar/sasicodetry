export type ThemeId =
  | "cobalt"
  | "matrix"
  | "emerald"
  | "amethyst"
  | "amber"
  | "daylight"
  | "sand"
  | "diary";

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
    id: "matrix",
    name: "Matrix Lens",
    tagline: "Classic green code rain & glass lens cursor",
    mode: "dark",
    themeColor: "#040806",
    swatches: ["#040806", "#0b1510", "#00ff41"],
    matrixTrail: "rgba(0, 0, 0, 0.045)",
    matrixGlyph: "#00ff41",
    pencil: {
      barrelLight: "#4ade80",
      barrelMain: "#00ff41",
      barrelDark: "#15803d",
      ferrule: "#d1fae5",
      eraser: "#34d399",
      wood: "#d9f99d",
      tip: "#00ff41",
      trail: "rgba(0, 255, 65, 0.72)",
      spark: "#00ff41",
      halo: "rgba(0, 255, 65, 0.45)",
    },
  },
  {
    id: "emerald",
    name: "Aurora Emerald",
    tagline: "Matrix pine & neon mint",
    mode: "dark",
    themeColor: "#07120e",
    swatches: ["#07120e", "#0f221b", "#2dd49c"],
    matrixTrail: "rgba(7, 18, 14, 0.08)",
    matrixGlyph: "rgba(45, 212, 156, 0.6)",
    pencil: {
      barrelLight: "#6ee7b7",
      barrelMain: "#2dd49c",
      barrelDark: "#0f7655",
      ferrule: "#d1fae5",
      eraser: "#fb7185",
      wood: "#efd1a8",
      tip: "#5eead4",
      trail: "rgba(45, 212, 156, 0.75)",
      spark: "#6ee7b7",
      halo: "rgba(45, 212, 156, 0.45)",
    },
  },
  {
    id: "amethyst",
    name: "Amethyst Dusk",
    tagline: "Obsidian night & soft violet",
    mode: "dark",
    themeColor: "#0e0b16",
    swatches: ["#0e0b16", "#191326", "#a78bfa"],
    matrixTrail: "rgba(14, 11, 22, 0.08)",
    matrixGlyph: "rgba(167, 139, 250, 0.55)",
    pencil: {
      barrelLight: "#d8b4fe",
      barrelMain: "#a78bfa",
      barrelDark: "#6d28d9",
      ferrule: "#e9d5ff",
      eraser: "#f9a8d4",
      wood: "#f1d3b3",
      tip: "#e879f9",
      trail: "rgba(167, 139, 250, 0.75)",
      spark: "#e879f9",
      halo: "rgba(167, 139, 250, 0.45)",
    },
  },
  {
    id: "amber",
    name: "Solar Amber",
    tagline: "Warm charcoal & molten gold",
    mode: "dark",
    themeColor: "#130f0a",
    swatches: ["#130f0a", "#211a12", "#f5a623"],
    matrixTrail: "rgba(19, 15, 10, 0.08)",
    matrixGlyph: "rgba(245, 166, 35, 0.5)",
    pencil: {
      barrelLight: "#fde047",
      barrelMain: "#f5a623",
      barrelDark: "#b45309",
      ferrule: "#e5d5b7",
      eraser: "#fb7185",
      wood: "#f6d7ad",
      tip: "#fde68a",
      trail: "rgba(245, 166, 35, 0.78)",
      spark: "#fde047",
      halo: "rgba(245, 166, 35, 0.48)",
    },
  },
  {
    id: "daylight",
    name: "Daylight Paper",
    tagline: "Crisp cool white & royal blue",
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
  {
    id: "sand",
    name: "Warm Sand",
    tagline: "Editorial ivory & terracotta",
    mode: "light",
    themeColor: "#faf5ec",
    swatches: ["#faf5ec", "#fffdf9", "#c85a2b"],
    matrixTrail: "rgba(250, 245, 236, 0.14)",
    matrixGlyph: "rgba(200, 90, 43, 0.2)",
    pencil: {
      barrelLight: "#ea8c55",
      barrelMain: "#c85a2b",
      barrelDark: "#8c3514",
      ferrule: "#d6b992",
      eraser: "#f2a29d",
      wood: "#e8c49a",
      tip: "#3b2820",
      trail: "rgba(200, 90, 43, 0.55)",
      spark: "#c85a2b",
      halo: "rgba(200, 90, 43, 0.34)",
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
  PORTFOLIO_THEMES.find((theme) => theme.id === id) ?? PORTFOLIO_THEMES[0];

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
