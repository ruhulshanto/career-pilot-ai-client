"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ChevronDown,
  FileText,
  MessageSquareText,
  Route,
  Target,
} from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";

type WorkflowStepId = "analyze" | "match" | "roadmap" | "interview";

interface WorkflowSlide {
  id: WorkflowStepId;
  index: string;
  eyebrow: string;
  title: string;
  description: string;
  metric: string;
  metricSublabel: string;
  ctaLabel: string;
  watermark: string;
  icon: typeof FileText;
  surfaceClass: string;
}

const workflowSlides: WorkflowSlide[] = [
  {
    id: "analyze",
    index: "01",
    eyebrow: "ANALYZE",
    title: "AI CV & ATS Score Analyzer",
    description:
      "Instant ATS scoring, section-by-section diagnostics, and skill gap detection from your uploaded CV — all in seconds.",
    metric: "1-Click",
    metricSublabel: "RESUME • ATS AUDIT",
    ctaLabel: "TRY IT FREE",
    watermark: "1-Click",
    icon: FileText,
    surfaceClass:
      "bg-[#c6cdf8] text-slate-900 dark:bg-[#141733] dark:text-slate-100",
  },
  {
    id: "match",
    index: "02",
    eyebrow: "MATCH",
    title: "Verified Job Role Matcher",
    description:
      "Compare your extracted skills against real role requirements to surface high-fit jobs and the exact skills missing next.",
    metric: "91% Fit",
    metricSublabel: "ROLE • SKILL MATCH",
    ctaLabel: "EXPLORE ROLES",
    watermark: "Matched",
    icon: Target,
    surfaceClass:
      "bg-[#d0d5fa] text-slate-900 dark:bg-[#181b3b] dark:text-slate-100",
  },
  {
    id: "roadmap",
    index: "03",
    eyebrow: "ROADMAP",
    title: "Guided Career Goal Roadmap",
    description:
      "Turn long-term career goals into weekly milestones, practical portfolio deliverables, and human mentor review loops.",
    metric: "Weekly",
    metricSublabel: "MILESTONES • MENTOR",
    ctaLabel: "BUILD ROADMAP",
    watermark: "Roadmap",
    icon: Route,
    surfaceClass:
      "bg-[#d9dcfb] text-slate-900 dark:bg-[#1b1e42] dark:text-slate-100",
  },
  {
    id: "interview",
    index: "04",
    eyebrow: "PREPARE",
    title: "Interview Prep & Offer Tracker",
    description:
      "Practice tailored technical and behavioral questions with rubric-based scoring while tracking every application to offer.",
    metric: "88 / 100",
    metricSublabel: "PRACTICE • PIPELINE",
    ctaLabel: "START PREP",
    watermark: "Ready",
    icon: MessageSquareText,
    surfaceClass:
      "bg-[#dfddfa] text-slate-900 dark:bg-[#151836] dark:text-slate-100",
  },
];

