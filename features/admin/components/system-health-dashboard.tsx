"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  Database,
  HardDrive,
  Layers,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Terminal,
  X,
  XCircle,
} from "lucide-react";

import { adminApi } from "@/services/api/admin";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { DataPagination } from "@/shared/components/ui/data-pagination";
import { Input } from "@/shared/components/ui/input";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";
import { DashboardError } from "@/features/dashboard/components/dashboard-error";

type HealthTab = "services" | "queues" | "failures";

type QueueFailureItem = {
  id: string;
  name: string;
  attemptsMade: number;
  failedReason?: string;
  timestamp: number;
  processedOn?: number;
  finishedOn?: number;
  queueName: string;
};

type AiProviderStatus = {
  configured?: boolean;
  keyPresent?: boolean;
  model?: string;
};

function getStatusBadgeClass(status: string) {
  switch (status.toLowerCase()) {
    case "online":
    case "healthy":
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "degraded":
      return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "offline":
    case "unhealthy":
    case "stalled":
      return "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "border-border bg-muted/60 text-muted-foreground";
  }
}

function getStatusDotClass(status: string) {
  switch (status.toLowerCase()) {
    case "online":
    case "healthy":
      return "bg-emerald-500";
    case "degraded":
      return "bg-amber-500";
    default:
      return "bg-rose-500";
  }
}

