"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Database,
  Eye,
  EyeOff,
  FileLock2,
  HelpCircle,
  KeyRound,
  Link2,
  Lock,
  Settings,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { useToast } from "@/shared/hooks/use-toast";

type VisibilityScope = "all" | "private" | "controlled" | "local";

type DataLedgerRow = {
  id: string;
  category: string;
  storage: string;
  scope: Exclude<VisibilityScope, "all">;
  scopeLabel: string;
  controlHint: string;
};

type PolicySection = {
  id: string;
  number: string;
  title: string;
  summary: string;
  badge: string;
  icon: typeof Database;
  points: string[];
  manageLabel: string;
  managePath?: string;
  publicHref?: string;
};

const privacyPillars = [
  {
    icon: FileLock2,
    title: "Private CV Storage",
    description:
      "Uploaded PDF and DOCX resumes stay in private server storage and are never indexed publicly.",
  },
  {
    icon: KeyRound,
    title: "Scoped Session Security",
    description:
      "Every dashboard query is isolated per user account using JWT access tokens and httpOnly refresh cookies.",
  },
  {
    icon: EyeOff,
    title: "Opt-In Public Portfolio",
    description:
      "Your /u/username portfolio and email visibility remain under your direct toggle control in Settings.",
  },
  {
    icon: ShieldCheck,
    title: "Zero Automated Scraping",
    description:
      "Career Pilot AI never harvests third-party profiles or sells candidate activity.",
  },
];

const dataLedgerRows: DataLedgerRow[] = [
  {
    id: "cv-files",
    category: "Uploaded PDF & DOCX Resumes",
    storage: "Private server upload path",
    scope: "private",
    scopeLabel: "Private by Default",
    controlHint: "Accessible only inside your signed-in workspace.",
  },
  {
    id: "ai-feedback",
    category: "ATS Scores, Roadmaps & Interview Answers",
    storage: "Scoped PostgreSQL user records",
    scope: "private",
    scopeLabel: "Private by Default",
    controlHint: "Isolated per userId; optional mentor sharing only when requested.",
  },
  {
    id: "public-portfolio",
    category: "Portfolio Profile (/u/username)",
    storage: "PostgreSQL profile fields",
    scope: "controlled",
    scopeLabel: "Opt-In Controlled",
    controlHint: "Turn on or off anytime in Settings > Links & Privacy.",
  },
  {
    id: "account-email",
    category: "Account Email Address",
    storage: "PostgreSQL user record",
    scope: "controlled",
    scopeLabel: "Opt-In Controlled",
    controlHint: "Hidden on public profile unless Show Email Publicly is enabled.",
  },
  {
    id: "notification-prefs",
    category: "Notification Cadence & Quiet Hours",
    storage: "Browser localStorage",
    scope: "local",
    scopeLabel: "Device Local",
    controlHint: "Managed and resettable inside Settings > Notifications.",
  },
];

