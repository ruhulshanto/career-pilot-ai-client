"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Link2,
  ListChecks,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { getRoleDashboardHref, getWorkspaceHref, type WorkspaceRole } from "@/shared/lib/role-routing";

export type JournalArticleCategory =
  | "guides"
  | "cv"
  | "roadmap"
  | "interview"
  | "jobs";

export type JournalArticle = {
  id: string;
  issueNumber: string;
  title: string;
  subtitle: string;
  category: JournalArticleCategory;
  categoryLabel: string;
  readTime: string;
  publishedAt: string;
  author: string;
  authorRole: string;
  summary: string;
  pullQuote: string;
  takeaways: string[];
  sections: Array<{ heading: string; body: string }>;
  featured?: boolean;
};

type FontScale = "sm" | "md" | "lg";

const checklistStorageKey = "career-pilot-article-checklist";

const toolPathByCategory: Record<
  JournalArticleCategory,
  { path: string; ctaLabel: string; description: string }
> = {
  guides: {
    path: "",
    ctaLabel: "Open Career Workspace",
    description: "Run your CV diagnostics, roadmap milestones, and interview prep in one place.",
  },
  cv: {
    path: "resume",
    ctaLabel: "Analyze Your Resume Now",
    description: "Upload your PDF or DOCX CV to uncover ATS readiness and missing role keywords.",
  },
  roadmap: {
    path: "roadmap",
    ctaLabel: "Open Career Roadmap",
    description: "Turn target roles and skill gaps into structured weekly milestones.",
  },
  interview: {
    path: "interview",
    ctaLabel: "Practice in Interview Studio",
    description: "Generate role-specific AI mock questions and receive scored answer critiques.",
  },
  jobs: {
    path: "jobs",
    ctaLabel: "View Job Matches",
    description: "Explore matched openings ranked by your verified resume skills and gaps.",
  },
};

