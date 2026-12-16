"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Bell,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  Cloud,
  Database,
  FileText,
  GitBranch,
  Layers,
  Loader2,
  RefreshCw,
  Route,
  Server,
  ShieldAlert,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";

import { DashboardError } from "@/features/dashboard/components/dashboard-error";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { adminApi, type AdminDashboard as AdminDashboardData } from "@/services/api/admin";
import { cn } from "@/shared/lib/utils";
import { useToast } from "@/shared/hooks/use-toast";

type AdminTab = "overview" | "ai" | "health" | "activity";
type ActivityStreamKey = "users" | "ai" | "failures" | "notifications";

const platformMetricCards = [
  { key: "totalUsers", label: "Total Users", icon: Users },
  { key: "activeUsers", label: "Active Users", icon: Activity },
  { key: "resumesAnalyzed", label: "Resumes Analyzed", icon: FileText },
  { key: "roadmapsGenerated", label: "Roadmaps Generated", icon: Route },
  { key: "interviewsCompleted", label: "Interviews Completed", icon: Video },
  { key: "jobApplications", label: "Job Applications", icon: BriefcaseBusiness },
  { key: "notificationsSent", label: "Notifications Sent", icon: Bell },
] as const;

function getStatusBadgeClass(status: string) {
  switch (status.toLowerCase()) {
    case "online":
    case "healthy":
    case "completed":
    case "verified":
    case "sent":
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "degraded":
    case "pending":
    case "processing":
      return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "offline":
    case "failed":
    case "unverified":
      return "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "border-border bg-muted/60 text-muted-foreground";
  }
}

