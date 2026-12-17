"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  KeyRound,
  Layers,
  ListChecks,
  RotateCcw,
  Route,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { useWorkspaceBase } from "@/shared/hooks/use-workspace-base";
import { getWorkspaceHref } from "@/shared/lib/role-routing";
import type { ResumeWithFeedback } from "@/services/api/resume";

interface AnalysisResultProps {
  resume: ResumeWithFeedback;
  onReset: () => void;
}

type ReportTab = "diagnostics" | "skills" | "actions";

function getScoreTier(score: number) {
  if (score >= 90) {
    return {
      grade: "A",
      label: "Excellent ATS Match",
      badgeClass:
        "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
      strokeClass: "text-emerald-500",
    };
  }
  if (score >= 75) {
    return {
      grade: "B",
      label: "Strong Foundation",
      badgeClass: "border-primary/25 bg-primary/10 text-primary",
      strokeClass: "text-primary",
    };
  }
  if (score >= 60) {
    return {
      grade: "C",
      label: "Needs Refinement",
      badgeClass:
        "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
      strokeClass: "text-amber-500",
    };
  }
  return {
    grade: "D",
    label: "High Optimization Potential",
    badgeClass:
      "border-destructive/25 bg-destructive/10 text-destructive",
    strokeClass: "text-destructive",
  };
}

