"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  CreditCard,
  FileText,
  Gauge,
  Receipt,
  Sparkles,
} from "lucide-react";
import { CareerPilotTrajectoryIcon } from "@/shared/components/icons/CareerPilotTrajectoryIcon";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { useAuthStore } from "@/shared/store/auth-store";
import { cn } from "@/shared/lib/utils";

const starterFeatures = [
  "AI Resume Parsing & ATS Score Breakdown",
  "Personalized Career Roadmap & Milestone Tracking",
  "Role-Tailored Mock Interview Practice",
  "Public Career Portfolio (/u/username)",
];

const proPreviewFeatures = [
  {
    title: "Higher AI Quotas",
    description: "Expanded monthly resume deep-scans and multi-round mock interviews.",
  },
  {
    title: "Priority Job Signal Matching",
    description: "Real-time skill gap alerts weighted toward target compensation.",
  },
  {
    title: "Portfolio Engagement Analytics",
    description: "Recruiter visit insights and exportable ATS-ready CV snapshots.",
  },
];

const usageEntitlements = [
  {
    label: "Resume AI Scans",
    status: "Free tier active",
    detail: "Included in current workspace access",
  },
  {
    label: "Roadmap Generations",
    status: "Free tier active",
    detail: "Unlimited milestone & skill tracking",
  },
  {
    label: "Mock Interview Sessions",
    status: "Free tier active",
    detail: "Dynamic AI questions & answer evaluation",
  },
];

export function BillingSettings() {
  const user = useAuthStore((state) => state.user);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");

  return (
    <div className="space-y-6 pb-6">
      {/* 1. Current Subscription & Tier Comparison */}
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <CreditCard className="h-4 w-4 text-primary" />
                Subscription & Plan
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Manage workspace tier entitlements and preview upcoming Pro upgrades.
              </CardDescription>
            </div>
            <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Free Starter Active
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-col gap-5 rounded-2xl border border-primary/20 bg-primary/[0.04] p-5 md:flex-row md:items-center md:justify-between">
            <div className="space-y-2">
              <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-primary">
                Current Plan
              </p>
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="mb-0 text-2xl font-bold tracking-tight text-foreground">
                  Free Starter
                </h2>
                <span className="text-xs font-medium text-muted-foreground">
                  · $0 / month
                </span>
              </div>
              <p className="mb-0 max-w-xl text-xs leading-relaxed text-muted-foreground">
                Full access to core resume analysis, career roadmap generation, mock interviews, and portfolio hosting while billing is disabled.
              </p>
            </div>

            <Button
              className="h-10 shrink-0 gap-2 rounded-xl px-4 text-xs font-semibold md:self-start"
              disabled
            >
              Billing not enabled yet
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {starterFeatures.map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5 text-xs font-medium text-foreground"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="h-3 w-3" />
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 2. Usage Metering & Billing Contact Child Cards */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
          <CardHeader className="border-b border-border/60 p-5">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <Gauge className="h-4 w-4 text-primary" />
              AI Workspace Usage
            </CardTitle>
            <CardDescription className="text-xs">
              Metered usage caps activate when paid billing plans launch.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            {usageEntitlements.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/50 px-3.5 py-3"
              >
                <div>
                  <p className="mb-0 text-xs font-semibold text-foreground">{item.label}</p>
                  <p className="mb-0 mt-0.5 text-[11px] text-muted-foreground">
                    {item.detail}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                  {item.status}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
          <CardHeader className="border-b border-border/60 p-5">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <Receipt className="h-4 w-4 text-primary" />
              Billing Profile & Contact
            </CardTitle>
            <CardDescription className="text-xs">
              Receipt email and currency defaults prepared for Stripe checkout.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 p-5">
            <div className="grid gap-3">
              <div className="rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5">
                <p className="mb-0 text-[11px] font-semibold text-muted-foreground">
                  Receipt Email
                </p>
                <p className="mb-0 mt-0.5 text-xs font-semibold text-foreground">
                  {user?.email || "Not configured"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5">
                  <p className="mb-0 text-[11px] font-semibold text-muted-foreground">
                    Currency
                  </p>
                  <p className="mb-0 mt-0.5 text-xs font-semibold text-foreground">USD ($)</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5">
                  <p className="mb-0 text-[11px] font-semibold text-muted-foreground">
                    Payment Method
                  </p>
                  <p className="mb-0 mt-0.5 text-xs font-semibold text-muted-foreground">
                    Not required
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Upcoming Pro Plan Preview */}
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Sparkles className="h-4 w-4 text-primary" />
                Upcoming Pro Career Plan
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Preview capabilities planned for future premium subscriptions.
              </CardDescription>
            </div>
            <div className="inline-flex items-center rounded-xl border border-border/75 bg-muted/40 p-1">
              {(["monthly", "annual"] as const).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setBillingCycle(cycle)}
                  className={cn(
                    "rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors",
                    billingCycle === cycle
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {cycle}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-3 md:grid-cols-3">
            {proPreviewFeatures.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-border/70 bg-background/50 p-4"
              >
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <CareerPilotTrajectoryIcon className="h-4 w-4" />
                </div>
                <p className="mb-0 text-xs font-semibold text-foreground">{feature.title}</p>
                <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
          <p className="mb-0 text-[11px] text-muted-foreground">
            Preview cycle: <span className="font-semibold capitalize">{billingCycle}</span>{" "}
            billing is currently disabled while Career Pilot AI operates in open starter mode.
          </p>
        </CardContent>
      </Card>

      {/* 4. Invoices Table */}
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <FileText className="h-4 w-4 text-primary" />
            Invoices & Payment History
          </CardTitle>
          <CardDescription className="text-xs">
            Downloadable receipts will appear here once paid subscriptions are enabled.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30 text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Invoice</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-xs text-muted-foreground"
                  >
                    No invoices yet — you are currently on the free plan with zero charges.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
