import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Disc3,
  Eye,
  Gamepad2,
  LayoutGrid,
  Layers,
  Pause,
  Play,
  Shuffle,
  Sparkles,
} from "lucide-react";
import MobileTypingReveal from "@/components/MobileTypingReveal";
import PushPin, { getPinColorForTone } from "@/components/PushPin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import godOfWarImg from "@/assets/games/god-of-war-ragnarok.webp";
import spiderman2Img from "@/assets/games/spiderman-2.webp";
import forzaImg from "@/assets/games/forza-horizon-5.webp";
import horizonZDImg from "@/assets/games/horizon-zero-dawn.webp";
import horizonFWImg from "@/assets/games/horizon-forbidden-west.webp";
import uncharted4Img from "@/assets/games/uncharted-4.webp";
import prototype2Img from "@/assets/games/prototype-2.webp";
import flightSimImg from "@/assets/games/flight-simulator.webp";
import tombRaiderImg from "@/assets/games/rise-of-the-tomb-raider.webp";
import blackMythImg from "@/assets/games/black-myth-wukong.webp";
import tekken8Img from "@/assets/games/tekken-8.webp";
import batmanArkhamKnightImg from "@/assets/games/batman-arkham-knight.webp";
import cyberpunk2077Img from "@/assets/games/cyberpunk-2077.webp";
import itTakesTwoImg from "@/assets/games/it-takes-two.webp";
import redDeadRedemptionImg from "@/assets/games/red-dead-redemption.webp";
import skyrimImg from "@/assets/games/skyrim.webp";
import eldenRingImg from "@/assets/games/elden-ring.webp";
import forza6Img from "@/assets/games/forza-6.webp";
import redDeadRedemption2Img from "@/assets/games/red-dead-redemption-2.webp";
import farCry5Img from "@/assets/games/far-cry-5.webp";
import firstLight007Asset from "@/assets/games/007-first-light.png.asset.json";

const firstLight007Img = firstLight007Asset.url;

type PlatformTheme = "ps" | "xbox" | "pc";
type GameFilter =
  | "All"
  | "Action RPG"
  | "Action/Adventure"
  | "Open World"
  | "Racing & Sim"
  | "Co-op & Fighting";

interface GameItem {
  id: string;
  title: string;
  genre: string;
  filterGroup: Exclude<GameFilter, "All">;
  year: string;
  platforms: string;
  platformTheme: PlatformTheme;
  platformBadge: string;
  discCode: string;
  accent: string;
  spineTint: string;
  poster: string;
  description: string;
  trailer: string;
}

const gameNotes = [
  {
    game: "Horizon Zero Dawn",
    line: "Great worlds make curiosity feel like the best compass you can carry.",
    tone: "gold",
  },
  {
    game: "Elden Ring",
    line: "Every impossible boss is just a system waiting to be studied patiently.",
    tone: "coral",
  },
  {
    game: "Red Dead Redemption 2",
    line: "Small details you almost miss are what make a world feel truly alive.",
    tone: "cyan",
  },
  {
    game: "The Elder Scrolls V: Skyrim",
    line: "The best side quests happen when you wander off the main road.",
    tone: "mint",
  },
  {
    game: "Cyberpunk 2077",
    line: "Atmosphere and sound design turn software into a place you remember.",
    tone: "lavender",
  },
  {
    game: "It Takes Two",
    line: "Clever mechanics are even better when two people solve them together.",
    tone: "peach",
  },
] as const;