const policySections: PolicySection[] = [
  {
    id: "data-collected",
    number: "01",
    title: "Information We Collect",
    badge: "Minimal & Purpose-Built",
    summary: "Only data required for resume analysis, career roadmaps, interviews, and portfolio hosting.",
    icon: Database,
    points: [
      "Account identity and portfolio profile metadata you provide (name, email, username, role target, skills, education, certifications, and project links).",
      "Resume files (PDF or DOCX) intentionally uploaded for ATS scoring, skill extraction, and roadmap alignment.",
      "Workspace progress created by you—career milestones, mock interview answers, saved job tracker statuses, and support inquiries.",
    ],
    manageLabel: "Review Profile Data",
    managePath: "settings/profile",
  },
  {
    id: "ai-processing",
    number: "02",
    title: "How CV & AI Data Are Processed",
    badge: "Authenticated Pipeline",
    summary: "Server-side parsing and structured AI evaluation scoped strictly to your workspace.",
    icon: FileLock2,
    points: [
      "Resume parsing runs server-side in your authenticated queue; extracted text is sent to the configured AI provider solely to generate your ATS diagnostics, roadmap, or interview feedback.",
      "All generated scores, critiques, and roadmaps are bound to your user ID so only you—and mentors you engage in review flows—can view them.",
      "Unauthenticated visitors browsing public marketing pages do not create persistent AI data records.",
    ],
    manageLabel: "Open Resume Studio",
    managePath: "resume",
  },
  {
    id: "session-security",
    number: "03",
    title: "Authentication, Cookies & Session Controls",
    badge: "Token & Cache Isolation",
    summary: "Session boundaries isolate every account transition and expose active devices transparently.",
    icon: Lock,
    points: [
      "Sign-in relies on short-lived JWT access tokens paired with httpOnly refresh cookies to limit token exposure.",
      "Across logout or account switching between User, Mentor, or Admin roles, client caches rotate and clear immediately so records never bleed across sessions.",
      "You can inspect every active browser session, IP address, and last-seen timestamp—or revoke unfamiliar devices—directly inside Settings > Security.",
    ],
    manageLabel: "Manage Active Sessions",
    managePath: "settings/security",
  },
  {
    id: "portfolio-visibility",
    number: "04",
    title: "Public Portfolio & Email Visibility Controls",
    badge: "User-Managed",
    summary: "Explicit switches govern what appears on your shareable career link.",
    icon: UserCheck,
    points: [
      "Public access to /u/username is controlled directly by the Public Profile toggle inside Settings > Profile > Links & Privacy.",
      "Your login email remains hidden on public pages unless you explicitly turn on Show Email Publicly.",
      "Private resume files and mock interview evaluation transcripts are never exposed on your public career portfolio.",
    ],
    manageLabel: "Configure Privacy Switches",
    managePath: "settings/profile",
  },
  {
    id: "retention-requests",
    number: "05",
    title: "Data Retention, Updates & Privacy Inquiries",
    badge: "Full Ownership",
    summary: "Update, clear, or request removal of your workspace data anytime.",
    icon: ShieldCheck,
    points: [
      "Profile details, bio, education, certifications, projects, and social links can be edited or removed directly from Settings at any moment.",
      "Notification schedules, quiet hours, and saved reading lists persist locally in your browser and can be cleared with one click.",
      "For account deletion requests, security reports, or privacy questions, contact our team directly through the Contact Support portal.",
    ],
    manageLabel: "Contact Privacy Support",
    publicHref: "/contact",
  },
];

function PrivacyContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [ledgerScope, setLedgerScope] = useState<VisibilityScope>("all");
  const [openIds, setOpenIds] = useState<string[]>([
    "data-collected",
    "ai-processing",
    "session-security",
  ]);
  const [copiedSectionId, setCopiedSectionId] = useState<string | null>(null);

  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardBase = getRoleDashboardHref(role);

  useEffect(() => {
    const sectionParam = searchParams.get("section");
    if (!sectionParam) return;
    const match = policySections.find((s) => s.id === sectionParam);
    if (match) {
      setOpenIds((curr) => (curr.includes(match.id) ? curr : [...curr, match.id]));
      setTimeout(() => {
        document.getElementById(`privacy-${match.id}`)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 150);
    }
  }, [searchParams]);

  const filteredLedgerRows = useMemo(() => {
    if (ledgerScope === "all") return dataLedgerRows;
    return dataLedgerRows.filter((row) => row.scope === ledgerScope);
  }, [ledgerScope]);

  const toggleSection = (id: string) => {
    setOpenIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  };

  const handleCopySectionLink = async (id: string) => {
    try {
      const url = `${window.location.origin}/privacy?section=${encodeURIComponent(id)}`;
      await navigator.clipboard.writeText(url);
      setCopiedSectionId(id);
      setTimeout(() => setCopiedSectionId(null), 1800);
      toast({
        variant: "success",
        title: "Section link copied",
        description: "Direct link to this privacy section copied to clipboard.",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Copy failed",
        description: "Clipboard permission is unavailable in this browser.",
      });
    }
  };

  const resolveSectionHref = (section: PolicySection) => {
    if (section.publicHref) return section.publicHref;
    if (section.managePath) {
      return isAuthenticated
        ? getWorkspaceHref(dashboardBase, section.managePath)
        : "/login";
    }
    return isAuthenticated ? dashboardBase : "/login";
  };

  const allOpen = policySections.every((s) => openIds.includes(s.id));

  return (
    <section className="relative min-h-screen w-full overflow-x-clip bg-background px-4 pb-24 pt-28 text-foreground sm:px-6 sm:pt-32 lg:px-10 xl:px-14 2xl:px-16">
      {/* Subtle Top Indigo Wash */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.09),transparent_65%)]" />

      <div className="w-full space-y-10">
        {/* 1. Clean Left-Aligned Privacy Header */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="border-b border-border/70 pb-8"
        >
          <div className="max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                <ShieldCheck className="h-3.5 w-3.5" />
                Privacy &amp; Trust Center
              </span>
              <span className="rounded-full border border-border/75 bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                Last updated · December 2026
              </span>
            </div>
            <h1 className="mb-0 text-balance text-3xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
              Privacy-minded career workflows by default.
            </h1>
            <p className="mb-0 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Career Pilot AI is engineered around private file handling, isolated user workspaces, and transparent visibility switches you control yourself.
            </p>
          </div>
        </motion.header>

        {/* 2. 4 Trust Architecture Pillars */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {privacyPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card
                key={pillar.title}
                className="rounded-2xl border border-border/80 bg-card shadow-sm transition-colors hover:border-primary/35"
              >
                <CardContent className="space-y-3 p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="mb-0 text-sm font-bold text-foreground">
                      {pillar.title}
                    </h2>
                    <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* 3. Interactive Data Handling & Visibility Ledger Table */}
        <Card className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
          <div className="flex flex-col gap-3 border-b border-border/70 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="mb-0 text-base font-bold text-foreground sm:text-lg">
                Data Handling &amp; Visibility Matrix
              </h2>
              <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                At-a-glance breakdown of where workspace data lives and who can access it.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Data" },
                  { id: "private", label: "Private" },
                  { id: "controlled", label: "Opt-In" },
                  { id: "local", label: "Device Local" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLedgerScope(tab.id)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                    ledgerScope === tab.id
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border/75 bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-muted/35 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3">Data Category</th>
                  <th className="px-4 py-3">Storage Location</th>
                  <th className="px-4 py-3">Default Visibility</th>
                  <th className="px-5 py-3">Your Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredLedgerRows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/20">
                    <td className="px-5 py-3.5 font-semibold text-foreground">
                      {row.category}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {row.storage}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                          row.scope === "private"
                            ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : row.scope === "controlled"
                              ? "border-primary/25 bg-primary/10 text-primary"
                              : "border-border bg-muted/50 text-muted-foreground",
                        )}
                      >
                        {row.scope === "private" ? (
                          <Lock className="h-3 w-3" />
                        ) : row.scope === "controlled" ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <Settings className="h-3 w-3" />
                        )}
                        {row.scopeLabel}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground">
                      {row.controlHint}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* 4. 3-Column Policy & Control Architecture */}
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)_310px] lg:items-start">
          {/* Left Sticky Policy Index */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card className="rounded-2xl border border-border/80 bg-card p-3 shadow-sm">
              <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Policy Sections
              </p>
              <nav aria-label="Privacy sections" className="space-y-1">
                {policySections.map((section) => {
                  const active = openIds.includes(section.id);
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => {
                        if (!active) toggleSection(section.id);
                        document
                          .getElementById(`privacy-${section.id}`)
                          ?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      <span className="font-mono text-[11px] font-bold">
                        {section.number}
                      </span>
                      <span className="truncate">{section.title}</span>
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
                    setOpenIds(allOpen ? [] : policySections.map((s) => s.id))
                  }
                >
                  {allOpen ? "Collapse All Sections" : "Expand All Sections"}
                </Button>
              </div>
            </Card>

            <Card className="hidden rounded-2xl border border-border/80 bg-card/70 p-4 lg:block">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Related Docs
              </p>
              <div className="space-y-2 text-xs">
                <Link
                  href="/terms"
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 px-3 py-2 font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
                >
                  <span>Terms of Service</span>
                  <BookOpen className="h-3.5 w-3.5 text-primary" />
                </Link>
                <Link
                  href="/faq?q=resume-private"
                  className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 px-3 py-2 font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
                >
                  <span>Privacy FAQ</span>
                  <HelpCircle className="h-3.5 w-3.5 text-primary" />
                </Link>
              </div>
            </Card>
          </aside>

          {/* Center Interactive Policy Sections */}
          <div className="min-w-0 space-y-3">
            {policySections.map((section) => {
              const Icon = section.icon;
              const isOpen = openIds.includes(section.id);
              const isCopied = copiedSectionId === section.id;

              return (
                <div
                  key={section.id}
                  id={`privacy-${section.id}`}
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
                    onClick={() => toggleSection(section.id)}
                    className="flex w-full items-start justify-between gap-4 p-5 text-left sm:p-6"
                  >
                    <div className="flex items-start gap-3.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                          isOpen
                            ? "border-primary/30 bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                            : "border-primary/20 bg-primary/10 text-primary",
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-primary">
                            SECTION {section.number}
                          </span>
                          <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                            {section.badge}
                          </span>
                        </div>
                        <h3 className="mb-0 text-base font-bold text-foreground sm:text-lg">
                          {section.title}
                        </h3>
                        <p className="mb-0 text-xs text-muted-foreground">
                          {section.summary}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200",
                        isOpen
                          ? "rotate-180 border-primary/30 bg-primary/10 text-primary"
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
                        <div className="space-y-4 border-t border-border/60 px-5 pb-6 pt-4 sm:px-6">
                          <ul className="space-y-3">
                            {section.points.map((point) => (
                              <li
                                key={point}
                                className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                              >
                                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary" />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-4">
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="h-8 rounded-xl border-primary/30 bg-primary/5 px-3 text-xs font-semibold text-primary hover:bg-primary/10"
                            >
                              <Link href={resolveSectionHref(section)}>
                                {section.manageLabel}
                                <ArrowRight className="ml-1.5 h-3 w-3" />
                              </Link>
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-8 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-foreground"
                              onClick={() => void handleCopySectionLink(section.id)}
                            >
                              {isCopied ? (
                                <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                              ) : (
                                <Link2 className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              {isCopied ? "Link copied" : "Copy section link"}
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Right Sticky Privacy Controls Rail */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card className="rounded-2xl border border-primary/25 bg-card shadow-sm">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                    <Settings className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Self-Service Controls
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="mb-0 text-base font-bold text-foreground">
                    Manage Your Data Controls
                  </h3>
                  <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                    Inspect active browser sessions, adjust portfolio visibility, or contact our team anytime.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    asChild
                    className="h-10 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground shadow-sm shadow-primary/20"
                  >
                    <Link
                      href={
                        isAuthenticated
                          ? getWorkspaceHref(dashboardBase, "settings/security")
                          : "/login"
                      }
                    >
                      {isAuthenticated ? "Security & Sessions" : "Sign in to Manage"}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-10 w-full rounded-xl text-xs font-semibold"
                  >
                    <Link
                      href={
                        isAuthenticated
                          ? getWorkspaceHref(dashboardBase, "settings/profile")
                          : "/contact"
                      }
                    >
                      {isAuthenticated ? "Portfolio Privacy Settings" : "Contact Privacy Team"}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl border border-border/80 bg-card/85 shadow-sm">
              <CardContent className="space-y-3 p-5">
                <p className="mb-0 text-xs font-bold uppercase tracking-wider text-foreground">
                  Security Guarantees
                </p>
                <ul className="space-y-2.5 text-xs text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>httpOnly refresh cookies &amp; JWT verification</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>Query cache wipe across role transitions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>Private upload directories outside public web root</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    <span>Real SMTP verification &amp; reset notifications</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <Suspense fallback={null}>
      <PrivacyContent />
    </Suspense>
  );
}
