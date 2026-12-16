"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  History,
  Loader2,
  Trash2,
} from "lucide-react";
import { toast as sonnerToast } from "sonner";

import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { TableLoading } from "@/shared/components/loading/loading-system";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/shared/lib/utils";
import { interviewApi, type InterviewSession } from "@/services/api/interview";

type InterviewHistoryProps = {
  activeSessionId: string | null;
  onSelectSession: (sessionId: string) => void;
};

type HistoryTab = "recent" | "scheduled";

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));

const formatScheduledAt = (value?: string) =>
  value
    ? new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(value))
    : null;

const formatCountdown = (scheduledAt?: string, nowMs = Date.now()) => {
  if (!scheduledAt) return null;

  const remainingMs = new Date(scheduledAt).getTime() - nowMs;
  if (remainingMs <= 0) return "Starting now";

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m ${seconds}s left`;
};

const getCountdownProgress = (session: InterviewSession, nowMs: number) => {
  if (!session.scheduledAt) return 0;
  const scheduledMs = new Date(session.scheduledAt).getTime();
  const createdMs = new Date(session.createdAt).getTime();
  const totalMs = Math.max(scheduledMs - createdMs, 1);
  const elapsedMs = Math.max(0, Math.min(nowMs - createdMs, totalMs));
  return Math.round((elapsedMs / totalMs) * 100);
};

const isFutureScheduled = (session: InterviewSession, nowMs: number) =>
  session.status === "SCHEDULED" &&
  Boolean(session.scheduledAt) &&
  new Date(session.scheduledAt as string).getTime() > nowMs;

function getSessionBadge(session: InterviewSession) {
  if (session.score !== undefined && session.score !== null) {
    const rounded = Math.round(session.score);
    return {
      label: `${rounded}/100`,
      className:
        rounded >= 75
          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "border-primary/25 bg-primary/10 text-primary",
    };
  }
  if (session.status === "SCHEDULED") {
    return {
      label: "Scheduled",
      className: "border-primary/25 bg-primary/10 text-primary",
    };
  }
  if (session.status === "COMPLETED") {
    return {
      label: "Reviewed",
      className:
        "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    };
  }
  if (session.questions?.length) {
    return {
      label: "In Progress",
      className: "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    };
  }
  return {
    label: "Queued",
    className: "border-border bg-muted/60 text-muted-foreground",
  };
}

export function InterviewHistory({
  activeSessionId,
  onSelectSession,
}: InterviewHistoryProps) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<HistoryTab>("recent");
  const [nowMs, setNowMs] = useState(Date.now());

  const historyQuery = useQuery({
    queryKey: ["interviews"],
    queryFn: () => interviewApi.getHistory({ limit: 12 }),
    refetchInterval: 5000,
  });

  const sessions = historyQuery.data?.data ?? [];
  const scheduledSessions = sessions.filter((session) =>
    isFutureScheduled(session, nowMs),
  );
  const historySessions = sessions.filter(
    (session) => !isFutureScheduled(session, nowMs),
  );
  const hasFutureScheduledSessions = scheduledSessions.length > 0;

  const cancelMutation = useMutation({
    mutationFn: interviewApi.cancelScheduled,
    onMutate: () =>
      sonnerToast.loading("Removing schedule...", {
        description: "Cancelling your interview booking.",
      }),
    onSuccess: async (_data, _variables, toastId) => {
      if (toastId) sonnerToast.dismiss(toastId);
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
      await queryClient.invalidateQueries({ queryKey: ["interview-slots"] });
      await queryClient.invalidateQueries({ queryKey: ["career-context"] });
      sonnerToast.success("Schedule removed", {
        description: "Your interview booking was cancelled and the slot is open again.",
      });
      toast({
        variant: "success",
        title: "Schedule removed",
        description: "Your interview booking was cancelled and the slot is open again.",
      });
    },
    onError: (error: { message?: string }, _variables, toastId) => {
      if (toastId) sonnerToast.dismiss(toastId);
      sonnerToast.error("Could not remove schedule", {
        description: error.message || "Please try again.",
      });
      toast({
        variant: "destructive",
        title: "Could not remove schedule",
        description: error.message || "Please try again.",
      });
    },
  });

  useEffect(() => {
    if (!hasFutureScheduledSessions) return;
    const intervalId = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, [hasFutureScheduledSessions]);

  if (historyQuery.isLoading) {
    return <TableLoading rows={4} columns={1} />;
  }

  return (
    <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
      <CardHeader className="space-y-3 border-b border-border/70 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <h3 className="mb-0 text-sm font-semibold text-foreground">Session Library</h3>
          </div>
          <span className="text-xs text-muted-foreground tabular-nums">
            {sessions.length} total
          </span>
        </div>

        <div className="grid grid-cols-2 rounded-lg border border-border/70 bg-muted/40 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("recent")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors",
              activeTab === "recent"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>Recent</span>
            <span className="tabular-nums opacity-75">{historySessions.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("scheduled")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors",
              activeTab === "scheduled"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>Scheduled</span>
            <span
              className={cn(
                "tabular-nums",
                scheduledSessions.length > 0 ? "text-primary font-semibold" : "opacity-75",
              )}
            >
              {scheduledSessions.length}
            </span>
          </button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {historyQuery.isError ? (
          <div className="space-y-3 p-5 text-center">
            <p className="mb-0 text-xs text-muted-foreground">
              Could not load session history.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full rounded-lg text-xs"
              onClick={() => void historyQuery.refetch()}
            >
              Retry History
            </Button>
          </div>
        ) : activeTab === "recent" ? (
          historySessions.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <History className="mx-auto mb-2.5 h-6 w-6 text-muted-foreground/60" />
              <p className="mb-0 text-xs font-semibold text-foreground">No sessions yet</p>
              <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
                Start a mock interview on the left to review past attempts and scores here.
              </p>
            </div>
          ) : (
            <div className="max-h-[540px] divide-y divide-border/60 overflow-y-auto">
              {historySessions.map((item) => {
                const badge = getSessionBadge(item);
                const isSelected = activeSessionId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSession(item.id)}
                    className={cn(
                      "flex w-full items-start justify-between gap-3 border-l-2 px-4 py-3.5 text-left transition-colors",
                      isSelected
                        ? "border-l-primary bg-primary/[0.05]"
                        : "border-l-transparent hover:bg-muted/35",
                    )}
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="mb-0 truncate text-sm font-semibold text-foreground">
                        {item.roleTarget}
                      </p>
                      <p className="mb-0 text-xs text-muted-foreground">
                        {item.level ?? "General"} · {formatDate(item.updatedAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                          badge.className,
                        )}
                      >
                        {badge.label}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : scheduledSessions.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <CalendarCheck2 className="mx-auto mb-2.5 h-6 w-6 text-muted-foreground/60" />
            <p className="mb-0 text-xs font-semibold text-foreground">
              No scheduled bookings
            </p>
            <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
              Switch to &ldquo;Book Slot&rdquo; in the studio to reserve a future practice time.
            </p>
          </div>
        ) : (
          <div className="max-h-[540px] divide-y divide-border/60 overflow-y-auto">
            {scheduledSessions.map((item) => {
              const isSelected = activeSessionId === item.id;
              const isCancelling = cancelMutation.isPending && cancelMutation.variables === item.id;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "space-y-2.5 border-l-2 px-4 py-3.5 transition-colors",
                    isSelected
                      ? "border-l-primary bg-primary/[0.05]"
                      : "border-l-transparent hover:bg-muted/30",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSession(item.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Confirmed
                        </span>
                        <p className="mb-0 mt-1.5 truncate text-sm font-semibold text-foreground">
                          {item.roleTarget}
                        </p>
                        <p className="mb-0 mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarClock className="h-3 w-3 text-primary" />
                          {formatScheduledAt(item.scheduledAt)}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary tabular-nums">
                        {formatCountdown(item.scheduledAt, nowMs)}
                      </span>
                    </div>

                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${getCountdownProgress(item, nowMs)}%` }}
                      />
                    </div>
                  </button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 w-full rounded-lg border-destructive/25 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={isCancelling}
                    onClick={() => cancelMutation.mutate(item.id)}
                  >
                    {isCancelling ? (
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    Cancel Booking
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
