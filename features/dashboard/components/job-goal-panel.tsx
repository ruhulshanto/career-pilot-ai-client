"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Kanban,
  List,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Target,
  Trophy,
  X,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { DataPagination } from "@/shared/components/ui/data-pagination";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/shared/lib/utils";
import {
  jobsApi,
  type CareerGoal,
  type CreateApplicationPayload,
  type JobApplication,
  type JobFitAnalysis,
  type JobMatch,
  type UpdateApplicationPayload,
  type UpdateGoalPayload,
} from "@/services/api/jobs";
import { onboardingQueryKeys } from "@/features/onboarding/api/onboarding-api";
import { dashboardQueryKeys } from "../hooks/use-dashboard-summary";
import type { DashboardSummary } from "../types/dashboard";

type Props = {
  summary: DashboardSummary;
};

type JobHubTab = "matches" | "pipeline" | "analyzer" | "goals";
type MatchFilter = "ALL" | "HIGH_FIT" | "SAVED" | "UNSAVED";
type PipelineViewMode = "list" | "board";

const applicationStatuses = [
  { value: "SAVED", label: "Saved" },
  { value: "APPLIED", label: "Applied" },
  { value: "INTERVIEW_SCHEDULED", label: "Interviewing" },
  { value: "OFFER", label: "Offer" },
  { value: "REJECTED", label: "Rejected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
] as const;

const pipelineColumns = applicationStatuses.filter(
  (status) => status.value !== "WITHDRAWN",
);

const goalStatuses = [
  { value: "ACTIVE", label: "Active" },
  { value: "PAUSED", label: "Paused" },
  { value: "COMPLETED", label: "Completed" },
] as const;

const emptyManualApplication: CreateApplicationPayload = {
  title: "",
  company: "",
  location: "",
  source: "Manual Tracker",
  jobUrl: "",
  status: "SAVED",
  notes: "",
};

function statusLabel(value?: string) {
  return (
    applicationStatuses.find((status) => status.value === value)?.label ??
    goalStatuses.find((status) => status.value === value)?.label ??
    value?.replaceAll("_", " ").toLowerCase() ??
    "Unknown"
  );
}

function getStatusBadgeClass(value?: string) {
  switch (value) {
    case "OFFER":
    case "COMPLETED":
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "INTERVIEW_SCHEDULED":
    case "ACTIVE":
      return "border-primary/25 bg-primary/10 text-primary";
    case "APPLIED":
      return "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300";
    case "PAUSED":
      return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "REJECTED":
    case "WITHDRAWN":
      return "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "border-border bg-muted/60 text-muted-foreground";
  }
}

function getFitBadgeClass(score: number) {
  if (score >= 80) {
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
  }
  if (score >= 60) {
    return "border-primary/25 bg-primary/10 text-primary";
  }
  return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300";
}

function errorDescription(error: unknown) {
  return error && typeof error === "object" && "message" in error
    ? String((error as { message?: unknown }).message)
    : error instanceof Error
      ? error.message
      : "Please try again in a moment.";
}

export function JobGoalPanel({ summary }: Props) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<JobHubTab>("matches");

  // Matches state
  const [matchSearch, setMatchSearch] = useState("");
  const [matchFilter, setMatchFilter] = useState<MatchFilter>("ALL");
  const [matchPage, setMatchPage] = useState(1);
  const [matchLimit, setMatchLimit] = useState(8);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [savingLeadId, setSavingLeadId] = useState<string | null>(null);

  // Pipeline state
  const [pipelineView, setPipelineView] = useState<PipelineViewMode>("list");
  const [pipelineStatusFilter, setPipelineStatusFilter] = useState<string>("ALL");
  const [pipelineSearch, setPipelineSearch] = useState("");
  const [pipelinePage, setPipelinePage] = useState(1);
  const [pipelineLimit, setPipelineLimit] = useState(10);
  const [showAddApplication, setShowAddApplication] = useState(false);
  const [manualApplication, setManualApplication] =
    useState<CreateApplicationPayload>(emptyManualApplication);

  // Analyzer state
  const [analysisDraft, setAnalysisDraft] = useState({
    title: "",
    company: "",
    description: "",
  });
  const [analysis, setAnalysis] = useState<JobFitAnalysis | null>(null);

  // Goals state
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalDraft, setGoalDraft] = useState({
    title: "",
    progress: 0,
    status: "ACTIVE",
  });

  const refreshDashboardData = () => {
    void queryClient.invalidateQueries({ queryKey: ["jobs", "recommendations"] });
    void queryClient.invalidateQueries({ queryKey: ["jobs", "applications"] });
    void queryClient.invalidateQueries({ queryKey: ["jobs", "goals"] });
    void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.summary });
    void queryClient.invalidateQueries({ queryKey: onboardingQueryKeys.all });
  };

  const jobsQuery = useQuery<JobMatch[]>({
    queryKey: ["jobs", "recommendations"],
    queryFn: jobsApi.getRecommendations,
    initialData: summary.recommendedJobs as JobMatch[],
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
  });

  const applicationsQuery = useQuery<JobApplication[]>({
    queryKey: ["jobs", "applications"],
    queryFn: jobsApi.getApplications,
    initialData: summary.applications as JobApplication[],
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
  });

  const goalsQuery = useQuery<CareerGoal[]>({
    queryKey: ["jobs", "goals"],
    queryFn: jobsApi.getGoals,
    initialData: summary.careerGoals as CareerGoal[],
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
  });

  const refreshMutation = useMutation({
    mutationFn: jobsApi.refreshRecommendations,
    onSuccess: () => {
      refreshDashboardData();
      toast({
        variant: "success",
        title: "Search leads refreshed",
        description: "Job matches rebuilt from your latest resume and roadmap signals.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Could not refresh leads",
        description: errorDescription(error),
      });
    },
  });

  const saveLeadMutation = useMutation({
    mutationFn: (jobId: string) => {
      setSavingLeadId(jobId);
      return jobsApi.saveLead(jobId);
    },
    onSuccess: () => {
      refreshDashboardData();
      toast({
        variant: "success",
        title: "Saved to pipeline",
        description: "The role is now tracked inside your Application Pipeline.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Could not save lead",
        description: errorDescription(error),
      });
    },
    onSettled: () => setSavingLeadId(null),
  });

  const createApplicationMutation = useMutation({
    mutationFn: jobsApi.createApplication,
    onSuccess: () => {
      setManualApplication(emptyManualApplication);
      setShowAddApplication(false);
      refreshDashboardData();
      toast({
        variant: "success",
        title: "Application added",
        description: "The opportunity was added to your pipeline.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Could not add application",
        description: errorDescription(error),
      });
    },
  });

  const updateApplicationMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateApplicationPayload;
    }) => jobsApi.updateApplication(id, payload),
    onSuccess: () => {
      refreshDashboardData();
      toast({
        variant: "success",
        title: "Status updated",
        description: "Your application pipeline has been updated.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Could not update status",
        description: errorDescription(error),
      });
    },
  });

  const analyzeMutation = useMutation({
    mutationFn: jobsApi.analyzeJobDescription,
    onSuccess: (result) => {
      setAnalysis(result);
      toast({
        variant: "success",
        title: "Job fit analyzed",
        description: "Fit report computed against your resume and roadmap signals.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Could not analyze description",
        description: errorDescription(error),
      });
    },
  });

  const goalMutation = useMutation({
    mutationFn: () =>
      jobsApi.createGoal({
        title: newGoalTitle.trim(),
        nextSteps: [
          "Refresh smart search leads",
          "Track 3 aligned applications",
          "Analyze job descriptions before applying",
        ],
      }),
    onSuccess: () => {
      setNewGoalTitle("");
      refreshDashboardData();
      toast({
        variant: "success",
        title: "Career goal added",
        description: "Your job search goal is now tracked.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Could not add goal",
        description: errorDescription(error),
      });
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateGoalPayload }) =>
      jobsApi.updateGoal(id, payload),
    onSuccess: () => {
      setEditingGoalId(null);
      refreshDashboardData();
      toast({
        variant: "success",
        title: "Goal updated",
        description: "Your goal progress is saved.",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Could not update goal",
        description: errorDescription(error),
      });
    },
  });

  const jobs = jobsQuery.data ?? [];
  const applications = applicationsQuery.data ?? [];
  const goals = goalsQuery.data ?? [];

  // Summary Stats
  const avgMatchScore = jobs.length
    ? Math.round(jobs.reduce((acc, j) => acc + (j.matchScore || 0), 0) / jobs.length)
    : 0;
  const interviewingCount = applications.filter(
    (a) => a.status === "INTERVIEW_SCHEDULED",
  ).length;
  const offerCount = applications.filter((a) => a.status === "OFFER").length;
  const avgGoalProgress = goals.length
    ? Math.round(goals.reduce((acc, g) => acc + (g.progress || 0), 0) / goals.length)
    : 0;

  // Filtered Matches
  const filteredJobs = useMemo(() => {
    const q = matchSearch.trim().toLowerCase();
    return jobs.filter((job) => {
      if (matchFilter === "HIGH_FIT" && job.matchScore < 80) return false;
      if (matchFilter === "SAVED" && !job.applicationStatus) return false;
      if (matchFilter === "UNSAVED" && Boolean(job.applicationStatus)) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        (job.location ?? "").toLowerCase().includes(q) ||
        (job.skillsMatch ?? []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [jobs, matchFilter, matchSearch]);

  const paginatedJobs = useMemo(() => {
    const start = (matchPage - 1) * matchLimit;
    return filteredJobs.slice(start, start + matchLimit);
  }, [filteredJobs, matchPage, matchLimit]);

  const activeJob = useMemo(() => {
    if (filteredJobs.length === 0) return null;
    if (selectedJobId) {
      const found = filteredJobs.find((item) => item.id === selectedJobId);
      if (found) return found;
    }
    return filteredJobs[0] ?? null;
  }, [filteredJobs, selectedJobId]);

  // Filtered Pipeline Applications
  const filteredApplications = useMemo(() => {
    const q = pipelineSearch.trim().toLowerCase();
    return applications.filter((app) => {
      if (pipelineStatusFilter !== "ALL" && app.status !== pipelineStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.company.toLowerCase().includes(q) ||
        (app.location ?? "").toLowerCase().includes(q)
      );
    });
  }, [applications, pipelineStatusFilter, pipelineSearch]);

  const paginatedApplications = useMemo(() => {
    const start = (pipelinePage - 1) * pipelineLimit;
    return filteredApplications.slice(start, start + pipelineLimit);
  }, [filteredApplications, pipelinePage, pipelineLimit]);

  const applicationsByStatus = useMemo(
    () =>
      pipelineColumns.map((column) => ({
        ...column,
        applications: filteredApplications.filter(
          (application) => application.status === column.value,
        ),
      })),
    [filteredApplications],
  );

  const canCreateApplication =
    manualApplication.title.trim().length >= 2 &&
    manualApplication.company.trim().length >= 2;
  const canAnalyze = analysisDraft.description.trim().length >= 20;

  const startEditingGoal = (goal: CareerGoal) => {
    setEditingGoalId(goal.id);
    setGoalDraft({
      title: goal.title,
      progress: goal.progress,
      status: goal.status,
    });
  };

  const saveGoal = (goal: CareerGoal) => {
    updateGoalMutation.mutate({
      id: goal.id,
      payload: {
        title: goalDraft.title.trim() || goal.title,
        progress: goalDraft.progress,
        status: goalDraft.progress >= 100 ? "COMPLETED" : goalDraft.status,
      },
    });
  };

  const handleAnalyzeRoleShortcut = (job: JobMatch) => {
    setAnalysisDraft((prev) => ({
      ...prev,
      title: job.title,
      company: job.company,
    }));
    setActiveTab("analyzer");
  };

  const tabs: Array<{
    id: JobHubTab;
    label: string;
    icon: typeof FileSearch;
    badge?: number;
  }> = [
    { id: "matches", label: "Job Matches", icon: FileSearch, badge: jobs.length },
    {
      id: "pipeline",
      label: "Application Pipeline",
      icon: BriefcaseBusiness,
      badge: applications.length,
    },
    { id: "analyzer", label: "Resume vs JD Fit", icon: BarChart3 },
    { id: "goals", label: "Career Goals", icon: Target, badge: goals.length },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* 1. 4-Card KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Recommended Leads
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {jobs.length}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Sparkles className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground tabular-nums">
              {jobs.length > 0 ? `${avgMatchScore}% average role fit` : "Refresh to generate leads"}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Tracked Applications
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {applications.length}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <BriefcaseBusiness className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground tabular-nums">
              {interviewingCount} interviewing ·{" "}
              {applications.filter((a) => a.status === "APPLIED").length} applied
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Active Offers
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {offerCount}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Trophy className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 text-xs text-muted-foreground">
              {offerCount > 0 ? "Offers received in pipeline" : "Keep advancing interviews"}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  Career Goals
                </p>
                <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {goals.length}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Target className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/15">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${avgGoalProgress}%` }}
                />
              </div>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {avgGoalProgress}%
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 2. Primary Navigation Tabs & Refresh Trigger */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Job hub sections"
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

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refreshMutation.mutate()}
          disabled={refreshMutation.isPending}
          className="h-9 self-start rounded-lg px-3.5 text-xs font-medium sm:self-auto"
        >
          {refreshMutation.isPending ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          )}
          Refresh Job Leads
        </Button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: JOB MATCHES (Master-Detail Split Workbench)                    */}
      {/* ===================================================================== */}
      {activeTab === "matches" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "All Leads", count: jobs.length },
                  {
                    id: "HIGH_FIT",
                    label: "80%+ Fit",
                    count: jobs.filter((j) => j.matchScore >= 80).length,
                  },
                  {
                    id: "SAVED",
                    label: "Saved",
                    count: jobs.filter((j) => Boolean(j.applicationStatus)).length,
                  },
                  {
                    id: "UNSAVED",
                    label: "New",
                    count: jobs.filter((j) => !j.applicationStatus).length,
                  },
                ] as Array<{ id: MatchFilter; label: string; count: number }>
              ).map((filter) => {
                const isActive = matchFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => {
                      setMatchFilter(filter.id);
                      setMatchPage(1);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      isActive
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-transparent bg-muted/50 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{filter.label}</span>
                    <span className="tabular-nums opacity-80">{filter.count}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full xl:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={matchSearch}
                onChange={(event) => {
                  setMatchSearch(event.target.value);
                  setMatchPage(1);
                }}
                placeholder="Search role, company, or skill..."
                className="h-9 rounded-lg bg-background pl-9 pr-8 text-sm"
              />
              {matchSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setMatchSearch("");
                    setMatchPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {filteredJobs.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                  <FileSearch className="h-5 w-5" />
                </div>
                <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                  {jobs.length === 0 ? "No job search leads yet" : "No roles match your filters"}
                </p>
                <p className="mb-0 mt-1 max-w-md text-xs text-muted-foreground">
                  {jobs.length === 0
                    ? "Refresh leads after uploading a CV or generating a roadmap to unlock personalized search targets."
                    : "Try clearing the search query or selecting a different filter tab."}
                </p>
                {jobs.length === 0 && (
                  <Button
                    type="button"
                    size="sm"
                    className="mt-5 rounded-lg"
                    onClick={() => refreshMutation.mutate()}
                    disabled={refreshMutation.isPending}
                  >
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                    Generate Job Leads
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)] divide-y divide-border/70 lg:divide-x lg:divide-y-0">
                {/* Left Column: Clean Flat Job Lead List */}
                <div className="flex min-w-0 flex-col justify-between">
                  <div className="divide-y divide-border/60">
                    {paginatedJobs.map((job) => {
                      const isSelected = activeJob?.id === job.id;
                      const isSaved = Boolean(job.applicationStatus);

                      return (
                        <button
                          key={job.id}
                          type="button"
                          onClick={() => setSelectedJobId(job.id)}
                          className={cn(
                            "flex w-full flex-col gap-2.5 border-l-2 px-5 py-4 text-left transition-colors",
                            isSelected
                              ? "border-l-primary bg-primary/[0.05]"
                              : "border-l-transparent hover:bg-muted/35",
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="mb-0 truncate text-sm font-semibold text-foreground">
                                {job.title}
                              </p>
                              <p className="mb-0 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                                <span className="font-medium text-foreground/80">
                                  {job.company}
                                </span>
                                {job.location ? (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {job.location}
                                  </span>
                                ) : null}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              {isSaved && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                                  <BookmarkCheck className="h-3 w-3" />
                                  Saved
                                </span>
                              )}
                              <span
                                className={cn(
                                  "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                                  getFitBadgeClass(job.matchScore),
                                )}
                              >
                                {job.matchScore}% fit
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              {job.sourceLabel}
                            </span>
                            {(job.skillsMatch ?? []).slice(0, 3).map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                              >
                                {skill}
                              </span>
                            ))}
                            {(job.missingSkills ?? []).length > 0 && (
                              <span className="text-[11px] text-muted-foreground">
                                · {job.missingSkills.length} gap
                                {job.missingSkills.length === 1 ? "" : "s"}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {filteredJobs.length > matchLimit && (
                    <div className="border-t border-border/70 px-5 py-3">
                      <DataPagination
                        page={matchPage}
                        limit={matchLimit}
                        total={filteredJobs.length}
                        itemLabel="roles"
                        onPageChange={setMatchPage}
                        onLimitChange={(nextLimit) => {
                          setMatchLimit(nextLimit);
                          setMatchPage(1);
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Right Column: Rich Job Fit & Action Inspector */}
                <div className="flex min-w-0 flex-col bg-muted/[0.15]">
                  {activeJob ? (
                    <div className="flex flex-1 flex-col divide-y divide-border/70">
                      {/* Header & Actions */}
                      <div className="space-y-4 p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                            {activeJob.sourceLabel}
                          </span>
                          {activeJob.isSearchAssistant && (
                            <span className="rounded-full border border-border/60 bg-muted/50 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                              Verified search link
                            </span>
                          )}
                          <span
                            className={cn(
                              "ml-auto rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                              getFitBadgeClass(activeJob.matchScore),
                            )}
                          >
                            {activeJob.matchScore}% match
                          </span>
                        </div>

                        <div>
                          <h3 className="mb-0 text-lg font-semibold text-foreground">
                            {activeJob.title}
                          </h3>
                          <p className="mb-0 mt-1 text-xs text-muted-foreground">
                            {activeJob.company}
                            {activeJob.location ? ` · ${activeJob.location}` : ""}
                          </p>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-primary/15">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, activeJob.matchScore))}%` }}
                          />
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            type="button"
                            size="sm"
                            variant={activeJob.applicationStatus ? "outline" : "default"}
                            disabled={
                              Boolean(activeJob.applicationStatus) ||
                              savingLeadId === activeJob.id
                            }
                            onClick={() => saveLeadMutation.mutate(activeJob.id)}
                            className="h-9 flex-1 rounded-lg text-xs"
                          >
                            {savingLeadId === activeJob.id ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : activeJob.applicationStatus ? (
                              <BookmarkCheck className="mr-1.5 h-3.5 w-3.5 text-primary" />
                            ) : (
                              <Bookmark className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            {activeJob.applicationStatus ? "Saved in Pipeline" : "Save to Pipeline"}
                          </Button>

                          {activeJob.jobUrl && (
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="h-9 rounded-lg px-3.5 text-xs"
                            >
                              <a href={activeJob.jobUrl} target="_blank" rel="noreferrer">
                                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                                Open Search
                              </a>
                            </Button>
                          )}

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleAnalyzeRoleShortcut(activeJob)}
                            className="h-9 rounded-lg px-3.5 text-xs"
                          >
                            <BarChart3 className="mr-1.5 h-3.5 w-3.5 text-primary" />
                            Compare JD
                          </Button>
                        </div>
                      </div>

                      {/* Skill Match vs Gaps */}
                      <div className="space-y-4 p-5">
                        <div className="space-y-2">
                          <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Matched Skills
                          </p>
                          {(activeJob.skillsMatch ?? []).length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {activeJob.skillsMatch.map((skill) => (
                                <span
                                  key={skill}
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                                >
                                  <Check className="h-3 w-3" />
                                  {skill}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="mb-0 text-xs text-muted-foreground">
                              No direct skill overlap listed yet.
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Missing / Priority Gaps
                          </p>
                          {(activeJob.missingSkills ?? []).length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {activeJob.missingSkills.map((skill) => (
                                <span
                                  key={skill}
                                  className="inline-flex items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="mb-0 text-xs text-muted-foreground">
                              No major missing skills flagged for this role.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Reasons & Prep Tips */}
                      <div className="space-y-4 p-5">
                        <div className="space-y-2">
                          <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Why This Role Fits
                          </p>
                          <ul className="space-y-1.5">
                            {(activeJob.matchReasons?.length
                              ? activeJob.matchReasons
                              : ["Aligned with your latest CV and roadmap profile."]
                            )
                              .slice(0, 3)
                              .map((reason) => (
                                <li
                                  key={reason}
                                  className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
                                >
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                                  <span>{reason}</span>
                                </li>
                              ))}
                          </ul>
                        </div>

                        <div className="space-y-2">
                          <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Before You Apply
                          </p>
                          <ul className="space-y-1.5">
                            {(activeJob.recommendedImprovements?.length
                              ? activeJob.recommendedImprovements
                              : [
                                  "Open the live search link, compare exact posting requirements, and tailor your top resume bullets.",
                                ]
                            )
                              .slice(0, 3)
                              .map((tip) => (
                                <li
                                  key={tip}
                                  className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"
                                >
                                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/80" />
                                  <span>{tip}</span>
                                </li>
                              ))}
                          </ul>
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

      {/* ===================================================================== */}
      {/* TAB 2: APPLICATION PIPELINE (List & Board Toggle + Collapsible Add)   */}
      {/* ===================================================================== */}
      {activeTab === "pipeline" && (
        <div className="space-y-4">
          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPipelineStatusFilter("ALL");
                      setPipelinePage(1);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      pipelineStatusFilter === "ALL"
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-transparent bg-muted/50 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>All</span>
                    <span className="tabular-nums opacity-80">{applications.length}</span>
                  </button>

                  {pipelineColumns.map((col) => {
                    const count = applications.filter((a) => a.status === col.value).length;
                    const active = pipelineStatusFilter === col.value;
                    return (
                      <button
                        key={col.value}
                        type="button"
                        onClick={() => {
                          setPipelineStatusFilter(col.value);
                          setPipelinePage(1);
                        }}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "border-primary/30 bg-primary/10 text-primary"
                            : "border-transparent bg-muted/50 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <span>{col.label}</span>
                        <span className="tabular-nums opacity-80">{count}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={pipelineSearch}
                      onChange={(event) => {
                        setPipelineSearch(event.target.value);
                        setPipelinePage(1);
                      }}
                      placeholder="Filter applications..."
                      className="h-9 rounded-lg bg-background pl-9 pr-8 text-sm"
                    />
                    {pipelineSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setPipelineSearch("");
                          setPipelinePage(1);
                        }}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* List / Board Switcher */}
                  <div className="inline-flex items-center rounded-lg border border-border/70 bg-muted/40 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPipelineView("list")}
                      aria-label="List view"
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                        pipelineView === "list"
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <List className="h-3.5 w-3.5" />
                      List
                    </button>
                    <button
                      type="button"
                      onClick={() => setPipelineView("board")}
                      aria-label="Board view"
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                        pipelineView === "board"
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Kanban className="h-3.5 w-3.5" />
                      Board
                    </button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowAddApplication((open) => !open)}
                    className="h-9 rounded-lg px-3.5 text-xs font-semibold shadow-sm shadow-primary/20"
                  >
                    {showAddApplication ? (
                      <>
                        <X className="mr-1.5 h-3.5 w-3.5" />
                        Close Form
                      </>
                    ) : (
                      <>
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                        Track New Role
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Collapsible Manual Application Composer */}
              {showAddApplication && (
                <div className="mt-2 rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="mb-0 text-sm font-semibold text-foreground">
                        Add External Job Application
                      </p>
                      <p className="mb-0 text-xs text-muted-foreground">
                        Track postings found on LinkedIn, company career sites, or referrals.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Input
                      value={manualApplication.title}
                      onChange={(e) =>
                        setManualApplication({ ...manualApplication, title: e.target.value })
                      }
                      placeholder="Role title *"
                      className="h-9 bg-background text-sm"
                    />
                    <Input
                      value={manualApplication.company}
                      onChange={(e) =>
                        setManualApplication({ ...manualApplication, company: e.target.value })
                      }
                      placeholder="Company *"
                      className="h-9 bg-background text-sm"
                    />
                    <Input
                      value={manualApplication.location}
                      onChange={(e) =>
                        setManualApplication({ ...manualApplication, location: e.target.value })
                      }
                      placeholder="Location (e.g. Remote)"
                      className="h-9 bg-background text-sm"
                    />
                    <Input
                      value={manualApplication.jobUrl}
                      onChange={(e) =>
                        setManualApplication({ ...manualApplication, jobUrl: e.target.value })
                      }
                      placeholder="Job posting URL"
                      className="h-9 bg-background text-sm"
                    />
                    <select
                      className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
                      value={manualApplication.status}
                      onChange={(e) =>
                        setManualApplication({ ...manualApplication, status: e.target.value })
                      }
                      title="Initial application status"
                    >
                      {applicationStatuses.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                    <Input
                      value={manualApplication.source}
                      onChange={(e) =>
                        setManualApplication({ ...manualApplication, source: e.target.value })
                      }
                      placeholder="Source (e.g. LinkedIn)"
                      className="h-9 bg-background text-sm"
                    />
                  </div>
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                      value={manualApplication.notes}
                      onChange={(e) =>
                        setManualApplication({ ...manualApplication, notes: e.target.value })
                      }
                      placeholder="Optional notes, recruiter name, or interview prep reminders..."
                      className="h-9 flex-1 bg-background text-sm"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="h-9 shrink-0 rounded-lg px-4 text-xs"
                      disabled={!canCreateApplication || createApplicationMutation.isPending}
                      onClick={() =>
                        createApplicationMutation.mutate({
                          ...manualApplication,
                          title: manualApplication.title.trim(),
                          company: manualApplication.company.trim(),
                          location: manualApplication.location?.trim() || undefined,
                          source: manualApplication.source?.trim() || "Manual Tracker",
                          jobUrl: manualApplication.jobUrl?.trim() || undefined,
                          notes: manualApplication.notes?.trim() || undefined,
                        })
                      }
                    >
                      {createApplicationMutation.isPending ? (
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      Save Application
                    </Button>
                  </div>
                </div>
              )}
            </CardHeader>

            <CardContent className="p-0">
              {filteredApplications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <BriefcaseBusiness className="h-5 w-5" />
                  </div>
                  <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                    {applications.length === 0
                      ? "Your application pipeline is empty"
                      : "No tracked applications match your filters"}
                  </p>
                  <p className="mb-0 mt-1 max-w-md text-xs text-muted-foreground">
                    Save any role from Job Matches or click &ldquo;Track New Role&rdquo; to add an
                    external posting.
                  </p>
                </div>
              ) : pipelineView === "list" ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-border/70 bg-muted/35 text-xs font-medium text-muted-foreground">
                          <th className="px-5 py-3 font-medium">Role & Company</th>
                          <th className="px-4 py-3 font-medium">Source</th>
                          <th className="px-4 py-3 font-medium">Stage</th>
                          <th className="px-4 py-3 font-medium">Notes</th>
                          <th className="px-5 py-3 text-right font-medium">Posting</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {paginatedApplications.map((app) => (
                          <tr key={app.id} className="transition-colors hover:bg-muted/20">
                            <td className="px-5 py-3.5 align-middle">
                              <p className="mb-0 font-semibold text-foreground">{app.title}</p>
                              <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                                {app.company}
                                {app.location ? ` · ${app.location}` : ""}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <span className="inline-flex rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
                                {app.sourceLabel || app.source || "Manual"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <select
                                className={cn(
                                  "h-8 rounded-lg border px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring",
                                  getStatusBadgeClass(app.status),
                                )}
                                value={app.status}
                                disabled={updateApplicationMutation.isPending}
                                onChange={(e) =>
                                  updateApplicationMutation.mutate({
                                    id: app.id,
                                    payload: { status: e.target.value },
                                  })
                                }
                                title="Change application stage"
                              >
                                {applicationStatuses.map((status) => (
                                  <option
                                    key={status.value}
                                    value={status.value}
                                    className="bg-background text-foreground"
                                  >
                                    {status.label}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="max-w-xs px-4 py-3.5 align-middle">
                              <p className="mb-0 truncate text-xs text-muted-foreground">
                                {app.notes || "—"}
                              </p>
                            </td>
                            <td className="px-5 py-3.5 text-right align-middle">
                              {app.jobUrl ? (
                                <a
                                  href={app.jobUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                  Open
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span className="text-xs text-muted-foreground">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {filteredApplications.length > pipelineLimit && (
                    <div className="border-t border-border/70 px-5 py-3">
                      <DataPagination
                        page={pipelinePage}
                        limit={pipelineLimit}
                        total={filteredApplications.length}
                        itemLabel="applications"
                        onPageChange={setPipelinePage}
                        onLimitChange={(nextLimit) => {
                          setPipelineLimit(nextLimit);
                          setPipelinePage(1);
                        }}
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="grid gap-4 p-5 [grid-template-columns:repeat(auto-fit,minmax(230px,1fr))]">
                  {applicationsByStatus.map((column) => (
                    <div
                      key={column.value}
                      className="min-w-0 rounded-xl border border-border/70 bg-muted/20 p-3"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h3 className="mb-0 min-w-0 truncate text-xs font-semibold uppercase tracking-wider text-foreground">
                          {column.label}
                        </h3>
                        <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                          {column.applications.length}
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {column.applications.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-border/70 bg-background/40 px-3 py-5 text-center text-xs text-muted-foreground">
                            No {column.label.toLowerCase()} roles
                          </div>
                        ) : (
                          column.applications.map((app) => (
                            <div
                              key={app.id}
                              className="min-w-0 space-y-2 rounded-lg border border-border/70 bg-card p-3 shadow-xs"
                            >
                              <div>
                                <p className="mb-0 line-clamp-2 text-sm font-semibold text-foreground">
                                  {app.title}
                                </p>
                                <p className="mb-0 mt-0.5 truncate text-xs text-muted-foreground">
                                  {app.company}
                                </p>
                              </div>
                              <select
                                className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
                                value={app.status}
                                disabled={updateApplicationMutation.isPending}
                                onChange={(e) =>
                                  updateApplicationMutation.mutate({
                                    id: app.id,
                                    payload: { status: e.target.value },
                                  })
                                }
                                title="Change application stage"
                              >
                                {applicationStatuses.map((status) => (
                                  <option key={status.value} value={status.value}>
                                    {status.label}
                                  </option>
                                ))}
                              </select>
                              {app.jobUrl && (
                                <a
                                  href={app.jobUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                >
                                  Open posting
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: RESUME VS JOB DESCRIPTION FIT ANALYZER                         */}
      {/* ===================================================================== */}
      {activeTab === "analyzer" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <div className="grid divide-y divide-border/70 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
            {/* Left Input Form */}
            <div className="space-y-4 p-5 sm:p-6">
              <div>
                <h3 className="mb-0 text-base font-semibold text-foreground">
                  Resume vs Job Description
                </h3>
                <p className="mb-0 mt-1 text-xs text-muted-foreground">
                  Paste any live job posting to calculate your ATS match percentage and skill gaps
                  before applying.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  value={analysisDraft.title}
                  onChange={(e) =>
                    setAnalysisDraft((draft) => ({ ...draft, title: e.target.value }))
                  }
                  placeholder="Target role title"
                  className="h-9 bg-background text-sm"
                />
                <Input
                  value={analysisDraft.company}
                  onChange={(e) =>
                    setAnalysisDraft((draft) => ({ ...draft, company: e.target.value }))
                  }
                  placeholder="Company name"
                  className="h-9 bg-background text-sm"
                />
              </div>

              <textarea
                value={analysisDraft.description}
                onChange={(e) =>
                  setAnalysisDraft((draft) => ({ ...draft, description: e.target.value }))
                }
                placeholder="Paste the full job description here (minimum 20 characters)..."
                className="min-h-56 w-full rounded-lg border border-input bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  onClick={() => analyzeMutation.mutate(analysisDraft)}
                  disabled={!canAnalyze || analyzeMutation.isPending}
                  className="h-9 rounded-lg px-5 text-xs font-semibold shadow-sm shadow-primary/20"
                >
                  {analyzeMutation.isPending ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <BarChart3 className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Analyze Job Fit
                </Button>
                {(analysisDraft.title || analysisDraft.company || analysisDraft.description) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg px-3 text-xs"
                    onClick={() => {
                      setAnalysisDraft({ title: "", company: "", description: "" });
                      setAnalysis(null);
                    }}
                  >
                    Clear
                  </Button>
                )}
              </div>
            </div>

            {/* Right Analysis Output */}
            <div className="flex flex-col justify-center bg-muted/[0.15] p-5 sm:p-6">
              {analysis ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-4">
                    <div>
                      <p className="mb-0 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Computed ATS Fit
                      </p>
                      <p className="mb-0 mt-0.5 text-sm font-semibold text-foreground">
                        {analysisDraft.title || "Target Posting"}
                        {analysisDraft.company ? ` · ${analysisDraft.company}` : ""}
                      </p>
                    </div>
                    <span className="text-3xl font-bold tracking-tight text-primary tabular-nums">
                      {analysis.atsMatchPercent}%
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-primary/15">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${analysis.atsMatchPercent}%` }}
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Matching Strengths
                      </p>
                      <ul className="space-y-1">
                        {(analysis.matchingStrengths.length
                          ? analysis.matchingStrengths
                          : ["No strong keyword overlap detected yet."]
                        )
                          .slice(0, 4)
                          .map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span>{item}</span>
                            </li>
                          ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Missing Skills
                      </p>
                      <ul className="space-y-1">
                        {(analysis.missingSkills.length
                          ? analysis.missingSkills
                          : ["No major missing skill requirements flagged."]
                        )
                          .slice(0, 4)
                          .map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"
                            >
                              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                              <span>{item}</span>
                            </li>
                          ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Recommended Improvements
                      </p>
                      <ul className="space-y-1">
                        {(analysis.recommendedImprovements.length
                          ? analysis.recommendedImprovements
                          : ["Tailor your resume summary and project metrics to this role."]
                        )
                          .slice(0, 3)
                          .map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"
                            >
                              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                              <span>{item}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                    Instant Job Fit Report
                  </p>
                  <p className="mb-0 mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    Paste a job description on the left to see your ATS alignment score, matched
                    strengths, and missing keywords.
                  </p>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: CAREER GOALS TRACKER                                           */}
      {/* ===================================================================== */}
      {activeTab === "goals" && (
        <CareerGoalsSection
          goals={goals}
          newGoalTitle={newGoalTitle}
          setNewGoalTitle={setNewGoalTitle}
          canCreateGoal={newGoalTitle.trim().length >= 3}
          createGoal={() => goalMutation.mutate()}
          createPending={goalMutation.isPending}
          editingGoalId={editingGoalId}
          goalDraft={goalDraft}
          setGoalDraft={setGoalDraft}
          startEditingGoal={startEditingGoal}
          cancelEditing={() => setEditingGoalId(null)}
          saveGoal={saveGoal}
          updatePending={updateGoalMutation.isPending}
        />
      )}
    </div>
  );
}

function CareerGoalsSection({
  goals,
  newGoalTitle,
  setNewGoalTitle,
  canCreateGoal,
  createGoal,
  createPending,
  editingGoalId,
  goalDraft,
  setGoalDraft,
  startEditingGoal,
  cancelEditing,
  saveGoal,
  updatePending,
}: {
  goals: CareerGoal[];
  newGoalTitle: string;
  setNewGoalTitle: (value: string) => void;
  canCreateGoal: boolean;
  createGoal: () => void;
  createPending: boolean;
  editingGoalId: string | null;
  goalDraft: { title: string; progress: number; status: string };
  setGoalDraft: Dispatch<
    SetStateAction<{ title: string; progress: number; status: string }>
  >;
  startEditingGoal: (goal: CareerGoal) => void;
  cancelEditing: () => void;
  saveGoal: (goal: CareerGoal) => void;
  updatePending: boolean;
}) {
  return (
    <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="mb-0 text-base font-semibold text-foreground">Career Goals</h3>
          <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
            Tie your weekly job search targets directly to pipeline activity and skill readiness.
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Input
            value={newGoalTitle}
            onChange={(event) => setNewGoalTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && canCreateGoal && !createPending) {
                event.preventDefault();
                createGoal();
              }
            }}
            placeholder="Add a focused career goal..."
            className="h-9 w-full bg-background text-sm sm:w-72"
          />
          <Button
            type="button"
            size="sm"
            onClick={createGoal}
            disabled={!canCreateGoal || createPending}
            className="h-9 shrink-0 rounded-lg px-4 text-xs font-semibold shadow-sm shadow-primary/20"
          >
            {createPending ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="mr-1.5 h-3.5 w-3.5" />
            )}
            Add Goal
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {goals.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <Target className="h-5 w-5" />
            </div>
            <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
              No active career goals yet
            </p>
            <p className="mb-0 mt-1 max-w-md text-xs text-muted-foreground">
              Add one measurable goal above (e.g., &ldquo;Apply to 10 Senior Frontend roles this
              month&rdquo;) to keep your search focused.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {goals.map((goal) => {
              const isEditing = editingGoalId === goal.id;
              const currentStatus = isEditing ? goalDraft.status : goal.status;
              const currentProgress = isEditing ? goalDraft.progress : goal.progress;

              return (
                <div key={goal.id} className="space-y-3 px-5 py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1 space-y-2">
                        {isEditing ? (
                          <Input
                            value={goalDraft.title}
                            onChange={(e) =>
                              setGoalDraft((draft) => ({ ...draft, title: e.target.value }))
                            }
                            className="h-9 bg-background text-sm"
                          />
                        ) : (
                          <p className="mb-0 text-sm font-semibold text-foreground">{goal.title}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <span
                            className={cn(
                              "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              getStatusBadgeClass(currentStatus),
                            )}
                          >
                            {statusLabel(currentStatus)}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {currentProgress}% complete
                          </span>
                        </div>

                        <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-primary/15">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${currentProgress}%` }}
                          />
                        </div>

                        {isEditing && (
                          <div className="grid max-w-md gap-2 pt-2 sm:grid-cols-[1fr_140px] sm:items-center">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={goalDraft.progress}
                              onChange={(e) =>
                                setGoalDraft((draft) => ({
                                  ...draft,
                                  progress: Number(e.target.value),
                                }))
                              }
                              className="w-full accent-primary"
                              aria-label="Goal progress percentage"
                            />
                            <select
                              className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
                              title="Change goal status"
                              value={goalDraft.status}
                              onChange={(e) =>
                                setGoalDraft((draft) => ({ ...draft, status: e.target.value }))
                              }
                            >
                              {goalStatuses.map((status) => (
                                <option key={status.value} value={status.value}>
                                  {status.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pl-7 sm:pl-0">
                      {isEditing ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="default"
                            className="h-8 rounded-lg px-3 text-xs"
                            disabled={updatePending}
                            onClick={() => saveGoal(goal)}
                          >
                            <Save className="mr-1 h-3.5 w-3.5" />
                            Save
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 rounded-lg px-2.5 text-xs"
                            onClick={cancelEditing}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 rounded-lg px-3 text-xs"
                          onClick={() => startEditingGoal(goal)}
                        >
                          <Pencil className="mr-1.5 h-3.5 w-3.5" />
                          Update
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
