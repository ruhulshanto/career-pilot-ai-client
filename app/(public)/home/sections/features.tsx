"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Layers3,
  Lock,
  MessageSquareText,
  Route,
  ShieldCheck,
  Target,
  UserCheck,
  X,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { cn } from "@/shared/lib/utils";
import { WorkflowShowcase } from "./workflow-showcase";

type ShowcaseTabId = "cv" | "matching" | "roadmap" | "interview";

const showcaseTabs: Array<{
  id: ShowcaseTabId;
  step: string;
  label: string;
  shortLabel: string;
  icon: typeof FileSearch;
  headline: string;
  summary: string;
  highlights: string[];
}> = [
  {
    id: "cv",
    step: "01",
    label: "CV & ATS Audit",
    shortLabel: "CV Audit",
    icon: FileSearch,
    headline: "See exactly how recruiters and ATS filters read your resume.",
    summary:
      "Upload your CV in PDF, DOCX, or TXT format to get a structured ATS readiness score, section-by-section diagnostics, and concrete bullet rewrites tied to your target role.",
    highlights: [
      "ATS score broken down by structure, clarity, and keyword fit",
      "Line-level suggestions to quantify project impact and outcomes",
      "Instant detection of missing technical and domain skills",
    ],
  },
  {
    id: "matching",
    step: "02",
    label: "Job Role Matching",
    shortLabel: "Job Match",
    icon: BriefcaseBusiness,
    headline: "Focus applications on roles that match your verified experience.",
    summary:
      "Compare your extracted skills against target job profiles to see where you are already competitive today and which 1–2 missing requirements separate you from senior openings.",
    highlights: [
      "Transparent role-fit percentages backed by your CV skills",
      "Side-by-side comparison of matched vs. missing qualifications",
      "Built-in application tracker from saved listing to final offer",
    ],
  },
  {
    id: "roadmap",
    step: "03",
    label: "Career Goal Roadmap",
    shortLabel: "Roadmap",
    icon: Route,
    headline: "Turn long-term career goals into a structured weekly plan.",
    summary:
      "Instead of guessing what to learn next, Career Pilot AI converts your skill gaps and target role into phased milestones, portfolio deliverables, and measurable progress checkpoints.",
    highlights: [
      "Ordered milestones prioritized by hiring impact",
      "Practical project ideas that prove newly acquired skills",
      "Live progress tracking linked directly to your dashboard",
    ],
  },
  {
    id: "interview",
    step: "04",
    label: "Interview & Mentor Prep",
    shortLabel: "Interviews",
    icon: MessageSquareText,
    headline: "Walk into technical and behavioral rounds prepared to perform.",
    summary:
      "Practice structured interview questions tailored to your target position, review rubric-based feedback on your responses, and request human mentor reviews on your resume or roadmap.",
    highlights: [
      "Role-specific technical, system design, and behavioral drills",
      "Scored evaluation across depth, clarity, and structure",
      "Optional mentor feedback threads and 1-on-1 review sessions",
    ],
  },
];

const platformCapabilities = [
  {
    icon: FileSearch,
    category: "Diagnostics",
    title: "Deep CV & ATS Analysis",
    description:
      "Audit formatting, keyword alignment, and measurable impact across every section of your resume before you apply.",
  },
  {
    icon: Target,
    category: "Prioritization",
    title: "Skill Gap Detection",
    description:
      "Separate high-priority role requirements from low-impact noise so your preparation focuses on skills employers test.",
  },
  {
    icon: Route,
    category: "Planning",
    title: "Personalized Career Roadmaps",
    description:
      "Follow a phased roadmap of milestones, learning goals, and portfolio projects calibrated to your target job title.",
  },
  {
    icon: BriefcaseBusiness,
    category: "Job Search",
    title: "Role Matching & Tracker",
    description:
      "Discover aligned job titles, benchmark job descriptions against your CV, and manage every active application cleanly.",
  },
  {
    icon: MessageSquareText,
    category: "Readiness",
    title: "Structured Interview Practice",
    description:
      "Rehearse realistic technical and behavioral interviews with actionable scoring on accuracy, structure, and delivery.",
  },
  {
    icon: UserCheck,
    category: "Guidance",
    title: "Mentor Review & Analytics",
    description:
      "Combine AI analysis with human mentor reviews and track your overall readiness score in one unified workspace.",
  },
] as const;

