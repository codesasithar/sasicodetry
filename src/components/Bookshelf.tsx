import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Dices,
  GalleryHorizontalEnd,
  Headphones,
  LampDesk,
  LayoutGrid,
  Library,
  Pause,
  Play,
  RotateCw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import MobileTypingReveal from "@/components/MobileTypingReveal";
import PushPin, { getPinColorForTone } from "@/components/PushPin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

// Existing asset imports
const briefHistoryOfTime = "/lovable-uploads/9187ac54-4777-4333-b976-3dfd06f39c82.webp";
import atomicHabits from "@/assets/books/atomic-habits.webp";
import richDadPoorDad from "@/assets/books/rich-dad-poor-dad.webp";
import originOfSpecies from "@/assets/books/origin-of-species.jpg";
import mindIsYourBusiness from "@/assets/books/mind-is-your-business.webp";
import powerOfSubconsciousMind from "@/assets/books/power-of-subconscious-mind.webp";
import dopamineDetox from "@/assets/books/dopamine-detox.webp";
import lifeLessonsBrainSurgeon from "@/assets/books/life-lessons-brain-surgeon.webp";

// New asset imports
import ikigai from "@/assets/books/ikigai.webp";
import theWhiteTiger from "@/assets/books/the-white-tiger.webp";

interface Book {
  id: string;
  title: string;
  author: string;
  cover: string;
  genre: string;
  status: "read" | "reading" | "to-read";
  summary: string;
  takeaway: string;
  callNumber: string;
  pages: number;
  year: number;
  spineColor: string;
  spineAccent: string;
  spineHeight: number;
  spineWidth: number;
  spineStyle: "banded" | "minimal" | "emblem" | "striped";
  audioSummary: string;
  audioTitle: string;
  audioDuration: string;
}

type ShelfView = "spines" | "shelf" | "grid";
type LampMode = "spotlight" | "warm" | "starlight" | "off";

const BOOKMARK_STORAGE_KEY = "portfolio-library-bookmarks";

const READING_VIBES = [
  "Deep Focus",
  "Midnight Cosmos",
  "Morning Pages",
  "Quiet Flow",
];

const formatAudioTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
};

const books: Book[] = [
  {
    id: "1",
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    cover: briefHistoryOfTime,
    genre: "Science",
    status: "read",
    summary: "Hawking's masterpiece explores the nature of time, space, and the universe in accessible language.",
    takeaway: "Zoom out far enough and human certainty shrinks—curiosity is the only compass that scales with the cosmos.",
    callNumber: "SCI·01",
    pages: 256,
    year: 1988,
    spineColor: "225 58% 22%",
    spineAccent: "48 96% 68%",
    spineHeight: 1.0,
    spineWidth: 50,
    spineStyle: "emblem",
    audioSummary: "/audio/books/brief-history-of-time.m4a",
    audioTitle: "Why Time Only Moves Forward",
    audioDuration: "1:39",
  },
  {
    id: "2",
    title: "Atomic Habits",
    author: "James Clear",
    cover: atomicHabits,
    genre: "Self-Help",
    status: "read",
    summary: "A practical guide to building good habits and breaking bad ones.",
    takeaway: "Make good actions obvious, attractive, easy, and satisfying—systems compound silently until results look sudden.",
    callNumber: "HAB·02",
    pages: 320,
    year: 2018,
    spineColor: "38 72% 38%",
    spineAccent: "48 98% 82%",
    spineHeight: 1.04,
    spineWidth: 54,
    spineStyle: "banded",
    audioSummary: "/audio/books/atomic-habits.m4a",
    audioTitle: "Why Systems Beat Goals",
    audioDuration: "1:46",
  },
  {
    id: "3",
    title: "Rich Dad Poor Dad",
    author: "Robert T. Kiyosaki",
    cover: richDadPoorDad,
    genre: "Finance",
    status: "read",
    summary: "Kiyosaki challenges conventional wisdom about money and investing.",
    takeaway: "Financial literacy begins with knowing the difference between assets that feed your future and liabilities that drain it.",
    callNumber: "FIN·03",
    pages: 336,
    year: 1997,
    spineColor: "276 48% 26%",
    spineAccent: "44 96% 68%",
    spineHeight: 0.96,
    spineWidth: 54,
    spineStyle: "striped",
    audioSummary: "/audio/books/rich-dad-poor-dad.m4a",
    audioTitle: "Assets That Pay While You Sleep",
    audioDuration: "1:27",
  },
  {
    id: "4",
    title: "The Origin of Species",
    author: "Charles Darwin",
    cover: originOfSpecies,
    genre: "Science",
    status: "read",
    summary: "Darwin's groundbreaking work that introduced the theory of evolution by natural selection.",
    takeaway: "Small variations tested relentlessly by reality reshape entire worlds over long horizons.",
    callNumber: "SCI·04",
    pages: 502,
    year: 1859,
    spineColor: "148 38% 22%",
    spineAccent: "42 86% 70%",
    spineHeight: 1.08,
    spineWidth: 60,
    spineStyle: "banded",
    audioSummary: "/audio/books/origin-of-species.m4a",
    audioTitle: "Evolution Favors Adaptability Over Strength",
    audioDuration: "1:37",
  },
  {
    id: "5",
    title: "Mind is Your Business",
    author: "Sadhguru",
    cover: mindIsYourBusiness,
    genre: "Philosophy",
    status: "read",
    summary: "Sadhguru explores the nature of the mind and consciousness.",
    takeaway: "Clarity arrives the moment you stop treating every stray thought as an instruction manual.",
    callNumber: "PHI·05",
    pages: 208,
    year: 2014,
    spineColor: "204 60% 24%",
    spineAccent: "188 92% 68%",
    spineHeight: 0.9,
    spineWidth: 46,
    spineStyle: "minimal",
    audioSummary: "/audio/books/mind-is-your-business.m4a",
    audioTitle: "Master the Supercomputer Inside Your Head",
    audioDuration: "1:43",
  },
  {
    id: "6",
    title: "The Power of Your Subconscious Mind",
    author: "Joseph Murphy",
    cover: powerOfSubconsciousMind,
    genre: "Self-Help",
    status: "read",
    summary: "Murphy reveals how to harness the incredible power of your subconscious mind.",
    takeaway: "Repeated inner dialogue becomes quiet autopilot—deliberate mental rehearsal shapes real-world composure.",
    callNumber: "MND·06",
    pages: 312,
    year: 1963,
    spineColor: "19 60% 28%",
    spineAccent: "38 96% 74%",
    spineHeight: 0.98,
    spineWidth: 52,
    spineStyle: "emblem",
    audioSummary: "/audio/books/power-of-subconscious-mind.m4a",
    audioTitle: "Reprogram Your Subconscious Mind Before Bed",
    audioDuration: "1:32",
  },
  {
    id: "7",
    title: "Dopamine Detox",
    author: "Thibaut Meurisse",
    cover: dopamineDetox,
    genre: "Self-Help",
    status: "read",
    summary: "A practical guide to removing distractions and training your brain to focus.",
    takeaway: "Lowering overstimulation restores deep work from a chore back into a natural flow state.",
    callNumber: "FOC·07",
    pages: 160,
    year: 2021,
    spineColor: "194 64% 22%",
    spineAccent: "178 90% 66%",
    spineHeight: 0.87,
    spineWidth: 44,
    spineStyle: "minimal",
    audioSummary: "/audio/books/dopamine-detox.m4a",
    audioTitle: "Reset Your Brain for Deep Focus",
    audioDuration: "1:36",
  },
  {
    id: "8",
    title: "Life Lessons from a Brain Surgeon",
    author: "Rahul Jandial",
    cover: lifeLessonsBrainSurgeon,
    genre: "Science",
    status: "read",
    summary: "Neurosurgeon Rahul Jandial draws on cutting-edge research to reveal the new science of the brain.",
    takeaway: "Sleep, movement, and lifelong learning physically rewire neural pathways at any age.",
    callNumber: "NEU·08",
    pages: 288,
    year: 2019,
    spineColor: "348 52% 28%",
    spineAccent: "14 95% 74%",
    spineHeight: 1.02,
    spineWidth: 52,
    spineStyle: "striped",
    audioSummary: "/audio/books/life-lessons-brain-surgeon.m4a",
    audioTitle: "Rewire Your Mind Like a Brain Surgeon",
    audioDuration: "1:28",
  },
  {
    id: "9",
    title: "Ikigai",
    author: "Héctor García and Francesc Miralles",
    cover: ikigai,
    genre: "Philosophy",
    status: "read",
    summary: "An investigation into the Japanese secret to a long, purposeful, and joyful life.",
    takeaway: "Longevity and joy meet where craft, community, movement, and gentle daily purpose overlap.",
    callNumber: "PHI·09",
    pages: 208,
    year: 2016,
    spineColor: "172 48% 26%",
    spineAccent: "44 92% 76%",
    spineHeight: 0.93,
    spineWidth: 46,
    spineStyle: "emblem",
    audioSummary: "/audio/books/ikigai.m4a",
    audioTitle: "Ikigai Secrets of Okinawan Centenarians",
    audioDuration: "1:33",
  },
  {
    id: "10",
    title: "The White Tiger",
    author: "Aravind Adiga",
    cover: theWhiteTiger,
    genre: "Fiction",
    status: "read",
    summary: "A compelling, darkly humorous story tracking a driver's journey through modern India's rigid class struggles.",
    takeaway: "Sharp satire exposes unseen social architectures with unforgettable voice and biting irony.",
    callNumber: "FIC·10",
    pages: 304,
    year: 2008,
    spineColor: "28 54% 24%",
    spineAccent: "44 96% 72%",
    spineHeight: 0.99,
    spineWidth: 52,
    spineStyle: "banded",
    audioSummary: "/audio/books/the-white-tiger.m4a",
    audioTitle: "The Cost of Escaping the Rooster Coop",
    audioDuration: "1:28",
  },
];