const GAMES_COLLECTION: GameItem[] = [
  {
    id: "gow-ragnarok",
    title: "God of War Ragnarök",
    genre: "Action/Adventure",
    filterGroup: "Action/Adventure",
    year: "2022",
    platforms: "PS4, PS5, PC",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-08338",
    accent: "204 88% 58%",
    spineTint: "214 55% 22%",
    poster: godOfWarImg,
    description: "Kratos and Atreus embark on a mythic journey for answers before Ragnarök arrives.",
    trailer: "https://www.youtube.com/results?search_query=God+of+War+Ragnarok+trailer",
  },
  {
    id: "spider-man-2",
    title: "Spider-Man 2",
    genre: "Action/Adventure",
    filterGroup: "Action/Adventure",
    year: "2023",
    platforms: "PS5, PC",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-03016",
    accent: "355 86% 56%",
    spineTint: "354 58% 24%",
    poster: spiderman2Img,
    description: "Peter Parker and Miles Morales team up against new threats in Marvel's New York.",
    trailer: "https://www.youtube.com/results?search_query=Marvel+Spider-Man+2+trailer",
  },
  {
    id: "forza-horizon-5",
    title: "Forza Horizon 5",
    genre: "Racing/Open World",
    filterGroup: "Racing & Sim",
    year: "2021",
    platforms: "Xbox Series X|S, Xbox One, PC",
    platformTheme: "xbox",
    platformBadge: "XBOX",
    discCode: "XBX-FH501",
    accent: "330 85% 58%",
    spineTint: "142 52% 20%",
    poster: forzaImg,
    description: "Explore the vibrant open world landscapes of Mexico in the ultimate racing adventure.",
    trailer: "https://www.youtube.com/results?search_query=Forza+Horizon+5+trailer",
  },
  {
    id: "horizon-zero-dawn",
    title: "Horizon Zero Dawn",
    genre: "Action RPG",
    filterGroup: "Action RPG",
    year: "2017",
    platforms: "PS4, PC",
    platformTheme: "ps",
    platformBadge: "PS4",
    discCode: "CUSA-01967",
    accent: "194 90% 52%",
    spineTint: "198 54% 21%",
    poster: horizonZDImg,
    description: "Aloy uncovers the secrets of a world overrun by mysterious machines.",
    trailer: "https://www.youtube.com/results?search_query=Horizon+Zero+Dawn+trailer",
  },
  {
    id: "horizon-forbidden-west",
    title: "Horizon Forbidden West",
    genre: "Action RPG",
    filterGroup: "Action RPG",
    year: "2022",
    platforms: "PS4, PS5, PC",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-04072",
    accent: "174 78% 46%",
    spineTint: "184 52% 20%",
    poster: horizonFWImg,
    description: "Aloy ventures into the Forbidden West to find the source of a mysterious plague.",
    trailer: "https://www.youtube.com/results?search_query=Horizon+Forbidden+West+trailer",
  },
  {
    id: "uncharted-4",
    title: "Uncharted 4",
    genre: "Action/Adventure",
    filterGroup: "Action/Adventure",
    year: "2016",
    platforms: "PS4, PC",
    platformTheme: "ps",
    platformBadge: "PS4",
    discCode: "CUSA-00341",
    accent: "38 78% 54%",
    spineTint: "212 42% 20%",
    poster: uncharted4Img,
    description: "Nathan Drake's greatest adventure — a globetrotting journey of discovery.",
    trailer: "https://www.youtube.com/results?search_query=Uncharted+4+trailer",
  },
  {
    id: "prototype-2",
    title: "Prototype 2",
    genre: "Action/Open World",
    filterGroup: "Open World",
    year: "2012",
    platforms: "PS3, Xbox 360, PC",
    platformTheme: "pc",
    platformBadge: "PC",
    discCode: "PC-PRT02",
    accent: "8 82% 52%",
    spineTint: "4 46% 18%",
    poster: prototype2Img,
    description:
      "James Heller wields incredible shapeshifting powers to hunt down the man responsible for his family's death.",
    trailer: "https://www.youtube.com/results?search_query=Prototype+2+gameplay+trailer",
  },
  {
    id: "flight-simulator",
    title: "Microsoft Flight Simulator",
    genre: "Simulation",
    filterGroup: "Racing & Sim",
    year: "2020",
    platforms: "PC, Xbox Series X|S",
    platformTheme: "xbox",
    platformBadge: "XBOX",
    discCode: "XBX-MFS20",
    accent: "206 92% 60%",
    spineTint: "210 56% 22%",
    poster: flightSimImg,
    description: "Fly anywhere in the world with stunning real-world detail and weather simulation.",
    trailer: "https://www.youtube.com/results?search_query=Microsoft+Flight+Simulator+trailer",
  },
  {
    id: "rise-of-the-tomb-raider",
    title: "Rise of the Tomb Raider",
    genre: "Action/Adventure",
    filterGroup: "Action/Adventure",
    year: "2015",
    platforms: "Xbox One, Xbox 360, PS4, PC",
    platformTheme: "xbox",
    platformBadge: "XBOX",
    discCode: "XBO-ROTR15",
    accent: "22 86% 54%",
    spineTint: "18 44% 19%",
    poster: tombRaiderImg,
    description:
      "Lara Croft's relentless journey to uncover an ancient immortal secret in treacherous Siberian wilderness.",
    trailer: "https://www.youtube.com/results?search_query=Rise+of+the+Tomb+Raider+trailer",
  },
  {
    id: "black-myth-wukong",
    title: "Black Myth: Wukong",
    genre: "Action RPG",
    filterGroup: "Action RPG",
    year: "2024",
    platforms: "PS5, PC",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-23226",
    accent: "42 88% 54%",
    spineTint: "32 45% 18%",
    poster: blackMythImg,
    description:
      "An epic action RPG rooted in Chinese mythology, playing as the Destined One on a perilous journey.",
    trailer: "https://www.youtube.com/results?search_query=Black+Myth+Wukong+trailer",
  },
  {
    id: "tekken-8",
    title: "Tekken 8",
    genre: "Fighting",
    filterGroup: "Co-op & Fighting",
    year: "2024",
    platforms: "PS5, Xbox Series X|S, PC",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-10595",
    accent: "282 78% 60%",
    spineTint: "276 48% 20%",
    poster: tekken8Img,
    description:
      "The latest chapter in the legendary fighting saga with stunning visuals and aggressive new gameplay mechanics.",
    trailer: "https://www.youtube.com/results?search_query=Tekken+8+trailer",
  },
  {
    id: "batman-arkham-knight",
    title: "Batman: Arkham Knight",
    genre: "Action/Adventure",
    filterGroup: "Action/Adventure",
    year: "2015",
    platforms: "PS4, Xbox One, PC",
    platformTheme: "ps",
    platformBadge: "PS4",
    discCode: "CUSA-00133",
    accent: "220 48% 56%",
    spineTint: "222 38% 16%",
    poster: batmanArkhamKnightImg,
    description:
      "Gotham's Dark Knight faces the ultimate threat as the city is transformed into a criminal battleground.",
    trailer: "https://www.youtube.com/results?search_query=Batman+Arkham+Knight+trailer",
  },
  {
    id: "cyberpunk-2077",
    title: "Cyberpunk 2077",
    genre: "Action RPG",
    filterGroup: "Action RPG",
    year: "2020",
    platforms: "PS4, PS5, Xbox One, Xbox Series X|S, PC",
    platformTheme: "pc",
    platformBadge: "PC",
    discCode: "PC-CP2077",
    accent: "52 96% 52%",
    spineTint: "48 70% 24%",
    poster: cyberpunk2077Img,
    description:
      "A mercenary fighting for survival in the neon-drenched, dangerous megalopolis of Night City.",
    trailer: "https://www.youtube.com/results?search_query=Cyberpunk+2077+trailer",
  },
  {
    id: "it-takes-two",
    title: "It Takes Two",
    genre: "Co-op Adventure",
    filterGroup: "Co-op & Fighting",
    year: "2021",
    platforms: "PS4, PS5, Xbox One, Xbox Series X|S, PC, Switch",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-02342",
    accent: "28 92% 58%",
    spineTint: "200 50% 24%",
    poster: itTakesTwoImg,
    description:
      "A magical journey where two players must cooperate to heal a fractured relationship in a whimsical toy world.",
    trailer: "https://www.youtube.com/results?search_query=It+Takes+Two+gameplay+trailer",
  },
  {
    id: "red-dead-redemption",
    title: "Red Dead Redemption",
    genre: "Action/Adventure",
    filterGroup: "Open World",
    year: "2010",
    platforms: "PS3, Xbox 360, Switch, PC",
    platformTheme: "pc",
    platformBadge: "PC",
    discCode: "PC-RDR01",
    accent: "4 80% 50%",
    spineTint: "2 58% 22%",
    poster: redDeadRedemptionImg,
    description:
      "An epic tale of loyalty, survival, and redemption set across the dying days of the American frontier.",
    trailer: "https://www.youtube.com/results?search_query=Red+Dead+Redemption+trailer",
  },
  {
    id: "skyrim",
    title: "The Elder Scrolls V: Skyrim",
    genre: "Action RPG",
    filterGroup: "Action RPG",
    year: "2011",
    platforms: "PS3, Xbox 360, PC, Switch, PS4, Xbox One",
    platformTheme: "pc",
    platformBadge: "PC",
    discCode: "PC-TES5",
    accent: "206 32% 62%",
    spineTint: "212 24% 18%",
    poster: skyrimImg,
    description:
      "A legendary open-world fantasy where the Dragonborn must rise to face an ancient returning threat.",
    trailer: "https://www.youtube.com/results?search_query=Skyrim+trailer",
  },
  {
    id: "elden-ring",
    title: "Elden Ring",
    genre: "Action RPG",
    filterGroup: "Action RPG",
    year: "2022",
    platforms: "PS4, PS5, Xbox One, Xbox Series X|S, PC",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-04610",
    accent: "44 82% 52%",
    spineTint: "40 44% 18%",
    poster: eldenRingImg,
    description:
      "A haunting open-world masterpiece of dark fantasy exploration, mythic combat, and grim discovery.",
    trailer: "https://www.youtube.com/results?search_query=Elden+Ring+trailer",
  },
  {
    id: "007-first-light",
    title: "007 First Light",
    genre: "Action/Adventure",
    filterGroup: "Action/Adventure",
    year: "TBA",
    platforms: "PC, PS5, Xbox Series X|S",
    platformTheme: "ps",
    platformBadge: "PS5",
    discCode: "PPSA-00700",
    accent: "34 72% 54%",
    spineTint: "220 26% 16%",
    poster: firstLight007Img,
    description:
      "A fresh origin story for James Bond — the young agent earns his 00 status in a globe-trotting cinematic adventure.",
    trailer: "https://www.youtube.com/results?search_query=James+Bond+007+game+trailer",
  },
  {
    id: "forza-motorsport-6",
    title: "Forza Motorsport 6",
    genre: "Racing/Simulation",
    filterGroup: "Racing & Sim",
    year: "2015",
    platforms: "Xbox One, PC",
    platformTheme: "xbox",
    platformBadge: "XBOX",
    discCode: "XBO-FM600",
    accent: "212 88% 58%",
    spineTint: "145 50% 20%",
    poster: forza6Img,
    description:
      "The ultimate simulation racing experience with over 450 cars, wet-weather racing, and stunning track visuals.",
    trailer: "https://www.youtube.com/results?search_query=Forza+Motorsport+6+trailer",
  },
  {
    id: "red-dead-redemption-2",
    title: "Red Dead Redemption 2",
    genre: "Action/Adventure",
    filterGroup: "Open World",
    year: "2018",
    platforms: "PS4, Xbox One, PC, Stadia",
    platformTheme: "ps",
    platformBadge: "PS4",
    discCode: "CUSA-03041",
    accent: "2 84% 52%",
    spineTint: "0 62% 24%",
    poster: redDeadRedemption2Img,
    description:
      "An epic western tale of outlaws, loyalty, and survival across a breathtaking, living American frontier.",
    trailer: "https://www.youtube.com/results?search_query=Red+Dead+Redemption+2+trailer",
  },
  {
    id: "far-cry-5",
    title: "Far Cry 5",
    genre: "FPS/Open World",
    filterGroup: "Open World",
    year: "2018",
    platforms: "PS4, Xbox One, PC",
    platformTheme: "ps",
    platformBadge: "PS4",
    discCode: "CUSA-05904",
    accent: "214 78% 56%",
    spineTint: "214 48% 22%",
    poster: farCry5Img,
    description:
      "Liberate the scenic Montana countryside from a fanatical doomsday cult in explosive open-world action.",
    trailer: "https://www.youtube.com/results?search_query=Far+Cry+5+trailer",
  },
];

