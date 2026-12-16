"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  motion,
  useInView,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  Award,
  BriefcaseBusiness,
  Check,
  FileSearch,
  MessageSquareText,
  Route,
  Trophy,
} from "lucide-react";

import { cn } from "@/shared/lib/utils";
import {
  getRoleDashboardHref,
  getWorkspaceHref,
  type WorkspaceRole,
} from "@/shared/lib/role-routing";

type JourneyStep = {
  id: string;
  number: string;
  tag: string;
  title: string;
  description: string;
  workspacePath: string;
  linkLabel: string;
  icon: typeof FileSearch;
  visual: "cv" | "jobs" | "roadmap" | "interview" | "portfolio";
};

const journeySteps: JourneyStep[] = [
  {
    id: "cv",
    number: "01",
    tag: "Analyze",
    title: "Upload your CV",
    description:
      "Get an instant ATS score and see exactly which skills are missing.",
    workspacePath: "resume",
    linkLabel: "Open Resume Studio",
    icon: FileSearch,
    visual: "cv",
  },
  {
    id: "jobs",
    number: "02",
    tag: "Match",
    title: "Find roles that fit",
    description:
      "See honest fit scores for each role, based on your verified skills.",
    workspacePath: "jobs",
    linkLabel: "Explore Job Matches",
    icon: BriefcaseBusiness,
    visual: "jobs",
  },
  {
    id: "roadmap",
    number: "03",
    tag: "Plan",
    title: "Follow your roadmap",
    description:
      "Turn every gap into weekly milestones and portfolio projects.",
    workspacePath: "roadmap",
    linkLabel: "View Career Roadmap",
    icon: Route,
    visual: "roadmap",
  },
  {
    id: "interview",
    number: "04",
    tag: "Practice",
    title: "Rehearse with AI",
    description:
      "Answer fresh, role-specific questions and get scored feedback.",
    workspacePath: "interview",
    linkLabel: "Launch Interview Studio",
    icon: MessageSquareText,
    visual: "interview",
  },
  {
    id: "portfolio",
    number: "05",
    tag: "Showcase",
    title: "Share your proof",
    description:
      "Publish a clean portfolio and get mentor feedback before you apply.",
    workspacePath: "settings/profile",
    linkLabel: "Set Up Portfolio",
    icon: Award,
    visual: "portfolio",
  },
];

/* ───────────────────────── Mini visual mockups ───────────────────────── */

