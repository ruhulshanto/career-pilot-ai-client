"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Link2,
  MessageSquareText,
  Route,
  Search,
  Sparkles,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";
import { getRoleDashboardHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { useToast } from "@/shared/hooks/use-toast";
import {
  ArticleReaderModal,
  type JournalArticle,
  type JournalArticleCategory,
} from "./components/article-reader-modal";

type ArticleCategory = "all" | JournalArticleCategory;

type Article = JournalArticle;

const categories: Array<{ id: ArticleCategory; label: string }> = [
  { id: "all", label: "All Stories" },
  { id: "guides", label: "Career Guides" },
  { id: "cv", label: "CV & ATS" },
  { id: "roadmap", label: "Roadmaps" },
  { id: "interview", label: "Interviews" },
  { id: "jobs", label: "Job Search" },
];

const articles: Article[] = [
  {
    id: "cv-to-roadmap-playbook",
    issueNumber: "01",
    title: "From Raw CV to Target Role: The 12-Week Execution Playbook",
    subtitle: "How top candidates convert resume diagnostics into weekly hiring proof.",
    category: "guides",
    categoryLabel: "Career Guide",
    readTime: "6 min read",
    publishedAt: "Dec 2026",
    author: "Career Pilot Editorial",
    authorRole: "Career Strategy Desk",
    featured: true,
    summary:
      "Most job seekers rewrite resumes in isolation without linking their gaps to weekly learning or interview drills. This playbook shows how to run CV analysis, skill roadmaps, and mock interviews as one closed feedback loop.",
    pullQuote:
      "Treat your resume not as a static biography, but as a live diagnostic that tells you exactly what to build next.",
    takeaways: [
      "Audit formatting, ATS readability, and quantified metrics before sending a single application.",
      "Focus on the top 3–5 missing skills flagged across target roles instead of scattered tutorials.",
      "Attach one shippable project or architecture artifact to every roadmap milestone.",
    ],
    sections: [
      {
        heading: "01. Establish an honest CV baseline",
        body: "Upload your current PDF or DOCX resume into Resume Analysis before making edits. Look closely at ATS readiness, missing domain terminology, and whether your bullet points express measurable outcomes rather than job duties.",
      },
      {
        heading: "02. Build a role-scoped skill sprint",
        body: "Generate a Career Roadmap grounded directly in your CV signals and target role. Prioritize Critical and High-priority gaps first, and finish your initial milestone completely before expanding scope.",
      },
      {
        heading: "03. Close the loop in Interview Studio",
        body: "Once you sharpen a skill or complete a portfolio build, test your explanation in a timed 5-question AI mock interview. Review line-by-line critiques and stronger-answer rewrites until your delivery is crisp under pressure.",
      },
    ],
  },
  {
    id: "quantify-resume-proof",
    issueNumber: "02",
    title: "Turning Generic Resume Bullets Into Quantified Hiring Proof",
    subtitle: "Why responsibility lists get skimmed—and the 3-part formula recruiters trust.",
    category: "cv",
    categoryLabel: "CV & ATS",
    readTime: "4 min read",
    publishedAt: "Dec 2026",
    author: "Nadia Rahman",
    authorRole: "Hiring & ATS Lead",
    summary:
      "Recruiters spend seconds scanning the top third of your CV. Replace vague task descriptions with crisp action, scale, and outcome statements that survive both ATS parsers and hiring manager scrutiny.",
    pullQuote:
      "Every bullet should prove what changed because you were on the team—latency, revenue, quality, or speed.",
    takeaways: [
      "Open each bullet with an active engineering or product verb paired with system scope.",
      "Mirror role-specific keywords naturally inside real project accomplishments.",
      "Keep summary, skills, and top projects aligned to one target seniority track.",
    ],
    sections: [
      {
        heading: "Why duty-based bullets fail screening",
        body: "Lines like 'Worked on frontend components and API integration' tell recruiters nothing about complexity or impact. Hiring teams compare candidates by scope, ownership, and measurable improvements.",
      },
      {
        heading: "Applying the Context + Action + Delta model",
        body: "State the bottleneck or goal, the technical or strategic decision you executed, and the verified result—such as cutting page load latency by 38% or reducing manual QA cycles by half.",
      },
    ],
  },
  {
    id: "focused-skill-roadmap",
    issueNumber: "03",
    title: "Building a Career Roadmap Without Chasing Every New Framework",
    subtitle: "How to filter noisy tech trends into a realistic milestone sequence.",
    category: "roadmap",
    categoryLabel: "Roadmaps",
    readTime: "5 min read",
    publishedAt: "Dec 2026",
    author: "Tariq Hasan",
    authorRole: "Staff Systems Mentor",
    summary:
      "Trying to learn ten trending tools at once causes burnout without improving hiring outcomes. Learn how to rank skill gaps by market demand and verify progress through tangible builds.",
    pullQuote:
      "Depth in four hiring-critical competencies beats surface familiarity with twenty buzzwords.",
    takeaways: [
      "Audit 5–8 target job descriptions to separate mandatory skills from optional nice-to-haves.",
      "Move each priority skill from Beginner to Proficient with measurable checkpoints.",
      "Pair theory with one real portfolio deliverable per milestone.",
    ],
    sections: [
      {
        heading: "Separating signal from noise",
        body: "Anchor your study plan to recurring requirements in roles you actually want. If a framework appears in only 1 out of 10 postings, move it to a later curiosity backlog.",
      },
      {
        heading: "Shipping artifacts over passive courses",
        body: "Recruiters rarely grade how many hours of video you watched. A clean architecture write-up or deployed prototype demonstrates readiness far more convincingly.",
      },
    ],
  },
  {
    id: "structured-interview-loops",
    issueNumber: "04",
    title: "Interview Practice With Feedback Loops Instead of Random Prompts",
    subtitle: "Upgrade rambling stories into clear trade-off narratives.",
    category: "interview",
    categoryLabel: "Interviews",
    readTime: "5 min read",
    publishedAt: "Dec 2026",
    author: "Farhan Karim",
    authorRole: "Interview Coach",
    summary:
      "Reading static interview question lists rarely translates into calm live answers. Use structured AI rubrics to tighten pacing, highlight edge cases, and elevate behavioral storytelling.",
    pullQuote:
      "Great candidates don't memorize scripts—they master a repeatable structure for context, trade-offs, and results.",
    takeaways: [
      "Practice a balanced mix of architecture, debugging, metrics, and stakeholder alignment.",
      "Keep every written or spoken answer anchored to a measurable outcome under 2 minutes.",
      "Re-run low-scoring prompts using the stronger-answer suggestions as a benchmark.",
    ],
    sections: [
      {
        heading: "What interviewers actually evaluate",
        body: "Strong interviewers look beyond syntax: they score clarity under ambiguity, ownership of mistakes, and your ability to explain why you chose one trade-off over another.",
      },
      {
        heading: "Iterating with scored rubrics",
        body: "After completing a mock session, focus on the two lowest-scoring questions first. Rewrite them concisely with clearer metrics and re-test until you consistently break 80+.",
      },
    ],
  },
  {
    id: "honest-job-tracking",
    issueNumber: "05",
    title: "High-Fit Job Matching & Pipeline Discipline Over Mass Applying",
    subtitle: "Why 10 tailored applications outperform 100 blind clicks.",
    category: "jobs",
    categoryLabel: "Job Search",
    readTime: "4 min read",
    publishedAt: "Dec 2026",
    author: "Samira Chowdhury",
    authorRole: "Talent Operations",
    summary:
      "Mass applying drains energy and yields silence. Focus on roles with 75%+ verified skill alignment, address small gaps intentionally, and maintain clean follow-up discipline.",
    pullQuote:
      "Your job pipeline improves the moment you track role fit alongside the exact skills each opening rewards.",
    takeaways: [
      "Prioritize roles where your verified CV skills match at least 75% of core requirements.",
      "Feed recurring missing job skills straight back into your Career Roadmap.",
      "Track Saved, Applied, Interviewing, and Offer stages in one clean workspace.",
    ],
    sections: [
      {
        heading: "Targeting high-probability roles",
        body: "Use Job Matches to sort openings by skill overlap rather than generic titles alone. Tailor your headline and top two project bullets to echo the role's primary problem space.",
      },
      {
        heading: "Turning rejections into roadmap signals",
        body: "Notice which technical or domain gap shows up repeatedly across interviews—that signal tells you the highest-ROI milestone to complete next.",
      },
    ],
  },
  {
    id: "public-portfolio-checklist",
    issueNumber: "06",
    title: "The 30-Second Recruiter Audit for Your Public Career Portfolio",
    subtitle: "Configure your /u/username link to convert profile visits into calls.",
    category: "guides",
    categoryLabel: "Career Guide",
    readTime: "4 min read",
    publishedAt: "Dec 2026",
    author: "Career Pilot Editorial",
    authorRole: "Portfolio Design",
    summary:
      "A well-structured public career page turns cold outreach into warm conversations. Use this checklist to sharpen your headline, skills, featured projects, and privacy settings.",
    pullQuote:
      "Clarity converts: a visitor should understand your target role, core stack, and best build within 30 seconds.",
    takeaways: [
      "Write a crisp one-line headline naming your domain, stack, and seniority focus.",
      "Document role, tech stack, and measurable impact on every listed project.",
      "Verify Public Profile and Email visibility switches in Settings before sharing.",
    ],
    sections: [
      {
        heading: "Structuring above-the-fold proof",
        body: "Keep your headline specific—for example, 'Platform Analytics Lead · SQL, Python & Product Experimentation' instead of generic buzzwords.",
      },
      {
        heading: "Curating your top three builds",
        body: "Three well-explained projects with working links and outcome metrics always beat a cluttered list of ten unfinished repositories.",
      },
    ],
  },
];

const readingTracks: Array<{
  step: string;
  title: string;
  description: string;
  category: ArticleCategory;
  countLabel: string;
}> = [
  {
    step: "TRACK 01",
    title: "CV & ATS Optimization",
    description: "Quantify impact bullets and pass modern screening filters cleanly.",
    category: "cv",
    countLabel: "ATS & Proof",
  },
  {
    step: "TRACK 02",
    title: "Structured Skill Roadmaps",
    description: "Prioritize missing competencies and ship portfolio-grade milestones.",
    category: "roadmap",
    countLabel: "Milestones",
  },
  {
    step: "TRACK 03",
    title: "Interview & Job Execution",
    description: "Sharpen scored mock answers and run a focused high-fit pipeline.",
    category: "interview",
    countLabel: "Hiring Loops",
  },
];

const categoryIcons: Record<Exclude<ArticleCategory, "all">, typeof BookOpen> = {
  guides: Compass,
  cv: FileText,
  roadmap: Route,
  interview: MessageSquareText,
  jobs: BriefcaseBusiness,
};

const savedStorageKey = "career-pilot-saved-articles";

function BlogContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const initialTab =
    searchParams.get("tab") === "guides" ? "guides" : ("all" as ArticleCategory);

  const [selectedCategory, setSelectedCategory] =
    useState<ArticleCategory>(initialTab);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlySaved, setOnlySaved] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const workspaceHref = isAuthenticated ? getRoleDashboardHref(role) : "/register";

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(savedStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (searchParams.get("tab") === "guides") {
      setSelectedCategory("guides");
    }
    const articleParam = searchParams.get("article");
    if (articleParam) {
      const matched = articles.find((a) => a.id === articleParam);
      if (matched) setActiveArticle(matched);
    }
  }, [searchParams]);

  const toggleSave = (id: string) => {
    setSavedIds((current) => {
      const exists = current.includes(id);
      const next = exists ? current.filter((item) => item !== id) : [...current, id];
      try {
        window.localStorage.setItem(savedStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      toast({
        title: exists ? "Removed from reading list" : "Saved to reading list",
        description: exists
          ? "Article removed from your saved guides."
          : "You can filter Saved articles anytime from the toolbar.",
      });
      return next;
    });
  };

  const handleCopyArticleLink = async (article: Article) => {
    try {
      const url = `${window.location.origin}/blog?article=${encodeURIComponent(article.id)}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(article.id);
      setTimeout(() => setCopiedId(null), 1800);
      toast({
        variant: "success",
        title: "Article link copied",
        description: "Shareable link copied to your clipboard.",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Could not copy link",
        description: "Clipboard permission is unavailable in this browser.",
      });
    }
  };

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesCategory =
        selectedCategory === "all" || article.category === selectedCategory;
      const matchesSaved = !onlySaved || savedIds.includes(article.id);
      const matchesSearch =
        !query ||
        article.title.toLowerCase().includes(query) ||
        article.subtitle.toLowerCase().includes(query) ||
        article.summary.toLowerCase().includes(query) ||
        article.categoryLabel.toLowerCase().includes(query);
      return matchesCategory && matchesSaved && matchesSearch;
    });
  }, [onlySaved, savedIds, searchQuery, selectedCategory]);

  const featuredArticle =
    filteredArticles.find((a) => a.featured) ?? filteredArticles[0] ?? null;
  const remainingArticles = featuredArticle
    ? filteredArticles.filter((a) => a.id !== featuredArticle.id)
    : [];

  const previousArticle = useMemo(() => {
    if (!activeArticle) return null;
    const idx = articles.findIndex((a) => a.id === activeArticle.id);
    if (idx <= 0) return null;
    return articles[idx - 1];
  }, [activeArticle]);

  const nextArticle = useMemo(() => {
    if (!activeArticle) return null;
    const idx = articles.findIndex((a) => a.id === activeArticle.id);
    if (idx === -1) return null;
    return articles[(idx + 1) % articles.length];
  }, [activeArticle]);

  return (
    <div className="relative isolate min-h-screen w-full overflow-x-clip bg-background text-foreground">
      {/* Subtle Top Brand Glow Only — clean solid editorial canvas */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.09),transparent_60%)]" />

      <div className="relative w-full space-y-10 px-4 pb-24 pt-28 sm:px-6 sm:pt-32 lg:px-10 xl:px-14 2xl:px-16">
        {/* 1. Editorial Masthead Header */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-foreground/15 pb-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground/80">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 text-primary">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Career Pilot Journal
              </span>
              <span className="text-foreground/30">/</span>
              <span>Issue 04 · December 2026</span>
            </div>
            <span className="hidden sm:inline">
              CV Diagnostics · Skill Roadmaps · Interviews · Hiring Strategy
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] lg:items-end">
            <div className="space-y-4">
              <h1 className="mb-0 text-balance text-4xl font-bold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Essays & playbooks for deliberate career growth.
              </h1>
              <p className="mb-0 max-w-2xl text-sm leading-relaxed text-foreground/80 sm:text-base lg:text-lg">
                Deep, practical field notes on passing ATS screening, designing realistic skill roadmaps, and turning mock interview drills into offers.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <Button
                asChild
                size="lg"
                className="h-11 rounded-xl bg-primary px-6 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90"
              >
                <Link href={workspaceHref}>
                  {isAuthenticated ? "Open Career Workspace" : "Analyze Your CV Free"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-11 rounded-xl border-foreground/15 bg-card/75 px-5 text-xs font-semibold backdrop-blur-md hover:bg-card"
                onClick={() => {
                  const firstGuide = articles[0];
                  if (firstGuide) setActiveArticle(firstGuide);
                }}
              >
                <BookOpen className="mr-2 h-4 w-4 text-primary" />
                Read Issue Lead
              </Button>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => {
                const active = selectedCategory === cat.id && !onlySaved;
                const count =
                  cat.id === "all"
                    ? articles.length
                    : articles.filter((a) => a.category === cat.id).length;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setOnlySaved(false);
                      setSelectedCategory(cat.id);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                      active
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                        : "text-foreground/75 hover:bg-foreground/5 hover:text-foreground",
                    )}
                  >
                    <span>{cat.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-foreground/10 text-foreground/70",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setOnlySaved((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all",
                  onlySaved
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-transparent text-foreground/75 hover:bg-foreground/5 hover:text-foreground",
                )}
              >
                <Bookmark className={cn("h-3.5 w-3.5", onlySaved && "fill-current")} />
                <span>Saved</span>
                {savedIds.length > 0 ? (
                  <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary tabular-nums">
                    {savedIds.length}
                  </span>
                ) : null}
              </button>
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search essays & playbooks..."
                className="h-10 rounded-xl border-foreground/10 bg-background/80 pl-10 text-xs backdrop-blur-sm"
              />
            </div>
          </div>
        </motion.header>

        {/* 2. Magazine Featured Story Spread */}
        {featuredArticle ? (
          <motion.article
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="group overflow-hidden rounded-3xl border border-border/80 bg-card shadow-md"
          >
            <div className="grid lg:grid-cols-[1.08fr_1fr]">
              {/* Left Editorial Cover Artwork */}
              <div className="relative min-h-[280px] overflow-hidden sm:min-h-[360px] lg:min-h-[460px]">
                <Image
                  src="/blog-featured-cover.jpg"
                  alt={featuredArticle.title}
                  fill
                  quality={95}
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />

                <div className="absolute inset-x-6 top-6 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                    <Sparkles className="h-3 w-3 text-[#dfddfa]" />
                    Editor&apos;s Pick · {featuredArticle.categoryLabel}
                  </span>
                  <button
                    type="button"
                    aria-label="Save article"
                    onClick={() => toggleSave(featuredArticle.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition hover:bg-primary"
                  >
                    <Bookmark
                      className={cn(
                        "h-4 w-4",
                        savedIds.includes(featuredArticle.id) && "fill-current",
                      )}
                    />
                  </button>
                </div>

                <div className="absolute inset-x-6 bottom-6 space-y-2 text-white">
                  <p className="mb-0 text-xs font-medium text-white/80">
                    “{featuredArticle.pullQuote}”
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-white/75">
                    <span>{featuredArticle.author}</span>
                    <span>·</span>
                    <span>{featuredArticle.authorRole}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {featuredArticle.readTime}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Editorial Story Body */}
              <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:p-10">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold tracking-widest text-primary">
                      ESSAY {featuredArticle.issueNumber}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {featuredArticle.publishedAt}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h2 className="mb-0 text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
                      {featuredArticle.title}
                    </h2>
                    <p className="mb-0 text-sm font-medium text-primary/90">
                      {featuredArticle.subtitle}
                    </p>
                  </div>

                  <p className="mb-0 text-sm leading-relaxed text-muted-foreground">
                    {featuredArticle.summary}
                  </p>

                  <div className="rounded-2xl border border-border/75 bg-background/65 p-4 backdrop-blur-sm">
                    <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Inside This Playbook
                    </p>
                    <ul className="space-y-2">
                      {featuredArticle.takeaways.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
                  <Button
                    type="button"
                    className="h-10 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90"
                    onClick={() => setActiveArticle(featuredArticle)}
                  >
                    Read Full Playbook
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-9 rounded-xl px-3 text-xs font-medium text-muted-foreground hover:text-foreground"
                    onClick={() => void handleCopyArticleLink(featuredArticle)}
                  >
                    {copiedId === featuredArticle.id ? (
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Link2 className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    {copiedId === featuredArticle.id ? "Link copied" : "Share"}
                  </Button>
                </div>
              </div>
            </div>
          </motion.article>
        ) : (
          <div className="rounded-3xl border border-border/80 bg-card p-12 text-center shadow-sm">
            <p className="mb-0 text-base font-bold text-foreground">
              {onlySaved
                ? "Your saved reading list is empty"
                : "No matching articles found"}
            </p>
            <p className="mb-0 mt-1.5 text-xs text-muted-foreground">
              {onlySaved
                ? "Bookmark any playbook using the bookmark icon to keep it handy here."
                : "Try clearing your search term or switching back to All Stories."}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4 h-9 rounded-xl px-4 text-xs"
              onClick={() => {
                setOnlySaved(false);
                setSelectedCategory("all");
                setSearchQuery("");
              }}
            >
              Reset filters
            </Button>
          </div>
        )}

        {/* 3. Asymmetric Bento Editorial Grid */}
        {remainingArticles.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="mb-0 text-lg font-bold tracking-tight text-foreground sm:text-xl">
                Latest Field Notes & Guides
              </h2>
              <span className="text-xs font-medium text-foreground/75">
                Showing {remainingArticles.length + (featuredArticle ? 1 : 0)} stories
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-12">
              {remainingArticles.map((article, index) => {
                const Icon = categoryIcons[article.category];
                const isWide = index < 2 && remainingArticles.length >= 4;
                const isSaved = savedIds.includes(article.id);

                return (
                  <motion.article
                    key={article.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.05 * index }}
                    className={cn(
                      "group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border/80 bg-card p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md",
                      isWide ? "lg:col-span-6" : "lg:col-span-4",
                    )}
                  >
                    {/* Subtle Top Brand Hairline */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
                          <Icon className="h-3 w-3" />
                          {article.categoryLabel}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-foreground/35">
                            {article.issueNumber}
                          </span>
                          <button
                            type="button"
                            aria-label={`Save ${article.title}`}
                            onClick={() => toggleSave(article.id)}
                            className={cn(
                              "flex h-8 w-8 items-center justify-center rounded-xl border transition-colors",
                              isSaved
                                ? "border-primary/35 bg-primary/10 text-primary"
                                : "border-border/70 bg-background/60 text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <Bookmark
                              className={cn("h-3.5 w-3.5", isSaved && "fill-current")}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="mb-0 text-xl font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
                          {article.title}
                        </h3>
                        <p className="mb-0 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {article.summary}
                        </p>
                      </div>

                      {isWide && (
                        <blockquote className="mb-0 border-l-2 border-primary/50 pl-3.5 text-xs italic leading-relaxed text-foreground/80">
                          “{article.pullQuote}”
                        </blockquote>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
                      <div className="min-w-0">
                        <p className="mb-0 truncate text-xs font-semibold text-foreground">
                          {article.author}
                        </p>
                        <p className="mb-0 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span>{article.readTime}</span>
                          <span>·</span>
                          <span>{article.publishedAt}</span>
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-9 shrink-0 rounded-xl px-3 text-xs font-semibold text-primary hover:bg-primary/10 hover:text-primary"
                        onClick={() => setActiveArticle(article)}
                      >
                        Read Essay
                        <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Curated Reading Tracks Strip */}
        <section className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                Curated Reading Paths
              </p>
              <h2 className="mb-0 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Pick a track aligned to your current career stage.
              </h2>
            </div>
            <Button asChild variant="outline" size="sm" className="h-9 rounded-xl px-4 text-xs font-semibold">
              <Link href={workspaceHref}>
                {isAuthenticated ? "Apply in Workspace" : "Create Free Account"}
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {readingTracks.map((track) => (
              <button
                key={track.step}
                type="button"
                onClick={() => {
                  setOnlySaved(false);
                  setSelectedCategory(track.category);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group flex flex-col justify-between gap-4 rounded-2xl border border-border/75 bg-background/70 p-5 text-left transition-all hover:border-primary/45 hover:bg-background"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-primary">
                      {track.step}
                    </span>
                    <span className="rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {track.countLabel}
                    </span>
                  </div>
                  <h3 className="mb-0 text-base font-bold text-foreground group-hover:text-primary">
                    {track.title}
                  </h3>
                  <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                    {track.description}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  Filter this track
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {activeArticle && (
        <ArticleReaderModal
          article={activeArticle}
          previousArticle={previousArticle}
          nextArticle={nextArticle}
          isSaved={savedIds.includes(activeArticle.id)}
          isCopied={copiedId === activeArticle.id}
          isAuthenticated={isAuthenticated}
          role={role}
          onToggleSave={toggleSave}
          onCopyLink={(item) => void handleCopyArticleLink(item)}
          onSelectArticle={(item) => setActiveArticle(item)}
          onClose={() => setActiveArticle(null)}
        />
      )}
    </div>
  );
}

export default function BlogPage() {
  return (
    <Suspense fallback={null}>
      <BlogContent />
    </Suspense>
  );
}