export function AnalysisResult({ resume, onReset }: AnalysisResultProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>("diagnostics");
  const workspaceBase = useWorkspaceBase();
  const feedback = resume.aiFeedbacks[0];
  const analysis = feedback?.rawResponse;

  const rawScore = analysis?.atsScore ?? feedback?.score ?? 0;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const roleFitScore =
    typeof analysis?.roleFitScore === "number"
      ? Math.max(0, Math.min(100, Math.round(analysis.roleFitScore)))
      : null;

  const targetRole = analysis?.inferredTargetRole?.trim();
  const experienceLevel = analysis?.experienceLevel?.trim();
  const summary = (analysis?.summary ?? feedback?.summary)?.trim();

  const strengths = analysis?.strengths ?? feedback?.strengths ?? [];
  const weaknesses = analysis?.weaknesses ?? feedback?.weaknesses ?? [];
  const missingSkills = analysis?.missingSkills ?? [];
  const keywordGaps = analysis?.keywordGaps ?? [];
  const suggestions =
    analysis?.improvementSuggestions ?? feedback?.suggestions ?? [];
  const nextActions = analysis?.recommendedNextActions ?? [];

  if (resume.status === "FAILED" || feedback?.status === "FAILED") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-6"
      >
        <div className="flex flex-col gap-4 rounded-2xl border border-destructive/25 bg-destructive/5 p-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p className="text-base font-semibold">Resume analysis failed</p>
            </div>
            <p className="text-sm leading-6 text-muted-foreground">
              {feedback?.errorMessage ||
                "The AI pipeline could not complete this analysis. Please upload a clear PDF or DOCX file and try again."}
            </p>
          </div>
          <Button
            variant="outline"
            className="shrink-0 gap-2 rounded-xl"
            onClick={onReset}
          >
            <RotateCcw className="h-4 w-4" />
            Try Another Resume
          </Button>
        </div>
      </motion.div>
    );
  }

  const tier = getScoreTier(score);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const targetDashOffset = circumference * (1 - score / 100);

  const tabs: {
    id: ReportTab;
    label: string;
    count: number;
    icon: typeof CheckCircle2;
  }[] = [
    {
      id: "diagnostics",
      label: "Strengths & Gaps",
      count: strengths.length + weaknesses.length,
      icon: Layers,
    },
    {
      id: "skills",
      label: "Skills & Keywords",
      count: missingSkills.length + keywordGaps.length,
      icon: KeyRound,
    },
    {
      id: "actions",
      label: "Action Plan",
      count: suggestions.length + nextActions.length,
      icon: ListChecks,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-7"
    >
      {/* Top Meta & Quick Actions Bar (flat, no nested card) */}
      <div className="flex flex-col gap-3 border-b border-border/70 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-foreground">
            <FileCheck2 className="h-3.5 w-3.5 text-primary" />
            <span className="max-w-[220px] truncate">{resume.title}</span>
          </span>
          {targetRole ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Briefcase className="h-3.5 w-3.5" />
              {targetRole}
            </span>
          ) : null}
          {experienceLevel ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              {experienceLevel}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onReset}
            className="gap-1.5 rounded-xl"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Analyze Another CV
          </Button>
          <Button asChild size="sm" className="gap-1.5 rounded-xl">
            <Link href={getWorkspaceHref(workspaceBase, "roadmap")}>
              Generate Roadmap
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Executive Score & Summary Zone (flat two-column split, zero extra card wrappers) */}
      <div className="grid grid-cols-1 gap-6 border-b border-border/70 pb-7 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-8">
        <div className="flex items-center gap-5">
          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg
              className="h-28 w-28 -rotate-90"
              viewBox="0 0 108 108"
              aria-hidden="true"
            >
              <circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                strokeWidth="8"
                className="stroke-muted/70"
              />
              <motion.circle
                cx="54"
                cy="54"
                r={radius}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                stroke="currentColor"
                className={tier.strokeClass}
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: targetDashOffset }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-bold tracking-tight text-foreground">
                {score}%
              </span>
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                ATS Score
              </span>
            </div>
          </div>

          <div className="space-y-2 lg:hidden">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tier.badgeClass}`}
            >
              Grade {tier.grade} · {tier.label}
            </span>
            {roleFitScore !== null ? (
              <p className="text-xs font-medium text-muted-foreground">
                Role Alignment:{" "}
                <span className="font-semibold text-foreground">
                  {roleFitScore}/100
                </span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-4">
          <div className="hidden flex-wrap items-center gap-3 lg:flex">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${tier.badgeClass}`}
            >
              Grade {tier.grade} · {tier.label}
            </span>
            <span className="text-xs text-muted-foreground">
              {strengths.length} strengths · {weaknesses.length} improvement
              areas · {missingSkills.length + keywordGaps.length} skill &amp;
              keyword gaps
            </span>
          </div>

          {summary ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {summary}
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Your CV analysis is complete. Review strengths, missing skills,
              and prioritized improvements below before generating your career
              roadmap.
            </p>
          )}

          {roleFitScore !== null ? (
            <div className="max-w-md space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Target className="h-3.5 w-3.5 text-primary" />
                  Role Alignment Score
                </span>
                <span className="font-semibold text-primary">
                  {roleFitScore} / 100
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <motion.div
                  className="h-full rounded-full bg-primary"
                  initial={{ width: 0 }}
                  animate={{ width: `${roleFitScore}%` }}
                  transition={{
                    duration: 0.75,
                    delay: 0.1,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="space-y-6">
        <div
          role="tablist"
          aria-label="Resume feedback sections"
          className="inline-flex w-full flex-wrap gap-1.5 rounded-2xl bg-muted/50 p-1.5 sm:w-auto"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition-colors sm:flex-initial sm:text-sm ${
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="analysis-report-tab"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-background shadow-sm ring-1 ring-border/70"
                  />
                ) : null}
                <Icon className="relative z-10 h-4 w-4 text-primary" />
                <span className="relative z-10 whitespace-nowrap">
                  {tab.label}
                </span>
                <span className="relative z-10 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panel (flat clean layout, no cards inside cards) */}
        <AnimatePresence mode="wait">
          {activeTab === "diagnostics" ? (
            <motion.div
              key="diagnostics"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-0 md:divide-x md:divide-border/70"
            >
              {/* Strengths Column */}
              <div className="space-y-3 md:pr-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <h5 className="text-sm font-semibold text-foreground">
                      Key Strengths
                    </h5>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {strengths.length} identified
                  </span>
                </div>

                {strengths.length > 0 ? (
                  <ul className="divide-y divide-border/60">
                    {strengths.map((item, idx) => (
                      <motion.li
                        key={`${idx}-${item}`}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.03 }}
                        className="flex items-start gap-3 py-3 text-sm leading-6 text-foreground/90"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        <span>{item}</span>
                      </motion.li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-4 text-sm text-muted-foreground">
                    No standout strengths were highlighted for this upload.
                  </p>
                )}
              </div>

              {/* Weaknesses Column */}
              <div className="space-y-3 md:pl-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <h5 className="text-sm font-semibold text-foreground">
                      Areas to Strengthen
                    </h5>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {weaknesses.length} flagged
                  </span>
                </div>

                {weaknesses.length > 0 ? (
                  <ul className="divide-y divide-border/60">
                    {weaknesses.map((item, idx) => (
                      <motion.li
                        key={`${idx}-${item}`}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.03 }}
                        className="flex items-start gap-3 py-3 text-sm leading-6 text-foreground/90"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span>{item}</span>
                      </motion.li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-4 text-sm text-muted-foreground">
                    No critical weaknesses were detected in this CV.
                  </p>
                )}
              </div>
            </motion.div>
          ) : null}

          {activeTab === "skills" ? (
            <motion.div
              key="skills"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-0 md:divide-x md:divide-border/70"
            >
              {/* Missing Skills Cluster */}
              <div className="space-y-4 md:pr-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <h5 className="text-sm font-semibold text-foreground">
                      Missing Core Skills
                    </h5>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {missingSkills.length} gaps
                  </span>
                </div>

                {missingSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {missingSkills.map((skill, idx) => (
                      <motion.span
                        key={`${idx}-${skill}`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.18, delay: idx * 0.025 }}
                        className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-medium text-foreground"
                      >
                        {skill}
                      </motion.span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No missing skills detected for your inferred target role.
                  </p>
                )}
              </div>

              {/* Keyword Gaps Cluster */}
              <div className="space-y-4 md:pl-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-primary" />
                    <h5 className="text-sm font-semibold text-foreground">
                      ATS Keyword Gaps
                    </h5>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground">
                    {keywordGaps.length} keywords
                  </span>
                </div>

                {keywordGaps.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {keywordGaps.map((keyword, idx) => (
                      <motion.span
                        key={`${idx}-${keyword}`}
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.18, delay: idx * 0.025 }}
                        className="inline-flex items-center rounded-full border border-border bg-muted/50 px-3.5 py-1.5 text-xs font-medium text-muted-foreground"
                      >
                        + {keyword}
                      </motion.span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    ATS keyword coverage looks strong across your sections.
                  </p>
                )}
              </div>
            </motion.div>
          ) : null}

          {activeTab === "actions" ? (
            <motion.div
              key="actions"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="space-y-7"
            >
              {/* Improvement Suggestions */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-sm font-semibold text-foreground">
                    Improvement Suggestions
                  </h5>
                  <span className="text-xs font-medium text-muted-foreground">
                    {suggestions.length} items
                  </span>
                </div>

                {suggestions.length > 0 ? (
                  <ol className="divide-y divide-border/60">
                    {suggestions.map((item, idx) => (
                      <motion.li
                        key={`${idx}-${item}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, delay: idx * 0.03 }}
                        className="flex items-start gap-3.5 py-3 text-sm leading-6 text-foreground/90"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span>{item}</span>
                      </motion.li>
                    ))}
                  </ol>
                ) : (
                  <p className="py-2 text-sm text-muted-foreground">
                    No additional improvement suggestions returned.
                  </p>
                )}
              </div>

              {/* Recommended Next Actions */}
              {nextActions.length > 0 ? (
                <div className="space-y-3 border-t border-border/70 pt-6">
                  <div className="flex items-center justify-between">
                    <h5 className="text-sm font-semibold text-foreground">
                      Recommended Next Actions
                    </h5>
                    <span className="text-xs font-medium text-muted-foreground">
                      {nextActions.length} steps
                    </span>
                  </div>

                  <ol className="divide-y divide-border/60">
                    {nextActions.map((item, idx) => (
                      <motion.li
                        key={`${idx}-${item}`}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.18, delay: idx * 0.03 }}
                        className="flex items-start gap-3.5 py-3 text-sm leading-6 text-foreground/90"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted/50 text-xs font-semibold text-foreground">
                          {idx + 1}
                        </span>
                        <span>{item}</span>
                      </motion.li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Bottom Roadmap Conversion Strip (single lightweight surface banner, no card nesting) */}
      <div className="flex flex-col gap-4 rounded-2xl bg-primary/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Route className="h-5 w-5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-foreground">
              Turn this CV audit into a Career Roadmap
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              Generate role-aligned milestones and targeted skill tracks based
              on these gaps.
            </p>
          </div>
        </div>

        <Button asChild className="shrink-0 gap-2 rounded-xl">
          <Link href={getWorkspaceHref(workspaceBase, "roadmap")}>
            Open Career Roadmap
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </motion.div>
  );
}
