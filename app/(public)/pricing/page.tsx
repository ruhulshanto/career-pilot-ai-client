"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  Layers,
  Minus,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import {
  SslCommerzCheckoutModal,
  type PricingBillingCycle,
  type PricingCurrency,
} from "./components/sslcommerz-checkout-modal";

type MatrixCategory = "all" | "ai" | "pipeline" | "security";

type ComparisonGroup = {
  id: Exclude<MatrixCategory, "all">;
  groupLabel: string;
  rows: Array<{
    feature: string;
    hint?: string;
    starter: string | boolean;
    pro: string | boolean;
    team: string | boolean;
  }>;
};

const currencyPricing: Record<
  PricingCurrency,
  {
    symbol: string;
    monthly: number;
    annualTotal: number;
    annualMonthlyEq: number;
    annualSavings: number;
  }
> = {
  BDT: {
    symbol: "৳",
    monthly: 2400,
    annualTotal: 23040,
    annualMonthlyEq: 1920,
    annualSavings: 5760,
  },
  USD: {
    symbol: "$",
    monthly: 20,
    annualTotal: 192,
    annualMonthlyEq: 16,
    annualSavings: 48,
  },
};

const formatCurrency = (currency: PricingCurrency, amount: number) =>
  `${currencyPricing[currency].symbol}${amount.toLocaleString("en-US")}`;

const sslMethods = [
  "bKash",
  "Nagad",
  "Rocket",
  "Visa",
  "Mastercard",
  "AMEX",
  "Net Banking",
];

const comparisonGroups: ComparisonGroup[] = [
  {
    id: "ai",
    groupLabel: "AI Career Engine",
    rows: [
      {
        feature: "CV & Resume Parsing (PDF / DOCX)",
        hint: "ATS structure audit, strengths & missing keywords",
        starter: "Included",
        pro: "Priority queue",
        team: "Cohort bulk review",
      },
      {
        feature: "Personalized AI Career Roadmap",
        hint: "Weekly milestones, skill progression & builds",
        starter: "Included",
        pro: "Multi-track paths",
        team: "Mentor-annotated",
      },
      {
        feature: "Dynamic Mock Interviews (Groq AI)",
        hint: "Role- & seniority-tailored behavioral & technical rounds",
        starter: "Included",
        pro: "Extended rounds",
        team: "Custom rubrics",
      },
    ],
  },
  {
    id: "pipeline",
    groupLabel: "Jobs & Public Portfolio",
    rows: [
      {
        feature: "Weighted Skill Job Matching",
        hint: "Fit score + exact matched & missing skills",
        starter: "Included",
        pro: "Priority alerts",
        team: "Cohort placement",
      },
      {
        feature: "Public Career Portfolio (/u/username)",
        hint: "Toggleable profile, projects, certifications & links",
        starter: true,
        pro: true,
        team: true,
      },
      {
        feature: "Recruiter Portfolio Insights",
        starter: false,
        pro: "Included in Pro",
        team: "Included",
      },
      {
        feature: "Mentor Reviews & Session Booking",
        starter: "Standard",
        pro: "Priority review",
        team: "Dedicated queue",
      },
    ],
  },
  {
    id: "security",
    groupLabel: "Privacy, Security & SSLCommerz Billing",
    rows: [
      {
        feature: "Private Resume Vault & Cache Isolation",
        starter: true,
        pro: true,
        team: true,
      },
      {
        feature: "SSLCommerz Hosted Payment (BDT & USD)",
        hint: "bKash, Nagad, Rocket, Cards & Net Banking ready",
        starter: false,
        pro: "30d / 365d Pass",
        team: "Invoice / SSLCommerz",
      },
      {
        feature: "Role-Based Admin, User & Telemetry Console",
        starter: false,
        pro: false,
        team: true,
      },
    ],
  },
];