export function ArticleReaderModal({
  article,
  previousArticle,
  nextArticle,
  isSaved,
  isCopied,
  isAuthenticated,
  role,
  onToggleSave,
  onCopyLink,
  onSelectArticle,
  onClose,
}: {
  article: JournalArticle;
  previousArticle: JournalArticle | null;
  nextArticle: JournalArticle | null;
  isSaved: boolean;
  isCopied: boolean;
  isAuthenticated: boolean;
  role: WorkspaceRole;
  onToggleSave: (id: string) => void;
  onCopyLink: (article: JournalArticle) => void;
  onSelectArticle: (article: JournalArticle) => void;
  onClose: () => void;
}) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [checkedTakeaways, setCheckedTakeaways] = useState<Record<string, boolean>>({});

  // Load saved checklist progress
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(checklistStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setCheckedTakeaways(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Reset scroll to top when switching essays
  useEffect(() => {
    setScrollProgress(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [article.id]);

  // Escape key & body scroll lock
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setScrollProgress(100);
      return;
    }
    setScrollProgress(Math.min(100, Math.max(0, Math.round((el.scrollTop / maxScroll) * 100))));
  };

  const toggleTakeaway = (index: number) => {
    const key = `${article.id}:${index}`;
    setCheckedTakeaways((current) => {
      const next = { ...current, [key]: !current[key] };
      try {
        window.localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const scrollToSection = (sectionIndex: number) => {
    const container = scrollContainerRef.current;
    const target = container?.querySelector(`[data-essay-section="${sectionIndex}"]`);
    if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const completedTakeaways = article.takeaways.filter(
    (_, idx) => checkedTakeaways[`${article.id}:${idx}`],
  ).length;

  const toolConfig = toolPathByCategory[article.category];
  const actionHref = isAuthenticated
    ? getWorkspaceHref(getRoleDashboardHref(role), toolConfig.path)
    : "/register";

  const bodySizeClass =
    fontScale === "sm"
      ? "text-xs sm:text-sm leading-relaxed"
      : fontScale === "lg"
        ? "text-base sm:text-lg leading-[1.8]"
        : "text-sm sm:text-[15px] leading-[1.75]";

  const authorInitials = article.author
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-reader-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Reading Progress Bar */}
        <div className="h-1 w-full shrink-0 bg-muted">
          <div
            className="h-full bg-primary transition-[width] duration-150"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        {/* Sticky Utility Top Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-card px-5 py-3.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
              {article.categoryLabel}
            </span>
            <span className="font-mono text-[11px] font-bold text-muted-foreground">
              ESSAY {article.issueNumber}
            </span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              {article.readTime}
            </span>
            <span className="hidden text-[11px] font-semibold text-primary tabular-nums sm:inline">
              · {scrollProgress}% read
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Font Size Switcher */}
            <div
              role="group"
              aria-label="Reading text size"
              className="mr-1 hidden items-center rounded-xl border border-border/75 bg-muted/40 p-0.5 sm:inline-flex"
            >
              {(["sm", "md", "lg"] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFontScale(size)}
                  className={cn(
                    "rounded-lg px-2 py-1 text-[11px] font-semibold uppercase transition-colors",
                    fontScale === size
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {size === "sm" ? "A-" : size === "md" ? "A" : "A+"}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                "h-8 rounded-xl px-2.5 text-xs font-medium",
                isSaved && "border-primary/35 bg-primary/10 text-primary",
              )}
              onClick={() => onToggleSave(article.id)}
            >
              <Bookmark className={cn("mr-1.5 h-3.5 w-3.5", isSaved && "fill-current")} />
              {isSaved ? "Saved" : "Save"}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-xl px-2.5 text-xs font-medium"
              onClick={() => onCopyLink(article)}
            >
              {isCopied ? (
                <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Link2 className="mr-1.5 h-3.5 w-3.5" />
              )}
              {isCopied ? "Copied" : "Share"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close reader"
              className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Essay Body */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto"
        >
          {/* Editorial Hero Header Strip */}
          <div className="relative overflow-hidden border-b border-border/60 bg-gradient-to-br from-primary/[0.09] via-background to-muted/40 px-5 py-7 sm:px-8 sm:py-9">
            {article.featured && (
              <div className="pointer-events-none absolute inset-0 opacity-15 dark:opacity-20">
                <Image
                  src="/blog-featured-cover.jpg"
                  alt=""
                  fill
                  className="object-cover object-center"
                />
              </div>
            )}
            <div className="relative space-y-4">
              <div className="space-y-2">
                <h2
                  id="journal-reader-title"
                  className="mb-0 text-balance text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl lg:text-4xl"
                >
                  {article.title}
                </h2>
                <p className="mb-0 text-sm font-medium text-primary sm:text-base">
                  {article.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-xs font-bold text-primary">
                    {authorInitials}
                  </div>
                  <div>
                    <p className="mb-0 text-xs font-semibold text-foreground">
                      {article.author}
                    </p>
                    <p className="mb-0 text-[11px] text-muted-foreground">
                      {article.authorRole} · Published {article.publishedAt}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2-Column Editorial Reader Body */}
          <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
            {/* Left Rail: Outline & Interactive Checklist */}
            <aside className="space-y-5 lg:sticky lg:top-6">
              <div className="rounded-2xl border border-border/75 bg-muted/25 p-4">
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  In This Essay
                </p>
                <nav className="space-y-1">
                  {article.sections.map((section, idx) => (
                    <button
                      key={section.heading}
                      type="button"
                      onClick={() => scrollToSection(idx)}
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-primary"
                    >
                      {section.heading}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="rounded-2xl border border-border/75 bg-muted/25 p-4">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <ListChecks className="h-3.5 w-3.5 text-primary" />
                    Action Steps
                  </span>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary tabular-nums">
                    {completedTakeaways}/{article.takeaways.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {article.takeaways.map((point, idx) => {
                    const checked = Boolean(checkedTakeaways[`${article.id}:${idx}`]);
                    return (
                      <button
                        key={point}
                        type="button"
                        onClick={() => toggleTakeaway(idx)}
                        className={cn(
                          "flex w-full items-start gap-2 rounded-xl border p-2.5 text-left text-xs leading-snug transition-colors",
                          checked
                            ? "border-primary/35 bg-primary/10 text-foreground"
                            : "border-border/60 bg-background/70 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                            checked
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-muted-foreground/40 bg-background",
                          )}
                        >
                          {checked ? <Check className="h-3 w-3" /> : null}
                        </span>
                        <span className={cn(checked && "line-through opacity-75")}>
                          {point}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* Right Column: Essay Narrative */}
            <div className="space-y-6">
              <p className={cn("mb-0 font-medium text-foreground/90", bodySizeClass)}>
                {article.summary}
              </p>

              <blockquote className="mb-0 rounded-2xl border-l-4 border-primary bg-primary/[0.06] px-5 py-4 text-sm font-medium italic leading-relaxed text-foreground">
                “{article.pullQuote}”
              </blockquote>

              <div className="space-y-6 pt-1">
                {article.sections.map((section, idx) => (
                  <section
                    key={section.heading}
                    data-essay-section={idx}
                    className="scroll-mt-6 space-y-2 border-t border-border/50 pt-5 first:border-t-0 first:pt-0"
                  >
                    <h3 className="mb-0 text-base font-bold text-foreground sm:text-lg">
                      {section.heading}
                    </h3>
                    <p className={cn("mb-0 text-muted-foreground", bodySizeClass)}>
                      {section.body}
                    </p>
                  </section>
                ))}
              </div>

              {/* Contextual Workspace Action Card */}
              <div className="rounded-2xl border border-primary/25 bg-primary/[0.06] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p className="mb-0 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                      <Sparkles className="h-3.5 w-3.5" />
                      Put This Into Practice
                    </p>
                    <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                      {toolConfig.description}
                    </p>
                  </div>
                  <Button
                    asChild
                    className="h-10 shrink-0 rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20"
                  >
                    <Link href={actionHref}>
                      {isAuthenticated ? toolConfig.ctaLabel : "Start Free with Career Pilot"}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Story Navigation */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-muted/25 px-5 py-3.5 sm:px-7">
          {previousArticle ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 max-w-[45%] justify-start truncate rounded-xl px-3 text-xs font-semibold"
              onClick={() => onSelectArticle(previousArticle)}
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{previousArticle.title}</span>
            </Button>
          ) : (
            <span />
          )}

          {nextArticle ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto h-9 max-w-[48%] justify-end truncate rounded-xl px-3.5 text-xs font-semibold"
              onClick={() => onSelectArticle(nextArticle)}
            >
              <span className="truncate">Next: {nextArticle.title}</span>
              <ArrowRight className="ml-1.5 h-3.5 w-3.5 shrink-0" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ml-auto h-9 rounded-xl px-4 text-xs font-semibold"
              onClick={onClose}
            >
              Done Reading
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
