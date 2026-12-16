"use client";

import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ClipboardCheck,
  FileCheck2,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { getRoleDashboardHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";

const termsSections = [
  {
    id: "eligibility",
    number: "01",
    title: "Account Responsibility & Eligibility",
    icon: FileCheck2,
    points: [
      "You are responsible for keeping your sign-in credentials secure and reviewing active devices in Settings > Security.",
      "Provide accurate profile and resume information when using Career Pilot AI so generated roadmaps and feedback remain meaningful.",
      "Accounts may not be shared or automated to abuse API endpoints, queues, or AI generation quotas.",
    ],
  },
  {
    id: "ai-guidance",
    number: "02",
    title: "AI Recommendations Are Advisory",
    icon: Sparkles,
    points: [
      "ATS scores, resume critiques, career roadmaps, and mock interview evaluations are AI-assisted guidance—not hiring, legal, financial, or employment guarantees.",
      "Always review and verify AI-drafted resume edits, bullet points, and interview phrasing before submitting applications to employers.",
      "Job match scores reflect skill overlap within the platform rather than live employer hiring commitments.",
    ],
  },
  {
    id: "acceptable-use",
    number: "03",
    title: "Acceptable Use & Platform Integrity",
    icon: AlertCircle,
    points: [
      "Do not upload malicious executables, deceptive files, or content you do not have the right to process.",
      "Career Pilot AI avoids unauthorized external platform scraping and asks users to keep external job tracking compliant with third-party site terms.",
      "Attempts to bypass authentication, rate limits, or role access boundaries may result in session revocation or account suspension.",
    ],
  },
  {
    id: "ownership",
    number: "04",
    title: "Your Content & Portfolio Ownership",
    icon: ShieldCheck,
    points: [
      "You retain full ownership of the resumes, bio, projects, certifications, and written interview answers you provide.",
      "Enabling your Public Profile grants Career Pilot AI permission to display the selected portfolio sections at your /u/username route until you turn visibility off.",
    ],
  },
  {
    id: "availability",
    number: "05",
    title: "Service Scope, Free Tier & Updates",
    icon: Scale,
    points: [
      "Career Pilot AI currently operates in Free Starter mode while commercial subscription billing remains disabled.",
      "Features, AI models, and usage caps may evolve over time to maintain reliability and quality across all users.",
      "Questions regarding these terms can be directed through the Contact page.",
    ],
  },
];

export default function TermsPage() {
  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const workspaceHref = isAuthenticated ? getRoleDashboardHref(role) : "/register";

  return (
    <section className="min-h-[calc(100vh-4rem)] bg-background px-4 pb-20 pt-28 text-foreground sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
      <div className="w-full space-y-10">
        {/* Hero Header */}
        <div className="rounded-3xl border border-border/75 bg-card/70 p-6 shadow-sm sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Terms of Service
                </span>
                <span className="rounded-full border border-border/75 bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                  Effective · December 2026
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                Clear terms for responsible AI career tools.
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Plain-language rules covering AI career guidance, your portfolio content ownership, and safe workspace usage.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button asChild variant="outline" className="h-10 rounded-xl px-4 text-xs font-semibold">
                <Link href="/privacy">Privacy Policy</Link>
              </Button>
              <Button asChild className="h-10 rounded-xl px-5 text-xs font-semibold shadow-sm shadow-primary/20">
                <Link href={workspaceHref}>
                  {isAuthenticated ? "Open Workspace" : "Start Free"}
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Sidebar TOC + Clauses */}
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card className="rounded-2xl border border-border/75 bg-card p-4 shadow-sm">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Sections
              </p>
              <nav aria-label="Terms sections" className="flex flex-col gap-1.5">
                {termsSections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                  >
                    <span className="font-mono text-[11px] font-bold text-primary">
                      {section.number}
                    </span>
                    <span className="truncate">{section.title}</span>
                  </a>
                ))}
              </nav>
            </Card>

            <Card className="rounded-2xl border border-border/75 bg-card/70 p-4">
              <p className="text-xs font-bold text-foreground">Need clarification?</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Check common answers in FAQ or send us a support message.
              </p>
              <div className="mt-3 flex flex-col gap-2">
                <Button asChild variant="outline" size="sm" className="h-9 rounded-xl text-xs">
                  <Link href="/faq">Visit FAQ</Link>
                </Button>
                <Button asChild variant="ghost" size="sm" className="h-9 rounded-xl text-xs text-primary">
                  <Link href="/contact">Contact Support</Link>
                </Button>
              </div>
            </Card>
          </aside>

          <div className="space-y-5">
            {termsSections.map((section) => {
              const Icon = section.icon;
              return (
                <Card
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24 rounded-2xl border border-border/75 bg-card shadow-sm"
                >
                  <CardContent className="space-y-4 p-6">
                    <div className="flex items-center gap-3 border-b border-border/60 pb-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                          Clause {section.number}
                        </p>
                        <h2 className="text-lg font-bold text-foreground sm:text-xl">
                          {section.title}
                        </h2>
                      </div>
                    </div>

                    <ul className="space-y-3">
                      {section.points.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