const FILTER_OPTIONS: GameFilter[] = [
  "All",
  "Action RPG",
  "Action/Adventure",
  "Open World",
  "Racing & Sim",
  "Co-op & Fighting",
];

const Games = () => {
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [viewMode, setViewMode] = useState<"shelf" | "gallery">("gallery");
  const [activeFilter, setActiveFilter] = useState<GameFilter>("All");
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [discSpinning, setDiscSpinning] = useState(true);
  const [inspectedGame, setInspectedGame] = useState<GameItem | null>(null);

  const rackRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  const visibleGames = useMemo(
    () =>
      activeFilter === "All"
        ? GAMES_COLLECTION
        : GAMES_COLLECTION.filter((game) => game.filterGroup === activeFilter),
    [activeFilter],
  );

  useEffect(() => {
    setActiveIndex(0);
    setHoveredIndex(null);
  }, [activeFilter]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, visibleGames.length - 1));
  const activeGame = visibleGames[safeActiveIndex] ?? GAMES_COLLECTION[0];
  const spotlightGame =
    (hoveredIndex !== null ? visibleGames[hoveredIndex] : null) ?? activeGame;

  const activeNote = useMemo(
    () => gameNotes.find((note) => note.game === activeGame.title),
    [activeGame.title],
  );

  const inspectedNote = useMemo(
    () => (inspectedGame ? gameNotes.find((note) => note.game === inspectedGame.title) : undefined),
    [inspectedGame],
  );

  const scrollSpineIntoView = useCallback((index: number) => {
    const rack = rackRef.current;
    if (!rack) return;
    const item = rack.children[index] as HTMLElement | undefined;
    if (!item) return;
    const targetLeft = item.offsetLeft - rack.clientWidth / 2 + item.clientWidth / 2;
    rack.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, []);

  const selectGame = useCallback(
    (index: number) => {
      const clamped = (index + visibleGames.length) % visibleGames.length;
      setActiveIndex(clamped);
      scrollSpineIntoView(clamped);
    },
    [scrollSpineIntoView, visibleGames.length],
  );

  const handleShuffle = useCallback(() => {
    if (visibleGames.length <= 1) return;
    let next = safeActiveIndex;
    while (next === safeActiveIndex) {
      next = Math.floor(Math.random() * visibleGames.length);
    }
    selectGame(next);
  }, [safeActiveIndex, selectGame, visibleGames.length]);

  const handleRackPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!rackRef.current || event.pointerType === "touch") return;
    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: rackRef.current.scrollLeft,
      moved: false,
    };
  };

  const handleRackPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !rackRef.current) return;
    const delta = event.clientX - dragStateRef.current.startX;
    if (Math.abs(delta) > 6) {
      dragStateRef.current.moved = true;
    }
    rackRef.current.scrollLeft = dragStateRef.current.scrollLeft - delta * 1.15;
  };

  const handleRackPointerUp = () => {
    dragStateRef.current.active = false;
  };

  const vaultStyle = {
    "--game-accent": spotlightGame.accent,
    "--game-spine": spotlightGame.spineTint,
  } as CSSProperties;

  return (
    <section id="games" className="section-container bg-background">
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="mb-10 text-center animate-fade-in sm:mb-14">
          <div className="mb-4 inline-block rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary sm:text-sm">
            🎮 3D Disc Shelf &amp; Gallery
          </div>
          <h2 className="mb-4 text-3xl font-bold sm:mb-5 sm:text-4xl md:text-5xl">
            <MobileTypingReveal>
              Games I <span className="text-primary">Recommend</span>
            </MobileTypingReveal>
          </h2>
          <p className="glass-bg mx-auto mb-0 inline-block max-w-2xl text-base text-muted-foreground sm:text-lg">
            <MobileTypingReveal startDelay={180}>
              Spin through my physical 3D disc collection — hover any spine to pull the case, or switch to the full 3D gallery.
            </MobileTypingReveal>
          </p>
        </div>

        {/* Pinned game notes */}
        <section className="library-notes" data-collapsed={!notesExpanded} aria-labelledby="game-notes-title">
          <div className="library-notes-heading">
            <div>
              <p className="library-notes-kicker">GAME NOTES / {String(gameNotes.length).padStart(2, "0")}</p>
              <h3 id="game-notes-title" className="library-notes-title">
                Lessons from the controller
              </h3>
            </div>
            <div className="library-notes-actions">
              <span className="library-notes-mark" aria-hidden="true">
                PLAY / EXPLORE
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-expanded={notesExpanded}
                aria-controls="game-notes-grid"
                onClick={() => setNotesExpanded((expanded) => !expanded)}
              >
                {notesExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {notesExpanded ? "Show fewer" : `Show more · ${gameNotes.length - 3}`}
              </Button>
            </div>
          </div>
          <div className="library-notes-grid" id="game-notes-grid">
            {(notesExpanded ? gameNotes : gameNotes.slice(0, 3)).map((note, index) => (
              <article
                key={note.game}
                className="library-note"
                data-tone={note.tone}
                data-note-index={index + 1}
                style={{ "--note-index": index } as CSSProperties}
              >
                <PushPin color={getPinColorForTone(note.tone, index)} size={26} className="library-note-pin" />
                <p className="library-note-line">“{note.line}”</p>
                <p className="library-note-source">
                  Inspired by <span>{note.game}</span>
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 3D Games Disc Vault */}
        <div className="games-vault" style={vaultStyle}>
          {/* Top Filter & View Toolbar */}
          <div className="games-vault-toolbar">
            <div className="games-vault-filters" role="tablist" aria-label="Filter games by genre">
              {FILTER_OPTIONS.map((filter) => {
                const count =
                  filter === "All"
                    ? GAMES_COLLECTION.length
                    : GAMES_COLLECTION.filter((g) => g.filterGroup === filter).length;
                const isSelected = activeFilter === filter;
                return (
                  <button
                    key={filter}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveFilter(filter)}
                    className={`games-filter-pill ${isSelected ? "is-active" : ""}`}
                  >
                    <span>{filter}</span>
                    <span className="games-filter-count">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="games-vault-mode-controls">
              <div className="games-view-switch" role="group" aria-label="Choose shelf or gallery view">
                <button
                  type="button"
                  onClick={() => setViewMode("shelf")}
                  aria-pressed={viewMode === "shelf"}
                  className={viewMode === "shelf" ? "is-active" : ""}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>3D Disc Shelf</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("gallery")}
                  aria-pressed={viewMode === "gallery"}
                  className={viewMode === "gallery" ? "is-active" : ""}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>3D Gallery</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleShuffle}
                className="games-shuffle-btn"
                title="Pick a random disc from the shelf"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Random Disc</span>
              </button>
            </div>
          </div>

          {/* 3D Featured Spotlight Pedestal (always visible in Shelf mode, quick-highlight above Gallery too) */}
          <div className="games-spotlight">
            <div className="games-spotlight-glow" aria-hidden="true" />

            {/* 3D Retail Case + Sliding Spinning Optical Disc */}
            <div className="games-spotlight-stage">
              <div
                className="games-3d-display"
                data-platform={activeGame.platformTheme}
                data-spinning={discSpinning}
              >
                {/* Sliding Optical Blu-ray / Game Disc */}
                <button
                  type="button"
                  className="games-optical-disc"
                  onClick={() => setDiscSpinning((spin) => !spin)}
                  aria-label={discSpinning ? `Pause spinning disc for ${activeGame.title}` : `Spin disc for ${activeGame.title}`}
                  title={discSpinning ? "Click disc to pause spin" : "Click disc to spin"}
                  style={{ "--disc-art": `url(${activeGame.poster})` } as CSSProperties}
                >
                  <span className="games-disc-art" aria-hidden="true" />
                  <span className="games-disc-holo" aria-hidden="true" />
                  <span className="games-disc-label" aria-hidden="true">
                    {activeGame.platformBadge} · {activeGame.discCode}
                  </span>
                  <span className="games-disc-ring" aria-hidden="true" />
                </button>

                {/* 3D Plastic Game Case */}
                <button
                  type="button"
                  className="games-3d-case"
                  onClick={() => setInspectedGame(activeGame)}
                  aria-label={`Inspect 3D case and disc for ${activeGame.title}`}
                >
                  <span className="games-case-spine-edge" aria-hidden="true">
                    <span>{activeGame.platformBadge}</span>
                    <em>{activeGame.title}</em>
                  </span>
                  <span className="games-case-front">
                    <span className="games-case-header">
                      <span className="games-case-brand">{activeGame.platformBadge}</span>
                      <span className="games-case-format">ULTRA HD DISC</span>
                    </span>
                    <span className="games-case-artwork">
                      <img
                        src={activeGame.poster}
                        alt={`${activeGame.title} box art`}
                        loading="eager"
                        decoding="async"
                      />
                      <span className="games-case-gloss" aria-hidden="true" />
                    </span>
                  </span>
                </button>
              </div>

              <div className="games-pedestal-base" aria-hidden="true" />
            </div>

            {/* Spotlight Metadata & Controls */}
            <div className="games-spotlight-info" key={activeGame.id}>
              <div className="games-spotlight-kicker">
                <span className="games-platform-chip" data-platform={activeGame.platformTheme}>
                  <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{activeGame.platformBadge} EDITION</span>
                </span>
                <span className="games-code-chip">{activeGame.discCode}</span>
                <span className="games-counter-chip">
                  DISC {String(safeActiveIndex + 1).padStart(2, "0")} /{" "}
                  {String(visibleGames.length).padStart(2, "0")}
                </span>
              </div>

              <h3 className="games-spotlight-title">{activeGame.title}</h3>

              <div className="games-spotlight-meta">
                <span>
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {activeGame.year}
                </span>
                <span>•</span>
                <span>{activeGame.genre}</span>
                <span>•</span>
                <span>
                  <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {activeGame.platforms}
                </span>
              </div>

              <p className="games-spotlight-desc">{activeGame.description}</p>

              {activeNote && (
                <p className="games-spotlight-quote">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>“{activeNote.line}”</span>
                </p>
              )}

              <div className="games-spotlight-actions">
                <button
                  type="button"
                  onClick={() => setInspectedGame(activeGame)}
                  className="games-action-primary"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Inspect Case &amp; Disc</span>
                </button>

                <a
                  href={activeGame.trailer}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="games-action-secondary"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Watch Trailer</span>
                </a>

                <button
                  type="button"
                  onClick={() => setDiscSpinning((spin) => !spin)}
                  className="games-action-ghost"
                  aria-pressed={discSpinning}
                >
                  {discSpinning ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{discSpinning ? "Pause Disc" : "Spin Disc"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* VIEW 1: 3D Physical Disc Shelf */}
          {viewMode === "shelf" ? (
            <div className="games-shelf-section">
              <div className="games-shelf-bar">
                <div className="games-shelf-heading">
                  <span className="games-shelf-led" aria-hidden="true" />
                  <span>
                    3D COLLECTOR&apos;S DISC SHELF · HOVER OR TAP ANY SPINE TO PULL CASE &amp; DISC
                  </span>
                </div>
                <div className="games-shelf-arrows">
                  <button
                    type="button"
                    onClick={() => selectGame(safeActiveIndex - 1)}
                    aria-label="Previous game disc"
                    className="games-arrow-btn"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectGame(safeActiveIndex + 1)}
                    aria-label="Next game disc"
                    className="games-arrow-btn"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="games-shelf-stage">
                <div
                  ref={rackRef}
                  className="games-spine-rack"
                  onPointerDown={handleRackPointerDown}
                  onPointerMove={handleRackPointerMove}
                  onPointerUp={handleRackPointerUp}
                  onPointerCancel={handleRackPointerUp}
                  onPointerLeave={() => {
                    handleRackPointerUp();
                    setHoveredIndex(null);
                  }}
                >
                  {visibleGames.map((game, index) => {
                    const isSelected = index === safeActiveIndex;
                    return (
                      <button
                        key={game.id}
                        type="button"
                        data-platform={game.platformTheme}
                        data-active={isSelected}
                        aria-current={isSelected ? "true" : undefined}
                        aria-label={`${game.title} (${game.year}) — ${isSelected ? "Open details" : "Select on shelf"}`}
                        className="games-shelf-slot"
                        style={
                          {
                            "--slot-accent": game.accent,
                            "--slot-tint": game.spineTint,
                          } as CSSProperties
                        }
                        onMouseEnter={() => setHoveredIndex(index)}
                        onFocus={() => setHoveredIndex(index)}
                        onBlur={() => setHoveredIndex(null)}
                        onClick={() => {
                          if (dragStateRef.current.moved) {
                            dragStateRef.current.moved = false;
                            return;
                          }
                          if (isSelected) {
                            setInspectedGame(game);
                          } else {
                            selectGame(index);
                          }
                        }}
                      >
                        {/* Peeking mini optical disc on hover/select */}
                        <span
                          className="games-slot-disc"
                          style={{ "--disc-art": `url(${game.poster})` } as CSSProperties}
                          aria-hidden="true"
                        />

                        {/* 3D Morphing Spine -> Front Case */}
                        <span className="games-slot-case">
                          <span className="games-slot-spine">
                            <span className="games-slot-cap">{game.platformBadge}</span>
                            <span className="games-slot-spine-title">{game.title}</span>
                            <span className="games-slot-year">{game.year}</span>
                          </span>

                          <span className="games-slot-cover">
                            <span className="games-slot-cover-bar">{game.platformBadge}</span>
                            <img
                              src={game.poster}
                              alt=""
                              loading="lazy"
                              decoding="async"
                            />
                            <span className="games-slot-cover-caption">
                              <strong>{game.title}</strong>
                              <small>{game.genre}</small>
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Realistic 3D Shelf Plank */}
                <div className="games-shelf-plank" aria-hidden="true">
                  <span className="games-shelf-plank-top" />
                  <span className="games-shelf-plank-front" />
                </div>
              </div>

              {/* Scrubber Dots */}
              <div className="games-scrubber" role="tablist" aria-label="Jump to game on shelf">
                {visibleGames.map((game, index) => (
                  <button
                    key={game.id}
                    type="button"
                    role="tab"
                    aria-selected={index === safeActiveIndex}
                    aria-label={`Select ${game.title}`}
                    onClick={() => selectGame(index)}
                    className={`games-scrubber-dot ${index === safeActiveIndex ? "is-active" : ""}`}
                  />
                ))}
              </div>
            </div>
          ) : (
            /* VIEW 2: 3D Tilted Box + Sliding Disc Gallery */
            <div className="games-gallery-grid">
              {visibleGames.map((game, index) => {
                const isSelected = index === safeActiveIndex;
                return (
                  <article
                    key={game.id}
                    className="games-gallery-card"
                    data-platform={game.platformTheme}
                    data-active={isSelected}
                    style={
                      {
                        "--slot-accent": game.accent,
                        "--slot-tint": game.spineTint,
                      } as CSSProperties
                    }
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  >
                    <button
                      type="button"
                      className="games-gallery-trigger"
                      onClick={() => {
                        setActiveIndex(index);
                        setInspectedGame(game);
                      }}
                      aria-label={`Inspect ${game.title} 3D disc and details`}
                    >
                      <div className="games-gallery-stage">
                        <span
                          className="games-gallery-disc"
                          style={{ "--disc-art": `url(${game.poster})` } as CSSProperties}
                          aria-hidden="true"
                        />
                        <span className="games-gallery-box">
                          <span className="games-gallery-box-spine" aria-hidden="true" />
                          <span className="games-gallery-box-face">
                            <span className="games-gallery-box-bar">
                              <span>{game.platformBadge}</span>
                              <span>{game.year}</span>
                            </span>
                            <img
                              src={game.poster}
                              alt={`${game.title} cover art`}
                              loading="lazy"
                              decoding="async"
                            />
                            <span className="games-gallery-box-gloss" aria-hidden="true" />
                          </span>
                        </span>
                        <span className="games-gallery-ledge" aria-hidden="true" />
                      </div>

                      <div className="games-gallery-meta">
                        <div className="games-gallery-top-row">
                          <span className="games-gallery-genre">{game.genre}</span>
                          <span className="games-gallery-code">{game.discCode}</span>
                        </div>
                        <h3 className="games-gallery-title">{game.title}</h3>
                        <p className="games-gallery-desc">{game.description}</p>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive 3D Case & Disc Inspection Modal */}
        <Dialog
          open={Boolean(inspectedGame)}
          onOpenChange={(open) => {
            if (!open) setInspectedGame(null);
          }}
        >
          {inspectedGame && (
            <DialogContent className="z-[100000] max-h-[88vh] overflow-y-auto border-border/60 bg-card/95 backdrop-blur-xl sm:max-w-2xl">
              <div
                className="games-modal-grid"
                style={
                  {
                    "--game-accent": inspectedGame.accent,
                    "--game-spine": inspectedGame.spineTint,
                  } as CSSProperties
                }
              >
                <div className="games-modal-stage">
                  <div
                    className="games-3d-display games-3d-display-modal"
                    data-platform={inspectedGame.platformTheme}
                    data-spinning={discSpinning}
                  >
                    <button
                      type="button"
                      className="games-optical-disc"
                      onClick={() => setDiscSpinning((spin) => !spin)}
                      aria-label={discSpinning ? "Pause disc rotation" : "Spin disc"}
                      style={{ "--disc-art": `url(${inspectedGame.poster})` } as CSSProperties}
                    >
                      <span className="games-disc-art" aria-hidden="true" />
                      <span className="games-disc-holo" aria-hidden="true" />
                      <span className="games-disc-label" aria-hidden="true">
                        {inspectedGame.platformBadge} · {inspectedGame.discCode}
                      </span>
                      <span className="games-disc-ring" aria-hidden="true" />
                    </button>

                    <div className="games-3d-case games-3d-case-static">
                      <span className="games-case-spine-edge" aria-hidden="true">
                        <span>{inspectedGame.platformBadge}</span>
                        <em>{inspectedGame.title}</em>
                      </span>
                      <span className="games-case-front">
                        <span className="games-case-header">
                          <span className="games-case-brand">{inspectedGame.platformBadge}</span>
                          <span className="games-case-format">ULTRA HD DISC</span>
                        </span>
                        <span className="games-case-artwork">
                          <img
                            src={inspectedGame.poster}
                            alt={`${inspectedGame.title} poster`}
                            loading="lazy"
                          />
                          <span className="games-case-gloss" aria-hidden="true" />
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span
                        className="games-platform-chip"
                        data-platform={inspectedGame.platformTheme}
                      >
                        <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{inspectedGame.platformBadge}</span>
                      </span>
                      <span className="games-code-chip">{inspectedGame.discCode}</span>
                    </div>
                    <DialogTitle className="text-2xl font-bold text-foreground">
                      {inspectedGame.title}
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-sm text-muted-foreground">
                      {inspectedGame.year} • {inspectedGame.genre}
                    </DialogDescription>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 font-medium text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {inspectedGame.year}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">
                      <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {inspectedGame.platforms}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {inspectedGame.description}
                  </p>

                  {inspectedNote && (
                    <blockquote className="rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2.5 text-sm italic text-foreground/90">
                      “{inspectedNote.line}”
                    </blockquote>
                  )}

                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <a
                      href={inspectedGame.trailer}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="games-action-primary"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Watch Trailer / Gameplay</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setDiscSpinning((spin) => !spin)}
                      className="games-action-ghost"
                    >
                      {discSpinning ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{discSpinning ? "Pause Disc" : "Spin Disc"}</span>
                    </button>
                  </div>
                </div>
              </div>
            </DialogContent>
          )}
        </Dialog>

        {/* Footer */}
        <div className="mt-12 text-center animate-fade-in" style={{ animationDelay: "0.4s" }}>
          <div className="inline-block rounded-xl border border-border/50 bg-card/50 p-4">
            <p className="mb-2 text-muted-foreground">
              <span className="mr-2 text-2xl">🕹️</span>
              These games fuel my imagination and drive for innovation
            </p>
            <p className="mb-0 text-sm text-muted-foreground">
              From epic storytelling to stunning open worlds — gaming at its finest
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Games;
