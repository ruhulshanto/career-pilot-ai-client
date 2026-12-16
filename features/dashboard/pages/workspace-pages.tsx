"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Activity, Award, Calendar, CalendarClock, CheckCircle2, Compass, Layers, Target, Zap } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { interviewApi } from "@/services/api/interview";
import { DashboardShell } from "@/shared/components/layout/dashboard-shell";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { useWorkspaceBase } from "@/shared/hooks/use-workspace-base";
import { careerApi } from "@/services/api/career";
import {
  CareerReadinessPanel,
  CareerReadinessPanelFallback,
  CareerReadinessPanelSkeleton,
} from "@/features/career/components/career-readiness-panel";
import { DashboardActivityFeed } from "@/features/dashboard/components/dashboard-activity-feed";
import { DashboardAiJobs } from "@/features/dashboard/components/dashboard-ai-jobs";
import { DashboardError } from "@/features/dashboard/components/dashboard-error";
import { DashboardHero } from "@/features/dashboard/components/dashboard-hero";
import { DashboardInsightsPanel } from "@/features/dashboard/components/dashboard-insights-panel";
import { DashboardReminderCards } from "@/features/dashboard/components/dashboard-reminder-cards";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { DashboardSkillGaps } from "@/features/dashboard/components/dashboard-skill-gaps";
import { DashboardSummaryCards } from "@/features/dashboard/components/dashboard-summary-cards";
import { JobGoalPanel } from "@/features/dashboard/components/job-goal-panel";
import { SkillAnalysisDetail } from "@/features/dashboard/components/skill-analysis-detail";
import { InterviewHistory } from "@/features/interview/components/interview-history";
import { InterviewSimulationCard } from "@/features/interview/components/simulation-card";
import { NotificationList } from "@/features/notifications/components/notification-list";
import { onboardingApi } from "@/features/onboarding/api/onboarding-api";
import { OnboardingProgressCard } from "@/features/onboarding/components/onboarding-progress-card";
import { WalkthroughTip } from "@/features/onboarding/components/walkthrough-tip";
import { DashboardProfileCard } from "@/features/profile/components/dashboard-profile-card";
import { ResumeUploadPanel } from "@/features/resume/components/resume-upload-panel";
import { RoadmapViewer } from "@/features/roadmap/components/roadmap-viewer";
import { BillingSettings } from "@/features/settings/components/billing-settings";
import { NotificationsSettings } from "@/features/settings/components/notifications-settings";
import { ProfileForm } from "@/features/settings/components/profile-form";
import { SecurityAccount } from "@/features/settings/components/security-account";
import { SecuritySessions } from "@/features/settings/components/security-sessions";
import { SettingsSectionShell } from "@/features/settings/components/settings-section-shell";
import { useDashboardSummary } from "@/features/dashboard/hooks/use-dashboard-summary";

type UserDashboardTab = "overview" | "goals" | "activity" | "tools";

