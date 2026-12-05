import { useState } from "react";
import { PenTool, BookOpen, FileText, Calendar, ArrowRight, Eye } from "lucide-react";
import MobileTypingReveal from "@/components/MobileTypingReveal";

const Writings = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const writings = [
    {
      id: 1,
      title: "The Psychology of Mobile UX Design",
      excerpt: "Exploring how psychological principles can enhance mobile app user experiences and drive engagement.",
      category: "Psychology & Tech",
      date: "2024-01-15",
      readTime: "5 min read",
      status: "published"
    },
    {
      id: 2,
      title: "Building Resilient Android Applications",
      excerpt: "Best practices for creating Android apps that handle edge cases gracefully and provide smooth user experiences.",
      category: "Development",
      date: "2024-01-10",
      readTime: "8 min read",
      status: "published"
    },
    {
      id: 3,
      title: "The Future of AR/VR in Everyday Applications",
      excerpt: "How augmented and virtual reality technologies are reshaping the way we interact with digital content.",
      category: "Technology",
      date: "2024-01-05",
      readTime: "6 min read",
      status: "published"
    },
    {
      id: 4,
      title: "Motivation in the Digital Age",
      excerpt: "Understanding how technology affects our motivation and practical strategies for staying focused in a connected world.",
      category: "Psychology",
      date: "2024-01-01",
      readTime: "7 min read",
      status: "draft"
    }
  ];

  const categories = ["All", "Psychology & Tech", "Development", "Technology", "Psychology"];
  const filteredWritings =
    selectedCategory === "All"
      ? writings
      : writings.filter((writing) => writing.category === selectedCategory);

  return (
    <section id="writings" className="section-container">
      <div className="mx-auto w-full max-w-7xl">
        {/* Section Header */}
        <div className="mb-10 text-center sm:mb-14">
          <div className="mb-4 inline-block rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary sm:text-sm">
            Latest Thoughts
          </div>
          <h2 className="mb-4 text-3xl font-bold sm:mb-5 sm:text-4xl md:text-5xl">
            <MobileTypingReveal>My <span className="text-primary">Writings</span></MobileTypingReveal>
          </h2>
          <p className="glass-bg mx-auto mb-0 inline-block max-w-2xl text-base text-muted-foreground sm:text-lg md:text-xl">
            <MobileTypingReveal startDelay={180}>
              Sharing insights on technology, psychology, and the intersection of human behavior with digital innovation
            </MobileTypingReveal>
          </p>
        </div>

        {/* Category Filter */}
        <div className="mb-8 flex flex-wrap justify-center gap-2 sm:mb-10 sm:gap-2.5">
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(category)}
                className={`inline-flex min-h-[40px] items-center justify-center rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                  active
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border bg-secondary/70 text-secondary-foreground hover:border-primary/40 hover:text-primary"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Writings Grid */}
        <div className="mb-10 grid grid-cols-1 gap-6 sm:mb-12 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWritings.map((writing, index) => (
            <article
              key={writing.id}
              className="tech-card group flex h-full flex-col"
              style={{animationDelay: `${index * 0.1}s`}}
            >
              {/* Article Header */}
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                  {writing.category}
                </span>
                <div className="flex shrink-0 items-center space-x-1.5 text-xs text-muted-foreground sm:text-sm">
                  {writing.status === 'draft' ? (
                    <FileText className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  <span className="capitalize">{writing.status}</span>
                </div>
              </div>

              {/* Article Content */}
              <h3 className="mb-3 text-xl font-bold transition-colors duration-300 group-hover:text-primary">
                {writing.title}
              </h3>
              
              <p className="mb-5 flex-1 leading-relaxed text-muted-foreground">
                {writing.excerpt}
              </p>

              {/* Article Meta */}
              <div className="flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground sm:text-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{new Date(writing.date).toLocaleDateString()}</span>
                  </div>
                  <span>{writing.readTime}</span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
              </div>
            </article>
          ))}
        </div>

        {/* Writing Stats & CTA */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
          {/* Stats Card */}
          <div className="tech-card flex flex-col justify-between">
            <div className="mb-6 flex items-center gap-3">
              <BookOpen className="h-7 w-7 shrink-0 text-primary sm:h-8 sm:w-8" />
              <h3 className="mb-0 text-xl font-bold sm:text-2xl">Writing Journey</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4 sm:gap-6">
              <div className="rounded-lg border border-border/60 bg-background/40 p-4 text-center">
                <div className="mb-1 text-2xl font-bold text-primary sm:text-3xl">3</div>
                <div className="text-xs text-muted-foreground sm:text-sm">Published</div>
              </div>
              <div className="rounded-lg border border-border/60 bg-background/40 p-4 text-center">
                <div className="mb-1 text-2xl font-bold text-primary sm:text-3xl">200+</div>
                <div className="text-xs text-muted-foreground sm:text-sm">Total Reads</div>
              </div>
              <div className="rounded-lg border border-border/60 bg-background/40 p-4 text-center">
                <div className="mb-1 text-2xl font-bold text-primary sm:text-3xl">4</div>
                <div className="text-xs text-muted-foreground sm:text-sm">Topics Covered</div>
              </div>
              <div className="rounded-lg border border-border/60 bg-background/40 p-4 text-center">
                <div className="mb-1 text-2xl font-bold text-primary sm:text-3xl">6</div>
                <div className="text-xs text-muted-foreground sm:text-sm">Months Writing</div>
              </div>
            </div>
          </div>

          {/* Newsletter Signup */}
          <div className="tech-card flex flex-col justify-between">
            <div className="mb-4 flex items-center gap-3">
              <PenTool className="h-7 w-7 shrink-0 text-primary sm:h-8 sm:w-8" />
              <h3 className="mb-0 text-xl font-bold sm:text-2xl">Stay Updated</h3>
            </div>
            
            <p className="text-muted-foreground mb-6">
              Get notified when I publish new articles about technology, psychology, and personal development.
            </p>
            
            <div className="space-y-4">
              <input
                type="email"
                placeholder="Enter your email address"
                className="w-full px-4 py-3 bg-input border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-300"
              />
              <button className="btn-tech w-full group cursor-glow ripple-effect sparkle-hover relative overflow-hidden hover-scale">
                <span className="absolute inset-0 bg-gradient-to-r from-accent/0 via-accent/20 to-accent/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-out"></span>
                <span className="absolute inset-0 bg-accent/10 scale-0 group-hover:scale-100 transition-transform duration-300 ease-out rounded-lg"></span>
                <span className="relative z-10 flex items-center justify-center">
                  <span className="mr-2">📧</span>
                  Subscribe to Updates
                  <ArrowRight className="ml-2 h-4 w-4 transition-all duration-300 group-hover:translate-x-2 group-hover:scale-110" />
                </span>
                <div className="absolute inset-0 border border-accent/30 rounded-lg group-hover:border-accent/60 transition-colors duration-300"></div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Writings;
