"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BriefcaseBusiness,
  FileSearch,
  Route,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";

const coreWorkflow = [
  {
    step: "01",
    icon: FileSearch,
    title: "CV & Skill Analysis",
    description: "Instant ATS score, strengths, and missing skill detection from your CV.",
  },
  {
    step: "02",
    icon: BriefcaseBusiness,
    title: "Job Role Matching",
    description: "Targeted job recommendations aligned with your verified experience.",
  },
  {
    step: "03",
    icon: Route,
    title: "Career Goal Roadmap",
    description: "Clear, step-by-step milestones to reach your long-term target role.",
  },
] as const;

export function Hero() {
  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardHref = getRoleDashboardHref(role);
  const resumeHref = getWorkspaceHref(dashboardHref, "resume");

  return (
    <section className="relative isolate flex min-h-screen w-full items-center overflow-hidden bg-background pb-14 pt-28 text-foreground transition-colors duration-300 sm:pb-16 sm:pt-32">
      {/* Single 4K architectural workspace image shared across Light & Dark modes */}
      <div className="pointer-events-none absolute inset-0 -z-20">
        <Image
          src="/hero-career-bg.jpg"
          alt="Modern executive workspace overlooking city skyline"
          fill
          priority
          quality={95}
          sizes="100vw"
          className="object-cover object-center brightness-[1.32] contrast-[0.90] saturate-[0.95] transition-all duration-300 dark:brightness-100 dark:contrast-100 dark:saturate-100"
        />
      </div>

      {/* Left-to-right gradient: image stays subtly visible behind left headline, opening up clearly toward the right */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,hsl(var(--background)/0.80)_0%,hsl(var(--background)/0.70)_28%,hsl(var(--background)/0.42)_48%,hsl(var(--background)/0.10)_68%,transparent_100%)] dark:bg-[linear-gradient(90deg,hsl(var(--background)/0.88)_0%,hsl(var(--background)/0.76)_30%,hsl(var(--background)/0.48)_50%,hsl(var(--background)/0.12)_68%,transparent_100%)]"
      />

      {/* Low-profile bottom & top blend: keeps 01-03 plain text crisp while preserving full view of the desk & skyline */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(0deg,hsl(var(--background)/0.92)_0%,hsl(var(--background)/0.75)_15%,hsl(var(--background)/0.28)_26%,transparent_36%)] dark:bg-[linear-gradient(0deg,hsl(var(--background)/0.94)_0%,hsl(var(--background)/0.78)_16%,hsl(var(--background)/0.38)_28%,transparent_40%)]"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 bg-gradient-to-b from-background/45 to-transparent dark:from-background/55"
      />

      <div className="relative flex min-h-[calc(100vh-11rem)] w-full flex-col justify-between px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
        <div className="my-auto max-w-2xl py-6">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-background/75 px-4 py-1.5 text-xs font-medium tracking-wide text-foreground shadow-sm backdrop-blur-md"
          >
            CV Analysis · Job Matching · Career Roadmap
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mb-0 mt-6 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
          >
            Analyze your CV. Unlock the right jobs and career roadmap.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mb-0 mt-6 max-w-xl text-base leading-relaxed text-foreground/85 sm:text-lg"
          >
            Upload your resume to uncover skill gaps and ATS readiness, discover
            job roles matched to your profile, and follow a personalized roadmap
            built around your career goals.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center"
          >
            <Button
              asChild
              size="xl"
              className="group rounded-xl bg-primary px-7 font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-primary/90"
            >
              <Link href={isAuthenticated ? dashboardHref : "/register"}>
                {isAuthenticated ? "Open Workspace" : "Get Started Free"}
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>

            <Button
              asChild
              size="xl"
              variant="outline"
              className="rounded-xl border-primary/30 bg-background/75 px-6 font-medium text-foreground shadow-sm backdrop-blur-md transition-all hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
            >
              <Link href={isAuthenticated ? resumeHref : "#workflow"}>
                {isAuthenticated ? "Analyze Your CV" : "See How It Works"}
              </Link>
            </Button>
          </motion.div>
        </div>

        {/* Clean plain-text workflow summary bar */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.32 }}
          className="mt-12 grid w-full grid-cols-1 gap-6 pt-7 sm:grid-cols-3 lg:gap-10"
        >
          {coreWorkflow.map((item) => (
            <div key={item.step} className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <item.icon className="h-4 w-4 shrink-0 text-foreground" />
                <span className="font-mono text-xs font-semibold tracking-wider text-foreground/75">
                  {item.step}
                </span>
              </div>
              <h2 className="mb-0 text-sm font-semibold tracking-tight text-foreground sm:text-base">
                {item.title}
              </h2>
              <p className="mb-0 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                {item.description}
              </p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
