import type { LucideIcon } from "lucide-react";
import {
  Database,
  Eye,
  Gamepad2,
  Headset,
  ScanLine,
  Smartphone,
} from "lucide-react";

export type ProjectId =
  | "scanyou"
  | "forex-api"
  | "excelpro"
  | "angel-eyes"
  | "indian-roads"
  | "boys-game"
  | "oculus-vr";

export type ProjectCategory = "AI/ML" | "Backend" | "Mobile" | "AR/VR" | "Gaming";

export interface PortfolioProject {
  id: ProjectId;
  title: string;
  category: ProjectCategory;
  description: string;
  highlights: string[];
  technologies: string[];
  icon: LucideIcon;
  liveUrl?: string;
  sourceUrl?: string;
  media?: "scanyou-gallery" | "excelpro-gallery" | "boys-video";
}

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: "scanyou",
    title: "ScanYou — Private AI Health App",
    category: "AI/ML",
    description:
      "A private AI health app that runs 6 medical check tools right in your browser, so your scans stay on your device. It also includes 6 interactive 3D body models, smart scan upload, 7-day diet plans, care plans, and medical summaries.",
    highlights: [
      "Runs 6 AI health checks locally on your device with no automatic uploads: Brain MRI, Eye scan, Kidney labs, Vitals & infection check, Chest X-Ray (18 patterns), and Diabetes early check with built-in lab report scanning.",
      "Smart ScanAI Auto lets you drop a scan, PDF, or lab photo—or take a photo on your phone—and automatically opens the right health check and 3D view.",
      "Includes 6 interactive 3D models you can rotate and explore layer by layer: Full Body (128 parts), Brain, Eye, Kidney, Heart & Lungs, and Lungs—plus a tool to highlight findings from your report in 3D.",
      "Builds personalized 7-Day Diet Plans with grocery lists across 6 health goals and 8 regional cuisines, along with step-by-step Care Plans and doctor visit checklists.",
      "Combines saved checks into a clean Medical Summary, switches between Easy-to-Read and Doctor views, exports printable PDF or JSON reports, works in guest mode without signing in, and offers 4 themes plus optional cloud sync.",
    ],
    technologies: ["ONNX Runtime Web", "WebAssembly", "Three.js", "OCR", "Deep Learning", "Firebase", "JavaScript"],
    icon: ScanLine,
    liveUrl: "https://scanyou-e46ce.web.app",
    media: "scanyou-gallery",
  },
  {
    id: "forex-api",
    title: "Forex Transaction API Integration",
    category: "Backend",
    description:
      "Developed MuleSoft APIs connecting mobile banking experiences to dependable online forex transaction flows with seamless client system communication.",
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
    description:
      "OCR-powered Android app that converts Excel data into student-specific formats with role-based workflows and Firebase backend support.",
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
    title: "Angel Eyes — AR Road Safety App",
    category: "AR/VR",
    description:
      "Hackathon-built AR experience using Unity and Spark AR that makes road-safety education more memorable and interactive.",
    highlights: [
      "Built during a hackathon using Unity, C#, and Spark AR to demonstrate interactive road-safety awareness scenarios.",
    ],
    technologies: ["Unity", "Spark AR", "C#", "AR"],
    icon: Eye,
  },
  {
    id: "indian-roads",
    title: "Indian Roads — Android Game",
    category: "Gaming",
    description:
      "Engaging Unity mobile driving game with intuitive controls, a user-friendly interface, and a distinctly local Indian road setting.",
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
    description: "A standalone game project showcased through its playable video clip.",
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
    description:
      "Immersive VR applications built in Unity exploring natural interaction mechanics and room-scale virtual reality.",
    highlights: [
      "Explored spatial interaction mechanics and room-scale virtual reality prototypes with Unity and the Oculus SDK.",
    ],
    technologies: ["Unity", "Oculus SDK", "VR", "C#"],
    icon: Headset,
  },
];
