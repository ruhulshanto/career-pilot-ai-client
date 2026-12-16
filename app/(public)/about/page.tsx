"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { AboutWorkflowSteps } from "./components/about-workflow-steps";

export default function AboutPage() {
  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardHref = getRoleDashboardHref(role);

  return (
    <div className="w-full bg-background text-foreground">
      {/* 1. DEDICATED HERO SECTION WITH RELATED BACKGROUND IMAGE (Hero Only) */}
      <section className="relative isolate flex min-h-[78vh] w-full items-center overflow-hidden bg-background pb-16 pt-28 sm:pb-20 sm:pt-32">
        <div className="pointer-events-none absolute inset-0 -z-20">
          <Image
            src="/about-hero-bg.jpg"
            alt="Minimalist architectural studio representing Career Pilot AI"
            fill
            priority
            quality={95}
            sizes="100vw"
            className="object-cover object-center brightness-[1.12] contrast-[0.95] saturate-[0.95] transition-all duration-300 dark:brightness-[0.80] dark:contrast-[1.06]"
          />
        </div>

        {/* Left-to-right readability gradient + clean bottom transition into solid background */}
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,hsl(var(--background)/0.90)_0%,hsl(var(--background)/0.78)_36%,hsl(var(--background)/0.45)_60%,hsl(var(--background)/0.14)_100%)] dark:bg-[linear-gradient(90deg,hsl(var(--background)/0.92)_0%,hsl(var(--background)/0.82)_38%,hsl(var(--background)/0.50)_62%,hsl(var(--background)/0.18)_100%)]" />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(0deg,hsl(var(--background))_0%,hsl(var(--background)/0.65)_14%,transparent_34%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-24 bg-gradient-to-b from-background/50 to-transparent" />

        <div className="relative w-full px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl space-y-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-background/80 px-4 py-1.5 text-xs font-semibold tracking-wide text-primary shadow-sm backdrop-blur-md">
              About Career Pilot AI
            </span>

            <h1 className="mb-0 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Built to turn your CV into a clear, step-by-step career path.
            </h1>

            <p className="mb-0 max-w-xl text-base leading-relaxed text-foreground/85 sm:text-lg">
              Career Pilot AI brings resume ATS analysis, job matching, personalized skill roadmaps, AI mock interviews, and mentor guidance into one connected workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-xl bg-primary px-6 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 sm:text-sm"
              >
                <Link href={isAuthenticated ? dashboardHref : "/register"}>
                  {isAuthenticated ? "Open Your Workspace" : "Get Started Free"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 rounded-xl border-foreground/15 bg-background/80 px-5 text-xs font-semibold backdrop-blur-md hover:bg-background sm:text-sm"
              >
                <Link href="/explore">Explore Tools</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. INTERACTIVE JOURNEY TIMELINE ("How Career Pilot AI works from start to offer") */}
      <section className="w-full space-y-24 px-4 py-16 sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
        <AboutWorkflowSteps isAuthenticated={isAuthenticated} role={role} />

        {/* 3. Refined Closing CTA Card ("Ready to map your career roadmap?") */}
        <div className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-[28px] border border-primary/25 bg-card shadow-xl shadow-primary/5">
          {/* Top hairline & soft indigo ambient glow */}
          <div className="h-1 w-full bg-gradient-to-r from-primary/60 via-primary to-[#dfddfa]" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-10 h-60 w-60 rounded-full bg-[#dfddfa]/40 blur-3xl dark:bg-primary/10" />

          <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:p-10">
            <div className="space-y-4">
              <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
                Start In 60 Seconds
              </span>

              <h2 className="mb-0 text-balance text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
                Ready to map your career roadmap?
              </h2>

              <p className="mb-0 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Upload your current resume to reveal your ATS score, prioritized skill gaps, and a personalized milestone plan toward your next role.
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-foreground/85">
                {[
                  "Private CV storage",
                  "Dynamic AI interviews",
                  "Free Starter access",
                ].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-border/75 bg-background/75 p-5 backdrop-blur-sm sm:p-6">
              <Button
                asChild
                size="lg"
                className="h-12 w-full rounded-xl bg-primary px-6 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 sm:text-sm"
              >
                <Link
                  href={
                    isAuthenticated
                      ? getWorkspaceHref(dashboardHref, "resume")
                      : "/register"
                  }
                >
                  {isAuthenticated ? "Analyze Resume Now" : "Get Started Free"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>

              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  asChild
                  variant="outline"
                  className="h-10 rounded-xl border-border/80 text-xs font-semibold"
                >
                  <Link href="/pricing">View Plans</Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-10 rounded-xl border-border/80 text-xs font-semibold"
                >
                  <Link href="/contact">Contact Us</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