const billingFaqs = [
  {
    id: "annual-charge",
    question: "How does Annual vs Monthly billing work with SSLCommerz?",
    answer:
      "Monthly charges the monthly rate once for a 30-day pass (৳2,400 or $20). Annual charges the full discounted yearly total upfront once for a 365-day pass (৳23,040 or $192, saving 20%), with zero hidden auto-debits.",
  },
  {
    id: "payment-channels",
    question: "Which payment methods are supported via SSLCommerz?",
    answer:
      "Once your SSLCommerz Store ID and password are connected in the backend, users can pay in BDT (৳) or USD ($) using bKash, Nagad, Rocket, local/international Visa, Mastercard, AMEX, and Bangladeshi Net Banking.",
  },
  {
    id: "card-required",
    question: "Can I still use Free Starter without paying?",
    answer:
      "Yes. Starter remains $0 / ৳0 with full access to core CV diagnostics, roadmaps, job matching, and mock interviews—no card or mobile wallet required.",
  },
  {
    id: "data-retention",
    question: "Will my saved roadmaps and CVs carry over after upgrading?",
    answer:
      "Yes. Upgrading to Pro Accelerator via SSLCommerz unlocks higher quotas directly on your existing account without touching your saved resumes, roadmaps, or portfolio.",
  },
];

