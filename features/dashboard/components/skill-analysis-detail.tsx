"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  BrainCircuit,
  Check,
  CheckCircle2,
  ClipboardList,
  FileSearch,
  GraduationCap,
  Layers,
  Route,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { useWorkspaceBase } from "@/shared/hooks/use-workspace-base";
import { getWorkspaceHref } from "@/shared/lib/role-routing";
import { cn } from "@/shared/lib/utils";
import type { DashboardSkillGap } from "../types/dashboard";

type Props = {
  gaps: DashboardSkillGap[];
};

type PriorityFilter = "All" | "High" | "Medium" | "Low";
type SourceFilter = "all" | "ai-feedback" | "roadmap";

function formatSourceLabel(source: DashboardSkillGap["source"]) {
  return source === "roadmap" ? "Roadmap" : "Resume";
}

type SkillPlan = DashboardSkillGap & {
  id: string;
  proficiency: number;
  priority: "High" | "Medium" | "Low";
  action: string;
  learningGoal: string;
  resources: string[];
};

const clampPercent = (value: number) => Math.max(0, Math.min(100, value));

const getPriority = (gapScore: number): SkillPlan["priority"] => {
  if (gapScore >= 70) return "High";
  if (gapScore >= 40) return "Medium";
  return "Low";
};

const getAction = (gap: DashboardSkillGap) => {
  if (gap.recommendation) return gap.recommendation;
  return `Build one focused proof point for ${gap.skill}: a project, case study, or interview story that shows practical use.`;
};

const getLearningGoal = (gap: DashboardSkillGap) => {
  if (gap.currentLevel && gap.targetLevel) {
    return `Move from ${gap.currentLevel} to ${gap.targetLevel} with weekly practice and a measurable portfolio outcome.`;
  }
  return `Raise confidence in ${gap.skill} by completing one focused learning module and applying it to your next resume bullet or interview example.`;
};

const getResources = (skill: string) => [
  `Find one current job posting requiring ${skill} and map the expected deliverables.`,
  `Complete a focused hands-on walkthrough or official guide covering ${skill}.`,
  `Draft one measurable resume bullet and one STAR story demonstrating ${skill}.`,
];

const buildSkillPlans = (gaps: DashboardSkillGap[]): SkillPlan[] =>
  gaps.map((gap) => ({
    ...gap,
    id: `${gap.source}:${gap.skill}`,
    proficiency: clampPercent(100 - gap.gapScore),
    priority: getPriority(gap.gapScore),
    action: getAction(gap),
    learningGoal: getLearningGoal(gap),
    resources: getResources(gap.skill),
  }));

const priorityClasses: Record<SkillPlan["priority"], string> = {
  High: "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  Medium: "border-primary/25 bg-primary/10 text-primary",
  Low: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
};