/* Interactive Brass & Glass Hourglass Curio (replaces cactus) */
const ShelfHourglass = ({
  flips,
  flowing,
  onFlip,
}: {
  flips: number;
  flowing: boolean;
  onFlip: () => void;
}) => (
  <button
    type="button"
    className="library-curio-btn library-hourglass-btn"
    data-flowing={flowing}
    onClick={onFlip}
    title="Click to flip the reading hourglass"
    aria-label="Reading hourglass curio. Click to flip and start sand flow"
  >
    <span
      className="library-hourglass-rotor"
      style={{ transform: `rotate(${flips * 180}deg)` }}
    >
      <svg className="library-curio-svg" viewBox="0 0 64 104" role="img" aria-hidden="true">
        {/* Brass frame pillars */}
        <rect x="10" y="6" width="44" height="6" rx="2.5" className="library-curio-brass" />
        <rect x="10" y="92" width="44" height="6" rx="2.5" className="library-curio-brass" />
        <rect x="14" y="12" width="2.5" height="80" rx="1" className="library-curio-pillar" />
        <rect x="47.5" y="12" width="2.5" height="80" rx="1" className="library-curio-pillar" />
        {/* Glass bulbs */}
        <path
          d="M19 13h26c0 17-9 29-13 39 4 10 13 22 13 39H19c0-17 9-29 13-39-4-10-13-22-13-39Z"
          className="library-hourglass-glass"
        />
        {/* Upper sand */}
        <path
          d="M23 23h18c-1.5 11-6 18-9 24-3-6-7.5-13-9-24Z"
          className="library-hourglass-sand-top"
        />
        {/* Flowing sand stream */}
        <line x1="32" y1="50" x2="32" y2="85" className="library-hourglass-stream" />
        {/* Lower sand pile */}
        <path
          d="M21 89c2-9 7-15 11-16 4 1 9 7 11 16H21Z"
          className="library-hourglass-sand-bottom"
        />
        {/* Glass specular highlight */}
        <path
          d="M22.5 17c.5 9 3.5 17 6 23"
          fill="none"
          stroke="hsl(0 0% 100% / 0.42)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
    <span className="library-curio-tag">{flowing ? "Flowing" : "Flip"}</span>
  </button>
);

/* Interactive Steaming Coffee Mug on Mini Book Stack Curio */
const ShelfCoffeeCurio = ({
  vibe,
  steamingBoost,
  onSip,
}: {
  vibe: string;
  steamingBoost: boolean;
  onSip: () => void;
}) => (
  <button
    type="button"
    className="library-curio-btn library-coffee-btn"
    data-boost={steamingBoost}
    onClick={onSip}
    title={`Reading mood: ${vibe} — click to freshen your cup`}
    aria-label={`Steaming coffee mug on book stack. Current mood ${vibe}. Click to cycle mood`}
  >
    <svg className="library-curio-svg library-coffee-svg" viewBox="0 0 84 114" role="img" aria-hidden="true">
      {/* Gentle rising steam wisps */}
      <path className="library-steam-path library-steam-1" d="M31 35c-3-6 4-10 1-17" />
      <path className="library-steam-path library-steam-2" d="M40 33c-3-7 4-11 1-19" />
      <path className="library-steam-path library-steam-3" d="M49 36c-2-5 3-9 1-15" />
      {/* Ceramic mug */}
      <path
        d="M55 48h7c5 0 8 3.5 8 8.5S67 65 62 65h-7"
        fill="none"
        className="library-mug-handle"
      />
      <rect x="22" y="42" width="35" height="31" rx="5" className="library-mug-body" />
      <ellipse cx="39.5" cy="43.5" rx="15" ry="3" className="library-mug-coffee" />
      <path d="M27 50v15" stroke="hsl(0 0% 100% / 0.28)" strokeWidth="2" strokeLinecap="round" />
      {/* Mini horizontal stacked books under the mug */}
      <rect x="10" y="75" width="62" height="14" rx="2.5" className="library-stack-book-1" />
      <line x1="17" y1="82" x2="54" y2="82" className="library-stack-foil" />
      <rect x="6" y="90" width="70" height="16" rx="2.5" className="library-stack-book-2" />
      <line x1="14" y1="98" x2="62" y2="98" className="library-stack-foil" />
    </svg>
    <span className="library-curio-tag">{vibe}</span>
  </button>
);

const libraryNotes = [
  {
    book: "A Brief History of Time",
    line: "The universe is strange enough to make curiosity a daily habit.",
    tone: "gold",
  },
  {
    book: "Atomic Habits",
    line: "Tiny habits are votes cast for the person you are becoming.",
    tone: "cyan",
  },
  {
    book: "Ikigai",
    line: "A meaningful life can begin with one useful thing, done with care.",
    tone: "coral",
  },
  {
    book: "Life Lessons from a Brain Surgeon",
    line: "Your brain is not a statue; it is a city that keeps rebuilding itself.",
    tone: "mint",
  },
  {
    book: "Dopamine Detox",
    line: "When every ping feels urgent, silence becomes a superpower.",
    tone: "lavender",
  },
  {
    book: "The White Tiger",
    line: "Ambition can be a ladder, a trap, or a very strange car ride.",
    tone: "peach",
  },
  {
    book: "Rich Dad Poor Dad",
    line: "Assets pay you while you sleep; liabilities just look great in photos.",
    tone: "coral",
  },
  {
    book: "The Origin of Species",
    line: "It was never survival of the strongest — it is survival of the most adaptable.",
    tone: "mint",
  },
  {
    book: "Mind is Your Business",
    line: "Your mind is not a monkey. It is a supercomputer nobody has trained yet.",
    tone: "cyan",
  },
  {
    book: "The Power of Your Subconscious Mind",
    line: "Your subconscious takes orders literally and works the night shift — choose your words.",
    tone: "peach",
  },
  {
    book: "A Brief History of Time",
    line: "Hawking joked every equation halves your readers. This note contains zero.",
    tone: "lavender",
  },
  {
    book: "Atomic Habits",
    line: "You do not rise to the level of your goals; you fall to the level of your systems.",
    tone: "gold",
  },
  {
    book: "Ikigai",
    line: "Purpose is less a lightning bolt and more a lamp you remember to switch on.",
    tone: "cyan",
  },
  {
    book: "The White Tiger",
    line: "A sharp story can make the familiar world look newly strange.",
    tone: "mint",
  },
  {
    book: "Life Lessons from a Brain Surgeon",
    line: "Rest is not a software update you can keep postponing forever.",
    tone: "coral",
  },
  {
    book: "Dopamine Detox",
    line: "If your phone is always in your hand, your attention has a roommate.",
    tone: "lavender",
  },
];

const LAMP_LABELS: Record<LampMode, string> = {
  spotlight: "Spotlight",
  warm: "Golden Hour",
  starlight: "Starlight",
  off: "Lamp Off",
};

const DUST_MOTES = [
  { left: "14%", top: "22%", delay: "0s", duration: "8.2s", size: "3px" },
  { left: "26%", top: "52%", delay: "1.3s", duration: "9.6s", size: "2.2px" },
  { left: "39%", top: "18%", delay: "2.5s", duration: "8.8s", size: "3.5px" },
  { left: "51%", top: "40%", delay: "0.6s", duration: "10.4s", size: "2.6px" },
  { left: "64%", top: "20%", delay: "3.1s", duration: "8.1s", size: "3px" },
  { left: "76%", top: "56%", delay: "1.8s", duration: "9.1s", size: "2.4px" },
  { left: "86%", top: "30%", delay: "2.2s", duration: "7.8s", size: "3px" },
  { left: "31%", top: "70%", delay: "4.0s", duration: "9.8s", size: "2.5px" },
  { left: "58%", top: "68%", delay: "2.1s", duration: "7.6s", size: "3px" },
  { left: "70%", top: "14%", delay: "0.9s", duration: "11s", size: "2px" },
];

const loadInitialBookmarks = (): string[] => {
  try {
    const raw = window.localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return ["1", "2"];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : ["1", "2"];
  } catch {
    return ["1", "2"];
  }
};

