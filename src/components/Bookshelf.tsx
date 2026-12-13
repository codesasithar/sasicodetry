import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type TouchEvent as ReactTouchEvent } from "react";
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, LayoutGrid, Library, Search, Sparkles, X } from "lucide-react";
import MobileTypingReveal from "@/components/MobileTypingReveal";
import PushPin, { getPinColorForTone } from "@/components/PushPin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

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
}

const books: Book[] = [
  {
    id: "1",
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    cover: briefHistoryOfTime,
    genre: "Science",
    status: "read",
    summary: "Hawking's masterpiece explores the nature of time, space, and the universe in accessible language."
  },
  {
    id: "2",
    title: "Atomic Habits",
    author: "James Clear",
    cover: atomicHabits,
    genre: "Self-Help",
    status: "read",
    summary: "A practical guide to building good habits and breaking bad ones."
  },
  {
    id: "3",
    title: "Rich Dad Poor Dad",
    author: "Robert T. Kiyosaki",
    cover: richDadPoorDad,
    genre: "Finance",
    status: "read",
    summary: "Kiyosaki challenges conventional wisdom about money and investing."
  },
  {
    id: "4",
    title: "The Origin of Species",
    author: "Charles Darwin",
    cover: originOfSpecies,
    genre: "Science",
    status: "read",
    summary: "Darwin's groundbreaking work that introduced the theory of evolution by natural selection."
  },
  {
    id: "5",
    title: "Mind is Your Business",
    author: "Sadhguru",
    cover: mindIsYourBusiness,
    genre: "Philosophy",
    status: "read",
    summary: "Sadhguru explores the nature of the mind and consciousness."
  },
  {
    id: "6",
    title: "The Power of Your Subconscious Mind",
    author: "Joseph Murphy",
    cover: powerOfSubconsciousMind,
    genre: "Self-Help",
    status: "read",
    summary: "Murphy reveals how to harness the incredible power of your subconscious mind."
  },
  {
    id: "7",
    title: "Dopamine Detox",
    author: "Thibaut Meurisse",
    cover: dopamineDetox,
    genre: "Self-Help",
    status: "read",
    summary: "A practical guide to removing distractions and training your brain to focus."
  },
  {
    id: "8",
    title: "Life Lessons from a Brain Surgeon",
    author: "Rahul Jandial",
    cover: lifeLessonsBrainSurgeon,
    genre: "Science",
    status: "read",
    summary: "Neurosurgeon Rahul Jandial draws on cutting-edge research to reveal the new science of the brain."
  },
  {
    id: "9",
    title: "Ikigai",
    author: "Héctor García and Francesc Miralles",
    cover: ikigai,
    genre: "Philosophy",
    status: "read",
    summary: "An investigation into the Japanese secret to a long, purposeful, and joyful life."
  },
  {
    id: "10",
    title: "The White Tiger",
    author: "Aravind Adiga",
    cover: theWhiteTiger,
    genre: "Fiction",
    status: "read",
    summary: "A compelling, darkly humorous story tracking a driver's journey through modern India's rigid class struggles."
  }
];