export function WorkspaceDashboardPage() {
  const user = useAuthStore((state) => state.user);
  const workspaceBase = useWorkspaceBase();
  const [activeTab, setActiveTab] = useState<UserDashboardTab>("overview");
  const { data, isLoading, isError, error, refetch, isFetching } =
    useDashboardSummary();
  const careerContextQuery = useQuery({
    queryKey: ["career-context"],
    queryFn: careerApi.getContext,
    staleTime: 30_000,
  });

  const displayName = user?.name?.split(" ")[0] || "there";

  return (
    <DashboardShell
      title="Dashboard"
      description="A concise view of your career metrics, recommended actions, and recent activity."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          {isFetching ? "Refreshing" : "Refresh"}
        </Button>
      }
    >
      {isLoading ? (
        <DashboardSkeleton />
      ) : isError || !data ? (
        <DashboardError
          message={
            (error as { message?: string } | null)?.message ??
            "The dashboard summary could not be loaded."
          }
          onRetry={() => refetch()}
        />
      ) : (
        <div className="space-y-6">
          <DashboardHero name={displayName} summary={data} />

          <OnboardingProgressCard />

          {/* Clean Tabbed Dashboard Switcher */}
          <div
            role="tablist"
            aria-label="Dashboard sections"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-1"
          >
            {(
              [
                { id: "overview", label: "Overview", icon: Layers },
                { id: "goals", label: "Goals & Skill Gaps", icon: Target },
                { id: "activity", label: "Activity & Signals", icon: Compass },
                { id: "tools", label: "Quick Actions & Profile", icon: Zap },
              ] as const
            ).map((tab) => {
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
                </button>
              );
            })}
          </div>

          {activeTab === "overview" && (
            <div className="space-y-6">
              <DashboardSummaryCards summary={data} />

              {careerContextQuery.isLoading ? (
                <CareerReadinessPanelSkeleton />
              ) : careerContextQuery.data ? (
                <CareerReadinessPanel context={careerContextQuery.data} />
              ) : (
                <CareerReadinessPanelFallback
                  onRetry={() => {
                    void careerContextQuery.refetch();
                  }}
                />
              )}
            </div>
          )}

          {activeTab === "goals" && (
            <div className="space-y-6">
              <JobGoalPanel summary={data} />
              <DashboardInsightsPanel insights={data.insights} trends={data.trends} />
              <DashboardSkillGaps gaps={data.topSkillGaps} />
            </div>
          )}

          {activeTab === "activity" && (
            <div className="space-y-6">
              <DashboardReminderCards reminders={data.reminders} />
              <div className="grid gap-6 xl:grid-cols-2">
                <DashboardActivityFeed activity={data.recentActivity} />
                <DashboardAiJobs jobs={data.processingAiJobs} />
              </div>
            </div>
          )}

          {activeTab === "tools" && (
            <div className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <ResumeUploadPanel />
                <Card>
                  <CardHeader className="flex flex-row items-center gap-3 border-b border-border/70 px-6 py-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base font-semibold">
                      Interview Practice
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center justify-center gap-4 p-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-muted/30">
                      <Activity className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <p className="mb-0 max-w-[240px] text-sm leading-6 text-muted-foreground">
                      Completed sessions feed directly into your interview
                      average and readiness score.
                    </p>
                    <Button asChild variant="outline" className="px-5">
                      <Link href={getWorkspaceHref(workspaceBase, "interview")}>
                        Start Practice
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>
              <DashboardProfileCard />
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export function WorkspaceResumePage() {
  return (
    <DashboardShell
      title="Resume Analysis"
      description="Upload your resume to surface tailored insights, ATS fit, and suggestions for higher interview conversion."
    >
      <div className="grid gap-8">
        <ResumeUploadPanel mode="center" />
      </div>
    </DashboardShell>
  );
}

export function WorkspaceRoadmapPage() {
  return (
    <DashboardShell
      title="Career Roadmap"
      description="Follow the next milestones in your professional path with clear status and priority recommendations."
    >
      <div className="grid gap-8">
        <WalkthroughTip
          title="Roadmap walkthrough"
          description="Generate a roadmap from your resume, then work the first incomplete milestone before adding more goals."
        />
        <RoadmapViewer />
      </div>
    </DashboardShell>
  );
}

export function WorkspaceInterviewPage() {
  return (
    <Suspense fallback={null}>
      <InterviewPageContent />
    </Suspense>
  );
}

function InterviewPageContent() {
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const careerContextQuery = useQuery({
    queryKey: ["career-context"],
    queryFn: careerApi.getContext,
    staleTime: 30_000,
  });
  const historyQuery = useQuery({
    queryKey: ["interviews"],
    queryFn: () => interviewApi.getHistory({ limit: 12 }),
    staleTime: 10_000,
  });

  const sessions = historyQuery.data?.data ?? [];
  const completedSessions = sessions.filter((s) => s.status === "COMPLETED");
  const scheduledCount = sessions.filter(
    (s) =>
      s.status === "SCHEDULED" &&
      Boolean(s.scheduledAt) &&
      new Date(s.scheduledAt as string).getTime() > Date.now(),
  ).length;
  const scoredSessions = completedSessions.filter(
    (s) => typeof s.score === "number" && !Number.isNaN(s.score),
  );
  const averageScore = scoredSessions.length
    ? Math.round(
        scoredSessions.reduce((acc, s) => acc + (s.score ?? 0), 0) /
          scoredSessions.length,
      )
    : Math.round(careerContextQuery.data?.interview.latestScore ?? 0);

  const topicParam = searchParams.get("topic")?.trim();
  const initialRole =
    searchParams.get("role") ??
    topicParam ??
    careerContextQuery.data?.roadmap.targetRole ??
    careerContextQuery.data?.resume.inferredTargetRole ??
    undefined;
  const initialLevel =
    searchParams.get("level") ??
    careerContextQuery.data?.roadmap.currentLevel ??
    careerContextQuery.data?.resume.experienceLevel ??
    undefined;

  return (
    <DashboardShell
      title="Interview Studio"
      description="Configure tailored mock interviews, practice in distraction-free step mode, and review AI coaching feedback."
    >
      <div className="space-y-6 pb-8">
        {/* 4-Card Interview Studio KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mb-0 text-xs font-medium text-muted-foreground">
                    Completed Sessions
                  </p>
                  <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {completedSessions.length}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <p className="mb-0 mt-3 text-xs text-muted-foreground tabular-nums">
                {sessions.length} total session{sessions.length === 1 ? "" : "s"} recorded
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mb-0 text-xs font-medium text-muted-foreground">
                    Average Score
                  </p>
                  <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {averageScore > 0 ? `${averageScore} / 100` : "—"}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Award className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${Math.max(0, Math.min(averageScore, 100))}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="mb-0 text-xs font-medium text-muted-foreground">
                    Upcoming Bookings
                  </p>
                  <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {scheduledCount}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <CalendarClock className="h-4 w-4" />
                </div>
              </div>
              <p className="mb-0 mt-3 text-xs text-muted-foreground">
                {scheduledCount > 0
                  ? "View live countdown in Session Library"
                  : "Practice anytime or book a slot"}
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="mb-0 text-xs font-medium text-muted-foreground">
                    Target Track
                  </p>
                  <p className="mb-0 mt-2 truncate text-lg font-bold tracking-tight text-foreground">
                    {initialRole || "General Practice"}
                  </p>
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Target className="h-4 w-4" />
                </div>
              </div>
              <p className="mb-0 mt-3 truncate text-xs text-muted-foreground">
                {initialLevel ? `${initialLevel} level calibration` : "Auto-detected from profile"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Studio Stage + Session Library Rail */}
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            <InterviewSimulationCard
              activeSessionId={activeSessionId}
              onSessionChange={setActiveSessionId}
              initialRole={initialRole}
              initialLevel={initialLevel}
            />
          </div>

          <div className="min-w-0">
            <InterviewHistory
              activeSessionId={activeSessionId}
              onSelectSession={setActiveSessionId}
            />
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export function WorkspaceSkillAnalysisPage() {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useDashboardSummary();

  return (
    <DashboardShell
      title="Skill Analysis"
      description="Detailed skill gaps, learning goals, progress, and resources based on your latest career signals."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          {isFetching ? "Refreshing" : "Refresh"}
        </Button>
      }
    >
      {isLoading ? (
        <DashboardSkeleton />
      ) : isError || !data ? (
        <DashboardError
          message={
            (error as { message?: string } | null)?.message ??
            "The skill analysis could not be loaded."
          }
          onRetry={() => refetch()}
        />
      ) : (
        <SkillAnalysisDetail gaps={data.topSkillGaps} />
      )}
    </DashboardShell>
  );
}

export function WorkspaceJobMatchesPage() {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useDashboardSummary();
  const markViewedMutation = useMutation({
    mutationFn: () => onboardingApi.completeStep("VIEW_JOB_MATCHES"),
  });

  useEffect(() => {
    if (!markViewedMutation.isIdle) return;
    markViewedMutation.mutate();
  }, [markViewedMutation]);

  return (
    <DashboardShell
      title="Job Matches"
      description="Review aligned jobs, track applications, and create career goals from your live career context."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          {isFetching ? "Refreshing" : "Refresh"}
        </Button>
      }
    >
      <div className="space-y-6">
        <WalkthroughTip
          title="How to use job matches"
          description="Refresh matches after resume or roadmap changes, track roles you like, then create one goal that keeps your job search focused."
        />

        {isLoading ? (
          <DashboardSkeleton />
        ) : isError || !data ? (
          <DashboardError
            message={
              (error as { message?: string } | null)?.message ??
              "Job matches could not be loaded."
            }
            onRetry={() => refetch()}
          />
        ) : (
          <div id="career-goals">
            <JobGoalPanel summary={data} />
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export function WorkspaceNotificationsPage() {
  return (
    <DashboardShell
      title="Notifications"
      description="Stay on top of system updates, signals, and alerts that impact your career plan."
    >
      <NotificationList />
    </DashboardShell>
  );
}

export function WorkspaceSettingsProfilePage() {
  return (
    <SettingsSectionShell>
      <ProfileForm />
    </SettingsSectionShell>
  );
}

export function WorkspaceSettingsNotificationsPage() {
  return (
    <SettingsSectionShell>
      <NotificationsSettings />
    </SettingsSectionShell>
  );
}

export function WorkspaceSettingsSecurityPage() {
  return (
    <SettingsSectionShell>
      <SecurityAccount />
      <SecuritySessions />
    </SettingsSectionShell>
  );
}

export function WorkspaceSettingsBillingPage() {
  return (
    <SettingsSectionShell>
      <BillingSettings />
    </SettingsSectionShell>
  );
}
