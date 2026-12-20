import type { LucideIcon } from "lucide-react";
import {
  Database,
  Eye,
  Gamepad2,
  Headset,
  ScanLine,
  Smartphone,
  Sparkles,
} from "lucide-react";

export type ProjectId =
  | "scanyou"
  | "forex-api"
  | "excelpro"
  | "angel-eyes"
  | "indian-roads"
  | "boys-game"
  | "oculus-vr";

export interface PortfolioProject {
  id: ProjectId;
  title: string;
  buildsTitle?: string;
  category: string;
  buildsCategory: string;
  description: string;
  buildsDescription: string;
  highlights: string[];
  technologies: string[];
  icon: LucideIcon;
  buildsIcon?: LucideIcon;
  liveUrl?: string;
  sourceUrl?: string;
  media?: "scanyou-gallery" | "excelpro-gallery" | "boys-video";
}

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: "scanyou",
    title: "ScanYou — On-Device Clinical AI Workspace",
    category: "AI/ML",
    buildsCategory: "On-device AI workspace",
    description:
      "Privacy-first medical AI research workspace running 5 on-device diagnostic studios locally in the browser via ONNX Runtime Web, paired with Three.js PBR 3D anatomy atlases and optional Firebase cloud sync.",
    buildsDescription:
      "A privacy-first clinical AI research workspace running five on-device ONNX Runtime Web studios locally in WebAssembly, paired with interactive Three.js PBR 3D anatomy studios, personalized Care Plans, and optional Android cloud sync.",
    highlights: [
      "Runs 5 diagnostic AI studios 100% locally in WebAssembly with zero automatic file uploads: Brain MRI AI (Alzheimer's ensemble + CAM), Retinopathy Fundus AI (5-stage ICDR grading), CKD Kidney AI (CKD-EPI 2021 eGFR), Sepsis ICU AI (6-hour vitals trajectory), and Chest X-Ray AI (18 thoracic patterns + spatial attention heatmap).",
      "Features interactive Three.js PBR 3D Human Anatomy studios (128-structure full-body écorché plus Brain, Eye, Kidney, and Heart & Lungs atlases) with layer toggles and condition localization.",
      "Includes Patient/Clinician mode switching, personalized Care Plans with doctor checklists, Doctor-Ready PDF export, and optional Firebase Auth & Realtime Database sync across Android and desktop.",
    ],
    technologies: ["ONNX Runtime Web", "WebAssembly", "Three.js", "Deep Learning", "Firebase", "JavaScript"],
    icon: ScanLine,
    liveUrl: "https://scanyou-e46ce.web.app",
    media: "scanyou-gallery",
  },
  {
    id: "forex-api",
    title: "Forex Transaction API Integration",
    category: "Backend",
    buildsCategory: "Backend systems",
    description:
      "Developed MuleSoft APIs enabling online forex transactions for mobile apps. Enhanced client systems with seamless API communication.",
    buildsDescription:
      "MuleSoft APIs that connect mobile banking experiences to dependable online forex transaction flows.",
    highlights: [
      "Designed and integrated MuleSoft APIs connecting mobile banking apps to online forex transaction workflows.",
      "Focused on reliable request/response orchestration and clean integration contracts between client systems.",
    ],
    technologies: ["MuleSoft", "API Design", "Integration"],
    icon: Database,
  },
  {
    id: "excelpro",
    title: "ExcelPro Android Application",
    category: "Mobile",
    buildsCategory: "Mobile product",
    description:
      "OCR-powered app for converting Excel data to student-specific formats. Integrated Firebase for backend support.",
    buildsDescription:
      "An OCR-powered Android app that turns Excel data into student-specific formats with Firebase support.",
    highlights: [
      "Role-based flows for admin, faculty, and student users with marklist uploads and event management.",
      "Converts spreadsheet/OCR data into structured student dashboards and semester marks analytics backed by Firebase.",
    ],
    technologies: ["Android", "OCR", "Firebase", "Java"],
    icon: Smartphone,
    media: "excelpro-gallery",
  },
  {
    id: "angel-eyes",
    title: "Angel Eyes – AR Road Safety App",
    buildsTitle: "Angel Eyes — AR Road Safety",
    category: "AR/VR",
    buildsCategory: "Immersive experience",
    description:
      "Created during a hackathon using Unity and Spark AR. Provides immersive AR experiences for road safety education.",
    buildsDescription:
      "A hackathon-built AR experience that makes road-safety education more memorable and interactive.",
    highlights: [
      "Built during a hackathon using Unity, C#, and Spark AR to demonstrate interactive road-safety awareness scenarios.",
    ],
    technologies: ["Unity", "Spark AR", "C#", "AR"],
    icon: Eye,
    buildsIcon: Sparkles,
  },
  {
    id: "indian-roads",
    title: "Indian Roads – Android Game",
    buildsTitle: "Indian Roads — Android Game",
    category: "Gaming",
    buildsCategory: "Game design",
    description:
      "Designed an engaging mobile game using Unity with intuitive controls and user-friendly UI.",
    buildsDescription:
      "A mobile game with intuitive controls, a friendly interface, and a distinctly local driving setting.",
    highlights: [
      "Built in Unity with C# featuring responsive mobile driving controls and a local Indian road environment.",
    ],
    technologies: ["Unity", "C#", "Game Design", "Android"],
    icon: Gamepad2,
  },
  {
    id: "boys-game",
    title: "BOYS — Game Project",
    category: "Gaming",
    buildsCategory: "Game project",
    description: "A standalone game project showcased through its playable video clip.",
    buildsDescription: "A standalone game project showcased through its playable video clip.",
    highlights: [
      "Standalone gameplay prototype demonstrated through an embedded in-page playable clip.",
    ],
    technologies: [],
    icon: Gamepad2,
    media: "boys-video",
  },
  {
    id: "oculus-vr",
    title: "Oculus VR Projects",
    category: "AR/VR",
    buildsCategory: "Virtual reality",
    description:
      "Contributed to immersive VR apps built in Unity, pushing the boundaries of user interaction.",
    buildsDescription:
      "Immersive Unity applications exploring natural interaction and the possibilities of room-scale VR.",
    highlights: [
      "Explored spatial interaction mechanics and room-scale virtual reality prototypes with Unity and the Oculus SDK.",
    ],
    technologies: ["Unity", "Oculus SDK", "VR", "C#"],
    icon: Headset,
  },
];
