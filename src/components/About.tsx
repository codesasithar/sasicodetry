import type { CSSProperties } from "react";
import { GraduationCap, Briefcase, Code, Brain, Smartphone, Database } from "lucide-react";
import MobileTypingReveal from "@/components/MobileTypingReveal";
import PushPin, { getPinColorForTone } from "@/components/PushPin";

const studioNotes = [
  {
    label: "Craft principle",
    line: "Build software that feels fast, calm, and clear from the very first tap.",
    tone: "gold",
  },
  {
    label: "Local-first AI",
    line: "When AI runs right on the user's device, privacy stops being an afterthought.",
    tone: "cyan",
  },
  {
    label: "Human lens",
    line: "Understanding how people think makes every screen and API easier to use.",
    tone: "mint",
  },
] as const;

const PersonalBio = () => (
  <p className="text-muted-foreground leading-relaxed">
    <MobileTypingReveal>
      I’m <span className="text-primary font-semibold">Sasithar M</span>—an Analyst at Deloitte who enjoys turning ideas into useful digital products. I’ve built Android and OCR apps, integrated APIs, and explored AR/VR. Psychology and motivational ideas keep me curious about how people think and grow.
    </MobileTypingReveal>
  </p>
);

const About = () => {
  const skills = [
    "AI/ML",
    "Android Development",
    "Java",
    "Full Stack Development",
    "MuleSoft",
    "Python",
    "SQL",
    "Unity",
    "Spark AR",
    "Vuforia",
    "Firebase",
    "API Integration",
    "AR/VR Development",
    "OCR Technology"
  ];

  return (
    <section id="about" className="section-container">
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="mb-10 text-center sm:mb-14">
          <h2 className="mb-4 text-3xl font-bold sm:mb-5 sm:text-4xl md:text-5xl">
            <MobileTypingReveal>
              About <span className="text-primary">Me</span>
            </MobileTypingReveal>
          </h2>
          <p className="glass-bg mx-auto mb-0 inline-block max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            <MobileTypingReveal startDelay={160}>
              Passionate coder turning ideas into digital reality
            </MobileTypingReveal>
          </p>
        </div>

        <div className="grid items-start gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-10">
          {/* Left Column - Bio */}
          <div className="space-y-6">
            <div className="tech-card">
              <Brain className="mb-4 h-7 w-7 text-primary sm:h-8 sm:w-8" />
              <h3 className="mb-3 text-xl font-bold sm:text-2xl">Personal Bio</h3>
              <PersonalBio />
            </div>

            <div className="tech-card">
              <GraduationCap className="mb-4 h-7 w-7 text-primary sm:h-8 sm:w-8" />
              <h3 className="mb-3 text-xl font-bold sm:text-2xl">Education</h3>
              <p className="mb-0 text-muted-foreground">
                <span className="font-semibold text-foreground">Bachelor of Computer Applications</span>
                <br />
                Strong foundation in computer science and software development
              </p>
            </div>

            <div className="tech-card">
              <Briefcase className="mb-4 h-7 w-7 text-primary sm:h-8 sm:w-8" />
              <h3 className="mb-3 text-xl font-bold sm:text-2xl">Current Role</h3>
              <p className="mb-0 text-muted-foreground">
                <span className="font-semibold text-primary">Analyst at Deloitte</span>
                <br />
                Contributing to enterprise solutions and digital transformation initiatives
              </p>
            </div>
          </div>

          {/* Right Column - Skills */}
          <div className="space-y-6">
            <div className="tech-card">
              <div className="mb-5 flex items-center gap-3">
                <Code className="h-6 w-6 shrink-0 text-primary sm:h-7 sm:w-7" />
                <h3 className="mb-0 text-xl font-bold sm:text-2xl">Technical Skills</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {skills.map((skill, index) => (
                  <div
                    key={skill}
                    className={`skill-tag animate-fade-in text-center ${skill === "AI/ML" ? "!border-primary !bg-primary font-bold !text-primary-foreground ring-2 ring-primary/60 shadow-md" : ""}`}
                    style={{animationDelay: `${index * 0.06}s`}}
                  >
                    {skill}
                  </div>
                ))}
              </div>
            </div>

            {/* Specializations */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="tech-card flex items-center gap-4 p-5 sm:p-6">
                <Smartphone className="h-10 w-10 shrink-0 text-primary sm:h-11 sm:w-11" />
                <div className="min-w-0">
                  <h4 className="mb-1 text-base font-bold text-primary sm:text-lg">Mobile Development</h4>
                  <p className="mb-0 text-sm text-muted-foreground sm:text-base">Android apps with modern UI/UX</p>
                </div>
              </div>

              <div className="tech-card flex items-center gap-4 p-5 sm:p-6">
                <Database className="h-10 w-10 shrink-0 text-primary sm:h-11 sm:w-11" />
                <div className="min-w-0">
                  <h4 className="mb-1 text-base font-bold text-primary sm:text-lg">API Integration</h4>
                  <p className="mb-0 text-sm text-muted-foreground sm:text-base">MuleSoft & backend solutions</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Studio sticky notes */}
        <section className="library-notes mt-12" aria-labelledby="about-notes-title">
          <div className="library-notes-heading">
            <div>
              <p className="library-notes-kicker">STUDIO NOTES / 03</p>
              <h3 id="about-notes-title" className="library-notes-title">How I approach building</h3>
            </div>
            <span className="library-notes-mark" aria-hidden="true">THINK / BUILD / SHIP</span>
          </div>
          <div className="library-notes-grid">
            {studioNotes.map((note, index) => (
              <article
                key={note.label}
                className="library-note"
                data-tone={note.tone}
                data-note-index={index + 1}
                style={{ "--note-index": index } as CSSProperties}
              >
                <PushPin color={getPinColorForTone(note.tone, index)} size={26} className="library-note-pin" />
                <p className="library-note-line">“{note.line}”</p>
                <p className="library-note-source">Pinned · <span>{note.label}</span></p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
};

export default About;