const Bookshelf = () => {
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [readerTab, setReaderTab] = useState<"note" | "takeaway">("note");
  const [readerFlipping, setReaderFlipping] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeGenre, setActiveGenre] = useState("All");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(loadInitialBookmarks);
  const [featuredBookId, setFeaturedBookId] = useState(books[0]?.id ?? "");
  const [isShelfPaused, setIsShelfPaused] = useState(false);
  const [isShelfPointerOver, setIsShelfPointerOver] = useState(false);
  const [shelfView, setShelfView] = useState<ShelfView>("spines");
  const [lampMode, setLampMode] = useState<LampMode>("spotlight");
  const [lampChainPulling, setLampChainPulling] = useState(false);
  const [isCoverFlipped, setIsCoverFlipped] = useState(false);
  const [hoveredShelfIndex, setHoveredShelfIndex] = useState<number | null>(null);
  const [plankShineX, setPlankShineX] = useState<number>(50);
  const [rouletteIndex, setRouletteIndex] = useState<number | null>(null);
  const [celebratingPick, setCelebratingPick] = useState(false);
  const [hourglassFlips, setHourglassFlips] = useState(0);
  const [hourglassFlowing, setHourglassFlowing] = useState(false);
  const [vibeIndex, setVibeIndex] = useState(0);
  const [coffeeBoost, setCoffeeBoost] = useState(false);
  const [coverTilt, setCoverTilt] = useState({ x: -10, y: 2, glareX: 30, glareY: 20 });

  // NotebookLM Audio Overview playback state
  const summaryAudioRef = useRef<HTMLAudioElement>(null);
  const [playingAudioBookId, setPlayingAudioBookId] = useState<string | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDurationSec, setAudioDurationSec] = useState(0);
  const [audioPlaybackRate, setAudioPlaybackRate] = useState<1 | 1.25 | 1.5>(1);

  const stageRef = useRef<HTMLDivElement>(null);
  const shelfTrackRef = useRef<HTMLDivElement>(null);
  const spineTrackRef = useRef<HTMLDivElement>(null);
  const featuredCoverRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const isProgrammaticScrollRef = useRef(false);
  const rouletteTimeoutsRef = useRef<number[]>([]);
  const hourglassTimerRef = useRef<number>(0);
  const dragStateRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });
  const [readerOrigin, setReaderOrigin] = useState({ x: 0, y: 0, scaleX: 0.25, scaleY: 0.35 });
  const readerSpreadRef = useRef<HTMLDivElement>(null);
  const readerSourceRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);

  const genres = ["All", ...Array.from(new Set(books.map((book) => book.genre)))];
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleBooks = useMemo(
    () =>
      books.filter((book) => {
        const matchesGenre = activeGenre === "All" || book.genre === activeGenre;
        const matchesSaved = !showSavedOnly || bookmarkedIds.includes(book.id);
        const matchesQuery =
          !normalizedQuery ||
          `${book.title} ${book.author} ${book.genre} ${book.summary} ${book.takeaway}`
            .toLowerCase()
            .includes(normalizedQuery);
        return matchesGenre && matchesSaved && matchesQuery;
      }),
    [activeGenre, showSavedOnly, bookmarkedIds, normalizedQuery]
  );

  const visibleBookIds = useMemo(() => visibleBooks.map((book) => book.id), [visibleBooks]);
  const activeFeaturedBookId = visibleBooks.some((book) => book.id === featuredBookId)
    ? featuredBookId
    : visibleBooks[0]?.id ?? "";
  const activeBook = visibleBooks.find((book) => book.id === activeFeaturedBookId) ?? null;
  const activeBookIndex = activeBook ? visibleBooks.findIndex((book) => book.id === activeBook.id) : -1;
  const activeNote = activeBook ? libraryNotes.find((note) => note.book === activeBook.title) : null;
  const isActiveBookmarked = activeBook ? bookmarkedIds.includes(activeBook.id) : false;

  // Dynamic spotlight horizontal position (%) smoothly tracks hovered or active book
  const spotlightIndex = hoveredShelfIndex ?? rouletteIndex ?? (activeBookIndex >= 0 ? activeBookIndex : 0);
  const spotlightPercent =
    visibleBooks.length <= 1 ? 50 : 14 + (spotlightIndex / Math.max(1, visibleBooks.length - 1)) * 72;

  // Persist bookmarks
  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(bookmarkedIds));
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }, [bookmarkedIds]);

  // Reset back-cover flip whenever featured book changes
  useEffect(() => {
    setIsCoverFlipped(false);
  }, [activeFeaturedBookId]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      rouletteTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
      if (hourglassTimerRef.current) window.clearTimeout(hourglassTimerRef.current);
    };
  }, []);

  // Auto-advance rotation when idle
  useEffect(() => {
    if (
      shelfView === "grid" ||
      isShelfPaused ||
      isShelfPointerOver ||
      isAudioPlaying ||
      selectedBook ||
      isCoverFlipped ||
      rouletteIndex !== null ||
      visibleBookIds.length < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    const timer = window.setInterval(() => {
      setFeaturedBookId((currentId) => {
        const currentIndex = visibleBookIds.indexOf(currentId);
        return visibleBookIds[(currentIndex + 1 + visibleBookIds.length) % visibleBookIds.length];
      });
    }, 5800);

    return () => window.clearInterval(timer);
  }, [
    visibleBookIds,
    shelfView,
    isShelfPaused,
    isShelfPointerOver,
    isAudioPlaying,
    selectedBook,
    isCoverFlipped,
    rouletteIndex,
  ]);

  // Pause audio cleanly if component unmounts
  useEffect(() => {
    const audioEl = summaryAudioRef.current;
    return () => {
      if (audioEl) {
        audioEl.pause();
      }
    };
  }, []);

  const pauseOtherPageAudio = () => {
    const own = summaryAudioRef.current;
    document.querySelectorAll<HTMLAudioElement>("audio").forEach((el) => {
      if (el !== own && !el.paused) {
        el.pause();
      }
    });
  };

  const playBookAudio = useCallback(
    (book: Book, restartIfSame = false) => {
      const audio = summaryAudioRef.current;
      if (!audio) return;

      pauseOtherPageAudio();

      if (playingAudioBookId === book.id && !restartIfSame) {
        if (audio.paused) {
          audio.playbackRate = audioPlaybackRate;
          void audio.play().catch(() => {});
        }
        return;
      }

      audio.pause();
      audio.src = book.audioSummary;
      audio.currentTime = 0;
      audio.muted = isAudioMuted;
      audio.playbackRate = audioPlaybackRate;
      setPlayingAudioBookId(book.id);
      setAudioCurrentTime(0);
      setAudioDurationSec(0);
      void audio.play().catch(() => {
        setIsAudioPlaying(false);
      });
    },
    [playingAudioBookId, audioPlaybackRate, isAudioMuted]
  );

  const toggleAudioPlayback = useCallback(
    (book: Book) => {
      const audio = summaryAudioRef.current;
      if (!audio) return;
      if (playingAudioBookId !== book.id) {
        playBookAudio(book, true);
        return;
      }
      if (audio.paused) {
        pauseOtherPageAudio();
        audio.playbackRate = audioPlaybackRate;
        void audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    },
    [playingAudioBookId, playBookAudio, audioPlaybackRate]
  );

  const stopBookAudio = useCallback(() => {
    const audio = summaryAudioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setAudioCurrentTime(0);
    setIsAudioPlaying(false);
  }, []);

  const seekBookAudio = (nextSeconds: number) => {
    const audio = summaryAudioRef.current;
    if (!audio) return;
    audio.currentTime = nextSeconds;
    setAudioCurrentTime(nextSeconds);
  };

  const cycleAudioSpeed = () => {
    const nextRate: 1 | 1.25 | 1.5 =
      audioPlaybackRate === 1 ? 1.25 : audioPlaybackRate === 1.25 ? 1.5 : 1;
    setAudioPlaybackRate(nextRate);
    if (summaryAudioRef.current) {
      summaryAudioRef.current.playbackRate = nextRate;
    }
  };

  const toggleAudioMute = () => {
    setIsAudioMuted((prev) => {
      const next = !prev;
      if (summaryAudioRef.current) summaryAudioRef.current.muted = next;
      return next;
    });
  };

  const toggleBookmark = useCallback((bookId: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId]
    );
  }, []);

  const cycleLampMode = () => {
    setLampMode((current) =>
      current === "spotlight"
        ? "warm"
        : current === "warm"
          ? "starlight"
          : current === "starlight"
            ? "off"
            : "spotlight"
    );
    setLampChainPulling(true);
    window.setTimeout(() => setLampChainPulling(false), 480);
  };

  const handleHourglassFlip = () => {
    setHourglassFlips((count) => count + 1);
    setHourglassFlowing(true);
    if (hourglassTimerRef.current) window.clearTimeout(hourglassTimerRef.current);
    hourglassTimerRef.current = window.setTimeout(() => {
      setHourglassFlowing(false);
    }, 5500);
  };

  const handleCoffeeSip = () => {
    setVibeIndex((idx) => (idx + 1) % READING_VIBES.length);
    setCoffeeBoost(true);
    window.setTimeout(() => setCoffeeBoost(false), 1100);
  };

  const handleShelfUnitPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(4, Math.min(96, ((event.clientX - rect.left) / rect.width) * 100));
    setPlankShineX(pct);
  };

  const triggerSurprisePick = () => {
    if (visibleBooks.length < 2 || rouletteIndex !== null) return;
    rouletteTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    rouletteTimeoutsRef.current = [];

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const candidates = visibleBooks.filter((b) => b.id !== activeFeaturedBookId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? visibleBooks[0];
    const targetIdx = visibleBooks.findIndex((b) => b.id === chosen.id);

    if (reducedMotion) {
      setFeaturedBookId(chosen.id);
      return;
    }

    if (shelfView === "grid") setShelfView("spines");

    const totalSteps = Math.max(8, visibleBooks.length + 3);
    let elapsed = 0;
    const startIdx = Math.max(0, activeBookIndex);

    for (let step = 1; step <= totalSteps; step++) {
      const delay = 68 + Math.round((step / totalSteps) * (step / totalSteps) * 160);
      elapsed += delay;
      const isFinal = step === totalSteps;
      const idx = isFinal ? targetIdx : (startIdx + step) % visibleBooks.length;

      const timerId = window.setTimeout(() => {
        setRouletteIndex(idx);
        if (isFinal) {
          setFeaturedBookId(chosen.id);
          setCelebratingPick(true);
          const endTimer = window.setTimeout(() => {
            setRouletteIndex(null);
            setCelebratingPick(false);
          }, 820);
          rouletteTimeoutsRef.current.push(endTimer);
        }
      }, elapsed);
      rouletteTimeoutsRef.current.push(timerId);
    }
  };

  const jumpToBookFromNote = (bookTitle: string) => {
    const match = books.find((b) => b.title === bookTitle);
    if (!match) return;
    if (activeGenre !== "All" && match.genre !== activeGenre) setActiveGenre("All");
    if (showSavedOnly && !bookmarkedIds.includes(match.id)) setShowSavedOnly(false);
    if (searchQuery) setSearchQuery("");
    setFeaturedBookId(match.id);
    setCelebratingPick(true);
    window.setTimeout(() => setCelebratingPick(false), 820);
    stageRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "nearest",
    });
  };

  const handleCoverPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || isCoverFlipped) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setCoverTilt({
      x: (px - 0.5) * 24,
      y: (0.5 - py) * 16,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
    });
  };

  const resetCoverTilt = () => {
    setCoverTilt({ x: -10, y: 2, glareX: 30, glareY: 20 });
  };

  const handleFeatureTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleFeatureTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch || visibleBooks.length < 2) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      moveFeaturedBook(dx < 0 ? 1 : -1);
    }
  };

  // Smoothly scroll the active spine into view on narrow screens
  useEffect(() => {
    if (!activeFeaturedBookId || shelfView !== "spines") return;
    const rack = spineTrackRef.current;
    if (!rack || rack.scrollWidth <= rack.clientWidth + 8) return;
    const target = Array.from(rack.querySelectorAll<HTMLElement>("[data-spine-id]")).find(
      (el) => el.dataset.spineId === activeFeaturedBookId
    );
    if (!target) return;
    const offset = target.getBoundingClientRect().left - rack.getBoundingClientRect().left + rack.scrollLeft;
    const targetLeft = offset - (rack.clientWidth - target.offsetWidth) / 2;
    rack.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [activeFeaturedBookId, shelfView]);

  // Smoothly scroll the selected volume to the center of the 3D cover-flow shelf
  useEffect(() => {
    if (!activeFeaturedBookId || shelfView !== "shelf") return;
    const shelf = shelfTrackRef.current;
    if (!shelf) return;
    const selectedVolume = Array.from(shelf.querySelectorAll<HTMLElement>("[data-book-id]")).find(
      (volume) => volume.dataset.bookId === activeFeaturedBookId
    );
    if (!selectedVolume) return;
    const volumeOffset =
      selectedVolume.getBoundingClientRect().left - shelf.getBoundingClientRect().left + shelf.scrollLeft;
    const targetLeft = volumeOffset - (shelf.clientWidth - selectedVolume.offsetWidth) / 2;
    if (Math.abs(shelf.scrollLeft - targetLeft) < 4) return;
    isProgrammaticScrollRef.current = true;
    shelf.scrollTo({
      left: targetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    const timer = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 540);
    return () => window.clearTimeout(timer);
  }, [activeFeaturedBookId, shelfView]);

  // Real-time 3D interactive Cover-Flow scroll physics + center-book sync
  useEffect(() => {
    if (shelfView !== "shelf") return;
    const shelf = shelfTrackRef.current;
    if (!shelf) return;

    let frame = 0;
    let settleTimer = 0;

    const update3DCurve = () => {
      frame = 0;
      const shelfRect = shelf.getBoundingClientRect();
      const centerX = shelfRect.left + shelfRect.width / 2;
      const halfSpan = Math.max(shelfRect.width * 0.45, 160);
      const items = Array.from(shelf.querySelectorAll<HTMLElement>("[data-book-id]"));

      let closestId = "";
      let closestAbs = Number.POSITIVE_INFINITY;

      for (const item of items) {
        const rect = item.getBoundingClientRect();
        const itemCenter = rect.left + rect.width / 2;
        const rawOffset = (itemCenter - centerX) / halfSpan;
        const clamped = Math.max(-2.4, Math.min(2.4, rawOffset));
        const abs = Math.abs(clamped);

        item.style.setProperty("--book-offset", clamped.toFixed(3));
        item.style.setProperty("--book-abs", abs.toFixed(3));
        item.style.zIndex = String(Math.max(1, Math.round(12 - abs * 4)));

        if (abs < closestAbs) {
          closestAbs = abs;
          closestId = item.dataset.bookId ?? "";
        }
      }

      return closestId;
    };

    const scheduleCurve = (syncActive: boolean) => {
      if (!frame) {
        frame = window.requestAnimationFrame(() => {
          const centeredId = update3DCurve();
          if (syncActive && !isProgrammaticScrollRef.current && centeredId) {
            window.clearTimeout(settleTimer);
            settleTimer = window.setTimeout(() => {
              setFeaturedBookId((current) => (current === centeredId ? current : centeredId));
            }, 140);
          }
        });
      }
    };

    const onScroll = () => scheduleCurve(true);
    const onResize = () => scheduleCurve(false);

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      if (shelf.scrollWidth <= shelf.clientWidth + 8) return;
      const atLeftEdge = shelf.scrollLeft <= 1 && event.deltaY < 0;
      const atRightEdge = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 2 && event.deltaY > 0;
      if (atLeftEdge || atRightEdge) return;
      event.preventDefault();
      shelf.scrollLeft += event.deltaY * 1.1;
    };

    scheduleCurve(false);
    shelf.addEventListener("scroll", onScroll, { passive: true });
    shelf.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      shelf.removeEventListener("scroll", onScroll);
      shelf.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [shelfView, visibleBookIds]);

  const handleShelfPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const shelf = shelfTrackRef.current;
    if (!shelf) return;
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: shelf.scrollLeft,
      moved: false,
    };
    shelf.dataset.dragging = "true";
  };

  const handleShelfPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const shelf = shelfTrackRef.current;
    if (!shelf) return;
    const dx = event.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) dragStateRef.current.moved = true;
    shelf.scrollLeft = dragStateRef.current.scrollLeft - dx * 1.25;
  };

  const endShelfDrag = () => {
    const shelf = shelfTrackRef.current;
    dragStateRef.current.active = false;
    if (shelf) delete shelf.dataset.dragging;
    window.setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 60);
  };

  const moveFeaturedBook = useCallback(
    (offset: number) => {
      if (!visibleBooks.length) return;
      const nextIndex = (activeBookIndex + offset + visibleBooks.length) % visibleBooks.length;
      setFeaturedBookId(visibleBooks[nextIndex].id);
    },
    [activeBookIndex, visibleBooks]
  );

  const selectBook = (book: Book, element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    readerSourceRef.current = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    setReaderTab("note");
    setSelectedBook(book);
    playBookAudio(book);
  };

  const navigateReaderBook = useCallback(
    (offset: number) => {
      if (!selectedBook || visibleBooks.length < 2) return;
      const idx = visibleBooks.findIndex((b) => b.id === selectedBook.id);
      if (idx === -1) return;
      const nextBook = visibleBooks[(idx + offset + visibleBooks.length) % visibleBooks.length];
      setReaderFlipping(true);
      playBookAudio(nextBook, true);
      window.setTimeout(() => {
        setSelectedBook(nextBook);
        setFeaturedBookId(nextBook.id);
        setReaderTab("note");
        setReaderFlipping(false);
      }, 190);
    },
    [selectedBook, visibleBooks, playBookAudio]
  );

  const switchReaderPage = (tab: "note" | "takeaway") => {
    if (tab === readerTab) return;
    setReaderFlipping(true);
    window.setTimeout(() => {
      setReaderTab(tab);
      setReaderFlipping(false);
    }, 180);
  };

  // Keyboard navigation inside the Open Book dialog
  useEffect(() => {
    if (!selectedBook) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigateReaderBook(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        navigateReaderBook(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedBook, navigateReaderBook]);

  useLayoutEffect(() => {
    const source = readerSourceRef.current;
    const spread = readerSpreadRef.current;
    if (!selectedBook || !source || !spread) return;

    const bounds = spread.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height / 2;
    const width = spread.offsetWidth;
    const height = spread.offsetHeight;
    if (!width || !height) return;

    setReaderOrigin({
      x: source.left - centerX,
      y: source.top + source.height / 2 - centerY,
      scaleX: (source.width * 2) / width,
      scaleY: source.height / height,
    });
  }, [selectedBook]);

  const getStatusText = (status: Book["status"]) => {
    switch (status) {
      case "read":
        return "Completed";
      case "reading":
        return "Currently Reading";
      case "to-read":
        return "Want to Read";
      default:
        return "";
    }
  };

  const openFeaturedBook = () => {
    if (activeBook && featuredCoverRef.current) selectBook(activeBook, featuredCoverRef.current);
  };

  const getDominoLean = (idx: number): number => {
    const focusIdx = hoveredShelfIndex ?? rouletteIndex;
    if (focusIdx === null) return 0;
    const delta = idx - focusIdx;
    if (delta === -1) return -4.2;
    if (delta === 1) return 4.2;
    if (delta === -2) return -1.8;
    if (delta === 2) return 1.8;
    return 0;
  };

  // Show hovered book's accent color immediately for silky color harmony
  const spotlightBook =
    (hoveredShelfIndex !== null ? visibleBooks[hoveredShelfIndex] : null) ?? activeBook;
  const activeAccent = spotlightBook?.spineAccent ?? "187 92% 54%";
  const activeSpineTint = spotlightBook?.spineColor ?? "215 28% 18%";

  const renderAudioOverviewPlayer = (book: Book, variant: "lectern" | "reader") => {
    const isThisBookLoaded = playingAudioBookId === book.id;
    const isThisBookPlaying = isThisBookLoaded && isAudioPlaying;
    const currentSec = isThisBookLoaded ? audioCurrentTime : 0;
    const totalSec = isThisBookLoaded && audioDurationSec > 0 ? audioDurationSec : 0;
    const progressPct = totalSec > 0 ? Math.min(100, (currentSec / totalSec) * 100) : 0;

    return (
      <div
        className={`library-nlm-player library-nlm-player-${variant}`}
        data-playing={isThisBookPlaying}
        role="region"
        aria-label={`NotebookLM audio summary for ${book.title}`}
      >
        <div className="library-nlm-top">
          <button
            type="button"
            className="library-nlm-play-btn"
            onClick={() => toggleAudioPlayback(book)}
            aria-label={
              isThisBookPlaying
                ? `Pause NotebookLM audio summary for ${book.title}`
                : `Play NotebookLM audio summary for ${book.title}`
            }
          >
            {isThisBookPlaying ? (
              <Pause size={22} className="fill-current" aria-hidden="true" />
            ) : (
              <Play size={22} className="translate-x-[1.5px] fill-current" aria-hidden="true" />
            )}
          </button>

          <div className="library-nlm-meta">
            <div className="library-nlm-badge-row">
              <span className="library-nlm-badge">
                <Headphones size={15} aria-hidden="true" />
                <span>NotebookLM Audio Summary</span>
              </span>
              <span className="library-nlm-wave" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </span>
            </div>
            <p className="library-nlm-episode">{book.audioTitle}</p>
          </div>

          <div className="library-nlm-tools">
            <button
              type="button"
              className="library-nlm-tool-btn"
              onClick={cycleAudioSpeed}
              aria-label={`Playback speed ${audioPlaybackRate}x. Click to change`}
              title="Change playback speed"
            >
              {audioPlaybackRate}×
            </button>
            <button
              type="button"
              className="library-nlm-tool-btn"
              onClick={toggleAudioMute}
              aria-label={isAudioMuted ? "Unmute audio summary" : "Mute audio summary"}
              title={isAudioMuted ? "Unmute" : "Mute"}
            >
              {isAudioMuted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="library-nlm-scrubber-row">
          <span className="library-nlm-time">{formatAudioTime(currentSec)}</span>
          <div className="library-nlm-track">
            <span className="library-nlm-track-fill" style={{ width: `${progressPct}%` }} />
            <input
              type="range"
              min={0}
              max={totalSec || 100}
              step={0.25}
              value={isThisBookLoaded ? currentSec : 0}
              disabled={!isThisBookLoaded || totalSec === 0}
              aria-label={`Seek NotebookLM audio for ${book.title}`}
              onChange={(event) => seekBookAudio(Number(event.target.value))}
            />
          </div>
          <span className="library-nlm-time">
            {totalSec > 0 ? formatAudioTime(totalSec) : book.audioDuration}
          </span>
        </div>
      </div>
    );
  };

  return (
    <section id="bookshelf" className="section-container bg-background">
      {/* Persistent audio engine for instant NotebookLM Audio Overview playback on click */}
      <audio
        ref={summaryAudioRef}
        preload="none"
        onPlay={() => setIsAudioPlaying(true)}
        onPause={() => setIsAudioPlaying(false)}
        onEnded={() => {
          setIsAudioPlaying(false);
          setAudioCurrentTime(0);
        }}
        onLoadedMetadata={(event) => {
          setAudioDurationSec(event.currentTarget.duration || 0);
        }}
        onTimeUpdate={(event) => {
          setAudioCurrentTime(event.currentTarget.currentTime);
        }}
      />
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-10 text-center sm:mb-14">
          <div className="mb-4 flex items-center justify-center gap-2.5 sm:gap-3">
            <BookOpen className="h-6 w-6 shrink-0 text-primary sm:h-8 sm:w-8" />
            <h2 className="mb-0 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl">
              <MobileTypingReveal>My Library</MobileTypingReveal>
            </h2>
          </div>
          <p className="glass-bg mx-auto mb-0 inline-block max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            <MobileTypingReveal startDelay={180}>
              A curated collection of books that have shaped my thinking and inspired my journey
            </MobileTypingReveal>
          </p>
        </div>

        <div className="w-full">
          <Card
            style={{ touchAction: "pan-y" }}
            className="relative overflow-hidden border-border bg-card p-3 shadow-none sm:p-4 md:p-6"
          >
            {/* Pinned reading notes inspired by the books on the shelf */}
            <section className="library-notes" data-collapsed={!notesExpanded} aria-labelledby="library-notes-title">
              <div className="library-notes-heading">
                <div>
                  <p className="library-notes-kicker">MARGIN NOTES / {String(libraryNotes.length).padStart(2, "0")}</p>
                  <h3 id="library-notes-title" className="library-notes-title">
                    Ideas worth pinning
                  </h3>
                </div>
                <div className="library-notes-actions">
                  <span className="library-notes-mark" aria-hidden="true">
                    CLICK NOTE TO FIND BOOK
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    aria-expanded={notesExpanded}
                    aria-controls="library-notes-grid"
                    onClick={() => setNotesExpanded((expanded) => !expanded)}
                  >
                    {notesExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    {notesExpanded ? "Show fewer" : `Show more · ${libraryNotes.length - 6}`}
                  </Button>
                </div>
              </div>
              <div className="library-notes-grid" id="library-notes-grid">
                {(notesExpanded ? libraryNotes : libraryNotes.slice(0, 6)).map((note, index) => (
                  <button
                    key={`${note.book}-${index}`}
                    type="button"
                    className="library-note library-note-interactive"
                    data-tone={note.tone}
                    data-note-index={index + 1}
                    data-linked-active={activeBook?.title === note.book}
                    style={{ "--note-index": index } as CSSProperties}
                    onClick={() => jumpToBookFromNote(note.book)}
                    aria-label={`Jump to ${note.book} on the shelf`}
                  >
                    <PushPin color={getPinColorForTone(note.tone, index)} size={26} className="library-note-pin" />
                    <p className="library-note-line">“{note.line}”</p>
                    <p className="library-note-source">
                      Inspired by <span>{note.book}</span>
                      <ArrowUpRight className="library-note-jump-icon" size={12} aria-hidden="true" />
                    </p>
                  </button>
                ))}
              </div>
            </section>

            <div className="library-toolbar" role="search" aria-label="Find a book">
              <div className="library-search">
                <Search className="library-search-icon" size={17} aria-hidden="true" />
                <label className="sr-only" htmlFor="library-search-input">
                  Search books by title, author, genre, or idea
                </label>
                <input
                  id="library-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setSelectedBook(null);
                  }}
                  placeholder="Search your library…"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="library-search-clear"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedBook(null);
                    }}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="library-filter-list" role="group" aria-label="Filter by genre">
                {genres.map((genre) => (
                  <button
                    type="button"
                    className="library-filter-chip"
                    data-active={activeGenre === genre && !showSavedOnly}
                    aria-pressed={activeGenre === genre && !showSavedOnly}
                    key={genre}
                    onClick={() => {
                      setActiveGenre(genre);
                      setShowSavedOnly(false);
                      setSelectedBook(null);
                    }}
                  >
                    {genre}
                  </button>
                ))}
                <button
                  type="button"
                  className="library-filter-chip library-saved-chip"
                  data-active={showSavedOnly}
                  aria-pressed={showSavedOnly}
                  onClick={() => {
                    setShowSavedOnly((prev) => !prev);
                    setSelectedBook(null);
                  }}
                >
                  <Bookmark size={12} aria-hidden="true" className={showSavedOnly ? "fill-current" : ""} />
                  <span>Bookmarked ({bookmarkedIds.length})</span>
                </button>
              </div>
              <p className="library-result-count" aria-live="polite">
                <span>{visibleBooks.length}</span> of {books.length} books
              </p>
            </div>

            {/* Interactive Library Stage: Overhead Lamp, 3D Flippable Lectern & Living Morphing Shelf */}
            <div ref={stageRef}>
              {visibleBooks.length === 0 ? (
                <div className="library-empty-state">
                  <BookOpen size={26} aria-hidden="true" />
                  <p>No books match these filters.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveGenre("All");
                      setShowSavedOnly(false);
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              ) : activeBook ? (
                <div
                  className="library-gallery library-modern-stage"
                  data-paused={isShelfPaused}
                  data-lamp={lampMode}
                  data-celebrating={celebratingPick}
                  style={
                    {
                      "--book-accent": activeAccent,
                      "--book-spine-tint": activeSpineTint,
                      "--spotlight-x": `${spotlightPercent.toFixed(1)}%`,
                      "--plank-shine-x": `${plankShineX.toFixed(1)}%`,
                    } as CSSProperties
                  }
                  onPointerEnter={() => setIsShelfPointerOver(true)}
                  onPointerLeave={() => {
                    setIsShelfPointerOver(false);
                    setHoveredShelfIndex(null);
                  }}
                  onFocusCapture={() => setIsShelfPointerOver(true)}
                  onBlurCapture={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setIsShelfPointerOver(false);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (shelfView === "grid") return;
                    if (event.key === "ArrowLeft") {
                      event.preventDefault();
                      moveFeaturedBook(-1);
                    } else if (event.key === "ArrowRight") {
                      event.preventDefault();
                      moveFeaturedBook(1);
                    }
                  }}
                >
                  {/* Ambient dynamic atmosphere: color-reactive glow, sweeping lamp cone & floating particles */}
                  <div className="library-stage-ambient" aria-hidden="true">
                    <span className="library-stage-beam" />
                    <span className="library-stage-grid" />
                    <span className="library-lamp-cone" />
                    {lampMode !== "off" && (
                      <div className="library-dust-field">
                        {DUST_MOTES.map((mote, idx) => (
                          <span
                            key={idx}
                            className="library-dust-mote"
                            style={
                              {
                                left: mote.left,
                                top: mote.top,
                                width: mote.size,
                                height: mote.size,
                                animationDelay: mote.delay,
                                animationDuration: mote.duration,
                              } as CSSProperties
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Interactive Overhead Architectural Reading Lamp Bar */}
                  <div className="library-lamp-bar">
                    <div className="library-lamp-rail" aria-hidden="true">
                      <span className="library-lamp-carriage">
                        <span className="library-lamp-shade" />
                        <span className="library-lamp-filament" />
                      </span>
                    </div>
                    <div className="library-lamp-actions">
                      <button
                        type="button"
                        className="library-lamp-pull-btn"
                        data-pulling={lampChainPulling}
                        onClick={cycleLampMode}
                        aria-label={`Reading lamp mode: ${LAMP_LABELS[lampMode]}. Click to switch`}
                        title="Pull the chain to cycle shelf lighting atmospheres"
                      >
                        <LampDesk size={14} aria-hidden="true" />
                        <span>{LAMP_LABELS[lampMode]}</span>
                        <span className="library-lamp-chain" aria-hidden="true">
                          <i />
                        </span>
                      </button>
                      <button
                        type="button"
                        className="library-surprise-btn"
                        data-rolling={rouletteIndex !== null}
                        disabled={visibleBooks.length < 2 || rouletteIndex !== null}
                        onClick={triggerSurprisePick}
                        aria-label="Pick a random book with a shelf wave animation"
                        title="Spin the shelf to pick a random book"
                      >
                        <Dices size={14} aria-hidden="true" className="library-dice-icon" />
                        <span>Surprise me</span>
                      </button>
                    </div>
                  </div>

                  {shelfView !== "grid" ? (
                    <>
                      {/* Featured Book 3D Lectern with Front/Back 3D Flip */}
                      <div
                        className="library-feature"
                        onTouchStart={handleFeatureTouchStart}
                        onTouchEnd={handleFeatureTouchEnd}
                      >
                        <div className="library-feature-art-wrap">
                          <span className="library-feature-orbit" aria-hidden="true" />
                          <span className="library-feature-orbit library-feature-orbit-outer" aria-hidden="true" />

                          <div
                            ref={featuredCoverRef}
                            key={activeBook.id}
                            className="library-feature-cover library-3d-book"
                            data-flipped={isCoverFlipped}
                            data-bookmarked={isActiveBookmarked}
                            onPointerMove={handleCoverPointerMove}
                            onPointerLeave={resetCoverTilt}
                            style={
                              {
                                "--tilt-x": `${coverTilt.x}deg`,
                                "--tilt-y": `${coverTilt.y}deg`,
                                "--glare-x": `${coverTilt.glareX}%`,
                                "--glare-y": `${coverTilt.glareY}%`,
                              } as CSSProperties
                            }
                          >
                            <div className="library-3d-book-inner">
                              {/* Front Cover */}
                              <button
                                type="button"
                                className="library-3d-book-face library-3d-book-front"
                                aria-label={`Open ${activeBook.title} by ${activeBook.author}`}
                                onClick={openFeaturedBook}
                              >
                                <img src={activeBook.cover} alt="" decoding="async" />
                                <span className="library-feature-cover-edge" aria-hidden="true" />
                                <span className="library-book-glare" aria-hidden="true" />
                                {isActiveBookmarked && (
                                  <span className="library-ribbon-bookmark" aria-hidden="true" />
                                )}
                              </button>

                              {/* 3D Back Cover (revealed on Flip) */}
                              <div
                                className="library-3d-book-face library-3d-book-back"
                                style={
                                  {
                                    "--back-bg": activeBook.spineColor,
                                    "--back-accent": activeBook.spineAccent,
                                  } as CSSProperties
                                }
                              >
                                <span className="library-back-callno">{activeBook.callNumber}</span>
                                <p className="library-back-label">READER TAKEAWAY</p>
                                <p className="library-back-takeaway">“{activeBook.takeaway}”</p>
                                <div className="library-back-specs">
                                  <span>{activeBook.pages} pp</span>
                                  <span>·</span>
                                  <span>{activeBook.year}</span>
                                </div>
                                <div className="library-back-barcode" aria-hidden="true">
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                  <span />
                                </div>
                              </div>
                            </div>
                            <span className="library-book-pages-edge" aria-hidden="true" />
                          </div>

                          <div className="library-lectern-quick-actions">
                            <button
                              type="button"
                              className="library-lectern-pill"
                              data-active={isCoverFlipped}
                              onClick={() => setIsCoverFlipped((prev) => !prev)}
                              aria-pressed={isCoverFlipped}
                              aria-label={isCoverFlipped ? "Show front cover" : "Flip book to inspect back cover"}
                            >
                              <RotateCw size={12} aria-hidden="true" />
                              <span>{isCoverFlipped ? "Front cover" : "Flip cover"}</span>
                            </button>
                            <button
                              type="button"
                              className="library-lectern-pill"
                              data-active={isActiveBookmarked}
                              onClick={() => toggleBookmark(activeBook.id)}
                              aria-pressed={isActiveBookmarked}
                              aria-label={
                                isActiveBookmarked
                                  ? `Remove ${activeBook.title} from bookmarks`
                                  : `Bookmark ${activeBook.title}`
                              }
                            >
                              <Bookmark
                                size={12}
                                aria-hidden="true"
                                className={isActiveBookmarked ? "fill-current" : ""}
                              />
                              <span>{isActiveBookmarked ? "Saved" : "Save"}</span>
                            </button>
                          </div>

                          <span className="library-feature-pedestal" aria-hidden="true" />
                        </div>

                        <div className="library-feature-copy" key={activeBook.id}>
                          <p className="library-feature-kicker">
                            <span>{getStatusText(activeBook.status)}</span>
                            <i aria-hidden="true" />
                            <span>{activeBook.genre}</span>
                            <i aria-hidden="true" />
                            <span>{activeBook.callNumber}</span>
                          </p>
                          <p className="library-feature-index">
                            VOLUME {String(activeBookIndex + 1).padStart(2, "0")} /{" "}
                            {String(visibleBooks.length).padStart(2, "0")} · {activeBook.pages} PAGES ·{" "}
                            {activeBook.year}
                          </p>
                          <h3>{activeBook.title}</h3>
                          <p className="library-feature-author">by {activeBook.author}</p>
                          <p className="library-feature-summary">{activeBook.summary}</p>
                          {activeNote && (
                            <p className="library-feature-quote">
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                              <span>“{activeNote.line}”</span>
                            </p>
                          )}
                          <div className="library-feature-cta-row">
                            <button type="button" className="library-open-book" onClick={openFeaturedBook}>
                              <BookOpen size={16} aria-hidden="true" />
                              <span>Open & listen</span>
                              <ChevronRight size={16} aria-hidden="true" />
                            </button>
                            <span className="library-shelf-hint hidden sm:inline">
                              {shelfView === "spines"
                                ? "Hover to reveal cover · click any book to play NotebookLM summary"
                                : "Scroll or drag the 3D shelf · click any book to play audio summary"}
                            </span>
                            <span className="library-shelf-hint sm:hidden">
                              Tap a book to hear its NotebookLM summary
                            </span>
                          </div>
                          {renderAudioOverviewPlayer(activeBook, "lectern")}
                        </div>
                      </div>

                      {/* Shelf Mode Switcher & Playback Controls */}
                      <div className="library-shelf-controls-row">
                        <div className="library-shelf-label">
                          <span className="library-shelf-led" aria-hidden="true" />
                          <span>
                            {shelfView === "spines" ? "LIVING COVER-MORPH SHELF" : "3D COVER-FLOW SHELF"} ·{" "}
                            {String(visibleBooks.length).padStart(2, "0")} VOLUMES
                          </span>
                        </div>

                        <div className="library-shelf-controls-right">
                          <div className="library-view-switcher" role="tablist" aria-label="Shelf display mode">
                            <button
                              type="button"
                              role="tab"
                              aria-selected={shelfView === "spines"}
                              data-active={shelfView === "spines"}
                              onClick={() => setShelfView("spines")}
                            >
                              <Library size={14} aria-hidden="true" />
                              <span>Living Shelf</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={shelfView === "shelf"}
                              data-active={shelfView === "shelf"}
                              onClick={() => setShelfView("shelf")}
                            >
                              <GalleryHorizontalEnd size={14} aria-hidden="true" />
                              <span>3D Flow</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={false}
                              data-active={false}
                              onClick={() => setShelfView("grid")}
                            >
                              <LayoutGrid size={14} aria-hidden="true" />
                              <span>Grid</span>
                            </button>
                          </div>

                          <div className="library-feature-controls" role="group" aria-label="Book shelf controls">
                            <button type="button" aria-label="Previous book" onClick={() => moveFeaturedBook(-1)}>
                              <ChevronLeft size={17} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="library-auto-toggle"
                              aria-pressed={isShelfPaused}
                              aria-label={
                                isShelfPaused ? "Resume automatic book rotation" : "Pause automatic book rotation"
                              }
                              onClick={() => setIsShelfPaused((paused) => !paused)}
                            >
                              <span aria-hidden="true">{isShelfPaused ? "▶" : "Ⅱ"}</span>
                              <span>{isShelfPaused ? "Play" : "Auto"}</span>
                            </button>
                            <button type="button" aria-label="Next book" onClick={() => moveFeaturedBook(1)}>
                              <ChevronRight size={17} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* SHELF UNIT: Living Spine-to-Cover Morph Rack OR 3D Cover-Flow */}
                      <div
                        className="library-shelf-unit"
                        data-view={shelfView}
                        onPointerMove={handleShelfUnitPointerMove}
                      >
                        <div className="library-shelf-wall-glow" aria-hidden="true" />

                        {shelfView === "spines" ? (
                          <div
                            ref={spineTrackRef}
                            className="library-spine-rack"
                            role="group"
                            aria-label="Interactive living bookshelf — hover to reveal full book covers"
                            onPointerLeave={() => setHoveredShelfIndex(null)}
                          >
                            {/* Left Creative Desk Curio: Interactive Flipping Hourglass */}
                            <div className="library-shelf-curio hidden lg:flex">
                              <ShelfHourglass
                                flips={hourglassFlips}
                                flowing={hourglassFlowing}
                                onFlip={handleHourglassFlip}
                              />
                            </div>

                            {visibleBooks.map((book, idx) => {
                              const isCurrent = book.id === activeFeaturedBookId;
                              const isHovered = hoveredShelfIndex === idx;
                              const isRouletteHit = rouletteIndex === idx;
                              const isBookmarked = bookmarkedIds.includes(book.id);
                              // Show full cover smoothly when hovered, active (when nothing else is hovered), or roulette hit
                              const isRevealed = isHovered || isRouletteHit || (isCurrent && hoveredShelfIndex === null);
                              const leanDeg = getDominoLean(idx);

                              return (
                                <button
                                  key={book.id}
                                  type="button"
                                  className="library-morph-book"
                                  data-spine-id={book.id}
                                  data-active={isCurrent}
                                  data-revealed={isRevealed}
                                  data-hovered={isHovered}
                                  data-roulette={isRouletteHit}
                                  data-style={book.spineStyle}
                                  data-bookmarked={isBookmarked}
                                  aria-pressed={isCurrent}
                                  aria-label={`${book.title} by ${book.author}${isCurrent ? " — click again to open" : ""}`}
                                  style={
                                    {
                                      "--shelf-index": idx,
                                      "--spine-bg": book.spineColor,
                                      "--spine-accent": book.spineAccent,
                                      "--spine-height-scale": book.spineHeight,
                                      "--spine-width": `${book.spineWidth}px`,
                                      "--domino-lean": `${leanDeg}deg`,
                                    } as CSSProperties
                                  }
                                  onPointerEnter={() => setHoveredShelfIndex(idx)}
                                  onFocus={() => setHoveredShelfIndex(idx)}
                                  onClick={(event) => {
                                    playBookAudio(book);
                                    if (isCurrent) {
                                      selectBook(book, event.currentTarget);
                                    } else {
                                      setFeaturedBookId(book.id);
                                    }
                                  }}
                                  onDoubleClick={(event) => selectBook(book, event.currentTarget)}
                                >
                                  <span className="library-morph-stage">
                                    {/* Spine View (resting state) */}
                                    <span className="library-spine-body">
                                      {isBookmarked && <span className="library-spine-ribbon" aria-hidden="true" />}
                                      <span className="library-spine-band library-spine-band-top" aria-hidden="true" />
                                      <span className="library-spine-callno">{book.callNumber}</span>
                                      <span className="library-spine-title">{book.title}</span>
                                      <span className="library-spine-author">
                                        {book.author.split(" ").slice(-1)[0]}
                                      </span>
                                      <span
                                        className="library-spine-band library-spine-band-bottom"
                                        aria-hidden="true"
                                      />
                                      <span className="library-spine-sheen" aria-hidden="true" />
                                    </span>

                                    {/* Full Cover Photo Face (smoothly glides & unfolds into view on hover/active!) */}
                                    <span className="library-morph-cover-panel">
                                      <span className="library-morph-cover-clip">
                                        <img src={book.cover} alt="" loading="lazy" decoding="async" draggable={false} />
                                        <span className="library-shelf-spine-highlight" aria-hidden="true" />
                                        <span className="library-book-sheen" aria-hidden="true" />
                                        {isBookmarked && <span className="library-mini-ribbon" aria-hidden="true" />}
                                      </span>
                                      <span className="library-morph-cover-pages" aria-hidden="true" />
                                      <span className="library-morph-cover-pill" aria-hidden="true">
                                        {isCurrent ? "Open book" : book.genre}
                                      </span>
                                    </span>
                                  </span>

                                  <span className="library-morph-ground-shadow" aria-hidden="true" />
                                </button>
                              );
                            })}

                            {/* Right Creative Desk Curio: Steaming Coffee Cup on Stacked Books */}
                            <div className="library-shelf-curio hidden md:flex">
                              <ShelfCoffeeCurio
                                vibe={READING_VIBES[vibeIndex]}
                                steamingBoost={coffeeBoost}
                                onSip={handleCoffeeSip}
                              />
                            </div>
                          </div>
                        ) : (
                          <div
                            ref={shelfTrackRef}
                            className="library-volume-track library-shelf-track library-3d-scroll-track"
                            role="group"
                            aria-label="Browse books on interactive 3D shelf"
                            onPointerDown={handleShelfPointerDown}
                            onPointerMove={handleShelfPointerMove}
                            onPointerUp={endShelfDrag}
                            onPointerCancel={endShelfDrag}
                            onPointerLeave={() => {
                              endShelfDrag();
                              setHoveredShelfIndex(null);
                            }}
                          >
                            {visibleBooks.map((book, idx) => {
                              const isCurrent = book.id === activeFeaturedBookId;
                              const isBookmarked = bookmarkedIds.includes(book.id);
                              const isRouletteHit = rouletteIndex === idx;
                              return (
                                <button
                                  key={book.id}
                                  type="button"
                                  className="library-volume library-shelf-volume"
                                  data-book-id={book.id}
                                  data-active={isCurrent}
                                  data-roulette={isRouletteHit}
                                  aria-pressed={isCurrent}
                                  aria-label={`Show ${book.title} by ${book.author}`}
                                  style={
                                    {
                                      "--shelf-index": idx,
                                      "--spine-accent": book.spineAccent,
                                    } as CSSProperties
                                  }
                                  onPointerEnter={() => setHoveredShelfIndex(idx)}
                                  onFocus={() => setHoveredShelfIndex(idx)}
                                  onClick={(event) => {
                                    if (dragStateRef.current.moved) return;
                                    playBookAudio(book);
                                    if (isCurrent) {
                                      selectBook(book, event.currentTarget);
                                    } else {
                                      setFeaturedBookId(book.id);
                                    }
                                  }}
                                  onDoubleClick={(event) => {
                                    if (dragStateRef.current.moved) return;
                                    selectBook(book, event.currentTarget);
                                  }}
                                >
                                  <span className="library-volume-cover library-shelf-book-cover">
                                    <span className="library-book-inner-page" aria-hidden="true" />
                                    <span className="library-book-front-jacket">
                                      <img src={book.cover} alt="" loading="lazy" decoding="async" draggable={false} />
                                      <span className="library-shelf-spine-highlight" aria-hidden="true" />
                                      <span className="library-book-sheen" aria-hidden="true" />
                                      {isBookmarked && (
                                        <span className="library-mini-ribbon" aria-hidden="true" />
                                      )}
                                    </span>
                                    <span className="library-shelf-pages-rim" aria-hidden="true" />
                                  </span>
                                  <span className="library-shelf-book-shadow" aria-hidden="true" />
                                  <span className="library-volume-title">{book.title}</span>
                                  <span className="library-volume-author">{book.author}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Beveled floating architectural shelf ledge with cursor-tracking shine & scrubber dots */}
                        <div className="library-shelf-plank">
                          <span className="library-shelf-plank-top" aria-hidden="true" />
                          <span className="library-shelf-plank-front" aria-hidden="true">
                            <span className="library-plank-cursor-shine" />
                          </span>
                          <div className="library-shelf-progress" aria-hidden="true">
                            <span style={{ width: `${((activeBookIndex + 1) / visibleBooks.length) * 100}%` }} />
                          </div>
                          <div className="library-shelf-scrubber" role="tablist" aria-label="Jump to volume">
                            {visibleBooks.map((book, idx) => {
                              const isCurrent = book.id === activeFeaturedBookId;
                              return (
                                <button
                                  key={book.id}
                                  type="button"
                                  role="tab"
                                  aria-selected={isCurrent}
                                  aria-label={`Select ${book.title}`}
                                  title={`${book.callNumber} · ${book.title}`}
                                  className="library-scrubber-dot"
                                  data-active={isCurrent}
                                  style={{ "--dot-accent": book.spineAccent } as CSSProperties}
                                  onClick={() => setFeaturedBookId(book.id)}
                                  onPointerEnter={() => setHoveredShelfIndex(idx)}
                                />
                              );
                            })}
                          </div>
                          <span className="library-shelf-underglow" aria-hidden="true" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="library-shelf-controls-row mb-5 border-t-0 pt-0">
                        <div className="library-shelf-label">
                          <span className="library-shelf-led" aria-hidden="true" />
                          <span>ALL SHELVED VOLUMES · {String(visibleBooks.length).padStart(2, "0")}</span>
                        </div>
                        <div className="library-view-switcher" role="tablist" aria-label="Shelf display mode">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={false}
                            data-active={false}
                            onClick={() => setShelfView("spines")}
                          >
                            <Library size={14} aria-hidden="true" />
                            <span>Living Shelf</span>
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={false}
                            data-active={false}
                            onClick={() => setShelfView("shelf")}
                          >
                            <GalleryHorizontalEnd size={14} aria-hidden="true" />
                            <span>3D Flow</span>
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={true}
                            data-active={true}
                            onClick={() => setShelfView("grid")}
                          >
                            <LayoutGrid size={14} aria-hidden="true" />
                            <span>Grid</span>
                          </button>
                        </div>
                      </div>

                      <div className="library-grid-shelves">
                        {visibleBooks.map((book, idx) => {
                          const isBookmarked = bookmarkedIds.includes(book.id);
                          return (
                            <button
                              key={book.id}
                              type="button"
                              className="library-grid-book"
                              style={
                                {
                                  "--shelf-index": idx,
                                  "--spine-accent": book.spineAccent,
                                } as CSSProperties
                              }
                              onClick={(event) => {
                                setFeaturedBookId(book.id);
                                selectBook(book, event.currentTarget);
                              }}
                            >
                              <span className="library-grid-book-cover">
                                <span className="library-book-inner-page" aria-hidden="true" />
                                <span className="library-book-front-jacket">
                                  <img src={book.cover} alt="" loading="lazy" decoding="async" />
                                  <span className="library-shelf-spine-highlight" aria-hidden="true" />
                                  <span className="library-book-sheen" aria-hidden="true" />
                                  {isBookmarked && <span className="library-mini-ribbon" aria-hidden="true" />}
                                </span>
                                <span className="library-shelf-pages-rim" aria-hidden="true" />
                              </span>
                              <span className="library-grid-book-ledge" aria-hidden="true" />
                              <span className="library-grid-book-meta">
                                <span className="library-grid-book-genre">
                                  {book.genre} · {book.callNumber}
                                </span>
                                <span className="library-grid-book-title">{book.title}</span>
                                <span className="library-grid-book-author">{book.author}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              ) : null}
            </div>

            {/* Stats Footer */}
            <div className="mt-6 border-t border-border/50 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                <span>Books Read: {books.filter((b) => b.status === "read").length}</span>
                <span className="hidden font-mono text-xs opacity-80 sm:inline">
                  {books.reduce((sum, b) => sum + b.pages, 0).toLocaleString()} Pages Explored · {bookmarkedIds.length}{" "}
                  Bookmarked
                </span>
                <span>Total: {books.length}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Interactive Open-Book Reading Room Dialog */}
      <Dialog
        open={!!selectedBook}
        onOpenChange={(open) => {
          if (!open) {
            stopBookAudio();
            setSelectedBook(null);
          }
        }}
      >
        {selectedBook && (
          <DialogContent
            id="book-details-pane"
            hideCloseButton
            className="library-reader-dialog z-[100000] w-[calc(100vw-1.5rem)] max-w-[1120px] gap-0 overflow-y-auto border-0 bg-transparent p-0 text-foreground shadow-none"
            style={
              {
                "--reader-origin-x": `${readerOrigin.x}px`,
                "--reader-origin-y": `${readerOrigin.y}px`,
                "--reader-scale-x": readerOrigin.scaleX,
                "--reader-scale-y": readerOrigin.scaleY,
              } as CSSProperties
            }
          >
            <DialogTitle className="sr-only">
              {selectedBook.title} by {selectedBook.author}
            </DialogTitle>
            <DialogDescription className="sr-only">
              An open book with notes and a summary in the reading room.
            </DialogDescription>
            {(() => {
              const note = libraryNotes.find((item) => item.book === selectedBook.title);
              const isSelectedBookmarked = bookmarkedIds.includes(selectedBook.id);
              return (
                <div className="library-reader-shell">
                  <div className="library-reader-heading">
                    <span className="library-reader-eyebrow">THE READING HOUR</span>
                    <span className="library-reader-rule" aria-hidden="true" />
                    <span className="library-reader-edition">
                      {selectedBook.callNumber} · VOLUME {selectedBook.id.padStart(2, "0")}
                    </span>
                    <DialogClose asChild>
                      <button
                        type="button"
                        className="library-reader-close-btn"
                        aria-label="Close reading room"
                        title="Close (Esc)"
                      >
                        <span className="library-reader-close-label">Close</span>
                        <span className="library-reader-close-icon" aria-hidden="true">
                          <X size={16} strokeWidth={2.25} />
                        </span>
                      </button>
                    </DialogClose>
                  </div>
                  <div className="library-reader-layout">
                    <div className="library-reader-stage">
                      <div
                        ref={readerSpreadRef}
                        className="library-reader-spread"
                        data-flipping={readerFlipping}
                        role="group"
                        aria-label={`Open pages from ${selectedBook.title}`}
                      >
                        <article className="library-reader-page library-reader-page-left">
                          <span className="library-page-kicker">A BOOK FROM THE SHELF</span>
                          <div className="library-page-ornament" aria-hidden="true">
                            ✳
                          </div>
                          <h2>{selectedBook.title}</h2>
                          <p className="library-page-author">by {selectedBook.author}</p>
                          <div className="library-page-divider" aria-hidden="true">
                            <span>✦</span>
                          </div>
                          <p className="library-page-description">{selectedBook.summary}</p>
                          <span className="library-page-number">
                            {String(Number(selectedBook.id) * 2 - 1).padStart(2, "0")}
                          </span>
                        </article>
                        <article className="library-reader-page library-reader-page-right">
                          <div className="library-page-tab-row">
                            <button
                              type="button"
                              className="library-page-tab"
                              data-active={readerTab === "note"}
                              onClick={() => switchReaderPage("note")}
                            >
                              Margin Note
                            </button>
                            <button
                              type="button"
                              className="library-page-tab"
                              data-active={readerTab === "takeaway"}
                              onClick={() => switchReaderPage("takeaway")}
                            >
                              Key Takeaway
                            </button>
                          </div>
                          {readerTab === "note" ? (
                            <div className="library-reader-note">
                              <span className="library-note-quote-mark" aria-hidden="true">
                                “
                              </span>
                              <p>{note?.line ?? selectedBook.summary}</p>
                              <span className="library-reader-note-source">
                                {note
                                  ? `MARGIN NOTE · ${note.book}`
                                  : `${selectedBook.genre.toUpperCase()} · FROM THE LIBRARY`}
                              </span>
                            </div>
                          ) : (
                            <div className="library-reader-note">
                              <span className="library-note-quote-mark" aria-hidden="true">
                                ✦
                              </span>
                              <p>{selectedBook.takeaway}</p>
                              <span className="library-reader-note-source">
                                CORE TAKEAWAY · {selectedBook.pages} PAGES · {selectedBook.year}
                              </span>
                            </div>
                          )}
                          <span className="library-page-number">
                            {String(Number(selectedBook.id) * 2).padStart(2, "0")}
                          </span>
                        </article>
                        <div className="library-reader-cover" aria-hidden="true">
                          <img src={selectedBook.cover} alt="" />
                          <span className="library-reader-cover-spine" />
                        </div>
                        <div className="library-reader-paper-edge" aria-hidden="true" />
                      </div>
                      <div className="library-reader-nav-row">
                        <button
                          type="button"
                          className="library-reader-nav-btn"
                          onClick={() => navigateReaderBook(-1)}
                          aria-label="Previous book"
                        >
                          <ChevronLeft size={15} aria-hidden="true" />
                          <span>Prev volume</span>
                        </button>
                        <span className="library-reader-caption hidden sm:inline">Turn pages or use ← → keys</span>
                        <button
                          type="button"
                          className="library-reader-nav-btn"
                          onClick={() => navigateReaderBook(1)}
                          aria-label="Next book"
                        >
                          <span>Next volume</span>
                          <ChevronRight size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <aside className="library-reader-details">
                      <div className="flex items-center justify-between gap-2">
                        <span className="library-reader-status">{getStatusText(selectedBook.status)}</span>
                        <button
                          type="button"
                          className="library-reader-bookmark-btn"
                          data-active={isSelectedBookmarked}
                          onClick={() => toggleBookmark(selectedBook.id)}
                          aria-pressed={isSelectedBookmarked}
                        >
                          <Bookmark
                            size={14}
                            aria-hidden="true"
                            className={isSelectedBookmarked ? "fill-current" : ""}
                          />
                          <span>{isSelectedBookmarked ? "Bookmarked" : "Bookmark"}</span>
                        </button>
                      </div>
                      <h2>{selectedBook.title}</h2>
                      <p className="library-reader-byline">{selectedBook.author}</p>
                      <div className="library-reader-tags">
                        <span>{selectedBook.genre}</span>
                        <span>
                          <Clock size={11} className="mr-1 inline" aria-hidden="true" />
                          {selectedBook.pages} pp · {selectedBook.year}
                        </span>
                        <span>
                          {String(selectedBook.id).padStart(2, "0")} / {String(books.length).padStart(2, "0")}
                        </span>
                      </div>
                      {renderAudioOverviewPlayer(selectedBook, "reader")}
                      <div className="library-reader-summary">
                        <span>FROM THE READING JOURNAL</span>
                        <p>{selectedBook.summary}</p>
                      </div>
                      {note && <blockquote className="library-reader-quote">“{note.line}”</blockquote>}
                    </aside>
                  </div>
                  <div className="library-reader-footer">
                    <span>READ / REFLECT / REPEAT</span>
                    <span>EST. IN CURIOSITY</span>
                  </div>
                </div>
              );
            })()}
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
};

export default Bookshelf;
