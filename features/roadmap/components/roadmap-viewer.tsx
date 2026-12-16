"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderGit2,
  Layers,
  Loader2,
  MapPin,
  MessageSquare,
  Milestone,
  RefreshCcw,
  Route,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";
import { useToast } from "@/shared/hooks/use-toast";
import { useWorkspaceBase } from "@/shared/hooks/use-workspace-base";
import { getWorkspaceHref } from "@/shared/lib/role-routing";
import {
  roadmapApi,
  type CareerRoadmap,
  type CreateRoadmapPayload,
  type RoadmapMilestone,
  type RoadmapSkill,
} from "@/services/api/roadmap";
import { jobsApi, type JobMatch } from "@/services/api/jobs";
import { resumeApi, type ResumeWithFeedback } from "@/services/api/resume";
import { refreshDashboardQueries } from "@/features/dashboard/utils/dashboard-query-sync";
import { resumeQueryKeys } from "@/features/resume/api/resume-query-keys";
import { roadmapQueryKeys } from "../api/roadmap-query-keys";
import { CardGridLoading, PageLoading } from "@/shared/components/loading/loading-system";

const activeStatuses = ["PENDING", "PROCESSING"] as const;
const terminalStatuses = ["COMPLETED", "FAILED"] as const;

type RoadmapTab = "timeline" | "skills_projects" | "resources" | "jobs";

const cleanText = (value?: string | null) => value?.trim() || "";

