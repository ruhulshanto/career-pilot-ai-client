"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  BriefcaseBusiness,
  FileSearch,
  MessageSquareText,
  Monitor,
  Moon,
  Route,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
} from "lucide-react";
import { useTheme } from "next-themes";

import { BrandLogo } from "@/shared/components/layout/brand-logo";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { cn } from "@/shared/lib/utils";

const themeModes = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "system", label: "System theme", icon: Monitor },
  { value: "dark", label: "Dark theme", icon: Moon },
] as const;

const marqueeItems = [
  { label: "ATS score analysis", icon: FileSearch },
  { label: "Skill gap detection", icon: Target },
  { label: "Job role matching", icon: BriefcaseBusiness },
  { label: "Career goal roadmaps", icon: Route },
  { label: "Mock interview practice", icon: MessageSquareText },
  { label: "Mentor reviews", icon: Sparkles },
  { label: "Private & encrypted uploads", icon: ShieldCheck },
  { label: "Readiness analytics", icon: BarChart3 },
] as const;

const socialLinks = [
  {
    label: "X (Twitter)",
    href: "https://x.com",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    ),
  },
  {
    label: "GitHub",
    href: "https://github.com",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
        <path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z" />
      </svg>
    ),
  },
] as const;

function FooterThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = mounted ? (theme ?? "system") : null;

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className="inline-flex items-center gap-0.5 rounded-full border border-border/80 bg-background/70 p-0.5 backdrop-blur"
    >
      {themeModes.map((mode) => {
        const Icon = mode.icon;
        const isActive = activeTheme === mode.value;
        return (
          <button
            key={mode.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={mode.label}
            disabled={!mounted}
            onClick={() => setTheme(mode.value)}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-full transition-colors",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </button>
        );
      })}
    </div>
  );
}