export function SkillAnalysisDetail({ gaps }: Props) {
  const workspaceBase = useWorkspaceBase();
  const plans = useMemo(() => buildSkillPlans(gaps), [gaps]);

  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("All");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  const highestPriority = plans[0];
  const averageProficiency = plans.length
    ? Math.round(
        plans.reduce((total, plan) => total + plan.proficiency, 0) / plans.length,
      )
    : 0;
  const highPriorityCount = plans.filter((p) => p.priority === "High").length;
  const mediumPriorityCount = plans.filter((p) => p.priority === "Medium").length;
  const lowPriorityCount = plans.filter((p) => p.priority === "Low").length;

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((plan) => {
      if (priorityFilter !== "All" && plan.priority !== priorityFilter) return false;
      if (sourceFilter !== "all" && plan.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        plan.skill.toLowerCase().includes(q) ||
        plan.action.toLowerCase().includes(q) ||
        plan.learningGoal.toLowerCase().includes(q)
      );
    });
  }, [plans, priorityFilter, sourceFilter, search]);

  const activeSkill = useMemo(() => {
    if (filteredPlans.length === 0) return null;
    if (selectedSkillId) {
      const found = filteredPlans.find((item) => item.id === selectedSkillId);
      if (found) return found;
    }
    return filteredPlans[0] ?? null;
  }, [filteredPlans, selectedSkillId]);

  return (
    <div className="space-y-6 pb-8">
      {/* Top Action & Context Strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <BrainCircuit className="h-3.5 w-3.5" />
          <span>Synced from resume & roadmap signals</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="sm" variant="outline" className="h-9 rounded-lg px-3.5 text-xs">
            <Link href={getWorkspaceHref(workspaceBase, "resume")}>
              <FileSearch className="mr-1.5 h-3.5 w-3.5" />
              Analyze New Resume
            </Link>
          </Button>
          <Button asChild size="sm" className="h-9 rounded-lg px-4 text-xs shadow-sm shadow-primary/20">
            <Link href={getWorkspaceHref(workspaceBase, "roadmap")}>
              <Route className="mr-1.5 h-3.5 w-3.5" />
              Generate AI Roadmap
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* 4-Card KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Skills Tracked
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {plans.length}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Layers className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground">
              {plans.filter((p) => p.source === "ai-feedback").length} resume ·{" "}
              {plans.filter((p) => p.source === "roadmap").length} roadmap
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Average Readiness
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {averageProficiency}%
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Target className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${averageProficiency}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  High-Priority Gaps
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {highPriorityCount}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <ClipboardList className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground">
              70%+ gap severity needing focus
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Top Focus Skill
                </p>
                <p className="mb-0 mt-2 truncate text-xl font-bold tracking-tight text-foreground">
                  {highestPriority?.skill ?? "Pending"}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <GraduationCap className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 truncate text-xs text-muted-foreground">
              {highestPriority
                ? `${highestPriority.gapScore}% gap detected`
                : "Appears after resume analysis"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Skill Matrix Surface */}
      {plans.length === 0 ? (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <BookOpenCheck className="h-6 w-6" />
            </div>
            <h3 className="mb-0 mt-4 text-lg font-semibold text-foreground">
              Skill Matrix is waiting for resume data
            </h3>
            <p className="mb-0 mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Upload or analyze a resume first. Career Pilot AI will map your skill readiness,
              prioritize gaps, and build weekly learning goals here.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild className="rounded-lg shadow-sm shadow-primary/20">
                <Link href={getWorkspaceHref(workspaceBase, "resume")}>
                  Analyze Resume
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-lg">
                <Link href={getWorkspaceHref(workspaceBase, "roadmap")}>
                  Open Roadmap
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          {/* Toolbar: Priority Filters + Source Filter + Search */}
          <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "All", count: plans.length },
                  { id: "High", count: highPriorityCount },
                  { id: "Medium", count: mediumPriorityCount },
                  { id: "Low", count: lowPriorityCount },
                ] as Array<{ id: PriorityFilter; count: number }>
              ).map((tab) => {
                const isActive = priorityFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPriorityFilter(tab.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      isActive
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-transparent bg-muted/50 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{tab.id === "All" ? "All Skills" : `${tab.id} Priority`}</span>
                    <span className="tabular-nums opacity-80">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="inline-flex items-center rounded-lg border border-border/70 bg-muted/40 p-0.5 text-xs">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "ai-feedback", label: "Resume" },
                    { id: "roadmap", label: "Roadmap" },
                  ] as Array<{ id: SourceFilter; label: string }>
                ).map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => setSourceFilter(src.id)}
                    className={cn(
                      "rounded-md px-2.5 py-1 font-medium transition-colors",
                      sourceFilter === src.id
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {src.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search skill or action..."
                  className="h-9 rounded-lg bg-background pl-9 pr-8 text-sm"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {filteredPlans.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <Target className="h-6 w-6 text-muted-foreground" />
                <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                  No skills match your filters
                </p>
                <p className="mb-0 mt-1 text-xs text-muted-foreground">
                  Try clearing the search query or switching priority tabs.
                </p>
              </div>
            ) : (
              <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,440px)] divide-y divide-border/70 lg:divide-x lg:divide-y-0">
                {/* Left Column: Flat Skill Matrix Rows */}
                <div className="min-w-0 divide-y divide-border/60">
                  {filteredPlans.map((plan) => {
                    const isSelected = activeSkill?.id === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedSkillId(plan.id)}
                        className={cn(
                          "flex w-full flex-col gap-3 border-l-2 px-5 py-4 text-left transition-colors",
                          isSelected
                            ? "border-l-primary bg-primary/[0.05]"
                            : "border-l-transparent hover:bg-muted/35",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="truncate text-sm font-semibold text-foreground">
                              {plan.skill}
                            </span>
                            <span className="shrink-0 rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              {formatSourceLabel(plan.source)}
                            </span>
                          </div>

                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              priorityClasses[plan.priority],
                            )}
                          >
                            {plan.priority} priority
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">
                              Proficiency readiness
                            </span>
                            <span className="font-semibold text-foreground tabular-nums">
                              {plan.proficiency}% ready · {plan.gapScore}% gap
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-300"
                              style={{ width: `${plan.proficiency}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Flat Skill Development Plan Inspector */}
                <div className="flex min-w-0 flex-col bg-muted/[0.15]">
                  {activeSkill ? (
                    <div className="flex flex-1 flex-col divide-y divide-border/70">
                      {/* Header */}
                      <div className="space-y-3 p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              priorityClasses[activeSkill.priority],
                            )}
                          >
                            {activeSkill.priority} Priority
                          </span>
                          <span className="inline-flex items-center rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {formatSourceLabel(activeSkill.source)} signal
                          </span>
                          <span className="ml-auto text-xs font-semibold text-primary tabular-nums">
                            {activeSkill.proficiency}% ready
                          </span>
                        </div>

                        <div>
                          <h3 className="mb-0 text-lg font-semibold text-foreground">
                            {activeSkill.skill}
                          </h3>
                          {activeSkill.currentLevel || activeSkill.targetLevel ? (
                            <p className="mb-0 mt-1 text-xs text-muted-foreground">
                              Level target: {activeSkill.currentLevel || "Current"} →{" "}
                              <span className="font-medium text-foreground">
                                {activeSkill.targetLevel || "Proficient"}
                              </span>
                            </p>
                          ) : null}
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-primary/15">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${activeSkill.proficiency}%` }}
                          />
                        </div>
                      </div>

                      {/* Learning Goal */}
                      <div className="space-y-1.5 p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          <Target className="h-3.5 w-3.5 text-primary" />
                          Learning Goal
                        </div>
                        <p className="mb-0 text-sm leading-relaxed text-foreground/90">
                          {activeSkill.learningGoal}
                        </p>
                      </div>

                      {/* Suggested Action */}
                      <div className="space-y-1.5 p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                          Suggested Action
                        </div>
                        <p className="mb-0 text-sm leading-relaxed text-foreground/90">
                          {activeSkill.action}
                        </p>
                      </div>

                      {/* Resources Checklist */}
                      <div className="space-y-3 p-5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          <BookOpenCheck className="h-3.5 w-3.5 text-primary" />
                          Improvement Steps
                        </div>
                        <ul className="space-y-2.5">
                          {activeSkill.resources.map((resource) => (
                            <li
                              key={resource}
                              className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground"
                            >
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                              <span>{resource}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="pt-2">
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="h-auto min-h-9 w-full whitespace-normal rounded-lg px-4 py-2.5 text-center leading-snug"
                          >
                            <Link
                              href={getWorkspaceHref(
                                workspaceBase,
                                `interview?topic=${encodeURIComponent(activeSkill.skill)}`,
                              )}
                              className="inline-flex items-center justify-center gap-2"
                            >
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                              <span className="min-w-0 break-words">
                                Practice {activeSkill.skill} in Interview Studio
                              </span>
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
