import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Suspense, lazy, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import BootLoader from "./components/BootLoader";
import DiarySketches from "./components/DiarySketches";
import LiquidGlassCursor from "./components/LiquidGlassCursor";
import PencilCursor from "./components/PencilCursor";
import { DEFAULT_THEME_ID, normalizeThemeId, type ThemeId } from "@/lib/themes";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const Builds = lazy(() => import("./pages/Builds"));

const queryClient = new QueryClient();

const App = () => {
  const [booted, setBooted] = useState(() => sessionStorage.getItem("booted") === "1");
  const [activeTheme, setActiveTheme] = useState<ThemeId>(() => {
    if (typeof document === "undefined") return DEFAULT_THEME_ID;
    return normalizeThemeId(document.documentElement.getAttribute("data-theme"));
  });
  const [hasFinePointer, setHasFinePointer] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  });

  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine)");
    const updatePointer = () => setHasFinePointer(media.matches);
    updatePointer();
    media.addEventListener("change", updatePointer);
    return () => media.removeEventListener("change", updatePointer);
  }, []);

  useEffect(() => {
    const syncTheme = (event?: Event) => {
      const detail = (event as CustomEvent<ThemeId> | undefined)?.detail;
      setActiveTheme(normalizeThemeId(detail ?? document.documentElement.getAttribute("data-theme")));
    };

    syncTheme();
    window.addEventListener("portfolio-theme-change", syncTheme);
    return () => window.removeEventListener("portfolio-theme-change", syncTheme);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {!booted && (
        <BootLoader
          onDone={() => {
            sessionStorage.setItem("booted", "1");
            setBooted(true);
          }}
        />
      )}
      <DiarySketches />
      {hasFinePointer && (activeTheme === "matrix" ? <LiquidGlassCursor /> : <PencilCursor />)}
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index isReady={booted} />} />
            <Route path="/builds" element={<Suspense fallback={null}><Builds /></Suspense>} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
