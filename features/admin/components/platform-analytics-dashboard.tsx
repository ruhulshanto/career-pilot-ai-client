"use client";

import React, { useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  Cloud,
  Database,
  FileText,
  Layers,
  Map,
  RefreshCw,
  Server,
  ShieldAlert,
  TrendingUp,
  Users,
  Video,
  Zap,
} from "lucide-react";

import {
  adminApi,
  type AdminActivityStreamType,
  type AdminDashboard as AdminDashboardData,
} from "@/services/api/admin";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { DataPagination } from "@/shared/components/ui/data-pagination";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { DashboardError } from "@/features/dashboard/components/dashboard-error";

const STREAM_TABS: Array<{ id: AdminActivityStreamType; label: string }> = [
  { id: "users", label: "New Users" },
  { id: "ai", label: "AI Executions" },
  { id: "failures", label: "Failures" },
  { id: "notifications", label: "Notifications" },
];

export function PlatformAnalyticsDashboard() {
  const { toast } = useToast();
  const [activeActivityTab, setActiveActivityTab] =
    useState<AdminActivityStreamType>("users");
  const [streamPage, setStreamPage] = useState(1);
  const [streamLimit, setStreamLimit] = useState(10);

  const query = useQuery({
    queryKey: ["admin-analytics-dashboard"],
    queryFn: adminApi.dashboard,
    refetchInterval: 30_000,
  });

  const streamQuery = useQuery({
    queryKey: [
      "admin-activity-streams",
      activeActivityTab,
      streamPage,
      streamLimit,
    ],
    queryFn: () =>
      adminApi.getActivityStreams({
        stream: activeActivityTab,
        page: streamPage,
        limit: streamLimit,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError || !query.data) {
    return (
      <DashboardError
        message={
          (query.error as { message?: string })?.message ??
          "Platform analytics could not be loaded."
        }
        onRetry={() => query.refetch()}
      />
    );
  }

  const data = query.data;
  const successCount = Math.max(
    0,
    data.aiUsage.totalRequests - data.aiUsage.failedRequests,
  );
  const successRate =
    data.aiUsage.totalRequests > 0
      ? ((successCount / data.aiUsage.totalRequests) * 100).toFixed(1)
      : "100.0";

  const handleTabChange = (tab: AdminActivityStreamType) => {
    setActiveActivityTab(tab);
    setStreamPage(1);
  };

  const handleSyncAll = () => {
    void query.refetch();
    void streamQuery.refetch();
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Header & Live Sync Bar */}
      <div className="flex flex-col gap-3 border-b border-border/60 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="mb-0 flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            <BarChart3 className="h-5 w-5 text-primary" />
            Platform Telemetry & AI Analytics
          </h2>
          <p className="mb-0 mt-1 text-xs text-muted-foreground sm:text-sm">
            Real-time overview of account growth, AI execution reliability, and queue health.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground tabular-nums">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Updated {new Date(data.generatedAt).toLocaleTimeString()}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSyncAll}
            loading={query.isFetching || streamQuery.isFetching}
            className="h-9 gap-1.5 rounded-lg border-border/80 px-3 text-xs font-medium"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync Telemetry
          </Button>
        </div>
      </div>

      {/* 1. Core Platform Metrics */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="mb-0 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Layers className="h-4 w-4 text-primary" />
            Core Platform Metrics
          </h3>
          <span className="text-xs text-muted-foreground">
            Live database totals
          </span>
        </div>
        <OverviewMetricCards data={data} />
      </section>

      {/* 2. AI Telemetry + Provider & Module Breakdown */}
      <section className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card className="overflow-hidden rounded-xl border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 bg-muted/20 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-semibold">
                    <Bot className="h-4 w-4 text-primary" />
                    AI & LLM Telemetry
                  </CardTitle>
                  <CardDescription className="mb-0 mt-1 text-xs">
                    Model execution reliability, token throughput, and recovery rate.
                  </CardDescription>
                </div>
                <span className="rounded-md border border-border/70 bg-background px-2.5 py-1 font-mono text-xs font-medium text-foreground tabular-nums">
                  {formatNumber(data.aiUsage.totalTokens)} tokens
                </span>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 p-5 sm:p-6">
              {/* Execution Reliability */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-muted-foreground">
                    Execution Reliability
                  </span>
                  <span
                    className={cn(
                      "font-semibold tabular-nums",
                      data.aiUsage.failedRequests === 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400",
                    )}
                  >
                    {successRate}% success rate
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted p-0.5">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${successRate}%` }}
                    title={`Successful: ${successCount}`}
                  />
                  {data.aiUsage.failedRequests > 0 && (
                    <div
                      className="ml-0.5 h-full rounded-full bg-destructive transition-all duration-500"
                      style={{
                        width: `${(data.aiUsage.failedRequests / Math.max(1, data.aiUsage.totalRequests)) * 100}%`,
                      }}
                      title={`Failed: ${data.aiUsage.failedRequests}`}
                    />
                  )}
                </div>
                <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                  <span>{formatNumber(successCount)} successful calls</span>
                  <span>
                    {formatNumber(data.aiUsage.failedRequests)} failed calls
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Zap className="h-3.5 w-3.5 text-primary" />
                    Total AI Requests
                  </div>
                  <p className="mb-0 mt-2 text-2xl font-semibold text-foreground tabular-nums">
                    {formatNumber(data.aiUsage.totalRequests)}
                  </p>
                  <p className="mb-0 mt-1 text-[11px] text-muted-foreground">
                    Across CV, roadmap & interview
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    Avg Latency
                  </div>
                  <p className="mb-0 mt-2 text-2xl font-semibold text-foreground tabular-nums">
                    {data.aiUsage.averageResponseTimeMs} ms
                  </p>
                  <p className="mb-0 mt-1 text-[11px] text-muted-foreground">
                    Provider response window
                  </p>
                </div>

                <div className="rounded-xl border border-border/70 bg-muted/20 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
                    Failed / Retried
                  </div>
                  <p className="mb-0 mt-2 text-2xl font-semibold text-foreground tabular-nums">
                    {data.aiUsage.retryCountEstimate}
                  </p>
                  <p className="mb-0 mt-1 text-[11px] text-muted-foreground">
                    Estimated retry events
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* User & Platform Growth Trends */}
          <Card className="overflow-hidden rounded-xl border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 bg-muted/20 p-5">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <TrendingUp className="h-4 w-4 text-primary" />
                14-Day Growth & Activity Trends
              </CardTitle>
              <CardDescription className="mb-0 mt-1 text-xs">
                Daily registrations, career roadmaps, interview sessions, and AI executions.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <GrowthTrendsChart trends={data.charts.trends} />
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Provider & Module Breakdown */}
        <Card className="rounded-xl border-border/70 bg-card shadow-sm">
          <CardHeader className="border-b border-border/60 p-5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base font-semibold">
                Provider & Module Usage
              </CardTitle>
              <StatusPill status={data.monitoring.ai.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-6 p-5">
            <div className="space-y-3.5">
              <h4 className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                AI Providers
              </h4>
              {data.aiUsage.providerUsage.length === 0 ? (
                <p className="mb-0 rounded-lg border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                  No provider metrics recorded.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {data.aiUsage.providerUsage.map((p) => {
                    const maxCount = Math.max(
                      ...data.aiUsage.providerUsage.map((x) => x.count),
                      1,
                    );
                    const percentage = Math.round((p.count / maxCount) * 100);
                    return (
                      <div key={p.provider} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">
                            {p.provider}
                          </span>
                          <span className="text-muted-foreground tabular-nums">
                            {formatNumber(p.count)} calls ({percentage}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-3.5 border-t border-border/60 pt-5">
              <h4 className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                By Feature Module
              </h4>
              {data.aiUsage.usageByType.length === 0 ? (
                <p className="mb-0 rounded-lg border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                  No module breakdown available.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.aiUsage.usageByType.map((m) => {
                    const maxTokens = Math.max(
                      ...data.aiUsage.usageByType.map((x) => x.tokens),
                      1,
                    );
                    const pct = Math.round((m.tokens / maxTokens) * 100);
                    return (
                      <div
                        key={m.type}
                        className="space-y-2 rounded-lg border border-border/70 bg-muted/20 p-3"
                      >
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="capitalize text-foreground">
                            {m.type.toLowerCase().replace(/_/g, " ")}
                          </span>
                          <span className="font-mono text-primary tabular-nums">
                            {formatNumber(m.tokens)} tok
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] text-muted-foreground tabular-nums">
                          <span>{formatNumber(m.count)} calls</span>
                          <span>{pct}% share</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* 3. Infrastructure & Queue Health */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="mb-0 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Server className="h-4 w-4 text-primary" />
            Infrastructure & Queue Health
          </h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            Redis {data.monitoring.redis.latencyMs ?? 0}ms · PostgreSQL{" "}
            {data.monitoring.database.latencyMs ?? 0}ms
          </span>
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <Card className="rounded-xl border-border/70 bg-card shadow-sm xl:col-span-2">
            <CardHeader className="border-b border-border/60 bg-muted/20 p-5">
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="text-base font-semibold">
                  Background Job Queues
                </CardTitle>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => query.refetch()}
                  className="h-8 rounded-lg text-xs"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Refresh Queues
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              {data.monitoring.queueHealth.map((q) => (
                <div
                  key={q.name}
                  className="space-y-4 rounded-xl border border-border/70 bg-muted/15 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "h-2.5 w-2.5 rounded-full",
                          q.healthy ? "bg-emerald-500" : "bg-destructive",
                        )}
                      />
                      <h4 className="mb-0 text-sm font-semibold text-foreground">
                        {q.name}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-medium",
                          q.healthy
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {q.healthy ? "Healthy" : "Attention Needed"}
                      </span>
                      <RetryQueueActionBtn
                        queueName={q.name}
                        disabled={q.failed === 0}
                        onComplete={() => query.refetch()}
                        toast={toast}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 text-center sm:grid-cols-8">
                    {[
                      { label: "Waiting", value: q.waiting },
                      { label: "Active", value: q.active },
                      { label: "Done", value: q.completed },
                      { label: "Failed", value: q.failed, danger: q.failed > 0 },
                      { label: "Delayed", value: q.delayed },
                      { label: "Paused", value: q.paused },
                      { label: "Retries", value: q.retryCount },
                      { label: "Stuck", value: q.stuck, danger: q.stuck > 0 },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-lg border border-border/60 bg-background px-2 py-2"
                      >
                        <p
                          className={cn(
                            "mb-0 text-sm font-semibold tabular-nums",
                            stat.danger ? "text-destructive" : "text-foreground",
                          )}
                        >
                          {formatNumber(stat.value)}
                        </p>
                        <p className="mb-0 mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>

                  {q.recentFailures && q.recentFailures.length > 0 && (
                    <div className="space-y-2 rounded-lg border border-destructive/25 bg-destructive/5 p-3">
                      <p className="mb-0 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Recent Exceptions ({q.recentFailures.length})
                      </p>
                      <div className="space-y-1.5">
                        {q.recentFailures.slice(0, 2).map((fail) => (
                          <div
                            key={fail.id}
                            className="rounded-md border border-border/60 bg-background p-2.5 text-xs"
                          >
                            <div className="flex items-center justify-between font-medium text-foreground">
                              <span>{fail.name}</span>
                              <span className="text-[11px] text-muted-foreground">
                                Attempt #{fail.attemptsMade}
                              </span>
                            </div>
                            <p className="mb-0 mt-1 truncate font-mono text-[11px] text-muted-foreground">
                              {fail.failedReason || "Unknown execution exception"}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* System Diagnostics */}
          <Card className="rounded-xl border-border/70 bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 p-5">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <Activity className="h-4 w-4 text-primary" />
                System Diagnostics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 p-5">
              {[
                {
                  icon: Activity,
                  title: "Core Subsystem",
                  subtitle: `${formatDuration(data.monitoring.uptimeSeconds)} uptime`,
                  status: data.monitoring.systemStatus,
                },
                {
                  icon: Database,
                  title: "PostgreSQL DB",
                  subtitle: `${data.monitoring.database.latencyMs ?? 0}ms latency`,
                  status: data.monitoring.database.status,
                },
                {
                  icon: Server,
                  title: "Redis Cache & Queue",
                  subtitle: `${data.monitoring.redis.latencyMs ?? 0}ms latency`,
                  status: data.monitoring.redis.status,
                },
                {
                  icon: Cloud,
                  title: "Object Storage",
                  subtitle: data.monitoring.storage.provider,
                  status: data.monitoring.storage.status,
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between rounded-lg border border-border/70 bg-muted/20 p-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/60 bg-background text-foreground">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="mb-0 text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="mb-0 text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <StatusPill status={item.status} />
                </div>
              ))}

              {data.monitoring.environment.warnings &&
                data.monitoring.environment.warnings.length > 0 && (
                  <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5">
                    <p className="mb-0 flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Environment Warnings (
                      {data.monitoring.environment.warnings.length})
                    </p>
                    <div className="space-y-1.5 text-xs text-muted-foreground">
                      {data.monitoring.environment.warnings.map((w, i) => (
                        <p
                          key={i}
                          className="mb-0 rounded border border-border/60 bg-background px-2.5 py-1.5"
                        >
                          {w}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 4. Live Platform Activity Streams (Paginated) */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="mb-0 flex items-center gap-2 text-base font-semibold text-foreground">
              <Clock className="h-4 w-4 text-primary" />
              Live Platform Activity Streams
            </h3>
            <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
              Paginated audit logs across registrations, AI jobs, errors, and notifications.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Activity stream category"
            className="inline-flex flex-wrap items-center rounded-lg border border-border/70 bg-muted/40 p-1"
          >
            {STREAM_TABS.map((tab) => {
              const isActive = activeActivityTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabChange(tab.id)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                    isActive
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                  {isActive && streamQuery.data && (
                    <span className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground tabular-nums">
                      {streamQuery.data.total}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <Card className="overflow-hidden rounded-xl border-border/70 bg-card shadow-sm">
          <CardContent className="p-0">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  {activeActivityTab === "users" && (
                    <tr className="border-b border-border/60 bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-3.5">User</th>
                      <th className="px-4 py-3.5">Email & Username</th>
                      <th className="px-4 py-3.5">Role</th>
                      <th className="px-5 py-3.5 text-right">Joined</th>
                    </tr>
                  )}
                  {activeActivityTab === "ai" && (
                    <tr className="border-b border-border/60 bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-3.5">Job Type</th>
                      <th className="px-4 py-3.5">Provider & Tokens</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Timestamp</th>
                    </tr>
                  )}
                  {activeActivityTab === "failures" && (
                    <tr className="border-b border-border/60 bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-3.5">Failure Type</th>
                      <th className="px-4 py-3.5">Error Details</th>
                      <th className="px-4 py-3.5">Provider</th>
                      <th className="px-5 py-3.5 text-right">Timestamp</th>
                    </tr>
                  )}
                  {activeActivityTab === "notifications" && (
                    <tr className="border-b border-border/60 bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-3.5">Title</th>
                      <th className="px-4 py-3.5">Type & Recipient</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Timestamp</th>
                    </tr>
                  )}
                </thead>

                <tbody
                  className={cn(
                    "divide-y divide-border/50 transition-opacity duration-150",
                    streamQuery.isPlaceholderData && "opacity-60",
                  )}
                >
                  {streamQuery.isLoading ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-6 py-12 text-center text-xs text-muted-foreground"
                      >
                        Loading activity stream...
                      </td>
                    </tr>
                  ) : streamQuery.isError ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center">
                        <p className="mb-2 text-sm font-medium text-foreground">
                          Failed to load activity stream
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => streamQuery.refetch()}
                          className="rounded-lg text-xs"
                        >
                          Retry
                        </Button>
                      </td>
                    </tr>
                  ) : !streamQuery.data || streamQuery.data.items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-6 py-12 text-center text-xs text-muted-foreground"
                      >
                        No records found in this stream yet.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {streamQuery.data.stream === "users" &&
                        streamQuery.data.items.map((user) => (
                          <tr
                            key={user.id}
                            className="transition-colors hover:bg-muted/35"
                          >
                            <td className="px-5 py-3.5 font-medium text-foreground">
                              {user.firstName} {user.lastName}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground">
                              <span className="font-mono text-foreground/80">
                                @{user.username}
                              </span>{" "}
                              · {user.email}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="inline-flex items-center rounded-md border border-border/80 bg-muted/60 px-2 py-0.5 text-[11px] font-semibold text-foreground/80">
                                {user.role}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right text-xs text-muted-foreground tabular-nums">
                              {new Date(user.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}

                      {streamQuery.data.stream === "ai" &&
                        streamQuery.data.items.map((job) => (
                          <tr
                            key={job.id}
                            className="transition-colors hover:bg-muted/35"
                          >
                            <td className="px-5 py-3.5 font-medium capitalize text-foreground">
                              {job.type.toLowerCase().replace(/_/g, " ")}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums">
                              {job.provider} ·{" "}
                              <span className="font-mono text-foreground/80">
                                {(job.promptTokens ?? 0) +
                                  (job.completionTokens ?? 0)}{" "}
                                tokens
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                                  job.status === "COMPLETED"
                                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                    : job.status === "FAILED"
                                      ? "bg-destructive/10 text-destructive"
                                      : "bg-muted text-muted-foreground",
                                )}
                              >
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    job.status === "COMPLETED"
                                      ? "bg-emerald-500"
                                      : job.status === "FAILED"
                                        ? "bg-destructive"
                                        : "bg-muted-foreground",
                                  )}
                                />
                                {job.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right text-xs text-muted-foreground tabular-nums">
                              {new Date(job.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}

                      {streamQuery.data.stream === "failures" &&
                        streamQuery.data.items.map((fail) => (
                          <tr
                            key={fail.id}
                            className="transition-colors hover:bg-muted/35"
                          >
                            <td className="px-5 py-3.5 font-medium text-destructive">
                              {fail.type}
                            </td>
                            <td className="max-w-md truncate px-4 py-3.5 font-mono text-xs text-muted-foreground">
                              {fail.errorMessage || "No error message captured"}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground">
                              {fail.provider}
                            </td>
                            <td className="px-5 py-3.5 text-right text-xs text-muted-foreground tabular-nums">
                              {new Date(fail.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}

                      {streamQuery.data.stream === "notifications" &&
                        streamQuery.data.items.map((notif) => (
                          <tr
                            key={notif.id}
                            className="transition-colors hover:bg-muted/35"
                          >
                            <td className="px-5 py-3.5 font-medium text-foreground">
                              {notif.title}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-muted-foreground">
                              {notif.type} ·{" "}
                              {notif.user?.email ?? "System Broadcast"}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                                {notif.status}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-right text-xs text-muted-foreground tabular-nums">
                              {new Date(notif.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>

            {streamQuery.data && streamQuery.data.total > 0 && (
              <DataPagination
                page={streamPage}
                limit={streamLimit}
                total={streamQuery.data.total}
                itemLabel="entries"
                isFetching={streamQuery.isFetching}
                pageSizeOptions={[10, 20, 30, 50]}
                onPageChange={(nextPage) => setStreamPage(nextPage)}
                onLimitChange={(nextLimit) => {
                  setStreamLimit(nextLimit);
                  setStreamPage(1);
                }}
              />
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function StatusPill({ status }: { status: "online" | "degraded" | "offline" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase",
        status === "online"
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : status === "degraded"
            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
            : "bg-destructive/10 text-destructive",
      )}
    >
      {status === "online" ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : (
        <ShieldAlert className="h-3 w-3" />
      )}
      {status}
    </span>
  );
}

function OverviewMetricCards({ data }: { data: AdminDashboardData }) {
  const cards = [
    {
      key: "totalUsers",
      label: "Total Registered Users",
      value: data.cards.totalUsers,
      hint: "All non-deleted accounts",
      icon: Users,
    },
    {
      key: "activeUsers",
      label: "Active Users",
      value: data.cards.activeUsers,
      hint: "Currently active accounts",
      icon: Activity,
    },
    {
      key: "resumesAnalyzed",
      label: "Resumes Analyzed",
      value: data.cards.resumesAnalyzed,
      hint: "Completed CV evaluations",
      icon: FileText,
    },
    {
      key: "roadmapsGenerated",
      label: "Career Roadmaps",
      value: data.cards.roadmapsGenerated,
      hint: "Generated goal paths",
      icon: Map,
    },
    {
      key: "interviewsCompleted",
      label: "Interview Sessions",
      value: data.cards.interviewsCompleted,
      hint: "Practice sessions run",
      icon: Video,
    },
    {
      key: "jobApplications",
      label: "Job Applications",
      value: data.cards.jobApplications,
      hint: "Tracked applications",
      icon: BriefcaseBusiness,
    },
    {
      key: "totalAiRequests",
      label: "Total AI Requests",
      value: data.aiUsage.totalRequests,
      hint: "LLM calls across platform",
      icon: Bot,
    },
    {
      key: "failedAiRequests",
      label: "Failed AI Requests",
      value: data.aiUsage.failedRequests,
      hint: "Execution errors recorded",
      icon: ShieldAlert,
      danger: data.aiUsage.failedRequests > 0,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div
            key={c.key}
            className="rounded-xl border border-border/70 bg-card p-5 shadow-sm transition-colors hover:border-border"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="mb-0 text-xs font-medium text-muted-foreground">
                  {c.label}
                </p>
                <p
                  className={cn(
                    "mb-0 mt-2 text-2xl font-semibold tracking-tight tabular-nums",
                    c.danger ? "text-destructive" : "text-foreground",
                  )}
                >
                  {formatNumber(c.value)}
                </p>
              </div>
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                  c.danger
                    ? "border-destructive/25 bg-destructive/10 text-destructive"
                    : "border-border/60 bg-muted/40 text-foreground/80",
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mb-0 mt-3 border-t border-border/50 pt-2.5 text-[11px] text-muted-foreground">
              {c.hint}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function GrowthTrendsChart({
  trends,
}: {
  trends: AdminDashboardData["charts"]["trends"];
}) {
  const [hoveredPoint, setHoveredPoint] = useState<
    AdminDashboardData["charts"]["trends"][0] | null
  >(null);

  if (!trends || trends.length === 0) {
    return (
      <p className="mb-0 rounded-lg border border-dashed border-border py-12 text-center text-sm text-muted-foreground">
        No trend data available.
      </p>
    );
  }

  const maxUsers = Math.max(...trends.map((t) => t.users), 1);
  const maxRoadmaps = Math.max(...trends.map((t) => t.roadmaps), 1);
  const maxInterviews = Math.max(...trends.map((t) => t.interviews), 1);
  const maxAi = Math.max(...trends.map((t) => t.aiRequests), 1);

  return (
    <div className="space-y-5">
      <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Users
          </span>
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Roadmaps
          </span>
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />{" "}
            Interviews
          </span>
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" /> AI Calls
          </span>
        </div>

        {hoveredPoint ? (
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-background px-3 py-1 text-xs tabular-nums">
            <span className="font-semibold text-foreground">
              {hoveredPoint.date}
            </span>
            <span className="text-blue-600 dark:text-blue-400">
              {hoveredPoint.users} users
            </span>
            <span className="text-amber-600 dark:text-amber-400">
              {hoveredPoint.roadmaps} roadmaps
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              {hoveredPoint.interviews} interviews
            </span>
            <span className="text-primary">
              {hoveredPoint.aiRequests} AI calls
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            Hover bars to inspect daily counts
          </span>
        )}
      </div>

      <div className="flex h-52 items-end gap-2 border-b border-border/60 px-1 pb-2 pt-2">
        {trends.map((point) => {
          const uHeight = Math.max(4, (point.users / maxUsers) * 100);
          const rHeight = Math.max(4, (point.roadmaps / maxRoadmaps) * 100);
          const iHeight = Math.max(4, (point.interviews / maxInterviews) * 100);
          const aHeight = Math.max(4, (point.aiRequests / maxAi) * 100);

          return (
            <div
              key={point.date}
              className="group relative flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-1"
              onMouseEnter={() => setHoveredPoint(point)}
              onMouseLeave={() => setHoveredPoint(null)}
            >
              <div className="flex h-44 w-full items-end justify-center gap-[2px] rounded bg-muted/15 p-0.5 transition-colors group-hover:bg-muted/40">
                <div
                  className="w-1/4 rounded-t bg-blue-500 transition-all duration-300"
                  style={{ height: `${uHeight}%` }}
                />
                <div
                  className="w-1/4 rounded-t bg-amber-500 transition-all duration-300"
                  style={{ height: `${rHeight}%` }}
                />
                <div
                  className="w-1/4 rounded-t bg-emerald-500 transition-all duration-300"
                  style={{ height: `${iHeight}%` }}
                />
                <div
                  className="w-1/4 rounded-t bg-primary transition-all duration-300"
                  style={{ height: `${aHeight}%` }}
                />
              </div>
              <span className="mt-1 w-full truncate text-center text-[10px] font-medium text-muted-foreground tabular-nums group-hover:text-foreground">
                {point.date.slice(5)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RetryQueueActionBtn({
  queueName,
  disabled,
  onComplete,
  toast,
}: {
  queueName: string;
  disabled: boolean;
  onComplete: () => void;
  toast: any;
}) {
  const mutation = useMutation({
    mutationFn: () => adminApi.retryFailedJobs(queueName),
    onSuccess: (result) => {
      toast({
        variant: "success",
        title: "Retry Triggered",
        description: `${result.retried} failed jobs moved back into active processing.`,
      });
      onComplete();
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Retry Failed",
        description: err.message || "Failed to retry queue jobs.",
      });
    },
  });

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={disabled || mutation.isPending}
      loading={mutation.isPending}
      onClick={() => mutation.mutate()}
      className="h-7 gap-1.5 rounded-lg px-2.5 text-xs"
    >
      <RefreshCw className="h-3 w-3" />
      Retry Failed
    </Button>
  );
}

function formatNumber(value: number) {
  return Intl.NumberFormat("en", {
    notation: value > 9999 ? "compact" : "standard",
  }).format(value);
}

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