function CvVisual() {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const score = 86;

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-24 w-24 shrink-0">
        <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            strokeWidth="7"
            className="stroke-primary/15"
          />
          <motion.circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            strokeWidth="7"
            strokeLinecap="round"
            className="stroke-primary"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            whileInView={{
              strokeDashoffset: circumference * (1 - score / 100),
            }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold leading-none text-foreground tabular-nums">
            {score}
          </span>
          <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            ATS
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          {["React", "TypeScript", "SQL"].map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
            >
              <Check className="h-3 w-3 text-primary" />
              {skill}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["System Design", "Redis"].map((skill) => (
            <span
              key={skill}
              className="rounded-md border border-dashed border-primary/40 bg-primary/[0.06] px-2 py-0.5 text-[11px] font-medium text-primary"
            >
              + {skill}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function JobsVisual() {
  const jobs = [
    { title: "Frontend Engineer", fit: 92 },
    { title: "Full-Stack Developer", fit: 84 },
    { title: "Platform Analyst", fit: 71 },
  ];

  return (
    <div className="space-y-3">
      {jobs.map((job, index) => (
        <div key={job.title} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">{job.title}</span>
            <span className="font-bold text-primary tabular-nums">
              {job.fit}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={{ width: 0 }}
              whileInView={{ width: `${job.fit}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: index * 0.12, ease: "easeOut" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function RoadmapVisual() {
  const milestones = [
    { label: "Refresh portfolio proof", done: true },
    { label: "Practice system design", done: true },
    { label: "Ship a case study", done: false },
    { label: "Apply to target roles", done: false },
  ];

  return (
    <div className="space-y-2.5">
      {milestones.map((item, index) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, x: -8 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.35, delay: index * 0.1 }}
          className="flex items-center gap-3"
        >
          <span
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
              item.done
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-transparent",
            )}
          >
            <Check className="h-3 w-3" />
          </span>
          <span
            className={cn(
              "text-xs font-medium",
              item.done ? "text-muted-foreground line-through" : "text-foreground",
            )}
          >
            {item.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

function InterviewVisual() {
  return (
    <div className="space-y-2.5">
      <div className="max-w-[88%] rounded-2xl rounded-tl-md border border-border/70 bg-background px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
        How would you investigate a sudden drop in daily active users?
      </div>
      <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-md bg-primary px-3.5 py-2.5 text-xs leading-relaxed text-primary-foreground">
        I would segment by release, platform, and cohort first…
      </div>
      <div className="flex items-center justify-end gap-2">
        <span className="text-[11px] font-medium text-muted-foreground">
          AI feedback
        </span>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary tabular-nums">
          Score 82
        </span>
      </div>
    </div>
  );
}

function PortfolioVisual() {
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/60 text-lg font-bold text-primary-foreground shadow-md shadow-primary/25">
        CP
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="mb-0 text-sm font-bold text-foreground">Your Name</p>
          <p className="mb-0 truncate font-mono text-[11px] text-primary">
            careerpilot.ai/u/your-name
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["Projects", "Skills", "Certificates"].map((chip) => (
            <span
              key={chip}
              className="rounded-md border border-border/70 bg-background px-2 py-0.5 text-[11px] font-medium text-foreground"
            >
              {chip}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const visualMap = {
  cv: CvVisual,
  jobs: JobsVisual,
  roadmap: RoadmapVisual,
  interview: InterviewVisual,
  portfolio: PortfolioVisual,
} as const;

/* ───────────────────────── Timeline row ───────────────────────── */

function JourneyRow({
  step,
  index,
  href,
  isAuthenticated,
}: {
  step: JourneyStep;
  index: number;
  href: string;
  isAuthenticated: boolean;
}) {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const isActive = useInView(rowRef, { margin: "-42% 0px -42% 0px" });
  const isRight = index % 2 === 1;
  const Icon = step.icon;
  const Visual = visualMap[step.visual];

  return (
    <div
      ref={rowRef}
      className="relative grid gap-6 pl-16 lg:grid-cols-2 lg:gap-24 lg:pl-0"
    >
      {/* Spine node */}
      <div className="absolute left-5 top-8 z-10 -translate-x-1/2 lg:left-1/2">
        <motion.span
          animate={{ scale: isActive ? 1.12 : 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className={cn(
            "relative flex h-12 w-12 items-center justify-center rounded-2xl border-2 bg-background transition-colors duration-300",
            isActive
              ? "border-primary bg-primary text-primary-foreground shadow-[0_0_0_6px_hsl(var(--primary)/0.14),0_10px_30px_-6px_hsl(var(--primary)/0.55)]"
              : "border-border text-muted-foreground",
          )}
        >
          <Icon className="h-5 w-5" />
        </motion.span>
      </div>

      {/* Giant faded step number (desktop only) */}
      <div
        className={cn(
          "hidden items-center lg:flex",
          isRight ? "lg:col-start-1 lg:row-start-1 lg:justify-end" : "lg:col-start-2 lg:row-start-1 lg:justify-start",
        )}
      >
        <span
          className={cn(
            "select-none text-[9rem] font-black leading-none tracking-tighter transition-colors duration-500 xl:text-[11rem]",
            isActive ? "text-primary/25" : "text-foreground/[0.06]",
          )}
        >
          {step.number}
        </span>
      </div>

      {/* Content card */}
      <motion.div
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={cn(
          "lg:row-start-1",
          isRight ? "lg:col-start-2" : "lg:col-start-1",
        )}
      >
        <div
          className={cn(
            "group relative overflow-hidden rounded-3xl border bg-card p-6 transition-all duration-300 sm:p-8",
            isActive
              ? "border-primary/40 shadow-xl shadow-primary/10"
              : "border-border/80 shadow-sm hover:border-primary/30",
          )}
        >
          {/* Soft corner glow */}
          <div
            className={cn(
              "pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/15 blur-3xl transition-opacity duration-500",
              isActive ? "opacity-100" : "opacity-0",
            )}
          />

          <div className="relative space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-primary">
                  {step.number}
                </span>
                <span className="h-px w-6 bg-primary/40" />
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  {step.tag}
                </span>
              </div>

              <h3 className="mb-0 text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
                {step.title}
              </h3>
              <p className="mb-0 max-w-md text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </div>

            {/* Visual mockup panel */}
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 sm:p-5">
              <Visual />
            </div>

            <Link
              href={href}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-all hover:gap-2.5"
            >
              {isAuthenticated ? step.linkLabel : "Try this step free"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ───────────────────────── Section ───────────────────────── */

export function AboutWorkflowSteps({
  isAuthenticated,
  role,
}: {
  isAuthenticated: boolean;
  role: WorkspaceRole;
}) {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const dashboardBase = getRoleDashboardHref(role);

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ["start 75%", "end 55%"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.4,
  });

  const resolveHref = (path: string) =>
    isAuthenticated ? getWorkspaceHref(dashboardBase, path) : "/register";

  return (
    <div className="relative space-y-16">
      {/* Soft section backdrop */}
      <div className="pointer-events-none absolute inset-x-0 -top-10 -z-10 h-[420px] bg-[radial-gradient(ellipse_60%_55%_at_50%_0%,hsl(var(--primary)/0.10),transparent_70%)]" />

      {/* Header */}
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
          The Journey
        </span>
        <h2 className="mb-0 mt-5 text-balance text-3xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          How Career Pilot AI works from start to offer.
        </h2>
        <p className="mb-0 mt-4 text-sm text-muted-foreground sm:text-base">
          Five connected steps. One workspace.
        </p>
      </div>

      {/* Timeline */}
      <div ref={timelineRef} className="relative">
        {/* Spine track */}
        <div className="absolute bottom-0 left-5 top-0 w-px -translate-x-1/2 bg-border/80 lg:left-1/2" />
        {/* Spine progress (fills while scrolling) */}
        <motion.div
          style={{ scaleY: progress }}
          className="absolute bottom-0 left-5 top-0 w-[3px] origin-top -translate-x-1/2 rounded-full bg-gradient-to-b from-primary via-primary to-[#dfddfa] shadow-[0_0_16px_hsl(var(--primary)/0.6)] lg:left-1/2"
        />

        <div className="space-y-20 lg:space-y-28">
          {journeySteps.map((step, index) => (
            <JourneyRow
              key={step.id}
              step={step}
              index={index}
              href={resolveHref(step.workspacePath)}
              isAuthenticated={isAuthenticated}
            />
          ))}

          {/* Final destination: the offer */}
          <div className="relative pl-16 lg:pl-0">
            <div className="absolute left-5 top-0 z-10 -translate-x-1/2 lg:left-1/2">
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_0_0_8px_hsl(var(--primary)/0.14),0_14px_36px_-6px_hsl(var(--primary)/0.6)]">
                <Trophy className="h-6 w-6" />
              </span>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5 }}
              className="mx-auto max-w-xl pt-20 text-center lg:pt-24"
            >
              <p className="mb-0 text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
                Destination
              </p>
              <h3 className="mb-0 mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Your offer.
              </h3>
              <p className="mb-0 mt-3 text-sm text-muted-foreground sm:text-base">
                Start with one CV upload—free, in under a minute.
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

