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

export interface ProjectFeaturePoint {
  title: string;
  detail: string;
}

export interface ProjectFeatureSection {
  heading: string;
  items: ProjectFeaturePoint[];
}

export interface PortfolioProject {
  id: ProjectId;
  title: string;
  category: ProjectCategory;
  description: string;
  cardFeatures?: ProjectFeaturePoint[];
  featureSections?: ProjectFeatureSection[];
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
      "A private AI health app that runs right in your browser so your medical scans and reports stay on your device.",
    cardFeatures: [
      {
        title: "100% Private & Guest-Ready",
        detail:
          "All AI checks, lab scanning, and 3D views run locally in your browser with zero automatic uploads—works right away without signing in.",
      },
      {
        title: "6 AI Health Checks",
        detail:
          "Brain MRI (Alzheimer's signs), Eye Scan (diabetic eye changes), Kidney Health (8 lab values), Vitals & Infection (6-hour sepsis watch), Chest X-Ray (18 lung & heart patterns), and Diabetes Early Check (built-in lab report OCR scanner, blood sugar meters & spike charts).",
      },
      {
        title: "Smart ScanAI Auto Upload",
        detail:
          "Drop a scan, PDF, lab file, or snap a photo on your phone—ScanAI detects the file type, checks image clarity, and opens the right check and 3D view.",
      },
      {
        title: "6 Interactive 3D Body Models",
        detail:
          "Rotate and inspect Full 3D Body (128 parts & 8 layers), Brain, Eye, Kidney, Heart & Lungs, and Lungs with cutaway sliders, stage previews, and report-to-3D highlighting.",
      },
      {
        title: "7-Day Diet Plan & Timetable",
        detail:
          "Custom Monday–Sunday meal schedules across 6 health goals and 8 regional cuisines, with diet/allergy filters, easy food swaps, and weekly grocery lists.",
      },
      {
        title: "Step-by-Step Care Plans",
        detail:
          "Clear next steps after any check: suggested treatments, follow-up tests, daily care habits, warning signs (red flags), and questions for your doctor.",
      },
      {
        title: "Medical Summary & Saved Records",
        detail:
          "Combines saved checks into one organized health summary filtered by body system or date, alongside a private vault for past reports and notes.",
      },
      {
        title: "Patient/Doctor Views, Exports & Sync",
        detail:
          "Switch between Easy-to-Read and Doctor wording, export printable Doctor-Ready PDFs or JSON files, pick from 4 light/dark themes, and optionally sync across devices.",
      },
    ],
    featureSections: [
      {
        heading: "6 Private AI Health Checks (Run on Your Device)",
        items: [
          {
            title: "Brain MRI Check",
            detail:
              "Screens 2D brain MRI scans for early Alzheimer's signs, highlights key focus areas with heatmaps, and maps findings directly onto the 3D brain.",
          },
          {
            title: "Eye Scan Check",
            detail:
              "Checks retinal eye photos for diabetic eye changes (retinopathy stages), shows visual heatmaps, and links findings to the 3D eye.",
          },
          {
            title: "Kidney Health Check",
            detail:
              "Estimates kidney function from 8 standard lab values (such as creatinine, blood sugar, albumin, and blood pressure) and shows key drivers in 3D.",
          },
          {
            title: "Vitals & Infection Check",
            detail:
              "Reviews 6-hour hourly vitals (uploaded or typed in) to watch for early sepsis risk alongside an interactive 3D Heart & Lungs view.",
          },
          {
            title: "Chest X-Ray Check",
            detail:
              "Screens frontal chest X-rays across 18 lung, heart, and chest patterns with heatmaps, plain-language guidance, and doctor visit questions.",
          },
          {
            title: "Diabetes Early Check & Care",
            detail:
              "Checks prediabetes, hidden insulin resistance, and diabetes ranges using built-in on-device lab report scanning (OCR for photos/PDFs), color-coded blood sugar meters, post-meal spike charts, symptom chips, and simple habit & medicine guides.",
          },
        ],
      },
      {
        heading: "6 Interactive 3D Body & Organ Models",
        items: [
          {
            title: "Full 3D Body (128 Parts)",
            detail:
              "Switch between skin, muscle, and organ views, toggle 8 body layers, open a cutaway window, or explode parts to tap and inspect any structure.",
          },
          {
            title: "5 Dedicated Organ Studios",
            detail:
              "Explore detailed 3D models of the Brain (18 parts), Eye (14 parts), Kidney (12 parts), Heart & Lungs (12 parts), and standalone Lungs (6 parts) with see-through sliders and condition stage previews.",
          },
          {
            title: "Locate Findings in 3D",
            detail:
              "Upload a scan or paste doctor notes inside any 3D viewer to automatically highlight the matching organ or region in 3D.",
          },
        ],
      },
      {
        heading: "Smart Intake, Diet Plans & Care Guidance",
        items: [
          {
            title: "ScanAI Auto Smart Upload",
            detail:
              "Drag and drop images, PDFs, lab files, or DICOM scans—or take a photo on mobile—and let ScanAI auto-identify the file, check image sharpness/lighting, and open the right studio.",
          },
          {
            title: "7-Day Diet Plan & Timetable",
            detail:
              "Interactive Monday–Sunday meal planner customizable across 6 health goals, 8 regional cuisines (South Indian, North Indian, Mediterranean, Asian, and more), Veg/Non-Veg/Vegan choices, calorie targets, and allergy or low-salt filters—with food swaps, grocery sticky notes, and PDF/JSON export.",
          },
          {
            title: "Personalized Care Plans",
            detail:
              "Turns check results into clear tabs for Treatments, Confirmation Tests, Daily Care, Warning Signs (Red Flags), and a copyable Doctor Checklist.",
          },
          {
            title: "Medical Summary & My Records",
            detail:
              "Brings saved checks together into one timeline summary filterable by body system and timeframe, with editable patient history and a private records vault.",
          },
        ],
      },
      {
        heading: "Ease of Use, Privacy & Exports",
        items: [
          {
            title: "Patient & Doctor View Toggle",
            detail:
              "Switch any result or summary between simple Easy-to-Read explanations and clinical terminology for doctors.",
          },
          {
            title: "Doctor-Ready PDF & JSON Export",
            detail:
              "Download clean printable PDFs to bring to appointments, copy summaries in one click, or export structured JSON data.",
          },
          {
            title: "Guest Mode, 4 Themes & Optional Sync",
            detail:
              "Try everything privately without signing in, pick from 4 light and dark themes, follow the built-in workspace tour and guide, or sign in to sync saved records across devices.",
          },
        ],
      },
    ],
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
