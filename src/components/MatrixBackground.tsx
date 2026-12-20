import { useEffect, useRef } from 'react';
import { getThemeConfig, normalizeThemeId, type ThemeId } from '@/lib/themes';

const MatrixBackground = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const mobileViewport = window.matchMedia('(max-width: 767px)');
    let fontSize = mobileViewport.matches ? 22 : 14;
    let drops: number[] = [];
    let lastWidth = 0;

    const readThemePalette = () =>
      getThemeConfig(normalizeThemeId(document.documentElement.getAttribute('data-theme')));

    let palette = readThemePalette();
    const shouldRenderMatrix = () => palette.id !== 'diary';

    // Set canvas size to window size (avoid mobile address-bar height-only churn)
    const resizeCanvas = (force = false) => {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      if (!force && mobileViewport.matches && nextWidth === lastWidth && Math.abs(nextHeight - canvas.height) < 140) {
        return;
      }
      lastWidth = nextWidth;
      canvas.width = nextWidth;
      canvas.height = nextHeight;
      fontSize = mobileViewport.matches ? 22 : 14;
      drops = Array.from({ length: Math.floor(canvas.width / fontSize) }, () => 1);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const startLoop = () => {
      if (animationRef.current || document.hidden || !shouldRenderMatrix()) return;
      lastFrame = 0;
      animationRef.current = requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = undefined;
      }
      lastFrame = 0;
    };

    const onThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<ThemeId>;
      palette = getThemeConfig(normalizeThemeId(customEvent.detail));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (shouldRenderMatrix()) {
        resizeCanvas(true);
        startLoop();
      } else {
        stopLoop();
      }
    };

    const onResize = () => resizeCanvas(false);

    // Matrix characters - authentic mix of Katakana, Latin letters, and numbers
    const matrix = "アィゥエォカガキギクグケゲコゴサザシジスズセゼソゾタダチヂツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモヤユヨラリルレロヮワヰヱヲンヴヵヶABCDEFGHIJKLMNOPQRSTUVWXYZ123456789@#$%^&*()*&%+-/~{[|`]}";

    // Create array of characters
    const matrixChars = matrix.split("");

    // Draw function
    const draw = () => {
      // Soft trail and theme-harmonized Matrix glyphs
      ctx.fillStyle = palette.matrixTrail;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = palette.matrixGlyph;
      ctx.font = fontSize + "px 'Courier New', monospace";

      // Loop over drops
      for (let i = 0; i < drops.length; i++) {
        // Random character from matrix string
        const text = matrixChars[Math.floor(Math.random() * matrixChars.length)];

        // Draw the character
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        // Increment Y coordinate
        drops[i]++;

        // Reset drop to top randomly
        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
      }
    };

    // Animation loop
    let lastFrame = 0;
    const animate = (time: number) => {
      if (document.hidden || !shouldRenderMatrix()) {
        stopLoop();
        return;
      }
      const frameInterval = mobileViewport.matches ? 1000 / 18 : 0;
      if (!lastFrame || !frameInterval || time - lastFrame >= frameInterval) {
        draw();
        lastFrame = time;
      }
      animationRef.current = requestAnimationFrame(animate);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    resizeCanvas(true);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('portfolio-theme-change', onThemeChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    startLoop();

    // Cleanup function
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('portfolio-theme-change', onThemeChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      stopLoop();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="matrix-background"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
};

export default MatrixBackground;
