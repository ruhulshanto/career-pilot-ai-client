"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  HelpCircle,
  Link2,
  Lock,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { useToast } from "@/shared/hooks/use-toast";

type FaqCategory = "all" | "cv" | "roadmap" | "security" | "account";

type FaqItem = {
  id: string;
  code: string;
  category: Exclude<FaqCategory, "all">;
  categoryLabel: string;
  question: string;
  answer: string;
  highlights: string[];
  actionLabel: string;
  workspacePath?: string;
  publicHref?: string;
};

const topicHubs: Array<{
  id: Exclude<FaqCategory, "all">;
  label: string;
  shortTitle: string;
}> = [
  {
    id: "cv",
    label: "CV & ATS",
    shortTitle: "CV Analysis & ATS Scoring",
  },
  {
    id: "roadmap",
    label: "Roadmaps & Interviews",
    shortTitle: "Roadmaps, Jobs & Interviews",
  },
  {
    id: "security",
    label: "Privacy & Security",
    shortTitle: "Data Privacy & Session Auth",
  },
  {
    id: "account",
    label: "Account & Plans",
    shortTitle: "Accounts, Email & Free Plan",
  },
];

const faqItems: FaqItem[] = [
  {
    id: "resume-formats",
    code: "Q01",
    category: "cv",
    categoryLabel: "CV & ATS",
    question: "Which resume formats are supported for AI CV analysis?",
    answer:
      "Career Pilot AI accepts standard PDF and Word (.docx) resume files uploaded directly from your workspace. Once uploaded, the backend extracts structured text, scores ATS compatibility, surfaces strengths, and flags missing domain keywords for your target role.",
    highlights: [
      "Supports text-based PDF and .docx documents cleanly.",
      "Detects quantified achievements, readability issues, and missing role keywords.",
      "Feeds verified strengths and gaps directly into your Career Roadmap and Job Matches.",
    ],
    actionLabel: "Open Resume Analysis",
    workspacePath: "resume",
  },
  {
    id: "ats-accuracy",
    code: "Q02",
    category: "cv",
    categoryLabel: "CV & ATS",
    question: "How is my ATS readiness score calculated and how should I use it?",
    answer:
      "Your ATS score evaluates structure clarity, section completeness, role keyword alignment, and measurable impact statements rather than arbitrary formatting tricks. Treat flagged gaps and improvement suggestions as an actionable edit checklist before submitting applications.",
    highlights: [
      "Focuses on recruiter-readable structure and concrete outcome phrasing.",
      "Separates verified skills already present from missing target-role competencies.",
      "Allows uploading updated CV revisions anytime to compare score progression.",
    ],
    actionLabel: "Read CV Optimization Guide",
    publicHref: "/blog?article=quantify-resume-proof",
  },
  {
    id: "resume-private",
    code: "Q03",
    category: "security",
    categoryLabel: "Privacy & Security",
    question: "Are my uploaded resumes and CV reviews visible to the public?",
    answer:
      "No. Uploaded resume files are saved in a private server upload path and processed strictly inside your authenticated account scope. Public visitors cannot access your raw CV documents or private AI feedback unless you manually curate sections on your public portfolio.",
    highlights: [
      "Protected API routes enforce user ownership on every resume record.",
      "Public /u/username visibility and email display are off until enabled in Settings.",
      "No search engine indexing of private uploaded documents.",
    ],
    actionLabel: "Review Privacy Center",
    publicHref: "/privacy",
  },
  {
    id: "roadmap-sync",
    code: "Q04",
    category: "roadmap",
    categoryLabel: "Roadmaps & Interviews",
    question: "How does Career Roadmap connect with my CV analysis and career goals?",
    answer:
      "When generating a roadmap, the backend combines your latest completed CV feedback—missing skills, keyword gaps, and strengths—with your stated target role, seniority level, and career goals to produce ordered milestones, prioritized skills, and portfolio projects.",
    highlights: [
      "Breaks long-term role transitions into sequenced weekly milestones.",
      "Tracks both core skills to build and concrete portfolio projects to ship.",
      "Progress updates automatically recalculate overall roadmap completion.",
    ],
    actionLabel: "Open Career Roadmap",
    workspacePath: "roadmap",
  },
  {
    id: "dynamic-interviews",
    code: "Q05",
    category: "roadmap",
    categoryLabel: "Roadmaps & Interviews",
    question: "How are mock interview questions generated in Interview Studio?",
    answer:
      "Interview Studio dynamically generates fresh, non-duplicate behavioral, technical, and scenario questions tailored to your selected target role and experience level via Groq AI—never from a static hardcoded Q&A list—then evaluates your answers with line-by-line critiques and stronger-answer examples.",
    highlights: [
      "Tailors difficulty and domain focus to Junior, Mid-level, Senior, or Lead targets.",
      "Scores clarity, structure, and impact across every answered prompt.",
      "Includes resilient diverse fallbacks so prompts never repeat identically.",
    ],
    actionLabel: "Launch Interview Studio",
    workspacePath: "interview",
  },
  {
    id: "linkedin-scraping",
    code: "Q06",
    category: "roadmap",
    categoryLabel: "Roadmaps & Interviews",
    question: "Does Career Pilot AI scrape LinkedIn or external job boards?",
    answer:
      "No. Career Pilot AI intentionally avoids brittle, unauthorized third-party scraping. Instead, Job Matching compares your verified CV skill profile against target role criteria, highlights missing skill gaps honestly, and lets you manage saved applications with clean external search links.",
    highlights: [
      "Ranks matched openings with transparent percentage fit scores.",
      "Highlights exact matched skills alongside missing skills to address first.",
      "User-controlled status pipeline: Saved, Applied, Interviewing, Offer, Rejected.",
    ],
    actionLabel: "Explore Job Matches",
    workspacePath: "jobs",
  },
  {
    id: "session-isolation",
    code: "Q07",
    category: "security",
    categoryLabel: "Privacy & Security",
    question: "Can I switch between User, Mentor, or Admin accounts safely?",
    answer:
      "Yes. Authentication pairs short-lived JWT access tokens with httpOnly refresh cookies and strict React Query cache boundary resets across account transitions, ensuring one account's dashboard or CV records never appear under another session.",
    highlights: [
      "Automatic session-key rotation wipes stale client caches on account changes.",
      "Active browser devices, IP addresses, and timestamps are visible in Settings.",
      "One-click device revocation and 'Logout other sessions' protection built in.",
    ],
    actionLabel: "Manage Active Sessions",
    workspacePath: "settings/security",
  },
  {
    id: "email-delivery",
    code: "Q08",
    category: "account",
    categoryLabel: "Account & Plans",
    question: "Do verification, password reset, and contact inquiry emails really send?",
    answer:
      "Yes. Account verification links, time-limited password reset tokens, and support contact confirmations dispatch real emails through the backend's SMTP provider abstraction configured with Gmail SMTP.",
    highlights: [
      "Verification status is tracked live inside Settings > Security.",
      "Password reset sends a secure expiring token directly to your verified inbox.",
      "Contact form submissions trigger confirmation delivery and support routing.",
    ],
    actionLabel: "Contact Support",
    publicHref: "/contact",
  },
  {
    id: "pricing-free",
    code: "Q09",
    category: "account",
    categoryLabel: "Account & Plans",
    question: "Is Career Pilot AI free to use right now?",
    answer:
      "Yes. All core modules—CV & ATS analysis, Career Roadmaps, Job Matching, Interview Studio, and your Public Career Portfolio—are unlocked under the Free Starter tier while commercial subscription billing remains intentionally disabled.",
    highlights: [
      "No credit card or payment method required to use the full workspace.",
      "Workspace usage metering surfaces remain transparent inside Settings > Billing.",
      "Upgrade prompts only preview future Pro capabilities honestly without fake checkouts.",
    ],
    actionLabel: "View Pricing & Plan Details",
    publicHref: "/pricing",
  },
];

function FaqContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([
    "resume-formats",
    "resume-private",
    "dynamic-interviews",
  ]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, "up" | "down">>({});

  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardBase = getRoleDashboardHref(role);

  // Keyboard shortcut "/" focuses search cleanly
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Support deep linking via ?q=<id>
  useEffect(() => {
    const qParam = searchParams.get("q");
    if (!qParam) return;
    const match = faqItems.find((item) => item.id === qParam);
    if (match) {
      setSelectedCategory("all");
      setOpenIds((curr) => (curr.includes(match.id) ? curr : [...curr, match.id]));
      setTimeout(() => {
        document.getElementById(`faq-${match.id}`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 150);
    }
  }, [searchParams]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return faqItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.category === selectedCategory;
      const matchesSearch =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.highlights.some((h) => h.toLowerCase().includes(query)) ||
        item.categoryLabel.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const toggleItem = (id: string) => {
    setOpenIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  };

  const handleCopyQuestionLink = async (id: string) => {
    try {
      const url = `${window.location.origin}/faq?q=${encodeURIComponent(id)}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
      toast({
        variant: "success",
        title: "Question link copied",
        description: "Direct link to this answer copied to clipboard.",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Clipboard permission is unavailable in this browser.",
      });
    }
  };

  const handleVote = (id: string, vote: "up" | "down") => {
    setHelpfulVotes((prev) => ({ ...prev, [id]: vote }));
  };

  const allOpen =
    filteredItems.length > 0 &&
    filteredItems.every((item) => openIds.includes(item.id));

  const resolveActionHref = (item: FaqItem) => {
    if (item.publicHref) return item.publicHref;
    if (item.workspacePath) {
      return isAuthenticated
        ? getWorkspaceHref(dashboardBase, item.workspacePath)
        : "/register";
    }
    return isAuthenticated ? dashboardBase : "/register";
  };

  return (
    <section className="relative min-h-screen w-full overflow-x-clip bg-background px-4 pb-24 pt-28 text-foreground sm:px-6 sm:pt-32 lg:px-10 xl:px-14 2xl:px-16">
      {/* Subtle Top Indigo Wash */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.10),transparent_65%)]" />

      <div className="w-full space-y-10">
        {/* 1. Clean Left-Aligned Help Center Header */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="border-b border-border/70 pb-8"
        >
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
              <HelpCircle className="h-3.5 w-3.5" />
              Help Center & Knowledge Base
            </div>
            <h1 className="mb-0 text-balance text-3xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
              Answers on workflows, AI accuracy, and privacy.
            </h1>
            <p className="mb-0 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Everything you need to know about ATS resume diagnostics, dynamic interview evaluation, roadmap syncing, and account security—documented clearly.
            </p>
          </div>
        </motion.header>

        {/* 2. 3-Column Documentation Layout */}
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)_310px] lg:items-start">
          {/* Left Sticky Topic Filter Rail */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card className="rounded-2xl border border-border/80 bg-card p-3 shadow-sm">
              <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Filter By Topic
              </p>
              <nav aria-label="FAQ topic filters" className="space-y-1">
                {[
                  { id: "all" as const, label: "All Topics", count: faqItems.length },
                  ...topicHubs.map((h) => ({
                    id: h.id,
                    label: h.label,
                    count: faqItems.filter((item) => item.category === h.id).length,
                  })),
                ].map((tab) => {
                  const active = selectedCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedCategory(tab.id)}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors",
                        active
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                          active
                            ? "bg-white/20 text-white"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-3 border-t border-border/60 pt-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-full justify-center rounded-xl text-xs font-semibold text-primary hover:bg-primary/10"
                  onClick={() =>
                    setOpenIds(allOpen ? [] : filteredItems.map((i) => i.id))
                  }
                >
                  {allOpen ? "Collapse All Answers" : "Expand All Answers"}
                </Button>
              </div>
            </Card>

            <Card className="hidden rounded-2xl border border-border/80 bg-card/70 p-4 lg:block">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Explore Guides
              </p>
              <div className="space-y-2 text-xs">
                <Link
                  href="/blog?tab=guides"
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 px-3 py-2 font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
                >
                  <span>Career Playbooks</span>
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  href="/explore"
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 px-3 py-2 font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
                >
                  <span>Platform Tools</span>
                  <Compass className="h-3.5 w-3.5 text-primary" />
                </Link>
              </div>
            </Card>
          </aside>

          {/* Center Accordion Knowledge Stream */}
          <div className="min-w-0 space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <h2 className="mb-0 text-base font-bold tracking-tight text-foreground sm:text-lg">
                  {selectedCategory === "all"
                    ? "All Knowledge Base Articles"
                    : topicHubs.find((h) => h.id === selectedCategory)?.shortTitle}
                </h2>
                <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
                  {filteredItems.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    ref={searchInputRef}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter questions (press /)..."
                    className="h-9 rounded-xl border-border/80 bg-background pl-9 pr-8 text-xs"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
                {(searchQuery || selectedCategory !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("all");
                    }}
                    className="shrink-0 text-xs font-semibold text-primary hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {filteredItems.length === 0 ? (
              <Card className="rounded-2xl border border-border/80 bg-card shadow-sm">
                <CardContent className="space-y-3 p-12 text-center">
                  <Sparkles className="mx-auto h-7 w-7 text-primary" />
                  <p className="mb-0 text-base font-bold text-foreground">
                    No matching questions found
                  </p>
                  <p className="mb-0 text-xs text-muted-foreground">
                    Try another keyword or ask our support team directly via the Contact page.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-xl px-4 text-xs"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("all");
                    }}
                  >
                    Show all questions
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredItems.map((item) => {
                  const isOpen = openIds.includes(item.id);
                  const vote = helpfulVotes[item.id];
                  const isCopied = copiedId === item.id;
                  const actionHref = resolveActionHref(item);

                  return (
                    <div
                      key={item.id}
                      id={`faq-${item.id}`}
                      className={cn(
                        "scroll-mt-24 overflow-hidden rounded-2xl border transition-all duration-200",
                        isOpen
                          ? "border-primary/40 bg-card shadow-md shadow-primary/5"
                          : "border-border/80 bg-card/85 hover:border-border",
                      )}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleItem(item.id)}
                        className="flex w-full items-start justify-between gap-4 p-5 text-left sm:p-6"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-primary">
                              {item.code}
                            </span>
                            <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                              {item.categoryLabel}
                            </span>
                          </div>
                          <h3 className="mb-0 text-base font-bold leading-snug text-foreground sm:text-lg">
                            {item.question}
                          </h3>
                        </div>

                        <span
                          className={cn(
                            "mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-200",
                            isOpen
                              ? "rotate-180 border-primary/35 bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                              : "border-border/75 bg-background text-muted-foreground",
                          )}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-5 border-t border-border/60 px-5 pb-6 pt-4 sm:px-6">
                              <p className="mb-0 text-sm leading-relaxed text-muted-foreground">
                                {item.answer}
                              </p>

                              {/* Structured Key Points Box */}
                              <div className="rounded-xl border border-border/70 bg-muted/30 p-4">
                                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                                  Key Details
                                </p>
                                <ul className="space-y-2">
                                  {item.highlights.map((point) => (
                                    <li
                                      key={point}
                                      className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground/90"
                                    >
                                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                                      <span>{point}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              {/* Interactive Utility Bar: Action CTA + Copy + Feedback */}
                              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="h-8 rounded-xl border-primary/30 bg-primary/5 px-3 text-xs font-semibold text-primary hover:bg-primary/10"
                                  >
                                    <Link href={actionHref}>
                                      {item.actionLabel}
                                      <ArrowRight className="ml-1.5 h-3 w-3" />
                                    </Link>
                                  </Button>

                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground"
                                    onClick={() => void handleCopyQuestionLink(item.id)}
                                  >
                                    {isCopied ? (
                                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                                    ) : (
                                      <Link2 className="mr-1.5 h-3.5 w-3.5" />
                                    )}
                                    {isCopied ? "Copied" : "Copy link"}
                                  </Button>
                                </div>

                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <span className="text-[11px]">Helpful?</span>
                                  <button
                                    type="button"
                                    aria-label="Helpful yes"
                                    onClick={() => handleVote(item.id, "up")}
                                    className={cn(
                                      "flex h-7 w-7 items-center justify-center rounded-lg border transition-colors",
                                      vote === "up"
                                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                        : "border-border/70 bg-background hover:text-foreground",
                                    )}
                                  >
                                    <ThumbsUp className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Helpful no"
                                    onClick={() => handleVote(item.id, "down")}
                                    className={cn(
                                      "flex h-7 w-7 items-center justify-center rounded-lg border transition-colors",
                                      vote === "down"
                                        ? "border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                                        : "border-border/70 bg-background hover:text-foreground",
                                    )}
                                  >
                                    <ThumbsDown className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sticky Support & Architecture Snapshot Rail */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card className="rounded-2xl border border-primary/25 bg-card shadow-sm">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Response &lt; 24h
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="mb-0 text-base font-bold text-foreground">
                    Still have questions?
                  </h3>
                  <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                    Reach our product & engineering team directly for account help, technical inquiries, or bug reports.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    asChild
                    className="h-10 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20"
                  >
                    <Link href="/contact">
                      Contact Support Team
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-10 w-full rounded-xl text-xs font-semibold"
                  >
                    <Link href={isAuthenticated ? dashboardBase : "/register"}>
                      {isAuthenticated ? "Go to Workspace" : "Start Free Account"}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-border/80 bg-card/85 shadow-sm">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Trust & Guarantees
                </div>

                <ul className="space-y-2.5 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>Resumes stored privately—never exposed to public search.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BriefcaseBusiness className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>Zero LinkedIn scraping; transparent skill-based job matching.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>Live Groq AI diagnostics with scoped session isolation.</span>
                  </li>
                </ul>

                <div className="flex flex-col gap-1.5 border-t border-border/60 pt-3 text-xs">
                  <Link href="/privacy" className="font-semibold text-primary hover:underline">
                    Privacy Center →
                  </Link>
                  <Link href="/terms" className="font-semibold text-primary hover:underline">
                    Terms of Service →
                  </Link>
                </div>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default function FaqPage() {
  return (
    <Suspense fallback={null}>
      <FaqContent />
    </Suspense>
  );
}