const starterHighlights = [
  { icon: ShieldCheck, label: "Private CV uploads by default" },
  { icon: Zap, label: "Live Groq AI evaluation" },
  { icon: CreditCard, label: "SSLCommerz BDT & USD ready" },
  { icon: Layers, label: "30-day Monthly & 365-day Annual passes" },
];

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<PricingBillingCycle>("annual");
  const [currency, setCurrency] = useState<PricingCurrency>("BDT");
  const [matrixFilter, setMatrixFilter] = useState<MatrixCategory>("all");
  const [openFaqId, setOpenFaqId] = useState<string>("annual-charge");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardBase = getRoleDashboardHref(role);

  const isAnnual = billingCycle === "annual";
  const rates = currencyPricing[currency];
  const primaryAmount = isAnnual ? rates.annualTotal : rates.monthly;
  const fullYearlyAmount = rates.monthly * 12;

  const visibleGroups = useMemo(() => {
    if (matrixFilter === "all") return comparisonGroups;
    return comparisonGroups.filter((g) => g.id === matrixFilter);
  }, [matrixFilter]);

  return (
    <section className="relative min-h-screen w-full overflow-x-clip bg-background px-4 pb-28 pt-28 text-foreground sm:px-6 sm:pt-32 lg:px-10 xl:px-14 2xl:px-16">
      {/* Subtle architectural grid & indigo halo */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,hsl(var(--primary)/0.14),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[440px] bg-[linear-gradient(to_right,hsl(var(--border)/0.3)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.3)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_20%,#000_20%,transparent_100%)]" />

      <div className="w-full space-y-20">
        {/* 1. Centered Editorial Pricing Hero */}
        <motion.header
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mx-auto flex max-w-3xl flex-col items-center text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Plans &amp; SSLCommerz Billing
          </span>

          <h1 className="mb-0 mt-5 text-balance text-4xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Start free. Scale with flexible Monthly or Annual passes.
          </h1>

          <p className="mb-0 mt-5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base lg:text-lg">
            Every core diagnostic is open free under Starter. When you upgrade to Pro, pay seamlessly in BDT or USD via SSLCommerz—choose a 30-day monthly pass or save 20% with an upfront 365-day annual pass.
          </p>

          {/* Segmented Cycle + Currency Controls */}
          <div className="mt-8 flex flex-col items-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {/* Billing Cycle Toggle */}
              <div
                role="group"
                aria-label="Billing cycle"
                className="inline-flex items-center rounded-full border border-border/80 bg-card p-1 shadow-sm"
              >
                {(["monthly", "annual"] as const).map((cycle) => {
                  const active = billingCycle === cycle;
                  return (
                    <button
                      key={cycle}
                      type="button"
                      onClick={() => setBillingCycle(cycle)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold capitalize transition-all",
                        active
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <span>{cycle === "annual" ? "Annual pass (365d)" : "Monthly pass (30d)"}</span>
                      {cycle === "annual" && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                            active
                              ? "bg-white/20 text-white"
                              : "bg-primary/10 text-primary",
                          )}
                        >
                          Save 20%
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Currency Switcher for SSLCommerz (BDT / USD) */}
              <div
                role="group"
                aria-label="Currency selector"
                className="inline-flex items-center rounded-full border border-border/80 bg-card p-1 shadow-sm"
              >
                {(["BDT", "USD"] as const).map((curr) => {
                  const active = currency === curr;
                  return (
                    <button
                      key={curr}
                      type="button"
                      onClick={() => setCurrency(curr)}
                      className={cn(
                        "rounded-full px-3.5 py-2 text-xs font-bold transition-all",
                        active
                          ? "bg-foreground text-background shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {curr === "BDT" ? "৳ BDT" : "$ USD"}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mb-0 text-[11px] font-medium text-muted-foreground">
              {isAnnual
                ? `Annual SSLCommerz charge: ${formatCurrency(currency, rates.annualTotal)} once/year (${formatCurrency(currency, rates.annualMonthlyEq)}/mo avg · save ${formatCurrency(currency, rates.annualSavings)})`
                : `Monthly SSLCommerz charge: ${formatCurrency(currency, rates.monthly)} per 30-day pass · Switch to Annual to save ${formatCurrency(currency, rates.annualSavings)}`}
            </p>
          </div>
        </motion.header>

        {/* 2. Progressive 3-Tier Plan Showcase ($0 Starter -> Pro Accelerator -> Cohort & Teams) */}
        <div className="grid items-stretch gap-6 lg:grid-cols-3 lg:gap-5 xl:gap-7">
          {/* Tier 1: Free Starter */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex lg:py-2"
          >
            <div className="flex w-full flex-col justify-between rounded-3xl border border-primary/35 bg-card p-7 shadow-md shadow-primary/5 transition-colors hover:border-primary/50 sm:p-8">
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-tight text-foreground">
                    Free Starter
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Active Free
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight text-foreground tabular-nums sm:text-5xl">
                      {formatCurrency(currency, 0)}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {isAnnual ? "/ year · 365 days" : "/ month · 30 days"}
                    </span>
                  </div>
                  <p className="mb-0 mt-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    No SSLCommerz payment needed · Open today
                  </p>
                  <p className="mb-0 mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    Complete career diagnostic toolkit for CVs, roadmaps, job tracking, and AI mock interviews.
                  </p>
                </div>

                <Button
                  asChild
                  size="lg"
                  className="h-11 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground shadow-md shadow-primary/20 transition-all hover:bg-primary/90"
                >
                  <Link href={isAuthenticated ? dashboardBase : "/register"}>
                    {isAuthenticated ? "Open Your Workspace" : "Get Started Free"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>

                <div className="border-t border-border/60 pt-5">
                  <p className="mb-3.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                    Included free right now
                  </p>
                  <ul className="space-y-3 text-xs sm:text-[13px]">
                    {[
                      "PDF & DOCX CV parsing with ATS score breakdown",
                      "Personalized AI roadmap & skill gap tracker",
                      "Dynamic Groq AI behavioral & technical interviews",
                      "Skill-aligned job matching & application board",
                      "Public career portfolio (/u/username)",
                      "Private file vault & device session security",
                    ].map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-foreground">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                          <Check className="h-3 w-3" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4 text-[11px] font-medium text-muted-foreground">
                <span>Instant activation</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  No payment required
                </span>
              </div>
            </div>
          </motion.div>

          {/* Tier 2: Pro Accelerator (Center Focal Card - SSLCommerz Monthly / Annual Pass Ready) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="relative flex"
          >
            <div className="pointer-events-none absolute -inset-px rounded-[26px] bg-gradient-to-b from-primary/60 via-primary/25 to-border/80" />

            <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-[25px] bg-card p-7 shadow-2xl shadow-primary/15 sm:p-9">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/60 via-primary to-[#dfddfa]" />

              <div className="space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-tight text-foreground">
                    Pro Accelerator
                  </span>
                  <span className="rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground shadow-sm shadow-primary/25">
                    {isAnnual ? "Annual Pass · 20% Off" : "Monthly Pass · 30d"}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    {isAnnual && (
                      <span className="text-lg font-semibold text-muted-foreground/60 line-through tabular-nums">
                        {formatCurrency(currency, fullYearlyAmount)}
                      </span>
                    )}
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={`${currency}-${billingCycle}`}
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.16 }}
                        className="text-4xl font-bold tracking-tight text-foreground tabular-nums sm:text-5xl"
                      >
                        {formatCurrency(currency, primaryAmount)}
                      </motion.span>
                    </AnimatePresence>
                    <span className="text-xs font-medium text-muted-foreground">
                      {isAnnual ? "/ year · paid once" : "/ month · 30 days"}
                    </span>
                  </div>

                  <p className="mb-0 mt-1.5 text-[11px] font-semibold text-primary">
                    {isAnnual
                      ? `= ${formatCurrency(currency, rates.annualMonthlyEq)}/mo average · Save ${formatCurrency(currency, rates.annualSavings)} upfront`
                      : `One-time ${formatCurrency(currency, rates.monthly)} checkout · Renew manually or anytime`}
                  </p>

                  <p className="mb-0 mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    Higher AI scan quotas, deeper multi-round mock interviews, and portfolio insights paid cleanly via SSLCommerz.
                  </p>
                </div>

                <Button
                  type="button"
                  size="lg"
                  onClick={() => setIsCheckoutOpen(true)}
                  className="h-12 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 sm:text-sm"
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  {isAnnual
                    ? `Pay ${formatCurrency(currency, rates.annualTotal)} (Annual)`
                    : `Pay ${formatCurrency(currency, rates.monthly)} (Monthly)`}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>

                <div className="border-t border-border/70 pt-5">
                  <p className="mb-3.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                    Everything in Starter, plus
                  </p>
                  <ul className="space-y-3 text-xs sm:text-[13px]">
                    {[
                      "Expanded monthly CV & ATS deep-scans",
                      "Multi-round system design & role drills",
                      "Priority skill-gap job signal alerts",
                      "Recruiter portfolio analytics & views",
                      "ATS-formatted resume export snapshots",
                    ].map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-foreground/90">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                          <Check className="h-3 w-3" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 space-y-2 border-t border-border/60 pt-4">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Gateway: SSLCommerz ({currency})</span>
                  <span className="font-semibold text-foreground">
                    {isAnnual ? "365-day access" : "30-day access"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {sslMethods.map((m) => (
                    <span
                      key={m}
                      className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Tier 3: Cohort & Teams */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.14 }}
            className="flex lg:py-2"
          >
            <div className="flex w-full flex-col justify-between rounded-3xl border border-border/80 bg-card p-7 shadow-sm transition-colors hover:border-border sm:p-8">
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold tracking-tight text-foreground">
                    Cohort &amp; Teams
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                    <Users className="h-3 w-3 text-primary" />
                    Mentors
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                      Custom
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      {isAnnual ? "· annual cohort contract" : "· monthly seats"}
                    </span>
                  </div>
                  <p className="mb-0 mt-1.5 text-[11px] font-semibold text-muted-foreground">
                    {isAnnual
                      ? "Annual seat invoice or SSLCommerz payment link"
                      : "Flexible month-to-month cohort licensing"}
                  </p>
                  <p className="mb-0 mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    Built for coaching programs, bootcamps, and university career teams reviewing candidate cohorts.
                  </p>
                </div>

                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-11 w-full rounded-xl border-border/80 text-xs font-semibold hover:bg-muted/60"
                >
                  <Link href="/contact">
                    Talk to Our Team
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Link>
                </Button>

                <div className="border-t border-border/60 pt-5">
                  <p className="mb-3.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Operations &amp; Cohort controls
                  </p>
                  <ul className="space-y-3 text-xs sm:text-[13px]">
                    {[
                      "Mentor Operations candidate review queue",
                      "Structured rubric scoring on CV & roadmaps",
                      "User, Mentor & Admin role-based access",
                      "Platform-wide analytics & queue health telemetry",
                      "Custom SMTP & environment provisioning",
                    ].map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-muted-foreground">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border/60 pt-4 text-[11px] text-muted-foreground">
                <span>Response &lt; 24h</span>
                <span>Via Contact</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* 3. Trust Assurance Strip */}
        <div className="grid gap-3 rounded-2xl border border-border/75 bg-muted/25 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {starterHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-3 rounded-xl bg-background/70 px-4 py-3"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-foreground">{item.label}</span>
              </div>
            );
          })}
        </div>

        {/* 4. Grouped SaaS Capability Matrix */}
        <section className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                Compare Plans
              </p>
              <h2 className="mb-0 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Every capability across every tier
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Capabilities" },
                  { id: "ai", label: "AI Engine" },
                  { id: "pipeline", label: "Jobs & Portfolio" },
                  { id: "security", label: "Security & Billing" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMatrixFilter(tab.id)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    matrixFilter === tab.id
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border/75 bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-muted/40">
                    <th className="w-[44%] px-6 py-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Feature
                    </th>
                    <th className="px-4 py-4 text-xs font-bold text-primary">
                      Free Starter
                    </th>
                    <th className="px-4 py-4 text-xs font-bold text-foreground">
                      Pro Accelerator
                    </th>
                    <th className="px-6 py-4 text-xs font-bold text-foreground">
                      Cohort &amp; Teams
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleGroups.map((group) => (
                    <FragmentGroup key={group.id} group={group} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 5. Two-Column Editorial Billing FAQ */}
        <section className="grid gap-8 border-t border-border/70 pt-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <div className="space-y-4">
            <p className="mb-0 text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
              Billing &amp; SSLCommerz FAQ
            </p>
            <h2 className="mb-0 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Clear answers before you subscribe.
            </h2>
            <p className="mb-0 max-w-md text-sm leading-relaxed text-muted-foreground">
              Monthly and Annual passes both support BDT (৳) and USD ($) via SSLCommerz hosted checkout with transparent upfront totals.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                asChild
                variant="outline"
                className="h-10 rounded-xl px-4 text-xs font-semibold"
              >
                <Link href="/faq">Open Full FAQ</Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className="h-10 rounded-xl px-3 text-xs font-semibold text-primary hover:bg-primary/10"
              >
                <Link href="/contact">
                  Ask a Question
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="divide-y divide-border/70 rounded-3xl border border-border/80 bg-card px-6 shadow-sm">
            {billingFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? "" : faq.id)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="text-sm font-bold text-foreground sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180 text-primary",
                      )}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden"
                      >
                        <p className="mb-0 pb-5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Crisp Bottom Launch CTA */}
        <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-card p-8 shadow-sm sm:p-10">
          <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(ellipse_at_right,hsl(var(--primary)/0.12),transparent_70%)]" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="mb-0 text-xs font-bold uppercase tracking-[0.2em] text-primary">
                Ready in 60 seconds
              </p>
              <h2 className="mb-0 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Upload your CV and turn gaps into a concrete roadmap today.
              </h2>
            </div>

            <Button
              asChild
              size="lg"
              className="h-12 shrink-0 rounded-xl bg-primary px-7 text-xs font-semibold text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 sm:text-sm"
            >
              <Link
                href={
                  isAuthenticated
                    ? getWorkspaceHref(dashboardBase, "resume")
                    : "/register"
                }
              >
                {isAuthenticated ? "Analyze Resume Now" : "Start Free Today"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* SSLCommerz Hosted Checkout Preview Modal */}
      {isCheckoutOpen && (
        <SslCommerzCheckoutModal
          billingCycle={billingCycle}
          currency={currency}
          onChangeCycle={setBillingCycle}
          onChangeCurrency={setCurrency}
          onClose={() => setIsCheckoutOpen(false)}
        />
      )}
    </section>
  );
}

function FragmentGroup({ group }: { group: ComparisonGroup }) {
  return (
    <>
      <tr className="border-y border-border/60 bg-muted/25">
        <td
          colSpan={4}
          className="px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary"
        >
          {group.groupLabel}
        </td>
      </tr>
      {group.rows.map((row) => (
        <tr key={row.feature} className="border-b border-border/50 hover:bg-muted/15">
          <td className="px-6 py-4">
            <p className="mb-0 font-semibold text-foreground">{row.feature}</p>
            {row.hint ? (
              <p className="mb-0 mt-0.5 text-[11px] text-muted-foreground">{row.hint}</p>
            ) : null}
          </td>
          {[row.starter, row.pro, row.team].map((cell, idx) => (
            <td key={`${row.feature}-${idx}`} className={cn("px-4 py-4", idx === 2 && "px-6")}>
              {cell === true ? (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Check className="h-3.5 w-3.5" />
                </span>
              ) : cell === false ? (
                <span className="inline-flex h-5 w-5 items-center justify-center text-muted-foreground/45">
                  <Minus className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    idx === 0
                      ? "border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border border-border bg-muted/40 text-muted-foreground",
                  )}
                >
                  {cell}
                </span>
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