const ShelfCactus = () => (
  <svg className="library-cactus" viewBox="0 0 88 132" role="img" aria-label="A small cactus in a modern planter">
    <ellipse cx="44" cy="126" rx="25" ry="3" fill="hsl(var(--palette-deep-space) / 0.3)" />
    <path className="library-cactus-body" d="M31 90V36c0-9 6-16 14-16s14 7 14 16v54H31Z" />
    <path className="library-cactus-body" d="M32 62h-5v-9c0-6-4-10-9-10s-9 4-9 10v13c0 9 7 16 16 16h7V72h-7c-3 0-5-2-5-6V53c0-2 1-3 2-3s2 1 2 3v16h8V62Z" />
    <path className="library-cactus-body" d="M56 50h6v-8c0-6 4-10 9-10s9 4 9 10v13c0 9-7 16-16 16h-8V61h8c3 0 5-2 5-6V42c0-2-1-3-2-3s-2 1-2 3v15h-9V50Z" />
    <path className="library-cactus-rib" d="M39 31v51M47 29v55M54 36v44M17 48v13M72 39v14" />
    <path className="library-cactus-shade" d="M45 20c8 0 14 7 14 16v54H45V20Z" opacity=".2" />
    <path className="library-cactus-pot" d="M25 92h38l-4 30H29l-4-30Z" />
    <rect className="library-cactus-rim" x="22" y="88" width="44" height="7" rx="2" />
    <path d="M32 101h24" stroke="hsl(var(--palette-cloud) / 0.24)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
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

const Bookshelf = () => {
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeGenre, setActiveGenre] = useState("All");
  const [featuredBookId, setFeaturedBookId] = useState(books[0]?.id ?? "");
  const [isShelfPaused, setIsShelfPaused] = useState(false);
  const [isShelfPointerOver, setIsShelfPointerOver] = useState(false);
  const [shelfView, setShelfView] = useState<"shelf" | "grid">("shelf");
  const [coverTilt, setCoverTilt] = useState({ x: -10, y: 2, glareX: 30, glareY: 20 });
  const shelfTrackRef = useRef<HTMLDivElement>(null);
  const featuredCoverRef = useRef<HTMLButtonElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const isProgrammaticScrollRef = useRef(false);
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
        const matchesQuery =
          !normalizedQuery ||
          `${book.title} ${book.author} ${book.genre} ${book.summary}`.toLowerCase().includes(normalizedQuery);
        return matchesGenre && matchesQuery;
      }),
    [activeGenre, normalizedQuery]
  );
  const visibleBookIds = useMemo(() => visibleBooks.map((book) => book.id), [visibleBooks]);
  const activeFeaturedBookId = visibleBooks.some((book) => book.id === featuredBookId)
    ? featuredBookId
    : visibleBooks[0]?.id ?? "";
  const activeBook = visibleBooks.find((book) => book.id === activeFeaturedBookId) ?? null;
  const activeBookIndex = activeBook ? visibleBooks.findIndex((book) => book.id === activeBook.id) : -1;
  const activeNote = activeBook ? libraryNotes.find((note) => note.book === activeBook.title) : null;

  useEffect(() => {
    if (
      shelfView !== "shelf"
      || isShelfPaused
      || isShelfPointerOver
      || selectedBook
      || visibleBookIds.length < 2
      || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) return;

    const timer = window.setInterval(() => {
      setFeaturedBookId((currentId) => {
        const currentIndex = visibleBookIds.indexOf(currentId);
        return visibleBookIds[(currentIndex + 1 + visibleBookIds.length) % visibleBookIds.length];
      });
    }, 5200);

    return () => window.clearInterval(timer);
  }, [visibleBookIds, shelfView, isShelfPaused, isShelfPointerOver, selectedBook]);

  const handleCoverPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "mouse") return;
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

  // Smoothly scroll the selected volume to the center of the 3D shelf
  useEffect(() => {
    if (!activeFeaturedBookId || shelfView !== "shelf") return;
    const shelf = shelfTrackRef.current;
    if (!shelf) return;
    const selectedVolume = Array.from(shelf.querySelectorAll<HTMLElement>("[data-book-id]"))
      .find((volume) => volume.dataset.bookId === activeFeaturedBookId);
    if (!selectedVolume) return;
    const volumeOffset = selectedVolume.getBoundingClientRect().left - shelf.getBoundingClientRect().left + shelf.scrollLeft;
    const targetLeft = volumeOffset - (shelf.clientWidth - selectedVolume.offsetWidth) / 2;
    if (Math.abs(shelf.scrollLeft - targetLeft) < 4) return;
    isProgrammaticScrollRef.current = true;
    shelf.scrollTo({
      left: targetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    const timer = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 520);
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

    // Desktop mouse wheel gently scrubs the 3D shelf horizontally when hovering over it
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

  const moveFeaturedBook = (offset: number) => {
    if (!visibleBooks.length) return;
    const nextIndex = (activeBookIndex + offset + visibleBooks.length) % visibleBooks.length;
    setFeaturedBookId(visibleBooks[nextIndex].id);
  };

  const selectBook = (book: Book, element: HTMLElement) => {
    const rect = element.getBoundingClientRect();
    readerSourceRef.current = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
    setSelectedBook(book);
  };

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

  const getStatusText = (status: Book['status']) => {
    switch (status) {
      case "read": return "Completed";
      case "reading": return "Currently Reading";
      case "to-read": return "Want to Read";
      default: return "";
    }
  };

  const openFeaturedBook = () => {
    if (activeBook && featuredCoverRef.current) selectBook(activeBook, featuredCoverRef.current);
  };

  return (
    <section id="bookshelf" className="section-container bg-background">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-10 text-center sm:mb-14">
          <div className="mb-4 flex items-center justify-center gap-2.5 sm:gap-3">
            <BookOpen className="h-6 w-6 shrink-0 text-primary sm:h-8 sm:w-8" />
            <h2 className="mb-0 text-3xl font-bold text-foreground sm:text-4xl md:text-5xl"><MobileTypingReveal>My Library</MobileTypingReveal></h2>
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
            className="relative border-border bg-card p-3 shadow-none sm:p-4 md:p-6 overflow-hidden"
          >
            {/* Pinned reading notes inspired by the books on the shelf */}
            <section className="library-notes" data-collapsed={!notesExpanded} aria-labelledby="library-notes-title">
              <div className="library-notes-heading">
                <div>
                  <p className="library-notes-kicker">MARGIN NOTES / {String(libraryNotes.length).padStart(2, "0")}</p>
                  <h3 id="library-notes-title" className="library-notes-title">Ideas worth pinning</h3>
                </div>
                <div className="library-notes-actions">
                  <span className="library-notes-mark" aria-hidden="true">READ / REPEAT</span>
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
                  <article
                    key={`${note.book}-${index}`}
                    className="library-note"
                    data-tone={note.tone}
                    data-note-index={index + 1}
                    style={{ "--note-index": index } as CSSProperties}
                  >
                    <PushPin color={getPinColorForTone(note.tone, index)} size={26} className="library-note-pin" />
                    <p className="library-note-line">“{note.line}”</p>
                    <p className="library-note-source">Inspired by <span>{note.book}</span></p>
                  </article>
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
                    onClick={() => { setSearchQuery(""); setSelectedBook(null); }}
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
                    data-active={activeGenre === genre}
                    aria-pressed={activeGenre === genre}
                    key={genre}
                    onClick={() => { setActiveGenre(genre); setSelectedBook(null); }}
                  >
                    {genre}
                  </button>
                ))}
              </div>
              <p className="library-result-count" aria-live="polite">
                <span>{visibleBooks.length}</span> of {books.length} books
              </p>
            </div>

            {/* Focused book display and compact, browsable shelf */}
            <div>
              {visibleBooks.length === 0 ? (
                <div className="library-empty-state">
                  <BookOpen size={26} aria-hidden="true" />
                  <p>No books match these filters.</p>
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(""); setActiveGenre("All"); }}
                  >
                    Clear filters
                  </button>
                </div>
              ) : activeBook ? (
                <div
                  className="library-gallery library-modern-stage"
                  data-paused={isShelfPaused}
                  onPointerEnter={() => setIsShelfPointerOver(true)}
                  onPointerLeave={() => setIsShelfPointerOver(false)}
                  onFocusCapture={() => setIsShelfPointerOver(true)}
                  onBlurCapture={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                      setIsShelfPointerOver(false);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (shelfView !== "shelf") return;
                    if (event.key === "ArrowLeft") {
                      event.preventDefault();
                      moveFeaturedBook(-1);
                    } else if (event.key === "ArrowRight") {
                      event.preventDefault();
                      moveFeaturedBook(1);
                    }
                  }}
                >
                  <div className="library-stage-ambient" aria-hidden="true">
                    <span className="library-stage-beam" />
                    <span className="library-stage-grid" />
                  </div>

                  {shelfView === "shelf" ? (
                    <>
                      <div
                        className="library-feature"
                        onTouchStart={handleFeatureTouchStart}
                        onTouchEnd={handleFeatureTouchEnd}
                      >
                        <div className="library-feature-art-wrap">
                          <span className="library-feature-orbit" aria-hidden="true" />
                          <span className="library-feature-orbit library-feature-orbit-outer" aria-hidden="true" />
                          <button
                            ref={featuredCoverRef}
                            key={activeBook.id}
                            type="button"
                            className="library-feature-cover library-3d-book"
                            aria-label={`Open ${activeBook.title} by ${activeBook.author}`}
                            onClick={openFeaturedBook}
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
                            <img src={activeBook.cover} alt="" decoding="async" />
                            <span className="library-feature-cover-edge" aria-hidden="true" />
                            <span className="library-book-pages-edge" aria-hidden="true" />
                            <span className="library-book-glare" aria-hidden="true" />
                          </button>
                          <span className="library-feature-pedestal" aria-hidden="true" />
                        </div>

                        <div className="library-feature-copy" key={activeBook.id}>
                          <p className="library-feature-kicker">
                            <span>{getStatusText(activeBook.status)}</span>
                            <i aria-hidden="true" />
                            <span>{activeBook.genre}</span>
                          </p>
                          <p className="library-feature-index">
                            VOLUME {String(activeBookIndex + 1).padStart(2, "0")} / {String(visibleBooks.length).padStart(2, "0")}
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
                              <span>Open this book</span>
                              <ChevronRight size={16} aria-hidden="true" />
                            </button>
                            <span className="library-shelf-hint hidden sm:inline">
                              Scroll or drag the 3D shelf · hover a book to peek inside
                            </span>
                            <span className="library-shelf-hint sm:hidden">
                              Swipe the 3D shelf · tap center book to open
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="library-shelf-controls-row">
                        <div className="library-shelf-label">
                          <span className="library-shelf-led" aria-hidden="true" />
                          <span>ARCHITECTURAL SHELF · {String(visibleBooks.length).padStart(2, "0")} VOLUMES</span>
                        </div>
                        <div className="library-feature-controls" role="group" aria-label="Book shelf controls">
                          <button
                            type="button"
                            aria-label="Switch to grid view"
                            title="Grid view"
                            onClick={() => setShelfView("grid")}
                          >
                            <LayoutGrid size={15} aria-hidden="true" />
                          </button>
                          <button type="button" aria-label="Previous book" onClick={() => moveFeaturedBook(-1)}>
                            <ChevronLeft size={17} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="library-auto-toggle"
                            aria-pressed={isShelfPaused}
                            aria-label={isShelfPaused ? "Resume automatic book rotation" : "Pause automatic book rotation"}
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

                      {/* Ultra-modern interactive 3D Cover-Flow architectural bookshelf */}
                      <div className="library-shelf-unit">
                        <div className="library-shelf-wall-glow" aria-hidden="true" />
                        <div
                          ref={shelfTrackRef}
                          className="library-volume-track library-shelf-track library-3d-scroll-track"
                          role="group"
                          aria-label="Browse books on interactive 3D shelf"
                          onPointerDown={handleShelfPointerDown}
                          onPointerMove={handleShelfPointerMove}
                          onPointerUp={endShelfDrag}
                          onPointerCancel={endShelfDrag}
                          onPointerLeave={endShelfDrag}
                        >
                          {visibleBooks.map((book, idx) => {
                            const isCurrent = book.id === activeFeaturedBookId;
                            return (
                              <button
                                key={book.id}
                                type="button"
                                className="library-volume library-shelf-volume"
                                data-book-id={book.id}
                                data-active={isCurrent}
                                aria-pressed={isCurrent}
                                aria-label={`Show ${book.title} by ${book.author}`}
                                style={{ "--shelf-index": idx } as CSSProperties}
                                onClick={(event) => {
                                  if (dragStateRef.current.moved) return;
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
                                  </span>
                                  <span className="library-shelf-pages-rim" aria-hidden="true" />
                                </span>
                                <span className="library-shelf-book-shadow" aria-hidden="true" />
                                <span className="library-volume-title">{book.title}</span>
                                <span className="library-volume-author">{book.author}</span>
                              </button>
                            );
                          })}
                          <div className="library-shelf-bookend hidden md:flex" aria-hidden="true">
                            <ShelfCactus />
                          </div>
                        </div>

                        {/* Beveled floating architectural shelf ledge with LED under-glow */}
                        <div className="library-shelf-plank" aria-hidden="true">
                          <span className="library-shelf-plank-top" />
                          <span className="library-shelf-plank-front" />
                          <div className="library-shelf-progress">
                            <span style={{ width: `${((activeBookIndex + 1) / visibleBooks.length) * 100}%` }} />
                          </div>
                          <span className="library-shelf-underglow" />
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
                        <div className="library-feature-controls">
                          <button
                            type="button"
                            onClick={() => setShelfView("shelf")}
                            className="!px-3"
                            aria-label="Return to interactive 3D shelf view"
                          >
                            <Library size={15} aria-hidden="true" />
                            <span>3D Shelf</span>
                          </button>
                        </div>
                      </div>

                      <div className="library-grid-shelves">
                        {visibleBooks.map((book, idx) => (
                          <button
                            key={book.id}
                            type="button"
                            className="library-grid-book"
                            style={{ "--shelf-index": idx } as CSSProperties}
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
                              </span>
                              <span className="library-shelf-pages-rim" aria-hidden="true" />
                            </span>
                            <span className="library-grid-book-ledge" aria-hidden="true" />
                            <span className="library-grid-book-meta">
                              <span className="library-grid-book-genre">{book.genre}</span>
                              <span className="library-grid-book-title">{book.title}</span>
                              <span className="library-grid-book-author">{book.author}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : null}
            </div>
            {/* Stats Footer */}
            <div className="mt-6 pt-4 border-t border-border/50">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Books Read: {books.filter(b => b.status === "read").length}</span>
                <span>Total: {books.length}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
      <Dialog open={!!selectedBook} onOpenChange={(open) => { if (!open) setSelectedBook(null); }}>
        {selectedBook && (
          <DialogContent
            id="book-details-pane"
            className="library-reader-dialog z-[100000] w-[calc(100vw-1.5rem)] max-w-[1120px] gap-0 overflow-y-auto border-0 bg-transparent p-0 text-foreground shadow-none"
            style={{
              "--reader-origin-x": `${readerOrigin.x}px`,
              "--reader-origin-y": `${readerOrigin.y}px`,
              "--reader-scale-x": readerOrigin.scaleX,
              "--reader-scale-y": readerOrigin.scaleY,
            } as CSSProperties}
          >
            <DialogTitle className="sr-only">{selectedBook.title} by {selectedBook.author}</DialogTitle>
            <DialogDescription className="sr-only">An open book with notes and a summary in the reading room.</DialogDescription>
            {(() => {
              const note = libraryNotes.find((item) => item.book === selectedBook.title);
              return (
                <div className="library-reader-shell">
                  <div className="library-reader-heading">
                    <span className="library-reader-eyebrow">THE READING HOUR</span>
                    <span className="library-reader-rule" aria-hidden="true" />
                    <span className="library-reader-edition">VOLUME {selectedBook.id.padStart(2, "0")}</span>
                  </div>
                  <div className="library-reader-layout">
                    <div className="library-reader-stage">
                      <div ref={readerSpreadRef} className="library-reader-spread" role="group" aria-label={`Open pages from ${selectedBook.title}`}>
                        <article className="library-reader-page library-reader-page-left">
                          <span className="library-page-kicker">A BOOK FROM THE SHELF</span>
                          <div className="library-page-ornament" aria-hidden="true">✳</div>
                          <h2>{selectedBook.title}</h2>
                          <p className="library-page-author">by {selectedBook.author}</p>
                          <div className="library-page-divider" aria-hidden="true"><span>✦</span></div>
                          <p className="library-page-description">{selectedBook.summary}</p>
                          <span className="library-page-number">{String(Number(selectedBook.id) * 2 - 1).padStart(2, "0")}</span>
                        </article>
                        <article className="library-reader-page library-reader-page-right">
                          <span className="library-page-kicker">A NOTE TO KEEP</span>
                          <div className="library-reader-note">
                            <span className="library-note-quote-mark" aria-hidden="true">“</span>
                            <p>{note?.line ?? selectedBook.summary}</p>
                            <span className="library-reader-note-source">{note ? `MARGIN NOTE · ${note.book}` : `${selectedBook.genre.toUpperCase()} · FROM THE LIBRARY`}</span>
                          </div>
                          <span className="library-page-number">{String(Number(selectedBook.id) * 2).padStart(2, "0")}</span>
                        </article>
                        <div className="library-reader-cover" aria-hidden="true">
                          <img src={selectedBook.cover} alt="" />
                          <span className="library-reader-cover-spine" />
                        </div>
                        <div className="library-reader-paper-edge" aria-hidden="true" />
                      </div>
                      <span className="library-reader-caption">A quiet moment between the covers</span>
                    </div>
                    <aside className="library-reader-details">
                      <span className="library-reader-status">{getStatusText(selectedBook.status)}</span>
                      <h2>{selectedBook.title}</h2>
                      <p className="library-reader-byline">{selectedBook.author}</p>
                      <div className="library-reader-tags">
                        <span>{selectedBook.genre}</span>
                        <span>{String(selectedBook.id).padStart(2, "0")} / {String(books.length).padStart(2, "0")}</span>
                      </div>
                      <div className="library-reader-summary">
                        <span>FROM THE READING JOURNAL</span>
                        <p>{selectedBook.summary}</p>
                      </div>
                      {note && <blockquote className="library-reader-quote">“{note.line}”</blockquote>}
                    </aside>
                  </div>
                  <div className="library-reader-footer"><span>READ / REFLECT / REPEAT</span><span>EST. IN CURIOSITY</span></div>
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