export function AdminDashboard() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [activityStream, setActivityStream] = useState<ActivityStreamKey>("users");

  const query = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: adminApi.dashboard,
    refetchInterval: 30_000,
  });

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError || !query.data) {
    return (
      <DashboardError
        message={
          (query.error as { message?: string })?.message ??
          "Admin dashboard data could not be loaded."
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  const data = query.data;
  const totalFailed = data.monitoring.failedJobs;
  const issueCount =
    totalFailed +
    data.monitoring.environment.warnings.length +
    (data.monitoring.database.schema?.missing?.length ?? 0);

  const summaryItems = [
    {
      label: "Total Users",
      value: formatNumber(data.cards.totalUsers),
      detail: `${formatNumber(data.cards.activeUsers)} active accounts`,
      icon: Users,
    },
    {
      label: "AI Executions",
      value: formatNumber(data.aiUsage.totalRequests),
      detail: `${formatNumber(data.aiUsage.failedRequests)} failed · ${formatNumber(data.aiUsage.totalTokens)} tokens`,
      icon: Bot,
    },
    {
      label: "Career Activity",
      value: formatNumber(data.cards.resumesAnalyzed + data.cards.roadmapsGenerated),
      detail: `${formatNumber(data.cards.jobApplications)} apps · ${formatNumber(data.cards.interviewsCompleted)} interviews`,
      icon: BriefcaseBusiness,
    },
    {
      label: "System Health",
      value: data.monitoring.systemStatus,
      detail: `${formatDuration(data.monitoring.uptimeSeconds)} uptime · ${totalFailed} failed jobs`,
      icon: ShieldAlert,
      capitalize: true,
    },
  ];

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: LucideIcon;
    badge?: number | string;
  }> = [
    { id: "overview", label: "Overview & Trends", icon: Layers },
    { id: "ai", label: "AI & Telemetry", icon: Bot },
    {
      id: "health",
      label: "System & Queues",
      icon: Server,
      badge: issueCount > 0 ? issueCount : undefined,
    },
    {
      id: "activity",
      label: "Recent Activity",
      icon: Activity,
      badge:
        data.tables.newestUsers.length +
        data.tables.recentAiJobs.length +
        data.tables.recentFailures.length +
        data.tables.recentNotifications.length,
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Top Status & Sync Strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium capitalize",
              getStatusBadgeClass(data.monitoring.systemStatus),
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                data.monitoring.systemStatus === "online" ? "bg-emerald-500" : "bg-amber-500",
              )}
            />
            Platform {data.monitoring.systemStatus}
          </span>
          <span className="tabular-nums">
            Updated{" "}
            {new Date(data.generatedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            · Auto-refresh 30s
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className="h-9 self-start rounded-lg px-3 text-xs font-medium sm:self-auto"
        >
          <RefreshCw
            className={cn("mr-1.5 h-3.5 w-3.5", query.isFetching && "animate-spin")}
          />
          Refresh Snapshot
        </Button>
      </div>

      {/* Top 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryItems.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.label}
              className="rounded-xl border border-border/70 bg-card shadow-sm"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="mb-0 text-xs font-medium text-muted-foreground">
                      {item.label}
                    </p>
                    <p
                      className={cn(
                        "mb-0 mt-2 truncate text-2xl font-bold tracking-tight text-foreground tabular-nums",
                        item.capitalize && "capitalize",
                      )}
                    >
                      {item.value}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mb-0 mt-3 truncate text-xs text-muted-foreground">
                  {item.detail}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Primary Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Admin dashboard views"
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
              {typeof tab.badge !== "undefined" && (
                <span
                  className={cn(
                    "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & TRENDS */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {platformMetricCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card
                  key={card.key}
                  className="rounded-xl border border-border/70 bg-card shadow-sm"
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {card.label}
                      </span>
                      <Icon className="h-4 w-4 shrink-0 text-primary" />
                    </div>
                    <p className="mb-0 mt-2.5 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                      {formatNumber(data.cards[card.key])}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <TrendChart title="User Growth" field="users" data={data} />
            <TrendChart title="Roadmap Generation" field="roadmaps" data={data} />
            <TrendChart title="Interview Activity" field="interviews" data={data} />
            <TrendChart title="AI Request Volume" field="aiRequests" data={data} />
          </div>
        </div>
      )}

      {/* TAB 2: AI & TELEMETRY */}
      {activeTab === "ai" && <AiUsagePanel data={data} />}

      {/* TAB 3: SYSTEM HEALTH & QUEUES */}
      {activeTab === "health" && (
        <SystemQueuesPanel
          data={data}
          onRetryComplete={() => void query.refetch()}
          toast={toast}
        />
      )}

      {/* TAB 4: RECENT ACTIVITY (Sub-tabbed stream so zero vertical clutter) */}
      {activeTab === "activity" && (
        <RecentActivityPanel
          data={data}
          stream={activityStream}
          onStreamChange={setActivityStream}
        />
      )}
    </div>
  );
}

function AiUsagePanel({ data }: { data: AdminDashboardData }) {
  const failureRate = data.aiUsage.totalRequests
    ? ((data.aiUsage.failedRequests / data.aiUsage.totalRequests) * 100).toFixed(1)
    : "0.0";
  const maxProvider = Math.max(...data.aiUsage.providerUsage.map((p) => p.count), 1);
  const maxType = Math.max(...data.aiUsage.usageByType.map((t) => t.count), 1);

  return (
    <div className="grid gap-6 xl:grid-cols-3">
      <Card className="rounded-xl border border-border/70 bg-card shadow-sm xl:col-span-2">
        <CardHeader className="border-b border-border/70 px-5 py-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Bot className="h-4 w-4 text-primary" />
            AI Usage & Reliability
          </CardTitle>
          <CardDescription className="mb-0 text-xs">
            Request volume, response speed, failures, and token consumption across the platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <SmallStat label="Total AI Requests" value={formatNumber(data.aiUsage.totalRequests)} />
          <SmallStat label="Failed Requests" value={formatNumber(data.aiUsage.failedRequests)} />
          <SmallStat label="Failure Rate" value={`${failureRate}%`} />
          <SmallStat label="Total Tokens" value={formatNumber(data.aiUsage.totalTokens)} />
          <SmallStat
            label="Avg Response Time"
            value={`${Math.round(data.aiUsage.averageResponseTimeMs || 0)} ms`}
          />
          <SmallStat
            label="Production Readiness"
            value={data.monitoring.environment.productionReady ? "Ready" : "Review"}
          />
        </CardContent>
      </Card>

      <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
        <CardHeader className="border-b border-border/70 px-5 py-4">
          <CardTitle className="text-base font-semibold">Provider & Module Mix</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 p-5">
          <div className="space-y-3">
            <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              By Provider
            </p>
            {data.aiUsage.providerUsage.length ? (
              data.aiUsage.providerUsage.map((provider) => (
                <BarRow
                  key={provider.provider}
                  label={provider.provider}
                  value={provider.count}
                  max={maxProvider}
                />
              ))
            ) : (
              <EmptyText>No provider usage recorded yet.</EmptyText>
            )}
          </div>

          <div className="space-y-3 border-t border-border/60 pt-4">
            <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              By Feature
            </p>
            {data.aiUsage.usageByType.length ? (
              data.aiUsage.usageByType.map((item) => (
                <BarRow
                  key={item.type}
                  label={item.type.replace(/_/g, " ").toLowerCase()}
                  value={item.count}
                  max={maxType}
                />
              ))
            ) : (
              <EmptyText>No module metrics recorded yet.</EmptyText>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SystemQueuesPanel({
  data,
  onRetryComplete,
  toast,
}: {
  data: AdminDashboardData;
  onRetryComplete: () => void;
  toast: ReturnType<typeof useToast>["toast"];
}) {
  const totalWaiting = data.monitoring.queueHealth.reduce(
    (sum, queue) => sum + queue.waiting + queue.delayed,
    0,
  );
  const queueHealthy =
    data.monitoring.failedJobs === 0 &&
    data.monitoring.queueHealth.every((queue) => queue.healthy);

  const subsystems = [
    {
      icon: Activity,
      label: "System Process",
      status: data.monitoring.systemStatus,
      detail: `${formatDuration(data.monitoring.uptimeSeconds)} uptime`,
    },
    {
      icon: Database,
      label: "PostgreSQL Database",
      status: data.monitoring.database.status,
      detail: data.monitoring.database.schema?.missing?.length
        ? `${data.monitoring.database.schema.missing.length} migration pending`
        : `${data.monitoring.database.latencyMs ?? 0} ms ping`,
    },
    {
      icon: Server,
      label: "Redis Cache & Locks",
      status: data.monitoring.redis.status,
      detail: `${data.monitoring.redis.latencyMs ?? 0} ms ping`,
    },
    {
      icon: ShieldAlert,
      label: "BullMQ Queues",
      status: queueHealthy ? "online" : "degraded",
      detail: `${data.monitoring.failedJobs} failed · ${data.monitoring.stuckJobs} stuck · ${totalWaiting} waiting`,
    },
    {
      icon: Cloud,
      label: "File Storage",
      status: data.monitoring.storage.status,
      detail: `${data.monitoring.storage.provider} · ${
        data.monitoring.storage.writable ? "writable" : "read-only"
      }`,
    },
  ];

  const warnings = data.monitoring.environment.warnings ?? [];
  const missingSchema = data.monitoring.database.schema?.missing ?? [];

  return (
    <div className="space-y-6">
      {/* Subsystems Flat List */}
      <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
        <CardHeader className="border-b border-border/70 px-5 py-4">
          <CardTitle className="text-base font-semibold">Core Infrastructure Health</CardTitle>
          <CardDescription className="mb-0 text-xs">
            Live status across runtime services, database, cache, queues, and storage.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/60">
            {subsystems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="mb-0 text-sm font-semibold text-foreground">{item.label}</p>
                      <p className="mb-0 text-xs text-muted-foreground">{item.detail}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                      getStatusBadgeClass(item.status),
                    )}
                  >
                    {item.status}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Queue Health Table */}
      <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
        <CardHeader className="border-b border-border/70 px-5 py-4">
          <CardTitle className="text-base font-semibold">Background Job Queues</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {data.monitoring.queueHealth.length === 0 ? (
            <div className="p-6">
              <EmptyText>No active background queues reported.</EmptyText>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border/70 bg-muted/35 text-xs font-medium text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Queue</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Waiting</th>
                    <th className="px-4 py-3 text-right font-medium">Active</th>
                    <th className="px-4 py-3 text-right font-medium">Completed</th>
                    <th className="px-4 py-3 text-right font-medium">Failed</th>
                    <th className="px-5 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {data.monitoring.queueHealth.map((queue) => (
                    <tr key={queue.name} className="hover:bg-muted/20">
                      <td className="px-5 py-3.5 font-medium text-foreground">{queue.name}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            getStatusBadgeClass(queue.healthy ? "healthy" : "degraded"),
                          )}
                        >
                          {queue.healthy ? "Healthy" : "Needs review"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {formatNumber(queue.waiting)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {formatNumber(queue.active)}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums">
                        {formatNumber(queue.completed)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-3.5 text-right font-semibold tabular-nums",
                          queue.failed > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-muted-foreground",
                        )}
                      >
                        {formatNumber(queue.failed)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <RetryQueueButton
                          queueName={queue.name}
                          disabled={queue.failed === 0}
                          onRetryComplete={onRetryComplete}
                          toast={toast}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Advisories Banner (Only shown if warnings or pending migrations exist) */}
      {(warnings.length > 0 || missingSchema.length > 0) && (
        <Card className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] shadow-sm">
          <CardContent className="space-y-2.5 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              Environment & Schema Advisories
            </div>
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {missingSchema.map((item) => (
                <li key={item}>
                  Pending database schema object:{" "}
                  <code className="font-mono text-foreground">{item}</code>
                </li>
              ))}
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function RecentActivityPanel({
  data,
  stream,
  onStreamChange,
}: {
  data: AdminDashboardData;
  stream: ActivityStreamKey;
  onStreamChange: (stream: ActivityStreamKey) => void;
}) {
  const streams: Array<{
    id: ActivityStreamKey;
    label: string;
    rows: Array<{ primary: string; secondary: string; meta: string }>;
  }> = [
    {
      id: "users",
      label: "Newest Users",
      rows: data.tables.newestUsers.map((user) => ({
        primary: `${user.firstName} ${user.lastName}`,
        secondary: `@${user.username} · ${user.email}`,
        meta: user.emailVerifiedAt ? "Verified" : "Unverified",
      })),
    },
    {
      id: "ai",
      label: "Recent AI Jobs",
      rows: data.tables.recentAiJobs.map((job) => ({
        primary: job.type,
        secondary: `${job.provider} · ${(job.promptTokens ?? 0) + (job.completionTokens ?? 0)} tokens`,
        meta: job.status,
      })),
    },
    {
      id: "failures",
      label: "Recent Failures",
      rows: data.tables.recentFailures.map((failure) => ({
        primary: failure.type,
        secondary: failure.errorMessage || "No error message captured",
        meta: new Date(failure.createdAt).toLocaleDateString(),
      })),
    },
    {
      id: "notifications",
      label: "Notifications",
      rows: data.tables.recentNotifications.map((notification) => ({
        primary: notification.title,
        secondary: `${notification.type} · ${notification.user?.email ?? "Unknown user"}`,
        meta: notification.status,
      })),
    },
  ];

  const active = streams.find((s) => s.id === stream) ?? streams[0];

  return (
    <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {streams.map((item) => {
            const isActive = item.id === active.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onStreamChange(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  isActive
                    ? "border-primary/30 bg-primary/10 text-primary"
                    : "border-transparent bg-muted/50 text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{item.label}</span>
                <span className="tabular-nums opacity-80">{item.rows.length}</span>
              </button>
            );
          })}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          Latest {active.rows.length} records
        </span>
      </CardHeader>

      <CardContent className="p-0">
        {active.rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <CheckCircle2 className="h-6 w-6 text-muted-foreground" />
            <p className="mb-0 mt-2 text-sm font-medium text-foreground">No records yet</p>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {active.rows.map((row, index) => (
              <div
                key={`${active.id}-${index}`}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="mb-0 truncate text-sm font-semibold text-foreground">
                    {row.primary}
                  </p>
                  <p className="mb-0 mt-0.5 truncate text-xs text-muted-foreground">
                    {row.secondary}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex w-fit shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                    getStatusBadgeClass(row.meta),
                  )}
                >
                  {row.meta}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TrendChart({
  title,
  field,
  data,
}: {
  title: string;
  field: "users" | "roadmaps" | "interviews" | "aiRequests";
  data: AdminDashboardData;
}) {
  const max = Math.max(...data.charts.trends.map((point) => point[field]), 1);
  return (
    <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
      <CardHeader className="border-b border-border/60 px-5 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <GitBranch className="h-4 w-4 text-primary" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5">
        <div className="flex h-40 items-end gap-2">
          {data.charts.trends.map((point) => {
            const height = Math.max(6, (point[field] / max) * 100);
            return (
              <div
                key={`${field}-${point.date}`}
                className="flex min-w-0 flex-1 flex-col items-center gap-2"
              >
                <div className="flex h-32 w-full items-end rounded-t-md bg-muted/40">
                  <div
                    className="w-full rounded-t-md bg-primary/85 transition-all hover:bg-primary"
                    style={{ height: `${height}%` }}
                    title={`${point.date}: ${point[field]}`}
                  />
                </div>
                <span className="hidden text-[10px] text-muted-foreground sm:block">
                  {point.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function RetryQueueButton({
  queueName,
  disabled,
  onRetryComplete,
  toast,
}: {
  queueName: string;
  disabled: boolean;
  onRetryComplete: () => void;
  toast: ReturnType<typeof useToast>["toast"];
}) {
  const mutation = useMutation({
    mutationFn: () => adminApi.retryFailedJobs(queueName),
    onSuccess: (result) => {
      toast({
        variant: "success",
        title: "Retry requested",
        description: `${result.retried} failed jobs moved back into ${queueName}.`,
      });
      onRetryComplete();
    },
    onError: (error: unknown) => {
      const message =
        (error as { message?: string })?.message || "Could not retry failed queue jobs.";
      toast({
        variant: "destructive",
        title: "Retry failed",
        description: message,
      });
    },
  });

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-8 rounded-lg px-3 text-xs"
      disabled={disabled || mutation.isPending}
      onClick={() => mutation.mutate()}
    >
      {mutation.isPending ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
      Retry failed
    </Button>
  );
}

function SmallStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
      <p className="mb-0 text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
        {value}
      </p>
    </div>
  );
}

function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="capitalize font-medium text-foreground">{label}</span>
        <span className="font-semibold text-muted-foreground tabular-nums">
          {formatNumber(value)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-primary/15">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${(value / max) * 100}%` }}
        />
      </div>
    </div>
  );
}

function EmptyText({ children }: { children: string }) {
  return (
    <p className="mb-0 rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
      {children}
    </p>
  );
}

function formatNumber(value: number) {
  return Intl.NumberFormat("en", { notation: value > 9999 ? "compact" : "standard" }).format(
    value,
  );
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