const inferTargetRole = (resume: ResumeWithFeedback | null) => {
  const analysis = resume?.aiFeedbacks[0]?.rawResponse;
  const explicitRole = cleanText(analysis?.inferredTargetRole);
  if (explicitRole) return explicitRole;

  const title = cleanText(resume?.title)
    .replace(/resume/gi, "")
    .replace(/cv/gi, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return title.length >= 2 ? title : "";
};

const inferExperienceLevel = (resume: ResumeWithFeedback | null) => {
  const analysis = resume?.aiFeedbacks[0]?.rawResponse;
  const explicitLevel = cleanText(analysis?.experienceLevel);
  if (explicitLevel) return explicitLevel;

  const sourceText = `${resume?.parsedText ?? ""} ${analysis?.summary ?? ""}`;
  const yearsMatch = sourceText.match(/(\d+)\+?\s*(?:years|yrs)/i);
  const years = yearsMatch ? Number(yearsMatch[1]) : null;

  if (years !== null) {
    if (years >= 10) return "Lead";
    if (years >= 6) return "Senior";
    if (years >= 3) return "Mid-Level";
    if (years >= 1) return "Junior";
  }

  return "Entry Level";
};

function getPriorityBadgeClass(priority: RoadmapSkill["priority"]) {
  switch (priority) {
    case "critical":
    case "high":
      return "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    case "medium":
      return "border-primary/25 bg-primary/10 text-primary";
    default:
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
}

function getMilestoneStatusBadge(status: RoadmapMilestone["status"]) {
  switch (status) {
    case "completed":
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "in-progress":
      return "border-primary/25 bg-primary/10 text-primary";
    default:
      return "border-border bg-muted/60 text-muted-foreground";
  }
}

function formatStatusLabel(status: string) {
  return status
    .split(/[-_]/g)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function RoadmapViewer() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [trackedRoadmapId, setTrackedRoadmapId] = useState<string | null>(null);
  const [lastGenerationPayload, setLastGenerationPayload] =
    useState<CreateRoadmapPayload | null>(null);
  const [processingStartedAt, setProcessingStartedAt] = useState<number | null>(null);
  const [processingElapsedMs, setProcessingElapsedMs] = useState(0);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const lastSyncedStatusRef = useRef<string | null>(null);

  const latestQuery = useQuery({
    queryKey: roadmapQueryKeys.latest,
    queryFn: roadmapApi.getLatest,
    staleTime: 30_000,
    retry: 2,
  });

  const resumeHistoryQuery = useQuery({
    queryKey: resumeQueryKeys.history(),
    queryFn: resumeApi.getHistory,
    staleTime: 15_000,
  });

  const latestCompletedResumeId =
    resumeHistoryQuery.data?.data.find((resume) => resume.status === "COMPLETED")
      ?.id ?? null;

  const latestResumeQuery = useQuery({
    queryKey: resumeQueryKeys.analysis(latestCompletedResumeId),
    queryFn: () => resumeApi.getById(latestCompletedResumeId!),
    enabled: Boolean(latestCompletedResumeId),
    staleTime: 30_000,
  });

  const latestRoadmap = latestQuery.data ?? null;
  const latestRoadmapIsActive = Boolean(
    latestRoadmap && activeStatuses.includes(latestRoadmap.status as (typeof activeStatuses)[number]),
  );
  const roadmapId = trackedRoadmapId;

  const roadmapQuery = useQuery({
    queryKey: roadmapQueryKeys.detail(roadmapId),
    queryFn: () => roadmapApi.getById(roadmapId!),
    enabled: Boolean(roadmapId),
    refetchInterval: (query) => {
      const roadmap = query.state.data;
      return roadmap && activeStatuses.includes(roadmap.status as (typeof activeStatuses)[number])
        ? 15000
        : false;
    },
  });

  const trackedRoadmap =
    roadmapQuery.data ??
    (trackedRoadmapId && latestRoadmap?.id === trackedRoadmapId ? latestRoadmap : null);
  const roadmap = trackedRoadmapId
    ? trackedRoadmap
    : latestRoadmapIsActive
      ? null
      : latestRoadmap;

  const generateMutation = useMutation({
    mutationFn: roadmapApi.generate,
    onSuccess: (queued) => {
      setTrackedRoadmapId(queued.id);
      setProcessingStartedAt(Date.now());
      setProcessingElapsedMs(0);
      setIsGeneratorOpen(false);
      lastSyncedStatusRef.current = queued.status;
      queryClient.setQueryData(roadmapQueryKeys.detail(queued.id), queued);
      queryClient.setQueryData(roadmapQueryKeys.latest, queued);
      void queryClient.invalidateQueries({ queryKey: roadmapQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["career-context"] });
      void queryClient.invalidateQueries({ queryKey: ["jobs", "recommendations"] });
      void refreshDashboardQueries(queryClient);
      toast({
        title: "Roadmap generation queued",
        description: "Career Pilot AI is building your personalized roadmap.",
      });
    },
    onError: (err: { message?: string }) => {
      toast({
        variant: "destructive",
        title: "Roadmap generation unavailable",
        description: getRoadmapGenerationErrorMessage(err.message),
      });
    },
  });

  const handleGenerateRoadmap = (payload: CreateRoadmapPayload) => {
    setTrackedRoadmapId(null);
    setLastGenerationPayload(payload);
    setProcessingStartedAt(null);
    setProcessingElapsedMs(0);
    lastSyncedStatusRef.current = null;
    queryClient.removeQueries({ queryKey: ["roadmap", "detail"] });
    generateMutation.mutate(payload);
  };

  const progressMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof roadmapApi.updateProgress>[1];
    }) => roadmapApi.updateProgress(id, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(roadmapQueryKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: roadmapQueryKeys.latest });
      void queryClient.invalidateQueries({ queryKey: ["career-context"] });
      void refreshDashboardQueries(queryClient);
      toast({
        variant: "success",
        title: "Milestone updated",
        description: `Roadmap progress is now ${Math.round(updated.progress)}%.`,
      });
    },
    onError: (err: { message?: string }) => {
      toast({
        variant: "destructive",
        title: "Could not update milestone",
        description: err?.message || "Please try again in a moment.",
      });
    },
  });

  const isProcessing = Boolean(
    trackedRoadmapId &&
      roadmap &&
      activeStatuses.includes(roadmap.status as (typeof activeStatuses)[number]),
  );

  useEffect(() => {
    if (!trackedRoadmapId || !roadmap) return;
    if (roadmap.status === lastSyncedStatusRef.current) return;

    lastSyncedStatusRef.current = roadmap.status;
    if (
      activeStatuses.includes(roadmap.status as (typeof activeStatuses)[number]) ||
      terminalStatuses.includes(roadmap.status as (typeof terminalStatuses)[number])
    ) {
      void queryClient.invalidateQueries({ queryKey: roadmapQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["career-context"] });
      void queryClient.invalidateQueries({ queryKey: ["jobs", "recommendations"] });
      void refreshDashboardQueries(queryClient);
    }
  }, [queryClient, roadmap?.status, trackedRoadmapId]);

  useEffect(() => {
    if (!isProcessing || !processingStartedAt) return;
    const intervalId = window.setInterval(() => {
      setProcessingElapsedMs(Date.now() - processingStartedAt);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isProcessing, processingStartedAt]);

  useEffect(() => {
    if (!roadmap || activeStatuses.includes(roadmap.status as (typeof activeStatuses)[number])) return;
    setProcessingStartedAt(null);
    setProcessingElapsedMs(0);
  }, [roadmap?.status]);

  const hasCompletedRoadmap = Boolean(
    roadmap && !isProcessing && roadmap.status === "COMPLETED",
  );
  const showGeneratorCard = !hasCompletedRoadmap || isGeneratorOpen;

  return (
    <div className="space-y-6 pb-8">
      {showGeneratorCard && (
        <RoadmapGenerationPanel
          latestRoadmap={roadmap}
          latestResume={latestResumeQuery.data ?? null}
          isResumeLoading={resumeHistoryQuery.isLoading || latestResumeQuery.isLoading}
          resumeError={
            resumeHistoryQuery.isError || latestResumeQuery.isError
              ? ((resumeHistoryQuery.error as { message?: string } | null)?.message ||
                (latestResumeQuery.error as { message?: string } | null)?.message ||
                "Unable to load your latest completed resume analysis.")
              : null
          }
          isGenerating={generateMutation.isPending}
          canClose={hasCompletedRoadmap}
          onClose={() => setIsGeneratorOpen(false)}
          onGenerate={handleGenerateRoadmap}
        />
      )}

      {latestQuery.isLoading && !roadmap ? (
        <RoadmapLoading />
      ) : latestQuery.isError && !roadmap ? (
        <RoadmapError
          message={
            (latestQuery.error as { message?: string })?.message ||
            "Unable to load your career roadmap."
          }
          onRetry={() => void latestQuery.refetch()}
        />
      ) : !roadmap ? (
        latestRoadmapIsActive ? (
          <RoadmapIdleActiveNotice roadmap={latestRoadmap!} />
        ) : (
          <RoadmapEmpty />
        )
      ) : isProcessing ? (
        <RoadmapProcessing
          roadmap={roadmap}
          elapsedMs={processingElapsedMs}
          isRetrying={generateMutation.isPending}
          onRetry={
            lastGenerationPayload
              ? () => handleGenerateRoadmap(lastGenerationPayload)
              : undefined
          }
        />
      ) : roadmap.status === "FAILED" ? (
        <RoadmapError
          message={
            roadmap.failureReason ||
            "Roadmap generation failed before a valid AI plan was produced."
          }
          roadmap={roadmap}
          isRetrying={generateMutation.isPending}
          onRetry={() =>
            handleGenerateRoadmap({
              targetRole: roadmap.targetRole,
              currentLevel: roadmap.currentLevel,
              preferredPath: roadmap.preferredPath || "AI career growth",
              careerGoals: `Build a practical career plan toward ${roadmap.targetRole}.`,
              regenerateFromId: roadmap.id,
            })
          }
        />
      ) : (
        <RoadmapWorkspace
          roadmap={roadmap}
          isUpdating={progressMutation.isPending}
          isGeneratorOpen={isGeneratorOpen}
          onToggleGenerator={() => setIsGeneratorOpen((prev) => !prev)}
          onToggleMilestone={(milestone) => {
            const completed = milestone.status === "completed";
            progressMutation.mutate({
              id: roadmap.id,
              payload: {
                milestones: [
                  {
                    id: milestone.id,
                    status: completed ? "in-progress" : "completed",
                    progress: completed ? 50 : 100,
                  },
                ],
              },
            });
          }}
        />
      )}
    </div>
  );
}

function RoadmapGenerationPanel({
  latestRoadmap,
  latestResume,
  isResumeLoading,
  resumeError,
  isGenerating,
  canClose,
  onClose,
  onGenerate,
}: {
  latestRoadmap: CareerRoadmap | null;
  latestResume: ResumeWithFeedback | null;
  isResumeLoading: boolean;
  resumeError: string | null;
  isGenerating: boolean;
  canClose?: boolean;
  onClose?: () => void;
  onGenerate: (payload: CreateRoadmapPayload) => void;
}) {
  const [careerGoals, setCareerGoals] = useState("");
  const [industry, setIndustry] = useState("");

  const targetRole = useMemo(() => inferTargetRole(latestResume), [latestResume]);
  const currentLevel = useMemo(() => inferExperienceLevel(latestResume), [latestResume]);
  const feedback = latestResume?.aiFeedbacks[0];
  const isValidAnalysis =
    latestResume?.status === "COMPLETED" && feedback?.status === "COMPLETED";
  const preferredPath = targetRole
    ? `Career growth toward ${targetRole}`
    : "Personalized career growth";
  const careerGoalsValue = careerGoals.trim();
  const industryValue = industry.trim();
  const canSubmit =
    Boolean(isValidAnalysis) &&
    targetRole.length >= 2 &&
    currentLevel.length >= 2 &&
    careerGoalsValue.length >= 10;

  const formBlockerMessage = resumeError
    ? resumeError
    : isResumeLoading
      ? "Loading your latest completed resume analysis."
      : !isValidAnalysis
        ? "Complete a resume analysis first to unlock AI roadmap generation."
        : targetRole.length < 2 || currentLevel.length < 2
          ? "The latest analysis does not include enough role or experience data. Re-run resume analysis to refresh it."
          : null;

  const careerGoalsError =
    isValidAnalysis &&
    targetRole.length >= 2 &&
    currentLevel.length >= 2 &&
    careerGoalsValue.length > 0 &&
    careerGoalsValue.length < 10
      ? "Add at least 10 characters so the roadmap can be personalized."
      : null;

  return (
    <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <Route className="h-5 w-5" />
          </div>
          <div>
            <h2 className="mb-0 text-base font-semibold text-foreground">
              {latestRoadmap ? "Generate or Update Career Roadmap" : "Build Your AI Career Roadmap"}
            </h2>
            <p className="mb-0 text-xs text-muted-foreground">
              Personalized milestones generated from your CV signals, skill gaps, and career goals.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {latestRoadmap && (
            <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary tabular-nums">
              Current: v{latestRoadmap.version} · {Math.round(latestRoadmap.progress)}%
            </span>
          )}
          {canClose && onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close roadmap generator"
              className="h-8 w-8 rounded-lg"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="grid gap-4 p-5 md:grid-cols-2">
        <div className="rounded-lg border border-border/70 bg-muted/25 px-4 py-3">
          <p className="mb-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Detected Target Role
          </p>
          <p className="mb-0 mt-1 text-sm font-semibold text-foreground">
            {targetRole || "Waiting for completed resume analysis"}
          </p>
        </div>

        <div className="rounded-lg border border-border/70 bg-muted/25 px-4 py-3">
          <p className="mb-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Experience Level
          </p>
          <p className="mb-0 mt-1 text-sm font-semibold text-foreground">
            {currentLevel || "Waiting for completed resume analysis"}
          </p>
        </div>

        <div className="space-y-1.5 md:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="roadmap-career-goals"
              className="text-xs font-semibold text-foreground"
            >
              Career Goals
            </label>
            <span className="text-[11px] font-medium text-primary">Required (min 10 chars)</span>
          </div>
          <textarea
            id="roadmap-career-goals"
            value={careerGoals}
            onChange={(e) => setCareerGoals(e.target.value)}
            placeholder="Example: Transition into a Senior Full-Stack Engineer role within 6 months and strengthen system design & caching."
            aria-invalid={Boolean(careerGoalsError)}
            className="min-h-24 w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
          {careerGoalsError && (
            <p className="mb-0 text-xs text-primary">{careerGoalsError}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="roadmap-industry" className="text-xs font-semibold text-foreground">
              Industry Focus
            </label>
            <span className="text-[11px] text-muted-foreground">Optional</span>
          </div>
          <Input
            id="roadmap-industry"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="Example: SaaS, FinTech, AI Infrastructure"
            className="h-9 bg-background text-sm"
          />
        </div>

        <div className="flex flex-wrap items-end justify-end gap-2">
          {latestRoadmap && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 rounded-lg px-4 text-xs"
              disabled={!canSubmit || isGenerating}
              onClick={() =>
                onGenerate({
                  targetRole,
                  currentLevel,
                  preferredPath,
                  careerGoals: careerGoalsValue,
                  industry: industryValue || undefined,
                  sourceResumeId: latestResume?.id,
                  regenerateFromId: latestRoadmap.id,
                })
              }
            >
              <RefreshCcw className="mr-1.5 h-3.5 w-3.5" />
              Regenerate Version
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            className="h-9 rounded-lg px-5 text-xs font-semibold shadow-sm shadow-primary/20"
            disabled={!canSubmit}
            loading={isGenerating}
            onClick={() =>
              onGenerate({
                targetRole,
                currentLevel,
                preferredPath,
                careerGoals: careerGoalsValue,
                industry: industryValue || undefined,
                sourceResumeId: latestResume?.id,
              })
            }
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Generate AI Roadmap
          </Button>
        </div>

        {formBlockerMessage && (
          <div className="rounded-lg border border-primary/20 bg-primary/10 px-4 py-2.5 text-xs font-medium text-primary md:col-span-2">
            {formBlockerMessage}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RoadmapWorkspace({
  roadmap,
  isUpdating,
  isGeneratorOpen,
  onToggleGenerator,
  onToggleMilestone,
}: {
  roadmap: CareerRoadmap;
  isUpdating: boolean;
  isGeneratorOpen: boolean;
  onToggleGenerator: () => void;
  onToggleMilestone: (milestone: RoadmapMilestone) => void;
}) {
  const workspaceBase = useWorkspaceBase();
  const [activeTab, setActiveTab] = useState<RoadmapTab>("timeline");
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string | null>(null);

  const orderedMilestones = useMemo(() => roadmap.milestones ?? [], [roadmap.milestones]);
  const normalizedSkills = useMemo<RoadmapSkill[]>(() => {
    const rawSkills = Array.isArray(roadmap.skills) ? roadmap.skills : [];
    const seen = new Set<string>();
    const result: RoadmapSkill[] = [];

    for (const entry of rawSkills as Array<RoadmapSkill | string | Record<string, unknown>>) {
      if (typeof entry === "string") {
        const name = entry.trim();
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        result.push({
          name,
          category: "Core",
          currentLevel: roadmap.currentLevel || "Beginner",
          targetLevel: "Proficient",
          priority: "medium",
          progress: 0,
          status: "not-started",
        });
        continue;
      }

      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const rawName = obj.name ?? obj.skill ?? obj.title;
      const name = typeof rawName === "string" ? rawName.trim() : "";
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());

      const rawPriority = String(obj.priority ?? obj.importance ?? "medium").toLowerCase();
      const priority: RoadmapSkill["priority"] =
        rawPriority === "critical" ||
        rawPriority === "high" ||
        rawPriority === "low" ||
        rawPriority === "medium"
          ? rawPriority
          : "medium";

      const progress =
        typeof obj.progress === "number" && Number.isFinite(obj.progress)
          ? Math.max(0, Math.min(100, Math.round(obj.progress)))
          : 0;

      result.push({
        name,
        category: typeof obj.category === "string" && obj.category.trim() ? obj.category.trim() : "Core",
        currentLevel:
          typeof obj.currentLevel === "string" && obj.currentLevel.trim()
            ? obj.currentLevel.trim()
            : roadmap.currentLevel || "Beginner",
        targetLevel:
          typeof obj.targetLevel === "string" && obj.targetLevel.trim()
            ? obj.targetLevel.trim()
            : "Proficient",
        priority,
        progress,
        status:
          obj.status === "learning" ||
          obj.status === "practicing" ||
          obj.status === "proficient"
            ? obj.status
            : "not-started",
      });
    }

    return result;
  }, [roadmap.currentLevel, roadmap.skills]);

  const completedCount = orderedMilestones.filter((m) => m.status === "completed").length;
  const highPrioritySkills = normalizedSkills.filter(
    (s) => s.priority === "high" || s.priority === "critical",
  ).length;

  const activeMilestone = useMemo(() => {
    if (orderedMilestones.length === 0) return null;
    if (selectedMilestoneId) {
      const found = orderedMilestones.find((m) => m.id === selectedMilestoneId);
      if (found) return found;
    }
    return (
      orderedMilestones.find((m) => m.status !== "completed") ?? orderedMilestones[0] ?? null
    );
  }, [orderedMilestones, selectedMilestoneId]);

  const progressPercent = Math.round(Math.max(0, Math.min(roadmap.progress ?? 0, 100)));

  const tabs: Array<{
    id: RoadmapTab;
    label: string;
    icon: typeof Milestone;
    badge?: number;
  }> = [
    {
      id: "timeline",
      label: "Timeline & Milestones",
      icon: Milestone,
      badge: orderedMilestones.length,
    },
    {
      id: "skills_projects",
      label: "Skills & Projects",
      icon: Layers,
      badge: normalizedSkills.length + (roadmap.projects?.length ?? 0),
    },
    {
      id: "resources",
      label: "Resources & Certs",
      icon: BookOpen,
      badge:
        (roadmap.learningRecommendations?.length ?? 0) +
        (roadmap.certifications?.length ?? 0),
    },
    {
      id: "jobs",
      label: "Matched Jobs",
      icon: BriefcaseBusiness,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Roadmap Summary Command Banner */}
      <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
        <CardContent className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
                <Route className="h-3 w-3" />
                Version {roadmap.version}
              </span>
              <span className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-0.5 font-medium text-muted-foreground">
                {roadmap.currentLevel}
              </span>
              <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {roadmap.estimatedDurationMonths ?? 0} months estimated
              </span>
            </div>

            <h2 className="mb-0 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {roadmap.title || roadmap.targetRole}
            </h2>

            {roadmap.summary && (
              <p className="mb-0 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {roadmap.summary}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToggleGenerator}
              className="h-9 rounded-lg px-3.5 text-xs font-medium"
            >
              <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
              {isGeneratorOpen ? "Hide Generator" : "New / Regenerate"}
            </Button>
            <Button asChild size="sm" className="h-9 rounded-lg px-4 text-xs shadow-sm shadow-primary/20">
              <Link
                href={`${getWorkspaceHref(workspaceBase, "interview")}?role=${encodeURIComponent(
                  roadmap.targetRole,
                )}&level=${encodeURIComponent(roadmap.currentLevel)}`}
              >
                <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
                Practice Interview
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 2. 4-Card KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Overall Completion
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {progressPercent}%
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Target className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Milestones Completed
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {completedCount} / {orderedMilestones.length}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground">
              {orderedMilestones.length - completedCount} milestone
              {orderedMilestones.length - completedCount === 1 ? "" : "s"} remaining
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Skills Tracked
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {normalizedSkills.length}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Layers className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground tabular-nums">
              {highPrioritySkills} high-priority focus skill{highPrioritySkills === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Portfolio Projects
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {roadmap.projects?.length ?? 0}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <FolderGit2 className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground">
              {roadmap.certifications?.length ?? 0} recommended certification
              {(roadmap.certifications?.length ?? 0) === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 3. Segmented Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Roadmap views"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-1"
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
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && (
                <span
                  className={cn(
                    "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                    isActive ? "bg-white/20 text-white" : "bg-muted text-muted-foreground",
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: INTERACTIVE MASTER-DETAIL TIMELINE */}
      {activeTab === "timeline" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-0">
            {orderedMilestones.length === 0 ? (
              <div className="px-6 py-14 text-center text-sm text-muted-foreground">
                No milestones available in this roadmap yet.
              </div>
            ) : (
              <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,480px)] divide-y divide-border/70 lg:divide-x lg:divide-y-0">
                {/* Left Column: Ordered Interactive Milestone List */}
                <div className="min-w-0 divide-y divide-border/60">
                  {orderedMilestones.map((milestone, index) => {
                    const isSelected = activeMilestone?.id === milestone.id;
                    const completed = milestone.status === "completed";
                    return (
                      <div
                        key={milestone.id || `milestone-${index}`}
                        onClick={() => setSelectedMilestoneId(milestone.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedMilestoneId(milestone.id);
                          }
                        }}
                        className={cn(
                          "flex cursor-pointer flex-col gap-3 border-l-2 px-5 py-4 transition-colors",
                          isSelected
                            ? "border-l-primary bg-primary/[0.05]"
                            : "border-l-transparent hover:bg-muted/35",
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div
                              className={cn(
                                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold tabular-nums",
                                completed
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : isSelected
                                    ? "border-primary/30 bg-primary text-primary-foreground"
                                    : "border-border bg-muted/50 text-muted-foreground",
                              )}
                            >
                              {completed ? <Check className="h-4 w-4" /> : index + 1}
                            </div>

                            <div className="min-w-0">
                              <p className="mb-0 text-sm font-semibold text-foreground">
                                {milestone.title}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span className="tabular-nums">
                                  {milestone.durationWeeks} weeks
                                </span>
                                <span>·</span>
                                <span
                                  className={cn(
                                    "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                    getMilestoneStatusBadge(milestone.status),
                                  )}
                                >
                                  {formatStatusLabel(milestone.status)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            variant={completed ? "outline" : "default"}
                            disabled={isUpdating}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleMilestone(milestone);
                            }}
                            className="h-8 shrink-0 rounded-lg px-3 text-xs"
                          >
                            {completed ? "Reopen" : "Complete"}
                          </Button>
                        </div>

                        <div className="pl-11">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-300",
                                completed ? "bg-emerald-500" : "bg-primary",
                              )}
                              style={{
                                width: `${Math.max(0, Math.min(milestone.progress, 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Right Column: Active Milestone Blueprint Inspector */}
                <div className="flex min-w-0 flex-col bg-muted/[0.15]">
                  {activeMilestone && (
                    <div className="flex flex-1 flex-col divide-y divide-border/70">
                      <div className="space-y-3 p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              getMilestoneStatusBadge(activeMilestone.status),
                            )}
                          >
                            {formatStatusLabel(activeMilestone.status)}
                          </span>
                          <span className="rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                            {activeMilestone.durationWeeks} weeks
                          </span>
                          <span className="ml-auto text-xs font-semibold text-primary tabular-nums">
                            {Math.round(activeMilestone.progress)}% complete
                          </span>
                        </div>

                        <h3 className="mb-0 text-lg font-semibold text-foreground">
                          {activeMilestone.title}
                        </h3>
                        <p className="mb-0 text-sm leading-relaxed text-muted-foreground">
                          {activeMilestone.description}
                        </p>
                      </div>

                      {activeMilestone.requiredSkills?.length > 0 && (
                        <div className="space-y-2.5 p-5">
                          <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Required Skills
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {activeMilestone.requiredSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md border border-primary/20 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {activeMilestone.successCriteria?.length > 0 && (
                        <div className="space-y-2 p-5">
                          <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Success Criteria
                          </p>
                          <ul className="space-y-1.5">
                            {activeMilestone.successCriteria.map((item) => (
                              <li
                                key={item}
                                className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
                              >
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(activeMilestone.projectSuggestions?.length > 0 ||
                        activeMilestone.recommendedResources?.length > 0) && (
                        <div className="grid gap-4 p-5 sm:grid-cols-2">
                          <div className="space-y-1.5">
                            <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Projects
                            </p>
                            <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
                              {(activeMilestone.projectSuggestions?.length
                                ? activeMilestone.projectSuggestions
                                : ["Build one portfolio deliverable."]
                              ).map((proj) => (
                                <li key={proj}>• {proj}</li>
                              ))}
                            </ul>
                          </div>

                          <div className="space-y-1.5">
                            <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Resources
                            </p>
                            <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
                              {(activeMilestone.recommendedResources?.length
                                ? activeMilestone.recommendedResources
                                : ["Review official documentation."]
                              ).map((res) => (
                                <li key={res}>• {res}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 2: STRUCTURED SKILLS MATRIX & PORTFOLIO PROJECTS */}
      {activeTab === "skills_projects" && (
        <div className="space-y-6">
          {/* Skills Table */}
          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/70 px-5 py-4">
              <h3 className="mb-0 text-base font-semibold text-foreground">Skills To Build</h3>
              <p className="mb-0 text-xs text-muted-foreground">
                Target competencies mapped against your current level and hiring priority.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {normalizedSkills.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                  No skills listed on this roadmap.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/70 bg-muted/35 text-xs font-medium text-muted-foreground">
                        <th className="px-5 py-3 font-medium">Skill</th>
                        <th className="px-4 py-3 font-medium">Category</th>
                        <th className="px-4 py-3 font-medium">Progression</th>
                        <th className="px-4 py-3 font-medium">Priority</th>
                        <th className="px-5 py-3 text-right font-medium">Progress</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {normalizedSkills.map((skill, idx) => (
                        <tr key={`${skill.name}-${idx}`} className="hover:bg-muted/20">
                          <td className="px-5 py-3.5 font-semibold text-foreground">
                            {skill.name}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground">
                            {skill.category || "Core"}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground">
                            {skill.currentLevel} →{" "}
                            <span className="font-medium text-foreground">{skill.targetLevel}</span>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={cn(
                                "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize",
                                getPriorityBadgeClass(skill.priority),
                              )}
                            >
                              {skill.priority}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="ml-auto flex w-28 items-center justify-end gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/15">
                                <div
                                  className="h-full rounded-full bg-primary"
                                  style={{ width: `${Math.round(skill.progress)}%` }}
                                />
                              </div>
                              <span className="w-8 text-xs font-semibold tabular-nums text-foreground">
                                {Math.round(skill.progress)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Portfolio Projects Grid */}
          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/70 px-5 py-4">
              <h3 className="mb-0 text-base font-semibold text-foreground">Portfolio Projects</h3>
              <p className="mb-0 text-xs text-muted-foreground">
                Concrete builds recommended to prove your target-role readiness.
              </p>
            </CardHeader>
            <CardContent className="p-0">
              {!roadmap.projects || roadmap.projects.length === 0 ? (
                <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                  No portfolio projects suggested yet.
                </div>
              ) : (
                <div className="grid divide-y divide-border/60 md:grid-cols-2 md:divide-x md:divide-y-0">
                  {roadmap.projects.map((project, idx) => (
                    <div
                      key={`${project.title}-${idx}`}
                      className={cn(
                        "flex flex-col justify-between gap-4 p-5",
                        idx >= 2 && "md:border-t md:border-border/60",
                      )}
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium capitalize text-primary">
                            {project.difficulty || "Intermediate"}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            ~{project.estimatedWeeks} weeks
                          </span>
                        </div>

                        <h4 className="mb-0 text-base font-semibold text-foreground">
                          {project.title}
                        </h4>
                        <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                          {project.description}
                        </p>
                      </div>

                      <div className="space-y-2.5 pt-2">
                        {project.portfolioValue && (
                          <p className="mb-0 text-xs text-foreground/85">
                            <span className="font-semibold">Portfolio impact:</span>{" "}
                            {project.portfolioValue}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1.5">
                          {(project.technologies ?? []).map((tech) => (
                            <span
                              key={tech}
                              className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground/85"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: LEARNING RECOMMENDATIONS & CERTIFICATIONS */}
      {activeTab === "resources" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/70 px-5 py-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" />
                <h3 className="mb-0 text-base font-semibold text-foreground">
                  Learning Recommendations
                </h3>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!roadmap.learningRecommendations?.length ? (
                <div className="px-5 py-10 text-center text-xs text-muted-foreground">
                  No additional learning recommendations listed.
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {roadmap.learningRecommendations.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="flex items-start gap-3 px-5 py-3.5 text-sm leading-relaxed text-foreground/90"
                    >
                      <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/70 px-5 py-4">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-primary" />
                <h3 className="mb-0 text-base font-semibold text-foreground">
                  Recommended Certifications
                </h3>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {!roadmap.certifications?.length ? (
                <div className="px-5 py-10 text-center text-xs text-muted-foreground">
                  No mandatory certifications required for this roadmap.
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {roadmap.certifications.map((cert, idx) => (
                    <li
                      key={`${cert}-${idx}`}
                      className="flex items-start gap-3 px-5 py-3.5 text-sm leading-relaxed text-foreground/90"
                    >
                      <Award className="mt-1 h-4 w-4 shrink-0 text-primary" />
                      <span>{cert}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: MATCHED JOBS FOR THIS ROADMAP */}
      {activeTab === "jobs" && <RoadmapJobRecommendations roadmap={roadmap} />}
    </div>
  );
}

function RoadmapJobRecommendations({ roadmap }: { roadmap: CareerRoadmap }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const workspaceBase = useWorkspaceBase();

  const jobsQuery = useQuery<JobMatch[]>({
    queryKey: ["jobs", "recommendations", "roadmap", roadmap.id],
    queryFn: jobsApi.getRecommendations,
    enabled: roadmap.status === "COMPLETED",
    staleTime: 30_000,
  });

  const refreshMutation = useMutation({
    mutationFn: jobsApi.refreshRecommendations,
    onSuccess: (jobs) => {
      queryClient.setQueryData(["jobs", "recommendations", "roadmap", roadmap.id], jobs);
      void queryClient.invalidateQueries({ queryKey: ["jobs", "recommendations"] });
      toast({
        variant: "success",
        title: "Job matches refreshed",
        description: `Updated recommendations for ${roadmap.targetRole}.`,
      });
    },
    onError: (error: { message?: string }) => {
      toast({
        variant: "destructive",
        title: "Could not refresh jobs",
        description: error.message || "Please try again in a moment.",
      });
    },
  });

  const jobs = jobsQuery.data ?? [];

  return (
    <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="mb-0 text-base font-semibold text-foreground">
            Job Matches For This Roadmap
          </h3>
          <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
            Matched from {roadmap.targetRole}, roadmap skills, and missing skill gaps.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-lg px-3.5 text-xs"
            onClick={() => refreshMutation.mutate()}
            disabled={refreshMutation.isPending}
          >
            {refreshMutation.isPending ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCcw className="mr-1.5 h-3.5 w-3.5" />
            )}
            Refresh Jobs
          </Button>
          <Button asChild size="sm" className="h-9 rounded-lg px-4 text-xs shadow-sm shadow-primary/20">
            <Link href={getWorkspaceHref(workspaceBase, "jobs")}>
              View All Jobs
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {jobsQuery.isLoading ? (
          <div className="p-5">
            <CardGridLoading count={3} />
          </div>
        ) : jobs.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-muted-foreground">
            No job matches yet. Refresh jobs to generate recommendations for this roadmap.
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {jobs.slice(0, 6).map((job) => (
              <div
                key={job.id}
                className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="mb-0 text-sm font-semibold text-foreground">{job.title}</p>
                    <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {job.matchScore}% fit
                    </span>
                  </div>
                  <p className="mb-0 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground/80">{job.company}</span>
                    {job.location ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {job.location}
                      </span>
                    ) : null}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {(job.skillsMatch ?? []).slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] text-foreground/85"
                      >
                        {skill}
                      </span>
                    ))}
                    {(job.missingSkills ?? []).slice(0, 2).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                      >
                        Gap: {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="shrink-0">
                  {job.jobUrl ? (
                    <Button asChild size="sm" variant="outline" className="h-8 rounded-lg px-3.5 text-xs">
                      <a href={job.jobUrl} target="_blank" rel="noreferrer">
                        View Job
                        <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : (
                    <Button asChild size="sm" variant="outline" className="h-8 rounded-lg px-3.5 text-xs">
                      <Link href={getWorkspaceHref(workspaceBase, "jobs")}>
                        Open Tracker
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RoadmapProcessing({
  roadmap,
  elapsedMs,
  isRetrying,
  onRetry,
}: {
  roadmap: CareerRoadmap;
  elapsedMs: number;
  isRetrying?: boolean;
  onRetry?: () => void;
}) {
  const isTakingLonger = elapsedMs > 120_000;
  const retryAfterMs = getRetryAfterMs(roadmap);
  const retryLimitReached = Boolean(roadmap.retryLimitReached);
  const isCoolingDown = retryAfterMs > 0;
  const retryLabel = getRetryButtonLabel(roadmap, isRetrying);
  const retryProgress = getRetryCooldownProgress(roadmap, retryAfterMs);

  return (
    <Card className="rounded-xl border border-primary/25 bg-primary/[0.06] shadow-sm">
      <CardContent className="flex flex-col items-center justify-center gap-4 p-10 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <div>
          <p className="mb-0 text-base font-semibold text-foreground">
            Career Pilot AI is building your roadmap...
          </p>
          <p className="mb-0 mt-1.5 text-xs text-muted-foreground">
            Status: {roadmap.status}. Checking for updates automatically every 15 seconds.
          </p>
          {roadmap.failureReason && (
            <p className="mb-0 mt-2 text-xs text-primary">
              {cleanRetryMessage(roadmap.failureReason)}
            </p>
          )}
          {isCoolingDown && (
            <div className="mx-auto mt-4 h-2 w-full max-w-sm overflow-hidden rounded-full bg-background/60">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${retryProgress}%` }}
              />
            </div>
          )}
          {retryLimitReached && (
            <p className="mb-0 mt-2 text-xs text-primary">
              Retry limit reached, please try again later.
            </p>
          )}
          {isTakingLonger && (
            <p className="mb-0 mt-2 text-xs text-primary">
              AI generation is under high demand. Please wait or retry below.
            </p>
          )}
        </div>
        {(isTakingLonger || isCoolingDown || retryLimitReached) && onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            onClick={onRetry}
            disabled={isCoolingDown || retryLimitReached || isRetrying}
          >
            {isRetrying && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            {retryLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function RoadmapLoading() {
  return <PageLoading title={false} grid={true} table={false} />;
}

function RoadmapEmpty() {
  return (
    <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
      <CardContent className="p-10 text-center">
        <Route className="mx-auto mb-3 h-7 w-7 text-primary" />
        <p className="mb-0 text-sm font-semibold text-foreground">No roadmap generated yet</p>
        <p className="mb-0 mt-1.5 text-xs text-muted-foreground">
          Enter your career goals above to generate a personalized roadmap from your latest resume
          analysis.
        </p>
      </CardContent>
    </Card>
  );
}

function RoadmapIdleActiveNotice({ roadmap }: { roadmap: CareerRoadmap }) {
  return (
    <Card className="rounded-xl border border-primary/20 bg-primary/[0.06] shadow-sm">
      <CardContent className="flex items-start gap-4 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div>
          <p className="mb-0 text-sm font-semibold text-foreground">
            Previous roadmap generation is still marked {roadmap.status}
          </p>
          <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
            Fill the career goals form above to generate a fresh roadmap without waiting on the
            previous job.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function RoadmapError({
  message,
  roadmap,
  isRetrying,
  onRetry,
}: {
  message: string;
  roadmap?: CareerRoadmap;
  isRetrying?: boolean;
  onRetry?: () => void;
}) {
  const [, setRetryTick] = useState(0);
  const retryAfterMs = getRetryAfterMs(roadmap);
  const retryLimitReached =
    Boolean(roadmap?.retryLimitReached) ||
    message.toLowerCase().includes("retry limit reached");
  const retryLabel = getRetryButtonLabel(roadmap, isRetrying);

  useEffect(() => {
    if (retryAfterMs <= 0) return;
    const intervalId = window.setInterval(() => setRetryTick((v) => v + 1), 1000);
    return () => window.clearInterval(intervalId);
  }, [retryAfterMs]);

  return (
    <Card className="rounded-xl border border-destructive/25 bg-destructive/10 shadow-sm">
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center gap-2.5 text-destructive">
          <AlertCircle className="h-4 w-4" />
          <p className="mb-0 text-sm font-semibold">Roadmap unavailable</p>
        </div>
        <p className="mb-0 text-xs text-muted-foreground">{cleanRetryMessage(message)}</p>
        {retryLimitReached && (
          <p className="mb-0 text-xs text-primary">Retry limit reached, please try again later.</p>
        )}
        {onRetry && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-lg"
            onClick={onRetry}
            disabled={retryAfterMs > 0 || retryLimitReached || isRetrying}
          >
            {isRetrying && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
            {retryLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

const retryMetadataPattern =
  /\s*\[retry:availableAt=[^\];]+;attempt=\d+;limit=\d+\]\s*/;

const cleanRetryMessage = (message?: string) =>
  (message || "").replace(retryMetadataPattern, "").trim();

const getRetryAfterMs = (roadmap?: CareerRoadmap) => {
  if (!roadmap) return 0;
  if (typeof roadmap.retryAfterMs === "number") return Math.max(0, roadmap.retryAfterMs);
  if (!roadmap.retryAvailableAt) return 0;

  const retryAt = new Date(roadmap.retryAvailableAt).getTime();
  if (Number.isNaN(retryAt)) return 0;
  return Math.max(0, retryAt - Date.now());
};

const formatRetryDelay = (milliseconds: number) => {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  if (totalSeconds <= 0) return "now";

  const minutes = Math.ceil(totalSeconds / 60);
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;

  const hours = Math.ceil(minutes / 60);
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
};

const getRetryButtonLabel = (roadmap?: CareerRoadmap, isRetrying?: boolean) => {
  if (isRetrying) return "Retrying...";
  if (roadmap?.retryLimitReached) return "Retry limit reached";

  const retryAfterMs = getRetryAfterMs(roadmap);
  if (retryAfterMs > 0) return `Retry in ${formatRetryDelay(retryAfterMs)}`;

  return "Retry";
};

const getRetryCooldownProgress = (roadmap: CareerRoadmap, retryAfterMs: number) => {
  const retryAttempt = roadmap.retryAttempt ?? 1;
  const retryLimit = roadmap.retryLimit ?? 3;
  const retryAvailableAt = roadmap.retryAvailableAt
    ? new Date(roadmap.retryAvailableAt).getTime()
    : NaN;
  if (Number.isNaN(retryAvailableAt)) return 15;

  const expectedCooldownMs = retryAttempt >= retryLimit ? 60 * 60 * 1000 : 10 * 60 * 1000;
  const elapsedMs = Math.max(0, expectedCooldownMs - retryAfterMs);
  return Math.min(100, Math.max(8, (elapsedMs / expectedCooldownMs) * 100));
};

const getRoadmapGenerationErrorMessage = (message?: string) => {
  const lowerMessage = message?.toLowerCase() ?? "";

  if (lowerMessage.includes("groq_api_key") || lowerMessage.includes("groq api key")) {
    return "AI roadmap generation is not configured yet. Add your Groq API key on the backend, save the .env file, and restart the server.";
  }

  if (
    lowerMessage.includes("ai service limit") ||
    lowerMessage.includes("high demand") ||
    lowerMessage.includes("quota")
  ) {
    return "The AI service is currently experiencing high demand. Please try again later.";
  }

  return message || "Unable to start roadmap generation. Please try again.";
};