export function WorkflowShowcase() {
  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardHref = getRoleDashboardHref(role);

  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 72px", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 25,
    restDelta: 0.001,
  });

  const trackX = useTransform(smoothProgress, [0, 1], ["0%", "-75%"]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const idx = Math.min(
      workflowSlides.length - 1,
      Math.max(0, Math.round(latest * (workflowSlides.length - 1))),
    );
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  });

  const scrollToStep = useCallback((index: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top - 72;
    const scrollable = Math.max(1, el.offsetHeight - (window.innerHeight - 72));
    const targetProgress = index / (workflowSlides.length - 1);
    window.scrollTo({
      top: sectionTop + targetProgress * scrollable,
      behavior: "smooth",
    });
  }, []);

  const getCtaHref = (id: WorkflowStepId) => {
    if (!isAuthenticated) return "/register";
    switch (id) {
      case "analyze":
        return getWorkspaceHref(dashboardHref, "resume");
      case "match":
        return getWorkspaceHref(dashboardHref, "jobs");
      case "roadmap":
        return getWorkspaceHref(dashboardHref, "roadmap");
      case "interview":
        return getWorkspaceHref(dashboardHref, "interview");
    }
  };

  return (
    <section id="workflow" className="relative w-full">
      {/* DESKTOP / TABLET: Full-Viewport Sticky Horizontal 4-Page Showcase */}
      <div ref={sectionRef} className="relative hidden md:block md:h-[400vh]">
        <div className="sticky top-[72px] h-[calc(100vh-4.5rem)] w-full overflow-hidden">
          <motion.div
            style={{ x: trackX }}
            className="flex h-full w-[400%] will-change-transform"
          >
            {workflowSlides.map((slide) => {
              const Icon = slide.icon;
              return (
                <article
                  key={slide.id}
                  className={cn(
                    "relative flex h-full w-1/4 shrink-0 flex-col justify-between overflow-hidden px-8 py-9 transition-colors sm:px-12 sm:py-11 lg:px-16 lg:py-12 xl:px-24",
                    slide.surfaceClass,
                  )}
                >
                  {/* Subtle full-height architectural line on the right half */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-[74.5%] w-px bg-slate-900/10 dark:bg-white/10"
                  />

                  <div className="relative z-10 grid h-full w-full grid-cols-12 items-stretch gap-6">
                    {/* LEFT HALF: Editorial Typography & Anchored Footer Controls */}
                    <div className="col-span-6 flex flex-col justify-between pr-4 lg:col-span-5">
                      {/* Top Header Row inside Left Half */}
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/25 bg-primary/15 text-primary shadow-xs dark:border-primary/40 dark:bg-primary/20">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-900/75 dark:text-slate-200/80">
                            {slide.eyebrow}
                          </span>
                        </div>

                        <span className="font-mono text-xs font-medium tracking-widest text-slate-900/60 tabular-nums dark:text-slate-300/70">
                          {slide.index} — 0{workflowSlides.length}
                        </span>
                      </div>

                      {/* Center Main Title + Concise Description */}
                      <div className="my-auto max-w-xl py-8">
                        <h2 className="mb-0 text-balance text-4xl font-medium leading-[1.08] tracking-tight text-slate-950 sm:text-5xl xl:text-[3.5rem] dark:text-white">
                          {slide.title}
                        </h2>
                        <p className="mb-0 mt-5 max-w-md text-sm leading-relaxed text-slate-900/75 sm:text-base dark:text-slate-300/85">
                          {slide.description}
                        </p>
                      </div>

                      {/* Bottom Row: Signature Metric + Pill CTA */}
                      <div className="flex flex-wrap items-end justify-between gap-6">
                        <div>
                          <p className="mb-0 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                            {slide.metric}
                          </p>
                          <p className="mb-0 mt-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-900/65 dark:text-slate-300/70">
                            {slide.metricSublabel}
                          </p>
                        </div>

                        <Link
                          href={getCtaHref(slide.id)}
                          className="group/cta inline-flex h-11 items-center gap-2.5 rounded-full border border-slate-900/25 bg-transparent px-6 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-950 transition-all duration-200 hover:border-primary hover:bg-primary hover:text-white hover:shadow-lg hover:shadow-primary/25 dark:border-white/25 dark:text-white dark:hover:border-primary dark:hover:bg-primary"
                        >
                          <span>
                            {isAuthenticated ? "OPEN WORKSPACE" : slide.ctaLabel}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/cta:translate-x-0.5" />
                        </Link>
                      </div>
                    </div>

                    {/* RIGHT HALF: Open Minimalist Watermark + Center Icon */}
                    <div className="relative col-span-6 flex items-center justify-center lg:col-span-7">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none select-none whitespace-nowrap text-center font-semibold tracking-tighter text-slate-900/[0.06] [font-size:clamp(4.5rem,11vw,10.5rem)] dark:text-white/[0.06]"
                      >
                        {slide.watermark}
                      </span>

                      <div className="absolute inset-0 flex items-center justify-center">
                        <Icon
                          strokeWidth={1.35}
                          className="h-24 w-24 text-slate-900/65 lg:h-28 lg:w-28 dark:text-white/75"
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </motion.div>

          {/* Pinned Right-Edge Vertical Dot Navigator */}
          <div
            role="tablist"
            aria-label="Workflow slides"
            className="absolute right-6 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-2.5 lg:right-8"
          >
            {workflowSlides.map((slide, idx) => {
              const isActive = activeIndex === idx;
              return (
                <button
                  key={`dot-${slide.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Jump to ${slide.title}`}
                  onClick={() => scrollToStep(idx)}
                  className={cn(
                    "w-1.5 rounded-full transition-all duration-300",
                    isActive
                      ? "h-7 bg-primary shadow-sm shadow-primary/40"
                      : "h-1.5 bg-slate-900/25 hover:bg-primary/70 dark:bg-white/25 dark:hover:bg-primary",
                  )}
                />
              );
            })}
          </div>

          {/* Pinned Bottom-Center Subtle Scroll Indicator */}
          <div className="pointer-events-none absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-slate-900/55 dark:text-slate-300/60">
            {activeIndex < workflowSlides.length - 1 ? (
              <>
                <ChevronDown className="h-3 w-3 animate-bounce" />
                <span>SCROLL TO EXPLORE</span>
              </>
            ) : (
              <>
                <ArrowDown className="h-3 w-3 animate-bounce" />
                <span>SCROLL TO CONTINUE</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE: Full-Height Swipeable Panels Matching the Same Aesthetic */}
      <div className="flex snap-x snap-mandatory overflow-x-auto scrollbar-hide md:hidden">
        {workflowSlides.map((slide) => {
          const Icon = slide.icon;
          return (
            <article
              key={`mobile-${slide.id}`}
              className={cn(
                "relative flex min-h-[78vh] w-screen shrink-0 snap-center flex-col justify-between overflow-hidden px-6 py-10",
                slide.surfaceClass,
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/25 bg-primary/15 text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] opacity-80">
                    {slide.eyebrow}
                  </span>
                </div>
                <span className="font-mono text-xs opacity-65 tabular-nums">
                  {slide.index} — 0{workflowSlides.length}
                </span>
              </div>

              <div className="my-10 flex flex-col items-start gap-6">
                <div className="relative flex w-full items-center justify-center py-4">
                  <span
                    aria-hidden="true"
                    className="select-none text-6xl font-semibold tracking-tighter text-slate-900/[0.07] dark:text-white/[0.07]"
                  >
                    {slide.watermark}
                  </span>
                  <Icon
                    strokeWidth={1.4}
                    className="absolute h-16 w-16 text-slate-900/65 dark:text-white/75"
                  />
                </div>

                <h2 className="mb-0 text-3xl font-medium leading-[1.1] tracking-tight">
                  {slide.title}
                </h2>
                <p className="mb-0 text-sm leading-relaxed opacity-80">
                  {slide.description}
                </p>
              </div>

              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="mb-0 text-2xl font-semibold tracking-tight">
                    {slide.metric}
                  </p>
                  <p className="mb-0 mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] opacity-65">
                    {slide.metricSublabel}
                  </p>
                </div>

                <Link
                  href={getCtaHref(slide.id)}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-900/25 px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors hover:border-primary hover:bg-primary hover:text-white dark:border-white/25"
                >
                  <span>{isAuthenticated ? "WORKSPACE" : slide.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
