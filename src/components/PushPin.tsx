import { useId } from "react";

export type PushPinColor = "cherry" | "cobalt" | "amber" | "mint" | "berry" | "coral";

interface PushPinProps {
  color?: PushPinColor;
  size?: number;
  className?: string;
}

const PIN_PALETTES: Record<
  PushPinColor,
  {
    highlight: string;
    mid: string;
    deep: string;
    rim: string;
    stemLight: string;
    stemDark: string;
    flangeTop: string;
    flangeRim: string;
  }
> = {
  cherry: {
    highlight: "#ff9b93",
    mid: "#e53935",
    deep: "#9c1418",
    rim: "#6b0a0e",
    stemLight: "#f05650",
    stemDark: "#8f1317",
    flangeTop: "#f14b46",
    flangeRim: "#7d0e12",
  },
  cobalt: {
    highlight: "#96c7ff",
    mid: "#2b6ef2",
    deep: "#133ea3",
    rim: "#0a256a",
    stemLight: "#4c89ff",
    stemDark: "#12378f",
    flangeTop: "#3c7bf6",
    flangeRim: "#0e2d7a",
  },
  amber: {
    highlight: "#ffe494",
    mid: "#f49d1a",
    deep: "#b66106",
    rim: "#783a02",
    stemLight: "#ffb63b",
    stemDark: "#a65505",
    flangeTop: "#faa928",
    flangeRim: "#8c4503",
  },
  mint: {
    highlight: "#9ff5d8",
    mid: "#18b487",
    deep: "#0c7457",
    rim: "#064c38",
    stemLight: "#34cca0",
    stemDark: "#0b694e",
    flangeTop: "#24be91",
    flangeRim: "#085a42",
  },
  berry: {
    highlight: "#f9a8e6",
    mid: "#cf3f9c",
    deep: "#871860",
    rim: "#580c3e",
    stemLight: "#e05ab0",
    stemDark: "#791455",
    flangeTop: "#d94ca6",
    flangeRim: "#69104a",
  },
  coral: {
    highlight: "#ffb69e",
    mid: "#f15b40",
    deep: "#ac2916",
    rim: "#741509",
    stemLight: "#fb745b",
    stemDark: "#9c2412",
    flangeTop: "#f5674c",
    flangeRim: "#871c0d",
  },
};

const NOTE_TONE_PIN_MAP: Record<string, PushPinColor> = {
  gold: "cherry",
  cyan: "coral",
  coral: "cobalt",
  mint: "berry",
  lavender: "amber",
  peach: "mint",
};

export const getPinColorForTone = (tone?: string, index = 0): PushPinColor => {
  if (tone && NOTE_TONE_PIN_MAP[tone]) return NOTE_TONE_PIN_MAP[tone];
  const cycle: PushPinColor[] = ["cherry", "cobalt", "amber", "berry", "mint", "coral"];
  return cycle[Math.abs(index) % cycle.length];
};

const PushPin = ({ color = "cherry", size = 28, className }: PushPinProps) => {
  const uid = useId().replace(/:/g, "");
  const p = PIN_PALETTES[color];

  return (
    <svg
      width={size}
      height={Math.round(size * (48 / 44))}
      viewBox="0 0 44 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <radialGradient id={`${uid}-head`} cx="35%" cy="28%" r="72%" fx="32%" fy="24%">
          <stop offset="0%" stopColor={p.highlight} />
          <stop offset="34%" stopColor={p.mid} />
          <stop offset="78%" stopColor={p.deep} />
          <stop offset="100%" stopColor={p.rim} />
        </radialGradient>

        <linearGradient id={`${uid}-stem`} x1="25%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={p.stemLight} />
          <stop offset="52%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.stemDark} />
        </linearGradient>

        <radialGradient id={`${uid}-flange`} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor={p.highlight} />
          <stop offset="40%" stopColor={p.flangeTop} />
          <stop offset="85%" stopColor={p.deep} />
          <stop offset="100%" stopColor={p.flangeRim} />
        </radialGradient>

        <linearGradient id={`${uid}-steel`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8d99a8" />
          <stop offset="38%" stopColor="#f6f9fd" />
          <stop offset="68%" stopColor="#a7b3c2" />
          <stop offset="100%" stopColor="#55606e" />
        </linearGradient>

        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(34, 18, 6, 0.42)" />
          <stop offset="60%" stopColor="rgba(34, 18, 6, 0.18)" />
          <stop offset="100%" stopColor="rgba(34, 18, 6, 0)" />
        </radialGradient>
      </defs>

      {/* Soft angled cast shadow on the paper/photo */}
      <ellipse cx="27.5" cy="39.5" rx="12" ry="6.2" transform="rotate(14 27.5 39.5)" fill={`url(#${uid}-shadow)`} />
      <ellipse cx="23.5" cy="41.8" rx="5.5" ry="2.6" fill="rgba(30, 15, 5, 0.28)" />

      {/* Pinhole dimple where the needle enters */}
      <ellipse cx="21.2" cy="42.4" rx="2.3" ry="1.25" fill="rgba(34, 18, 8, 0.56)" />

      {/* Gleaming brushed-steel needle point */}
      <path d="M19.9 33.2 L22.5 33.2 L21.7 42.1 C21.5 42.6 20.9 42.6 20.7 42.1 Z" fill={`url(#${uid}-steel)`} />

      {/* Chubby glossy lower collar flange */}
      <ellipse cx="21.2" cy="31.2" rx="11.4" ry="5.5" fill={p.flangeRim} />
      <ellipse cx="21.2" cy="29.9" rx="11.2" ry="5.3" fill={`url(#${uid}-flange)`} />
      {/* Subtle rim glint on lower flange */}
      <path
        d="M12.8 29.4 C14.5 27.3 18.6 26.5 22.8 26.7"
        stroke="rgba(255, 255, 255, 0.46)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Cute tapered hourglass waist/neck */}
      <path
        d="M16.1 19.2 C16.6 23.6 15.8 26.7 14.3 29.3 C17.8 31.3 24.6 31.3 28.1 29.3 C26.6 26.7 25.8 23.6 26.3 19.2 Z"
        fill={`url(#${uid}-stem)`}
      />
      {/* Left vertical sheen on stem */}
      <path
        d="M17.8 20.8 C18.1 24.2 17.7 26.8 16.9 28.7"
        stroke="rgba(255, 255, 255, 0.34)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Plump glossy rounded pushpin head cap */}
      <ellipse cx="21.2" cy="15.2" rx="13.2" ry="10.4" fill={p.rim} />
      <ellipse cx="21.2" cy="13.8" rx="13.1" ry="10.2" fill={`url(#${uid}-head)`} />

      {/* Warm subtle bounce highlight along the lower rim of the dome */}
      <path
        d="M13.6 20.4 C17.2 22.6 25.1 22.6 28.8 20.2"
        stroke="rgba(255, 255, 255, 0.22)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Cute juicy jelly-bean specular highlights on top-left */}
      <ellipse
        cx="16.2"
        cy="9.5"
        rx="4.8"
        ry="2.5"
        transform="rotate(-24 16.2 9.5)"
        fill="rgba(255, 255, 255, 0.62)"
      />
      <circle cx="12.2" cy="13.2" r="1.45" fill="rgba(255, 255, 255, 0.72)" />
    </svg>
  );
};

export default PushPin;