function formatDuration(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function formatTimestamp(value?: string | number) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function SystemHealthDashboard() {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<HealthTab>("services");
  const [selectedQueueFilter, setSelectedQueueFilter] = useState<string>("all");
  const [failureSearch, setFailureSearch] = useState("");
  const [failurePage, setFailurePage] = useState(1);
  const [failureLimit, setFailureLimit] = useState(10);
  const [selectedFailureKey, setSelectedFailureKey] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["admin-system-health"],
    queryFn: adminApi.system,
    refetchInterval: 15_000,
  });

  const data = query.data;

  const allFailures = useMemo<QueueFailureItem[]>(() => {
    if (!data) return [];
    return data.components.queues.queueHealth.flatMap((q) =>
      (q.recentFailures || []).map((f) => ({ ...f, queueName: q.name })),
    );
  }, [data]);

  const filteredFailures = useMemo(() => {
    const q = failureSearch.trim().toLowerCase();
    return allFailures.filter((item) => {
      if (selectedQueueFilter !== "all" && item.queueName !== selectedQueueFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.queueName.toLowerCase().includes(q) ||
        (item.failedReason ?? "").toLowerCase().includes(q)
      );
    });
  }, [allFailures, selectedQueueFilter, failureSearch]);

  const paginatedFailures = useMemo(() => {
    const start = (failurePage - 1) * failureLimit;
    return filteredFailures.slice(start, start + failureLimit);
  }, [filteredFailures, failurePage, failureLimit]);

  const inspectingJob = useMemo(() => {
    if (filteredFailures.length === 0) return null;
    if (selectedFailureKey) {
      const found = filteredFailures.find(
        (item) => `${item.queueName}:${item.id}` === selectedFailureKey,
      );
      if (found) return found;
    }
    return filteredFailures[0] ?? null;
  }, [filteredFailures, selectedFailureKey]);

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError || !data) {
    return (
      <DashboardError
        message={
          (query.error as { message?: string })?.message ??
          "System infrastructure health could not be loaded."
        }
        onRetry={() => void query.refetch()}
      />
    );
  }

  const peakLatency = Math.max(
    data.components.database.latencyMs || 0,
    data.components.redis.latencyMs || 0,
  );
  const missingMigrations = data.components.database.schema?.missing ?? [];
  const envWarnings = data.environment.warnings ?? [];
  const aiProviders = Object.entries(
    (data.components.ai.providers ?? {}) as Record<string, AiProviderStatus>,
  );

  const kpiCards = [
    {
      label: "Server Uptime",
      value: formatDuration(data.uptimeSeconds),
      helper: `Started ${formatTimestamp(data.startedAt)}`,
      icon: Cpu,
    },
    {
      label: "Environment Tier",
      value: data.environment.nodeEnv,
      helper: data.environment.productionReady ? "Production ready" : "Development mode",
      icon: Terminal,
      capitalize: true,
    },
    {
      label: "Peak Subsystem Latency",
      value: `${peakLatency} ms`,
      helper: `DB ${data.components.database.latencyMs} ms · Redis ${data.components.redis.latencyMs} ms`,
      icon: Clock,
    },
    {
      label: "Background Queues",
      value: `${data.components.queues.failedJobs} failed`,
      helper: `${data.components.queues.stuckJobs} stuck across ${data.components.queues.queueHealth.length} queue${data.components.queues.queueHealth.length === 1 ? "" : "s"}`,
      icon: Layers,
    },
  ];

  const tabs: Array<{
    id: HealthTab;
    label: string;
    count?: number;
    icon: typeof Server;
  }> = [
    { id: "services", label: "Core Services", count: 5, icon: Server },
    {
      id: "queues",
      label: "Job Queues",
      count: data.components.queues.queueHealth.length,
      icon: Activity,
    },
    {
      id: "failures",
      label: "Failed Jobs",
      count: allFailures.length,
      icon: ShieldAlert,
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Top Status & Sync Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted-foreground">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium capitalize",
              getStatusBadgeClass(data.status),
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", getStatusDotClass(data.status))} />
            System {data.status} · {data.readiness}
          </span>
          <span className="tabular-nums">
            Last checked {formatTimestamp(data.timestamp)} · Auto-refresh 15s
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
          Ping Subsystems
        </Button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.label}
              className="rounded-xl border border-border/70 bg-card shadow-sm"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="mb-0 text-xs font-medium text-muted-foreground">
                      {card.label}
                    </p>
                    <p
                      className={cn(
                        "mb-0 mt-2 truncate text-2xl font-bold tracking-tight text-foreground tabular-nums",
                        card.capitalize && "capitalize",
                      )}
                    >
                      {card.value}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mb-0 mt-3 truncate text-xs text-muted-foreground">
                  {card.helper}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Segmented Workspace Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="System health sections"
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
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={cn(
                      "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="text-xs text-muted-foreground">
          Required services:{" "}
          <span className="font-medium text-foreground">
            {data.requiredServices.join(", ")}
          </span>
        </div>
      </div>

      {/* TAB 1: CORE SERVICES (Single Unified Flat Surface — Zero Nested Cards) */}
      {activeTab === "services" && (
        <div className="space-y-4">
          <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
            <CardHeader className="flex flex-col gap-1 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="mb-0 text-sm font-semibold text-foreground">
                  Core Infrastructure Subsystems
                </h3>
                <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                  Live connectivity, latency, and configuration checks across runtime dependencies.
                </p>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                API prefix: <code className="font-mono text-foreground">{data.environment.apiPrefix}</code>
              </span>
            </CardHeader>

            <CardContent className="p-0">
              <div className="divide-y divide-border/60">
                {/* 1. PostgreSQL Database */}
                <div className="grid gap-4 px-5 py-4 lg:grid-cols-[240px_1fr_auto] lg:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                      <Database className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-0 text-sm font-semibold text-foreground">
                        PostgreSQL Database
                      </p>
                      <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                        Prisma ORM & migrations
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="block text-muted-foreground">Ping Latency</span>
                      <span className="mt-0.5 block font-semibold text-foreground tabular-nums">
                        {data.components.database.latencyMs} ms
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Schema Alignment</span>
                      <span className="mt-0.5 block font-semibold text-foreground">
                        {missingMigrations.length > 0
                          ? `${missingMigrations.length} missing`
                          : "Synchronized"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Verification</span>
                      <span className="mt-0.5 block text-muted-foreground">
                        {missingMigrations.length > 0
                          ? "Run npx prisma migrate deploy"
                          : "All tables & columns verified"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center lg:justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                        getStatusBadgeClass(data.components.database.status),
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          getStatusDotClass(data.components.database.status),
                        )}
                      />
                      {data.components.database.status}
                    </span>
                  </div>
                </div>

                {/* 2. Redis Cache & Distributed Locks */}
                <div className="grid gap-4 px-5 py-4 lg:grid-cols-[240px_1fr_auto] lg:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                      <HardDrive className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-0 text-sm font-semibold text-foreground">
                        Redis Cache & Locks
                      </p>
                      <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                        Sessions, rate limits & BullMQ
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="block text-muted-foreground">Ping Latency</span>
                      <span className="mt-0.5 block font-semibold text-foreground tabular-nums">
                        {data.components.redis.latencyMs} ms
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Queue Dependency</span>
                      <span className="mt-0.5 block font-semibold text-foreground">
                        {data.components.redis.status === "online" ? "Operational" : "Degraded"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Diagnostic Note</span>
                      <span className="mt-0.5 block truncate text-muted-foreground">
                        {data.components.redis.message || "Active in-memory store"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center lg:justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                        getStatusBadgeClass(data.components.redis.status),
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          getStatusDotClass(data.components.redis.status),
                        )}
                      />
                      {data.components.redis.status}
                    </span>
                  </div>
                </div>

                {/* 3. Storage Subsystem */}
                <div className="grid gap-4 px-5 py-4 lg:grid-cols-[240px_1fr_auto] lg:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                      <Cloud className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-0 text-sm font-semibold text-foreground">
                        Storage Subsystem
                      </p>
                      <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                        Uploads & resume file storage
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="block text-muted-foreground">Provider</span>
                      <span className="mt-0.5 block font-semibold capitalize text-foreground">
                        {data.components.storage.provider}
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Write Access</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-foreground">
                        {data.components.storage.writable ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-rose-500" />
                        )}
                        {data.components.storage.writable ? "Writable" : "Read-Only"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-muted-foreground">Public Base URL</span>
                      <span
                        title={data.components.storage.publicBaseUrl || "N/A"}
                        className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground"
                      >
                        {data.components.storage.publicBaseUrl || "N/A"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center lg:justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                        getStatusBadgeClass(data.components.storage.status),
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          getStatusDotClass(data.components.storage.status),
                        )}
                      />
                      {data.components.storage.status}
                    </span>
                  </div>
                </div>

                {/* 4. AI Providers */}
                <div className="grid gap-4 px-5 py-4 lg:grid-cols-[240px_1fr_auto] lg:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-0 text-sm font-semibold text-foreground">
                        AI Providers
                      </p>
                      <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                        Active:{" "}
                        <span className="font-medium capitalize text-foreground">
                          {data.environment.aiProvider}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {aiProviders.length === 0 ? (
                      <span className="text-muted-foreground">No providers configured.</span>
                    ) : (
                      aiProviders.map(([providerName, status]) => {
                        const configured = Boolean(status?.configured);
                        const keyPresent = Boolean(status?.keyPresent);
                        return (
                          <span
                            key={providerName}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium",
                              configured
                                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : keyPresent
                                  ? "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                  : "border-border bg-muted/50 text-muted-foreground",
                            )}
                          >
                            {configured ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            <span className="capitalize">{providerName}</span>
                            <span className="opacity-75">
                              · {configured ? "Configured" : keyPresent ? "Key present" : "Missing key"}
                            </span>
                          </span>
                        );
                      })
                    )}
                  </div>

                  <div className="flex items-center lg:justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                        getStatusBadgeClass(data.components.ai.status),
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          getStatusDotClass(data.components.ai.status),
                        )}
                      />
                      {data.components.ai.status}
                    </span>
                  </div>
                </div>

                {/* 5. SMTP & Email Gateway */}
                <div className="grid gap-4 px-5 py-4 lg:grid-cols-[240px_1fr_auto] lg:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="mb-0 text-sm font-semibold text-foreground">
                        SMTP & Email Gateway
                      </p>
                      <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                        Transactional delivery
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="block text-muted-foreground">Provider</span>
                      <span className="mt-0.5 block font-semibold capitalize text-foreground">
                        {data.components.email.provider || "SMTP"}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="block text-muted-foreground">Host & Port</span>
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-foreground">
                        {data.components.email.host || "N/A"}:{data.components.email.port || 587}
                      </span>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">Auth Verification</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 font-semibold text-foreground">
                        {data.components.email.passwordLooksPlaceholder ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                        ) : data.components.email.configured ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-rose-500" />
                        )}
                        {data.components.email.passwordLooksPlaceholder
                          ? "Placeholder password"
                          : data.components.email.configured
                            ? "Configured"
                            : "Unconfigured"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center lg:justify-end">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize",
                        getStatusBadgeClass(data.components.email.status),
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          getStatusDotClass(data.components.email.status),
                        )}
                      />
                      {data.components.email.status}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Flat Diagnostics Callout (only shown when warnings/missing migrations exist) */}
          {(missingMigrations.length > 0 ||
            envWarnings.length > 0 ||
            data.components.storage.message ||
            data.components.email.message) && (
            <Card className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] shadow-sm">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  Infrastructure Advisories
                </div>

                <ul className="space-y-1.5 pl-5 text-xs text-muted-foreground list-disc">
                  {missingMigrations.map((item) => (
                    <li key={`migration-${item}`}>
                      Missing database schema object:{" "}
                      <code className="font-mono text-foreground">{item}</code> (run{" "}
                      <code className="font-mono text-foreground">npx prisma migrate deploy</code>)
                    </li>
                  ))}
                  {envWarnings.map((warning) => (
                    <li key={`env-${warning}`}>{warning}</li>
                  ))}
                  {data.components.storage.message && (
                    <li>Storage: {data.components.storage.message}</li>
                  )}
                  {data.components.email.message && (
                    <li>Email: {data.components.email.message}</li>
                  )}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: JOB QUEUES (Flat Operations Table — Replaces 8-mini-card grids per queue) */}
      {activeTab === "queues" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardHeader className="flex flex-col gap-1 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="mb-0 text-sm font-semibold text-foreground">
                Distributed BullMQ Job Queues
              </h3>
              <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                Live worker throughput, backlog counts, and failed job recovery per queue.
              </p>
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {data.components.queues.failedJobs} failed · {data.components.queues.stuckJobs} stuck
            </span>
          </CardHeader>

          <CardContent className="p-0">
            {data.components.queues.queueHealth.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <Layers className="h-6 w-6 text-muted-foreground" />
                <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                  No active job queues reported
                </p>
                <p className="mb-0 mt-1 text-xs text-muted-foreground">
                  BullMQ worker queues will appear here once initialized.
                </p>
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
                      <th className="px-4 py-3 text-right font-medium">Delayed / Paused</th>
                      <th className="px-4 py-3 text-right font-medium">Retries / Stuck</th>
                      <th className="px-5 py-3 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {data.components.queues.queueHealth.map((q) => (
                      <tr key={q.name} className="transition-colors hover:bg-muted/25">
                        <td className="px-5 py-4 align-middle">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={cn(
                                "h-2 w-2 shrink-0 rounded-full",
                                q.healthy ? "bg-emerald-500" : "bg-rose-500",
                              )}
                            />
                            <div className="min-w-0">
                              <p className="mb-0 font-medium text-foreground">{q.name}</p>
                              {q.message && (
                                <p className="mb-0 mt-0.5 max-w-xs truncate text-xs text-amber-600 dark:text-amber-400">
                                  {q.message}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 align-middle">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                              q.healthy
                                ? getStatusBadgeClass("healthy")
                                : getStatusBadgeClass("stalled"),
                            )}
                          >
                            {q.healthy ? "Healthy" : "Needs review"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-foreground tabular-nums">
                          {q.waiting.toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-foreground tabular-nums">
                          {q.active.toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-foreground tabular-nums">
                          {q.completed.toLocaleString()}
                        </td>
                        <td
                          className={cn(
                            "px-4 py-4 text-right font-semibold tabular-nums",
                            q.failed > 0
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground",
                          )}
                        >
                          {q.failed.toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-right text-xs text-muted-foreground tabular-nums">
                          {q.delayed.toLocaleString()} / {q.paused.toLocaleString()}
                        </td>
                        <td className="px-4 py-4 text-right text-xs text-muted-foreground tabular-nums">
                          {q.retryCount.toLocaleString()} /{" "}
                          <span
                            className={cn(
                              q.stuck > 0 && "font-semibold text-amber-600 dark:text-amber-400",
                            )}
                          >
                            {q.stuck.toLocaleString()}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right align-middle">
                          <RetryQueueActionBtn
                            queueName={q.name}
                            disabled={q.failed === 0}
                            onComplete={() => void query.refetch()}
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
      )}

      {/* TAB 3: FAILED JOBS & ERROR INSPECTOR (Flat Master-Detail Surface) */}
      {activeTab === "failures" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardHeader className="flex flex-col gap-4 border-b border-border/70 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedQueueFilter("all");
                  setFailurePage(1);
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  selectedQueueFilter === "all"
                    ? "border-primary/30 bg-primary/10 text-primary"
                    : "border-transparent bg-muted/50 text-muted-foreground hover:text-foreground",
                )}
              >
                <span>All Queues</span>
                <span className="tabular-nums opacity-80">{allFailures.length}</span>
              </button>

              {data.components.queues.queueHealth.map((q) => {
                const count = (q.recentFailures || []).length;
                const active = selectedQueueFilter === q.name;
                return (
                  <button
                    key={q.name}
                    type="button"
                    onClick={() => {
                      setSelectedQueueFilter(q.name);
                      setFailurePage(1);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-transparent bg-muted/50 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span>{q.name}</span>
                    <span className="tabular-nums opacity-80">{count}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={failureSearch}
                onChange={(event) => {
                  setFailureSearch(event.target.value);
                  setFailurePage(1);
                }}
                placeholder="Search job ID, name, or error..."
                className="h-9 rounded-lg bg-background pl-9 pr-8 text-sm"
              />
              {failureSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setFailureSearch("");
                    setFailurePage(1);
                  }}
                  aria-label="Clear failure search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {filteredFailures.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                  No failed jobs found
                </p>
                <p className="mb-0 mt-1 max-w-sm text-xs text-muted-foreground">
                  {failureSearch || selectedQueueFilter !== "all"
                    ? "Try clearing your queue filter or search term."
                    : "All asynchronous workers are running cleanly without recorded failures."}
                </p>
              </div>
            ) : (
              <div className="grid lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] divide-y divide-border/70 lg:divide-x lg:divide-y-0">
                {/* Left: Flat Failed Jobs List */}
                <div className="flex min-w-0 flex-col justify-between">
                  <div className="divide-y divide-border/60">
                    {paginatedFailures.map((fail) => {
                      const key = `${fail.queueName}:${fail.id}`;
                      const isSelected =
                        inspectingJob &&
                        `${inspectingJob.queueName}:${inspectingJob.id}` === key;

                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSelectedFailureKey(key)}
                          className={cn(
                            "flex w-full flex-col gap-1.5 border-l-2 px-5 py-3.5 text-left transition-colors",
                            isSelected
                              ? "border-l-primary bg-primary/[0.04]"
                              : "border-l-transparent hover:bg-muted/35",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-foreground">
                              {fail.name}
                            </span>
                            <span className="shrink-0 rounded-full border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300 tabular-nums">
                              Attempt #{fail.attemptsMade}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground/80">
                              {fail.queueName}
                            </span>
                            <span className="tabular-nums">
                              {formatTimestamp(fail.timestamp)}
                            </span>
                          </div>

                          <p className="mb-0 line-clamp-1 font-mono text-[11px] text-muted-foreground">
                            {fail.failedReason || "Unknown execution exception"}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {filteredFailures.length > failureLimit && (
                    <div className="border-t border-border/70 px-5 py-3">
                      <DataPagination
                        page={failurePage}
                        limit={failureLimit}
                        total={filteredFailures.length}
                        itemLabel="failures"
                        onPageChange={setFailurePage}
                        onLimitChange={(nextLimit) => {
                          setFailureLimit(nextLimit);
                          setFailurePage(1);
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Right: Flat Error Stack & Metadata Inspector */}
                <div className="flex min-w-0 flex-col bg-muted/[0.15]">
                  {inspectingJob ? (
                    <div className="flex flex-1 flex-col divide-y divide-border/70">
                      <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <h4 className="mb-0 truncate text-base font-semibold text-foreground">
                            {inspectingJob.name}
                          </h4>
                          <p className="mb-0 mt-1 text-xs text-muted-foreground">
                            Job ID:{" "}
                            <code className="font-mono text-foreground">{inspectingJob.id}</code>{" "}
                            · Queue:{" "}
                            <span className="font-medium text-foreground">
                              {inspectingJob.queueName}
                            </span>{" "}
                            · Attempt #{inspectingJob.attemptsMade}
                          </p>
                        </div>

                        <RetryQueueActionBtn
                          queueName={inspectingJob.queueName}
                          disabled={false}
                          onComplete={() => {
                            void query.refetch();
                            setSelectedFailureKey(null);
                          }}
                          toast={toast}
                        />
                      </div>

                      <div className="grid gap-4 px-5 py-4 text-xs sm:grid-cols-3">
                        <div>
                          <span className="block text-muted-foreground">Queued At</span>
                          <span className="mt-0.5 block font-medium text-foreground tabular-nums">
                            {formatTimestamp(inspectingJob.timestamp)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-muted-foreground">Processed On</span>
                          <span className="mt-0.5 block font-medium text-foreground tabular-nums">
                            {formatTimestamp(inspectingJob.processedOn)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-muted-foreground">Finished On</span>
                          <span className="mt-0.5 block font-medium text-foreground tabular-nums">
                            {formatTimestamp(inspectingJob.finishedOn)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 p-5">
                        <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Exception Stack Trace & Reason
                        </span>
                        <pre className="m-0 max-h-72 overflow-auto rounded-lg border border-rose-500/20 bg-background p-4 font-mono text-xs leading-relaxed text-rose-700 dark:text-rose-300 whitespace-pre-wrap break-words">
                          {inspectingJob.failedReason ||
                            "No stack trace or failure reason captured by BullMQ worker."}
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
                      <Terminal className="h-6 w-6 text-muted-foreground" />
                      <p className="mb-0 mt-3 text-sm font-medium text-foreground">
                        Select a failed job to inspect
                      </p>
                      <p className="mb-0 mt-1 max-w-sm text-xs text-muted-foreground">
                        Choose an item from the list to view its stack trace and timestamps.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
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
  toast: ReturnType<typeof useToast>["toast"];
}) {
  const mutation = useMutation({
    mutationFn: () => adminApi.retryFailedJobs(queueName),
    onSuccess: (result) => {
      toast({
        variant: "success",
        title: "Retry triggered",
        description: `${result.retried} failed job${result.retried === 1 ? "" : "s"} moved back into active processing.`,
      });
      onComplete();
    },
    onError: (err: unknown) => {
      const message =
        (err as { message?: string })?.message || "Failed to retry queue jobs.";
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
      variant="outline"
      size="sm"
      disabled={disabled || mutation.isPending}
      onClick={() => mutation.mutate()}
      className="h-8 rounded-lg px-3 text-xs font-medium"
    >
      {mutation.isPending ? (
        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
      ) : (
        <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
      )}
      Retry Failed
    </Button>
  );
}