const coreStandards = [
  {
    icon: ClipboardCheck,
    title: "Grounded in Your Actual Experience",
    description:
      "Every ATS check, skill gap, and roadmap step is derived directly from your uploaded CV and target role—never generic checklists.",
  },
  {
    icon: Layers3,
    title: "One Connected Career Workspace",
    description:
      "Your resume analysis feeds your skill priorities, roadmap milestones, interview drills, and readiness analytics without duplicate work.",
  },
  {
    icon: Lock,
    title: "Private Uploads & Full Data Control",
    description:
      "Your resumes and career notes stay strictly private to your account with encrypted storage and full control to update or delete anytime.",
  },
] as const;

function ShowcasePreview({ activeTab }: { activeTab: ShowcaseTabId }) {
  if (activeTab === "cv") {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-6 py-5">
          <div>
            <p className="mb-0 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Resume Evaluation · Senior_Frontend_CV.pdf
            </p>
            <h4 className="mb-0 mt-1 text-base font-semibold text-foreground">
              ATS Readiness & Impact Report
            </h4>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
              84
            </span>
            <span className="text-xs font-medium text-muted-foreground">/ 100</span>
          </div>
        </div>

        <div className="space-y-4 border-b border-border/70 px-6 py-5">
          {[
            { label: "Keyword & Role Alignment", value: 88 },
            { label: "Quantified Impact Bullets", value: 76 },
            { label: "Structure & ATS Readability", value: 92 },
          ].map((metric) => (
            <div key={metric.label} className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">{metric.label}</span>
                <span className="font-semibold text-foreground/80 tabular-nums">
                  {metric.value}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${metric.value}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="divide-y divide-border/60">
          <div className="flex items-start gap-3 px-6 py-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="min-w-0">
              <p className="mb-0 text-xs font-semibold text-foreground">
                Strong technical ownership
              </p>
              <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
                React, TypeScript, Next.js, and API integration experience are clearly evidenced.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 px-6 py-4">
            <Target className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0">
              <p className="mb-0 text-xs font-semibold text-foreground">
                Recommended improvement
              </p>
              <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
                Add measurable performance metrics and automated testing coverage to recent projects.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "matching") {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-6 py-5">
          <div>
            <p className="mb-0 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Profile Alignment · Verified CV Skills
            </p>
            <h4 className="mb-0 mt-1 text-base font-semibold text-foreground">
              Top Matched Job Roles
            </h4>
          </div>
          <span className="text-xs font-semibold text-foreground/80">3 High-Fit Roles</span>
        </div>

        <div className="divide-y divide-border/60">
          {[
            {
              role: "Senior Frontend Engineer",
              fit: "91% match",
              matched: "TypeScript · React · Next.js · REST",
              gap: "Missing: Web Performance Auditing",
            },
            {
              role: "Full-Stack TypeScript Engineer",
              fit: "86% match",
              matched: "Node.js · PostgreSQL · Prisma · React",
              gap: "Missing: Distributed Queues & Caching",
            },
            {
              role: "Product Engineer",
              fit: "82% match",
              matched: "UI Architecture · Design Systems · APIs",
              gap: "Missing: A/B Experimentation Metrics",
            },
          ].map((item) => (
            <div key={item.role} className="space-y-1.5 px-6 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="mb-0 text-sm font-semibold text-foreground">{item.role}</p>
                <span className="shrink-0 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {item.fit}
                </span>
              </div>
              <p className="mb-0 text-xs text-muted-foreground">{item.matched}</p>
              <p className="mb-0 text-[11px] font-medium text-foreground/75">{item.gap}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === "roadmap") {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-6 py-5">
          <div>
            <p className="mb-0 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Target Track · Senior Full-Stack Engineer
            </p>
            <h4 className="mb-0 mt-1 text-base font-semibold text-foreground">
              12-Week Career Goal Roadmap
            </h4>
          </div>
          <span className="text-sm font-bold text-foreground tabular-nums">58% Complete</span>
        </div>

        <div className="divide-y divide-border/60">
          {[
            {
              phase: "Weeks 1–3",
              title: "Resume Refinement & ATS Optimization",
              status: "Completed",
              done: true,
            },
            {
              phase: "Weeks 4–6",
              title: "System Design, Caching & Database Indexing",
              status: "In Progress",
              active: true,
            },
            {
              phase: "Weeks 7–9",
              title: "Production Portfolio Case Study & Code Review",
              status: "Up Next",
            },
            {
              phase: "Weeks 10–12",
              title: "Targeted Applications & Mock Interview Loops",
              status: "Planned",
            },
          ].map((milestone) => (
            <div
              key={milestone.title}
              className="flex items-center justify-between gap-3 px-6 py-4"
            >
              <div className="min-w-0">
                <p className="mb-0 font-mono text-[11px] font-medium text-muted-foreground">
                  {milestone.phase}
                </p>
                <p className="mb-0 mt-0.5 truncate text-sm font-medium text-foreground">
                  {milestone.title}
                </p>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  milestone.done
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : milestone.active
                      ? "border-primary/30 bg-primary/15 text-primary"
                      : "border-border bg-muted/40 text-muted-foreground",
                )}
              >
                {milestone.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-6 py-5">
        <div>
          <p className="mb-0 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Mock Interview & Human Review
          </p>
          <h4 className="mb-0 mt-1 text-base font-semibold text-foreground">
            Interview Performance Summary
          </h4>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            88
          </span>
          <span className="text-xs font-medium text-muted-foreground">/ 100</span>
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-border/70 border-b border-border/70">
        {[
          { label: "Technical Depth", value: "90%" },
          { label: "Answer Clarity", value: "86%" },
          { label: "Trade-off Analysis", value: "87%" },
        ].map((item) => (
          <div key={item.label} className="px-4 py-5 text-center">
            <p className="mb-0 text-xl font-bold text-foreground tabular-nums">{item.value}</p>
            <p className="mb-0 mt-1 text-[11px] text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2 px-6 py-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">Mentor Review Note</span>
          <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            Approved
          </span>
        </div>
        <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
          Strong system decomposition and clear STAR examples. Keep tightening time-complexity
          explanations during the first two minutes of architecture questions.
        </p>
      </div>
    </div>
  );
}

export function Features() {
  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardHref = getRoleDashboardHref(role);
  const resumeHref = getWorkspaceHref(dashboardHref, "resume");

  const [activeTab, setActiveTab] = useState<ShowcaseTabId>("cv");
  const currentTab = showcaseTabs.find((tab) => tab.id === activeTab) ?? showcaseTabs[0];

  return (
    <>
      {/* 1. INTERACTIVE PRODUCT WORKSPACE & CORE CAPABILITIES */}
      <section
        id="features"
        className="bg-background px-4 py-20 text-foreground sm:px-6 sm:py-24 lg:px-10 xl:px-14 2xl:px-16"
      >
        <div className="w-full space-y-16">
          {/* Editorial Section Header */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="mb-0 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Platform Workspace
              </p>
              <h2 className="mb-0 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
                Turn your existing CV into a clear, measurable career plan.
              </h2>
            </div>
            <p className="mb-0 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every module reads from the same verified profile—connecting ATS feedback, matched
              roles, roadmap milestones, and interview prep in one place.
            </p>
          </div>

          {/* Clean Borderless Stage Switcher + Unboxed Split Showcase */}
          <div className="space-y-10">
            {/* Underline Tab Navigation */}
            <div
              role="tablist"
              aria-label="Career Pilot AI platform stages"
              className="grid grid-cols-2 border-b border-border/70 lg:grid-cols-4"
            >
              {showcaseTabs.map((tab) => {
                const Icon = tab.icon;
                const isSelected = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "group relative flex items-center gap-3 border-b-2 px-3 py-4 text-left transition-colors sm:px-5",
                      isSelected
                        ? "border-b-primary text-foreground"
                        : "border-b-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className="font-mono text-xs font-semibold opacity-60">{tab.step}</span>
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate text-sm font-semibold">
                      <span className="hidden sm:inline">{tab.label}</span>
                      <span className="sm:hidden">{tab.shortLabel}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Clean 2-Column Editorial + Single Preview Surface */}
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-14">
              {/* Left Column: Clean Text Directly on Canvas (No Card Chrome) */}
              <div className="flex flex-col justify-between space-y-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentTab.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-5"
                  >
                    <p className="mb-0 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Stage {currentTab.step} · {currentTab.label}
                    </p>

                    <h3 className="mb-0 text-2xl font-semibold tracking-tight text-foreground sm:text-[1.75rem] sm:leading-[1.22]">
                      {currentTab.headline}
                    </h3>

                    <p className="mb-0 text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {currentTab.summary}
                    </p>

                    <ul className="space-y-3 pt-1">
                      {currentTab.highlights.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-3 text-sm text-foreground/90"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-4">
                  <Button
                    asChild
                    size="lg"
                    className="rounded-xl bg-primary px-6 font-semibold text-primary-foreground shadow-sm shadow-primary/25 hover:bg-primary/90"
                  >
                    <Link href={isAuthenticated ? resumeHref : "/register"}>
                      {isAuthenticated ? "Open in Workspace" : "Try With Your CV"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Link
                    href="/explore"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Explore all modules
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right Column: Single Flat Workspace Frame (No Nested Cards Inside) */}
              <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
                <div className="flex items-center justify-between border-b border-border/70 bg-muted/30 px-5 py-3">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
                  </div>
                  <span className="font-mono text-[11px] font-medium text-muted-foreground">
                    career-pilot.workspace
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ShowcasePreview activeTab={activeTab} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Open Architectural 3x2 Capability Strip (Zero Heavy Box Clutter) */}
          <div className="grid gap-x-10 gap-y-10 border-t border-border/70 pt-14 sm:grid-cols-2 lg:grid-cols-3">
            {platformCapabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-foreground" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="mb-0 text-base font-semibold tracking-tight text-foreground">
                    {item.title}
                  </h3>
                  <p className="mb-0 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS — STICKY HORIZONTAL 4-PAGE SHOWCASE */}
      <WorkflowShowcase />

      {/* 3. WHY CAREER PILOT AI — STANDARDS & TRUST */}
      <section
        id="philosophy"
        className="bg-background px-4 py-20 text-foreground sm:px-6 sm:py-24 lg:px-10 xl:px-14 2xl:px-16"
      >
        <div className="w-full space-y-12">
          {/* Editorial Header */}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="mb-0 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Why Career Pilot AI
              </p>
              <h2 className="mb-0 text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Built for clarity, accuracy, and real hiring outcomes.
              </h2>
            </div>
            <p className="mb-0 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Keep your resume evidence, role expectations, and weekly progress aligned inside one
              system built for serious career growth.
            </p>
          </div>

          {/* Unified Architectural Split Surface */}
          <div className="grid overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm lg:grid-cols-12 lg:divide-x lg:divide-border/70">
            {/* Left Comparison & Snapshot Panel */}
            <div className="flex flex-col justify-between bg-muted/25 p-7 sm:p-9 lg:col-span-5">
              <div className="space-y-6">
                <div>
                  <p className="mb-0 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    The Difference
                  </p>
                  <h3 className="mb-0 mt-2 text-xl font-semibold tracking-tight text-foreground">
                    Replace guesswork with measurable preparation.
                  </h3>
                </div>

                <div className="divide-y divide-border/60 border-y border-border/60">
                  {[
                    {
                      before: "Generic resume tips with no role context",
                      after: "ATS score & bullet fixes tied to your target role",
                    },
                    {
                      before: "Applying blindly without knowing skill gaps",
                      after: "Verified role-fit ranking & prioritized skill targets",
                    },
                    {
                      before: "Scattered tutorials, docs, and tracking sheets",
                      after: "Unified roadmap, interview drills & application tracker",
                    },
                  ].map((row) => (
                    <div key={row.after} className="space-y-2 py-4">
                      <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
                        <X className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" />
                        <span className="line-through decoration-muted-foreground/50">
                          {row.before}
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5 text-sm font-medium text-foreground">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{row.after}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 pt-2">
                <div>
                  <p className="mb-0 text-xl font-bold tracking-tight text-foreground tabular-nums">
                    4 Stages
                  </p>
                  <p className="mb-0 mt-1 text-xs text-muted-foreground">CV to offer prep</p>
                </div>
                <div>
                  <p className="mb-0 text-xl font-bold tracking-tight text-foreground">
                    3 Formats
                  </p>
                  <p className="mb-0 mt-1 text-xs text-muted-foreground">PDF, DOCX, TXT</p>
                </div>
                <div>
                  <p className="mb-0 text-xl font-bold tracking-tight text-foreground">
                    Private
                  </p>
                  <p className="mb-0 mt-1 text-xs text-muted-foreground">Encrypted uploads</p>
                </div>
              </div>
            </div>

            {/* Right Core Standards Ledger */}
            <div className="divide-y divide-border/70 lg:col-span-7">
              {coreStandards.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="group flex flex-col gap-4 p-7 transition-colors hover:bg-muted/20 sm:flex-row sm:items-start sm:gap-6 sm:p-9"
                  >
                    <div className="flex items-center gap-3 sm:pt-0.5">
                      <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                        0{idx + 1}
                      </span>
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-sm transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h3 className="mb-0 text-lg font-semibold tracking-tight text-foreground">
                        {item.title}
                      </h3>
                      <p className="mb-0 text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. EXECUTIVE CLOSING CTA */}
      <section
        id="cta"
        className="bg-background px-4 pb-20 pt-2 text-foreground sm:px-6 sm:pb-24 lg:px-10 xl:px-14 2xl:px-16"
      >
        <div className="relative w-full overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
          {/* Subtle Architectural Corner Wash */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,hsl(var(--foreground)/0.045),transparent_58%)]" />

          <div className="relative grid divide-y divide-border/70 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* Left Primary Action Column */}
            <div className="flex flex-col justify-between p-8 sm:p-12 lg:col-span-7 lg:p-14">
              <div className="max-w-xl space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-muted/50 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Ready in Minutes
                </span>

                <h2 className="mb-0 text-balance text-3xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-4xl lg:text-[2.5rem]">
                  Upload your CV and map your next career move today.
                </h2>

                <p className="mb-0 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Receive your ATS readiness score, prioritized skill gaps, matched job roles, and
                  a step-by-step career roadmap tailored to your experience.
                </p>
              </div>

              <div className="mt-8 space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    asChild
                    size="xl"
                    className="rounded-xl bg-primary px-7 font-semibold text-primary-foreground shadow-md shadow-primary/25 transition-colors hover:bg-primary/90"
                  >
                    <Link href={isAuthenticated ? resumeHref : "/register"}>
                      {isAuthenticated ? "Analyze Your CV" : "Get Started Free"}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="xl"
                    variant="outline"
                    className="rounded-xl border-primary/25 bg-primary/10 px-6 font-medium text-primary hover:border-primary/40 hover:bg-primary/15"
                  >
                    <Link href={isAuthenticated ? dashboardHref : "/pricing"}>
                      {isAuthenticated ? "Open Workspace" : "View Pricing"}
                    </Link>
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/60 pt-5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-foreground/75" />
                    Private & encrypted resume uploads
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BarChart3 className="h-3.5 w-3.5 text-foreground/75" />
                    Instant ATS & skill gap breakdown
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-foreground/75" />
                    Free to start — no credit card required
                  </span>
                </div>
              </div>
            </div>

            {/* Right First-5-Minutes Outcome Breakdown */}
            <div className="flex flex-col justify-between bg-muted/20 p-8 sm:p-10 lg:col-span-5 lg:p-12">
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-border/70 pb-4">
                  <div>
                    <p className="mb-0 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      First Session Output
                    </p>
                    <h3 className="mb-0 mt-1 text-base font-semibold text-foreground">
                      What you unlock right away
                    </h3>
                  </div>
                  <span className="rounded-md border border-border/70 bg-background px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground">
                    ~2 mins
                  </span>
                </div>

                <div className="divide-y divide-border/60">
                  {[
                    {
                      step: "01",
                      title: "ATS Readiness & Section Score",
                      detail: "See keyword alignment, clarity, and bullet improvements.",
                      tag: "0–100 Score",
                    },
                    {
                      step: "02",
                      title: "Matched Roles & Missing Skills",
                      detail: "Identify best-fit job titles and high-priority skill gaps.",
                      tag: "Role Fit",
                    },
                    {
                      step: "03",
                      title: "Personalized Career Roadmap",
                      detail: "Weekly milestones and practice questions built around your goal.",
                      tag: "Step-by-Step",
                    },
                  ].map((outcome) => (
                    <div key={outcome.step} className="flex items-start justify-between gap-4 py-4 first:pt-1 last:pb-1">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                          {outcome.step}
                        </span>
                        <div className="space-y-1">
                          <p className="mb-0 text-sm font-semibold text-foreground">
                            {outcome.title}
                          </p>
                          <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                            {outcome.detail}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-foreground/80">
                        {outcome.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border/70 pt-4 text-xs text-muted-foreground">
                <span>Supports PDF, DOCX & TXT</span>
                <span className="font-medium text-foreground">Instant Workspace Access</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
