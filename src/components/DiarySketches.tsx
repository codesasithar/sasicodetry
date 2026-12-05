import { useEffect, useState } from "react";
import { normalizeThemeId, type ThemeId } from "@/lib/themes";

const DiarySketches = () => {
  const [isDiary, setIsDiary] = useState(() => {
    if (typeof document === "undefined") return false;
    return normalizeThemeId(document.documentElement.getAttribute("data-theme")) === "diary";
  });

  useEffect(() => {
    const sync = (event?: Event) => {
      const detail = (event as CustomEvent<ThemeId> | undefined)?.detail;
      const id = normalizeThemeId(detail ?? document.documentElement.getAttribute("data-theme"));
      setIsDiary(id === "diary");
    };

    sync();
    window.addEventListener("portfolio-theme-change", sync);
    return () => window.removeEventListener("portfolio-theme-change", sync);
  }, []);

  if (!isDiary) return null;

  return (
    <div className="diary-sketch-layer" aria-hidden="true">
      {/* Classic notebook left red margin rule & binder punch holes */}
      <div className="diary-margin-rule" />
      <div className="diary-binder-holes">
        <span />
        <span />
        <span />
      </div>

      {/* Pencil-drawn drifting cloud 1 (top-left) */}
      <svg
        className="diary-doodle diary-cloud-1"
        viewBox="0 0 220 110"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="diary-stroke"
          d="M42 78 C22 78 16 61 29 50 C27 33 48 22 65 30 C77 14 111 13 125 29 C143 21 168 31 169 49 C188 51 195 75 174 79 Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Second loose pencil pass for authentic hand-sketched look */}
        <path
          className="diary-stroke diary-stroke-soft"
          d="M45 76 C26 75 21 60 32 51 C31 35 50 25 66 33 C79 18 110 17 123 32 C141 25 163 34 165 50 C183 53 189 72 171 77 Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeDasharray="6 4"
        />
        {/* Graphite cross-hatch shading along cloud base */}
        <path
          className="diary-hatch"
          d="M44 74 L52 65 M56 75 L65 64 M69 76 L78 65 M83 76 L92 65 M97 76 L106 65 M112 76 L121 65 M126 76 L135 66 M140 76 L149 66 M154 75 L162 67"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        {/* Tiny raindrop / sparkle doodles */}
        <path
          className="diary-stroke"
          d="M196 30 L196 42 M190 36 L202 36 M16 24 L20 28 M20 24 L16 28"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Pencil-drawn drifting cloud 2 (upper-center right) */}
      <svg
        className="diary-doodle diary-cloud-2"
        viewBox="0 0 180 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="diary-stroke"
          d="M34 64 C18 63 14 48 26 40 C26 26 44 19 57 26 C68 13 96 14 106 27 C122 22 140 32 139 46 C154 49 156 64 139 65 Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="diary-hatch"
          d="M40 61 L47 53 M54 62 L61 54 M68 62 L75 54 M82 62 L89 54 M96 62 L103 54 M110 62 L117 55 M124 62 L130 56"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </svg>

      {/* Hand-drawn sun doodle (top-right) */}
      <svg
        className="diary-doodle diary-sun"
        viewBox="0 0 140 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g className="diary-sun-rays">
          <path
            className="diary-stroke"
            d="M70 12 L71 26 M70 114 L69 128 M12 70 L26 69 M114 70 L128 71 M29 29 L39 39 M101 101 L111 111 M111 29 L101 39 M39 101 L29 111"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            className="diary-stroke diary-stroke-soft"
            d="M49 18 L53 28 M91 18 L87 28 M122 49 L112 53 M122 91 L112 87 M91 122 L87 112 M49 122 L53 112 M18 91 L28 87 M18 49 L28 53"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </g>
        <path
          className="diary-stroke"
          d="M70 40 C87 39 101 53 100 70 C101 87 86 101 70 100 C53 101 39 87 40 70 C39 53 53 41 70 40 Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          className="diary-hatch"
          d="M52 56 L62 46 M48 70 L70 48 M52 82 L82 52 M62 88 L88 62 M74 91 L91 74"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      </svg>

      {/* Hand-drawn paper airplane + loopy dashed pencil flight path */}
      <svg
        className="diary-doodle diary-plane"
        viewBox="0 0 260 130"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="diary-flight-path"
          d="M12 108 C48 118 82 95 72 72 C62 52 38 62 46 82 C58 104 118 96 168 58"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeDasharray="6 6"
        />
        <g className="diary-plane-craft">
          <path
            className="diary-stroke"
            d="M174 52 L242 26 L204 76 L192 58 Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="diary-stroke"
            d="M242 26 L192 58 L190 78 L201 66"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>

      {/* Left-margin hand-drawn lightbulb ("idea!" doodle) */}
      <svg
        className="diary-doodle diary-bulb"
        viewBox="0 0 120 140"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="diary-stroke"
          d="M60 28 C41 28 31 44 35 61 C38 72 46 78 48 89 L72 89 C74 78 82 72 85 61 C89 44 79 28 60 28 Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="diary-stroke"
          d="M49 96 L71 96 M51 103 L69 103 M55 110 L65 110 M53 64 C56 58 64 58 67 64 M60 64 L60 88"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Little glowing pencil sparks */}
        <path
          className="diary-stroke diary-bulb-sparks"
          d="M60 10 L60 20 M24 30 L32 36 M96 30 L88 36 M18 58 L27 58 M93 58 L102 58"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      {/* Bottom-right cozy sketched coffee cup with rising pencil steam */}
      <svg
        className="diary-doodle diary-coffee"
        viewBox="0 0 140 130"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="diary-steam"
          d="M50 42 C45 32 56 26 51 16 M68 40 C63 29 74 23 69 12 M85 43 C81 33 91 28 86 19"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          className="diary-stroke"
          d="M34 52 L100 52 L94 98 C93 107 84 112 67 112 C50 112 41 107 40 98 Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="diary-stroke"
          d="M99 61 C116 61 118 85 96 89"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          className="diary-stroke"
          d="M24 114 C46 118 90 118 112 114"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          className="diary-hatch"
          d="M44 66 L52 58 M45 78 L63 60 M47 90 L74 63 M55 98 L84 69 M68 103 L89 82"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      </svg>

      {/* Scattered tiny margin stars & hand-drawn spiral */}
      <svg
        className="diary-doodle diary-stars"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          className="diary-stroke"
          d="M32 22 L36 34 L48 35 L38 42 L41 54 L32 47 L23 54 L26 42 L16 35 L28 34 Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="diary-stroke"
          d="M84 70 L86 78 L94 79 L88 84 L90 92 L84 87 L78 92 L80 84 L74 79 L82 78 Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="diary-stroke diary-stroke-soft"
          d="M58 88 C62 84 68 86 67 92 C66 98 57 100 52 95 C47 89 51 78 60 76"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

export default DiarySketches;
