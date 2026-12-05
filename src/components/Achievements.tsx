import { Award, Trophy, Star, GraduationCap, Users, Target } from "lucide-react";
import MobileTypingReveal from "@/components/MobileTypingReveal";

const Achievements = () => {
  const certifications = [
    {
      title: "Introduction to Modern Application Development",
      issuer: "NPTEL – IITM",
      type: "Course Certification"
    },
    {
      title: "Python Crash Course",
      issuer: "Google",
      score: "91%",
      type: "Technical Certification"
    },
    {
      title: "Git and GitHub",
      issuer: "Grow with Google",
      score: "96.25%",
      type: "Development Tools"
    }
  ];

  const awards = [
    {
      title: "Exemplary Programming Skills Shield",
      organization: "Presidency College",
      icon: Award,
      color: "text-primary"
    },
    {
      title: "Winner – Inter College IT Fest",
      organization: "TECHNOZIA",
      icon: Trophy,
      color: "text-accent"
    },
    {
      title: "National Qualifier",
      organization: "TCS NQT",
      icon: Star,
      color: "text-primary"
    },
    {
      title: "Manager Recognition",
      organization: "Deloitte",
      icon: Users,
      color: "text-accent"
    }
  ];

  return (
    <section id="achievements" className="section-container">
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="mb-10 text-center sm:mb-14">
          <h2 className="mb-4 text-3xl font-bold sm:mb-5 sm:text-4xl md:text-5xl">
            <MobileTypingReveal>Certifications & <span className="text-primary">Achievements</span></MobileTypingReveal>
          </h2>
          <p className="glass-bg mx-auto mb-0 inline-block max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            <MobileTypingReveal startDelay={180}>
              Recognition of excellence in programming, development, and professional growth
            </MobileTypingReveal>
          </p>
        </div>

        <div className="grid items-start gap-8 sm:gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Certifications */}
          <div>
            <div className="mb-6 flex items-center gap-3">
              <GraduationCap className="h-7 w-7 shrink-0 text-primary sm:h-8 sm:w-8" />
              <h3 className="mb-0 text-2xl font-bold sm:text-3xl">Certifications</h3>
            </div>

            <div className="space-y-4 sm:space-y-5">
              {certifications.map((cert, index) => (
                <div 
                  key={cert.title}
                  className="tech-card"
                  style={{animationDelay: `${index * 0.12}s`}}
                >
                  <div className="mb-2.5 flex items-start justify-between gap-3">
                    <h4 className="mb-0 text-base font-bold text-primary sm:text-lg">{cert.title}</h4>
                    {cert.score && (
                      <span className="shrink-0 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary sm:text-sm">
                        {cert.score}
                      </span>
                    )}
                  </div>
                  <p className="mb-3 text-sm text-muted-foreground sm:text-base">{cert.issuer}</p>
                  <span className="inline-block rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground sm:text-sm">
                    {cert.type}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Awards */}
          <div>
            <div className="mb-6 flex items-center gap-3">
              <Trophy className="h-7 w-7 shrink-0 text-primary sm:h-8 sm:w-8" />
              <h3 className="mb-0 text-2xl font-bold sm:text-3xl">Awards</h3>
            </div>

            <div className="space-y-4 sm:space-y-5">
              {awards.map((award, index) => (
                <div 
                  key={award.title}
                  className="tech-card group"
                  style={{animationDelay: `${index * 0.12}s`}}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <award.icon className="h-6 w-6 text-primary transition-transform group-hover:scale-110" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="mb-1 text-base font-bold sm:text-lg">{award.title}</h4>
                      <p className="mb-0 text-sm text-muted-foreground sm:text-base">{award.organization}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="tech-card mt-12 p-6 sm:mt-14 sm:p-8">
          <h3 className="mb-6 text-center text-xl font-bold sm:mb-8 sm:text-2xl">Professional Highlights</h3>
          
          <div className="grid grid-cols-2 items-center gap-6 md:grid-cols-4 md:gap-8">
            <div className="text-center">
              <div className="mb-1.5 text-3xl font-bold text-primary">6+</div>
              <p className="mb-0 text-sm text-muted-foreground sm:text-base">Projects Completed</p>
            </div>
            <div className="text-center">
              <div className="mb-1.5 text-3xl font-bold text-primary">3</div>
              <p className="mb-0 text-sm text-muted-foreground sm:text-base">Certifications</p>
            </div>
            <div className="text-center">
              <div className="mb-1.5 text-3xl font-bold text-primary">4</div>
              <p className="mb-0 text-sm text-muted-foreground sm:text-base">Awards Won</p>
            </div>
            <div className="relative text-center">
              <div className="relative mb-1.5 text-3xl font-bold text-primary sm:text-4xl">2+</div>
              <p className="mb-0 text-sm font-semibold text-foreground sm:text-base">Years Experience</p>
            </div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12">
          <p className="text-lg text-muted-foreground mb-6">
            Interested in collaborating? Let's bring your ideas to life!
          </p>
          <button 
            onClick={() => {
              const element = document.getElementById('contact');
              if (element) element.scrollIntoView({ behavior: 'smooth' });
            }}
            className="btn-tech group cursor-glow ripple-effect sparkle-hover relative overflow-hidden hover-scale"
          >
            <span className="absolute inset-0 bg-gradient-to-r from-accent/0 via-accent/20 to-accent/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-out"></span>
            <span className="absolute inset-0 bg-accent/10 scale-0 group-hover:scale-100 transition-transform duration-300 ease-out rounded-lg"></span>
            <span className="relative z-10 flex items-center">
              <Target className="mr-2 h-5 w-5 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12" />
              <span className="mr-2">💬</span>
              Get In Touch
            </span>
            <div className="absolute inset-0 border border-accent/30 rounded-lg group-hover:border-accent/60 transition-colors duration-300"></div>
          </button>
        </div>
      </div>
    </section>
  );
};

export default Achievements;