function MarqueeRow() {
  // Content is duplicated so the -50% translate loops seamlessly.
  const row = [...marqueeItems, ...marqueeItems];
  return (
    <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <motion.div
        className="flex w-max items-center gap-3 py-5"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 42, ease: "linear", repeat: Infinity }}
      >
        {row.map((item, index) => {
          const Icon = item.icon;
          return (
            <span
              key={`${item.label}-${index}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border/70 bg-background/60 px-4 py-2 text-sm font-medium text-muted-foreground backdrop-blur"
            >
              <Icon className="h-3.5 w-3.5 text-primary" />
              {item.label}
            </span>
          );
        })}
      </motion.div>
    </div>
  );
}

export function Footer() {
  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardHref = getRoleDashboardHref(role);
  const resumeHref = getWorkspaceHref(dashboardHref, "resume");

  const panelRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);

  const handlePanelMove = useCallback((event: MouseEvent<HTMLDivElement>) => {
    const el = panelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--px", `${event.clientX - rect.left}px`);
    el.style.setProperty("--py", `${event.clientY - rect.top}px`);
  }, []);

  const handleWordmarkMove = useCallback((event: MouseEvent<HTMLDivElement>) => {
    const el = wordmarkRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    el.style.setProperty("--my", `${event.clientY - rect.top}px`);
  }, []);

  const footerGroups = [
    {
      title: "Product",
      links: [
        { label: "Overview", href: "/explore" },
        { label: "Features", href: "/#features" },
        { label: "How it works", href: "/#workflow" },
        { label: "Pricing", href: "/pricing" },
      ],
    },
    {
      title: "Career tools",
      links: [
        {
          label: "CV & ATS analysis",
          href: isAuthenticated ? resumeHref : "/#features",
        },
        {
          label: "Job role matching",
          href: isAuthenticated ? getWorkspaceHref(dashboardHref, "jobs") : "/#features",
        },
        {
          label: "Career roadmaps",
          href: isAuthenticated ? getWorkspaceHref(dashboardHref, "roadmap") : "/#workflow",
        },
        {
          label: "Interview practice",
          href: isAuthenticated ? getWorkspaceHref(dashboardHref, "interview") : "/#features",
        },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "Blog", href: "/blog" },
        { label: "Help center & FAQ", href: "/faq" },
        { label: "Why Career Pilot", href: "/#philosophy" },
        { label: "Contact", href: "/contact" },
      ],
    },
    {
      title: "Company",
      links: [
        { label: "About", href: "/about" },
        { label: "Privacy", href: "/privacy" },
        { label: "Terms", href: "/terms" },
        {
          label: isAuthenticated ? "Workspace" : "Sign in",
          href: isAuthenticated ? dashboardHref : "/login",
        },
      ],
    },
  ] as const;

  return (
    <footer className="bg-background px-3 pb-3 pt-10 text-foreground sm:px-4 sm:pb-4 lg:px-5">
      <div
        ref={panelRef}
        onMouseMove={handlePanelMove}
        className="group/panel relative overflow-hidden rounded-[1.75rem] border border-border/80 bg-card shadow-sm [--px:50%] [--py:0px] sm:rounded-[2.25rem]"
      >
        {/* ── Ambient aurora (single brand hue) ── */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <motion.div
            className="absolute -left-24 -top-40 h-[26rem] w-[26rem] rounded-full bg-primary/25 blur-[110px] dark:bg-primary/30"
            animate={{ x: [0, 60, 0], y: [0, 30, 0], scale: [1, 1.12, 1] }}
            transition={{ duration: 14, ease: "easeInOut", repeat: Infinity }}
          />
          <motion.div
            className="absolute -right-24 top-10 h-[24rem] w-[24rem] rounded-full bg-primary/20 blur-[120px] dark:bg-primary/25"
            animate={{ x: [0, -50, 0], y: [0, 40, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 18, ease: "easeInOut", repeat: Infinity }}
          />
          {/* Fine dot-grid texture */}
          <div className="absolute inset-0 opacity-60 [background-image:radial-gradient(hsl(var(--foreground)/0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)] [-webkit-mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
          {/* Cursor-following spotlight */}
          <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/panel:opacity-100 [background:radial-gradient(520px_circle_at_var(--px)_var(--py),hsl(var(--primary)/0.14),transparent_65%)]" />
        </div>

        <div className="relative">
          {/* ── 1. Hero CTA ── */}
          <div className="grid gap-10 px-6 pb-12 pt-14 sm:px-10 sm:pt-20 lg:grid-cols-12 lg:items-end lg:px-14 lg:pb-16">
            <div className="space-y-6 lg:col-span-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/70 px-3.5 py-1.5 text-xs font-medium text-foreground backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Free to start · No credit card
              </span>

              <h2 className="mb-0 max-w-3xl text-balance text-4xl font-bold leading-[1.04] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Your next role starts with a better CV.
              </h2>

              <p className="mb-0 max-w-xl text-base leading-relaxed text-muted-foreground">
                Upload once. Get your ATS score, the skills you are missing, matching job roles, and
                a roadmap to reach your goal.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-stretch xl:flex-row xl:justify-end">
              <Link
                href={isAuthenticated ? resumeHref : "/register"}
                className="group/btn relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 hover:bg-primary/90"
              >
                <span className="relative z-10 inline-flex items-center gap-2">
                  {isAuthenticated ? "Analyze your CV" : "Get started free"}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-1" />
                </span>
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover/btn:translate-x-full" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 px-6 text-sm font-semibold text-primary backdrop-blur transition-colors hover:border-primary/40 hover:bg-primary/15"
              >
                Talk to support
              </Link>
            </div>
          </div>

          {/* ── 2. Capability marquee ── */}
          <div className="border-y border-border/70 bg-background/40 backdrop-blur-sm">
            <MarqueeRow />
          </div>

          {/* ── 3. Directory ── */}
          <div className="grid gap-12 px-6 py-14 sm:px-10 lg:grid-cols-12 lg:gap-10 lg:px-14">
            <div className="flex flex-col gap-6 lg:col-span-4">
              <BrandLogo variant="footer" />
              <p className="mb-0 max-w-xs text-sm leading-relaxed text-muted-foreground">
                One private workspace for CV diagnostics, role matching, career roadmaps, and
                interview preparation.
              </p>

              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border/80 bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                All systems operational
              </div>
            </div>

            <nav
              aria-label="Footer navigation"
              className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-8 lg:pl-10"
            >
              {footerGroups.map((group) => (
                <div key={group.title}>
                  <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.14em] text-foreground">
                    {group.title}
                  </h3>
                  <ul className="m-0 list-none space-y-3 p-0">
                    {group.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          className="group/link inline-flex items-center gap-1 text-sm text-muted-foreground transition-all hover:translate-x-0.5 hover:text-foreground"
                        >
                          {link.label}
                          <ArrowUpRight className="h-3 w-3 -translate-x-1 translate-y-0.5 opacity-0 transition-all group-hover/link:translate-x-0 group-hover/link:translate-y-0 group-hover/link:opacity-100" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          {/* ── 4. Utility bar ── */}
          <div className="flex flex-col gap-5 border-t border-border/70 px-6 py-5 sm:px-10 md:flex-row md:items-center md:justify-between lg:px-14">
            <p className="mb-0 text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} Career Pilot AI. All rights reserved.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-transparent text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-border/80 hover:bg-background hover:text-foreground"
                  >
                    {social.icon}
                  </a>
                ))}
              </div>

              <span className="hidden h-4 w-px bg-border md:block" />

              <FooterThemeSwitcher />

              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                aria-label="Back to top"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-background/70 text-muted-foreground backdrop-blur transition-all hover:-translate-y-0.5 hover:text-foreground"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* ── 5. Interactive outline wordmark (fills under the cursor) ── */}
          <div
            ref={wordmarkRef}
            onMouseMove={handleWordmarkMove}
            aria-hidden="true"
            className="relative select-none overflow-hidden px-2 pb-2 pt-4 [--mx:-999px] [--my:-999px]"
          >
            <p className="mb-0 whitespace-nowrap text-center font-bold leading-[0.82] tracking-tighter text-foreground/[0.04] [-webkit-text-stroke:1.5px_hsl(var(--foreground)/0.16)] [font-size:clamp(3.5rem,13.4vw,17rem)]">
              Career Pilot
            </p>
            <p className="pointer-events-none absolute inset-x-2 top-4 mb-0 whitespace-nowrap text-center font-bold leading-[0.82] tracking-tighter text-primary/80 [-webkit-mask-image:radial-gradient(300px_circle_at_var(--mx)_var(--my),black,transparent_70%)] [mask-image:radial-gradient(300px_circle_at_var(--mx)_var(--my),black,transparent_70%)] [font-size:clamp(3.5rem,13.4vw,17rem)]">
              Career Pilot
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
