"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileText,
  Loader2,
  MessageSquare,
  RefreshCw,
  Route,
  Search,
  Send,
  UsersRound,
  X,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { DataPagination } from "@/shared/components/ui/data-pagination";
import { Input } from "@/shared/components/ui/input";
import { UserAvatarImage } from "@/shared/components/ui/user-avatar-image";
import { PageLoading } from "@/shared/components/loading/loading-system";
import { DashboardError } from "@/features/dashboard/components/dashboard-error";
import { formatRelativeTime } from "@/features/dashboard/utils/dashboard-format";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/shared/lib/utils";
import {
  mentorApi,
  type MentorReview,
  type MentorSession,
  type MentorUser,
} from "@/services/api/mentor";

const dashboardKey = ["mentor", "dashboard"] as const;

type WorkspaceTab = "reviews" | "sessions" | "activity";
type ReviewFilter = "ALL" | "ROADMAP" | "RESUME" | "OTHER";
type SessionFilter = "ALL" | "REQUESTED" | "APPROVED";
type ActivityFilter = "ALL" | "REVIEW" | "SESSION";

function getDisplayName(user?: MentorUser | null, fallback = "Student") {
  const full = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
  return full || user?.username || fallback;
}

function getInitials(user?: MentorUser | null, fallback = "ST") {
  const parts = [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean);
  if (parts.length > 0) return parts.join("").toUpperCase();
  if (user?.username) return user.username.slice(0, 2).toUpperCase();
  return fallback;
}

function formatStatusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getStatusBadgeClass(status: string) {
  switch (status) {
    case "APPROVED":
    case "COMPLETED":
      return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
    case "PENDING":
    case "REQUESTED":
      return "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300";
    case "IN_REVIEW":
      return "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300";
    case "CHANGES_REQUESTED":
      return "border-orange-500/25 bg-orange-500/10 text-orange-700 dark:text-orange-300";
    case "REJECTED":
    case "CANCELLED":
      return "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300";
    default:
      return "border-border bg-muted/60 text-muted-foreground";
  }
}

function getReviewTypeMeta(type: MentorReview["type"]) {
  switch (type) {
    case "ROADMAP":
      return { label: "Roadmap", icon: Route };
    case "MILESTONE":
      return { label: "Milestone", icon: Route };
    case "RESUME":
      return { label: "Resume", icon: FileText };
    case "INTERVIEW":
      return { label: "Interview", icon: MessageSquare };
    default:
      return { label: "General", icon: ClipboardList };
  }
}

function formatScheduledDate(value?: string) {
  if (!value) return "Time requested";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time requested";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function MentorDashboard() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("reviews");
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("ALL");
  const [reviewSearch, setReviewSearch] = useState("");
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewLimit, setReviewLimit] = useState(10);

  const [sessionFilter, setSessionFilter] = useState<SessionFilter>("ALL");
  const [sessionSearch, setSessionSearch] = useState("");
  const [sessionPage, setSessionPage] = useState(1);
  const [sessionLimit, setSessionLimit] = useState(10);

  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("ALL");
  const [activityPage, setActivityPage] = useState(1);
  const [activityLimit, setActivityLimit] = useState(10);

  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [verdict, setVerdict] = useState("");
  const [score, setScore] = useState("85");
  const [pendingSessionAction, setPendingSessionAction] = useState<string | null>(null);
  const [pendingReviewAction, setPendingReviewAction] = useState<MentorReview["status"] | null>(null);

  const dashboardQuery = useQuery({
    queryKey: dashboardKey,
    queryFn: mentorApi.getDashboard,
  });

  const data = dashboardQuery.data;
  const pendingReviews = useMemo(() => data?.pendingReviews ?? [], [data?.pendingReviews]);
  const upcomingSessions = useMemo(() => data?.upcomingSessions ?? [], [data?.upcomingSessions]);
  const activityFeed = useMemo(() => data?.activityFeed ?? [], [data?.activityFeed]);

  const reviewCategoryCounts = useMemo(() => {
    const roadmap = pendingReviews.filter(
      (r) => r.type === "ROADMAP" || r.type === "MILESTONE",
    ).length;
    const resume = pendingReviews.filter((r) => r.type === "RESUME").length;
    const other = pendingReviews.length - roadmap - resume;
    return {
      all: pendingReviews.length,
      roadmap,
      resume,
      other,
    };
  }, [pendingReviews]);

  const filteredReviews = useMemo(() => {
    const query = reviewSearch.trim().toLowerCase();
    return pendingReviews.filter((review) => {
      if (reviewFilter === "ROADMAP" && !["ROADMAP", "MILESTONE"].includes(review.type)) {
        return false;
      }
      if (reviewFilter === "RESUME" && review.type !== "RESUME") {
        return false;
      }
      if (reviewFilter === "OTHER" && !["INTERVIEW", "GENERAL"].includes(review.type)) {
        return false;
      }
      if (!query) return true;
      const studentName = getDisplayName(review.user).toLowerCase();
      return (
        review.title.toLowerCase().includes(query) ||
        (review.message ?? "").toLowerCase().includes(query) ||
        studentName.includes(query) ||
        review.type.toLowerCase().includes(query)
      );
    });
  }, [pendingReviews, reviewFilter, reviewSearch]);

  const paginatedReviews = useMemo(() => {
    const start = (reviewPage - 1) * reviewLimit;
    return filteredReviews.slice(start, start + reviewLimit);
  }, [filteredReviews, reviewPage, reviewLimit]);

  const activeReview = useMemo(() => {
    if (filteredReviews.length === 0) return null;
    if (selectedReviewId) {
      const found = filteredReviews.find((item) => item.id === selectedReviewId);
      if (found) return found;
    }
    return filteredReviews[0] ?? null;
  }, [filteredReviews, selectedReviewId]);

  useEffect(() => {
    if (!activeReview) {
      setVerdict("");
      setScore("85");
      setComment("");
      return;
    }
    setVerdict(activeReview.verdict ?? "");
    setScore(
      typeof activeReview.score === "number" && !Number.isNaN(activeReview.score)
        ? String(activeReview.score)
        : "85",
    );
    setComment("");
  }, [activeReview?.id]);

  const filteredSessions = useMemo(() => {
    const query = sessionSearch.trim().toLowerCase();
    return upcomingSessions.filter((session) => {
      if (sessionFilter !== "ALL" && session.status !== sessionFilter) {
        return false;
      }
      if (!query) return true;
      const studentName = getDisplayName(session.user).toLowerCase();
      return (
        session.topic.toLowerCase().includes(query) ||
        (session.message ?? "").toLowerCase().includes(query) ||
        studentName.includes(query)
      );
    });
  }, [upcomingSessions, sessionFilter, sessionSearch]);

  const paginatedSessions = useMemo(() => {
    const start = (sessionPage - 1) * sessionLimit;
    return filteredSessions.slice(start, start + sessionLimit);
  }, [filteredSessions, sessionPage, sessionLimit]);

  const filteredActivity = useMemo(() => {
    if (activityFilter === "ALL") return activityFeed;
    return activityFeed.filter((item) => item.type === activityFilter);
  }, [activityFeed, activityFilter]);

  const paginatedActivity = useMemo(() => {
    const start = (activityPage - 1) * activityLimit;
    return filteredActivity.slice(start, start + activityLimit);
  }, [filteredActivity, activityPage, activityLimit]);

  const updateReviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: MentorReview["status"] }) => {
      const parsedScore = score.trim() === "" ? undefined : Number(score);
      const validScore =
        typeof parsedScore === "number" && !Number.isNaN(parsedScore)
          ? Math.max(0, Math.min(100, parsedScore))
          : undefined;

      setPendingReviewAction(status);
      return mentorApi.updateReview(id, {
        status,
        verdict: verdict.trim() || undefined,
        score: validScore,
      });
    },
    onSuccess: () => {
      setVerdict("");
      void queryClient.invalidateQueries({ queryKey: dashboardKey });
      toast({
        variant: "success",
        title: "Review updated",
        description: "The student has been notified.",
      });
    },
    onError: (error: unknown) => {
      const message =
        (error as { message?: string })?.message ?? "Could not update review.";
      toast({
        variant: "destructive",
        title: "Update failed",
        description: message,
      });
    },
    onSettled: () => {
      setPendingReviewAction(null);
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      mentorApi.addComment(id, { body }),
    onSuccess: () => {
      setComment("");
      void queryClient.invalidateQueries({ queryKey: dashboardKey });
      toast({
        variant: "success",
        title: "Comment added",
        description: "Your feedback is now visible in the review thread.",
      });
    },
    onError: (error: unknown) => {
      const message =
        (error as { message?: string })?.message ?? "Could not post comment.";
      toast({
        variant: "destructive",
        title: "Comment failed",
        description: message,
      });
    },
  });

  const updateSessionMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "APPROVED" | "REJECTED" }) => {
      setPendingSessionAction(`${id}:${status}`);
      return mentorApi.updateSession(id, { status });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: dashboardKey });
      toast({
        variant: "success",
        title: "Session updated",
        description: "The student has been notified.",
      });
    },
    onError: (error: unknown) => {
      const message =
        (error as { message?: string })?.message ?? "Could not update session.";
      toast({
        variant: "destructive",
        title: "Action failed",
        description: message,
      });
    },
    onSettled: () => {
      setPendingSessionAction(null);
    },
  });

  if (dashboardQuery.isLoading) {
    return <PageLoading title={false} grid={true} table={true} />;
  }

  if (dashboardQuery.isError || !data) {
    return (
      <DashboardError
        message={
          (dashboardQuery.error as { message?: string })?.message ??
          "Mentor operations data could not be loaded."
        }
        onRetry={() => void dashboardQuery.refetch()}
      />
    );
  }

  const statCards = [
    {
      label: "Assigned Users",
      value: data.stats.assignedUsers,
      helper: "Active mentee assignments",
      icon: UsersRound,
    },
    {
      label: "Pending Reviews",
      value: data.stats.pendingReviews,
      helper: `${reviewCategoryCounts.roadmap} roadmap · ${reviewCategoryCounts.resume} resume`,
      icon: ClipboardList,
    },
    {
      label: "Upcoming Sessions",
      value: data.stats.upcomingSessions,
      helper: `${upcomingSessions.filter((s) => s.status === "REQUESTED").length} awaiting approval`,
      icon: CalendarClock,
    },
    {
      label: "Completed Reviews",
      value: data.stats.completedReviews,
      helper: "Approved & completed feedback",
      icon: CheckCircle2,
    },
  ];

  const workspaceTabs: Array<{
    id: WorkspaceTab;
    label: string;
    count: number;
    icon: typeof ClipboardList;
  }> = [
    {
      id: "reviews",
      label: "Review Queue",
      count: pendingReviews.length,
      icon: ClipboardList,
    },
    {
      id: "sessions",
      label: "Upcoming Sessions",
      count: upcomingSessions.length,
      icon: CalendarClock,
    },
    {
      id: "activity",
      label: "Activity Feed",
      count: activityFeed.length,
      icon: Activity,
    },
  ];

  const handleSelectReview = (review: MentorReview) => {
    setSelectedReviewId(review.id);
  };

  const handleSubmitComment = () => {
    if (!activeReview || !comment.trim() || addCommentMutation.isPending) return;
    addCommentMutation.mutate({ id: activeReview.id, body: comment.trim() });
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Top Status & Sync Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2.5 py-1 font-medium text-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Live Queue
          </span>
          <span className="tabular-nums">
            {data.stats.pendingReviews} pending review
            {data.stats.pendingReviews === 1 ? "" : "s"} · {data.stats.upcomingSessions} upcoming
            session{data.stats.upcomingSessions === 1 ? "" : "s"}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void dashboardQuery.refetch()}
          disabled={dashboardQuery.isFetching}
          className="h-9 self-start rounded-lg px-3 text-xs font-medium sm:self-auto"
        >
          <RefreshCw
            className={cn("mr-1.5 h-3.5 w-3.5", dashboardQuery.isFetching && "animate-spin")}
          />
          Refresh
        </Button>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="rounded-xl border border-border/70 bg-card shadow-sm"
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="mb-0 text-xs font-medium text-muted-foreground">
                      {stat.label}
                    </p>
                    <p className="mb-0 mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                      {stat.value.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mb-0 mt-3 truncate text-xs text-muted-foreground">
                  {stat.helper}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Primary Workspace Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Mentor operations sections"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-muted/40 p-1"
        >
          {workspaceTabs.map((tab) => {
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
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: REVIEW QUEUE (Unified Flat Master-Detail Surface) */}
      {activeTab === "reviews" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardHeader className="flex flex-col gap-4 border-b border-border/70 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "All", count: reviewCategoryCounts.all },
                  {
                    id: "ROADMAP",
                    label: "Roadmap & Milestones",
                    count: reviewCategoryCounts.roadmap,
                  },
                  { id: "RESUME", label: "Resume", count: reviewCategoryCounts.resume },
                  {
                    id: "OTHER",
                    label: "Interview & General",
                    count: reviewCategoryCounts.other,
                  },
                ] as Array<{ id: ReviewFilter; label: string; count: number }>
              ).map((filter) => {
                const active = reviewFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => {
                      setReviewFilter(filter.id);
                      setReviewPage(1);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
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

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={reviewSearch}
                onChange={(event) => {
                  setReviewSearch(event.target.value);
                  setReviewPage(1);
                }}
                placeholder="Search reviews or students..."
                className="h-9 rounded-lg bg-background pl-9 pr-8 text-sm"
              />
              {reviewSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewSearch("");
                    setReviewPage(1);
                  }}
                  aria-label="Clear review search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {filteredReviews.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border/70 bg-muted/40 text-muted-foreground">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
                <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                  No matching reviews in queue
                </p>
                <p className="mb-0 mt-1 max-w-sm text-xs text-muted-foreground">
                  {reviewSearch || reviewFilter !== "ALL"
                    ? "Try clearing your category filter or search query."
                    : "All pending roadmap, resume, and interview reviews are up to date."}
                </p>
              </div>
            ) : (
              <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)] divide-y divide-border/70 lg:divide-x lg:divide-y-0">
                {/* Left Column: Flat Review List */}
                <div className="flex min-w-0 flex-col justify-between">
                  <div className="divide-y divide-border/60">
                    {paginatedReviews.map((review) => {
                      const isSelected = activeReview?.id === review.id;
                      const typeMeta = getReviewTypeMeta(review.type);
                      const TypeIcon = typeMeta.icon;
                      const studentName = getDisplayName(review.user);

                      return (
                        <button
                          key={review.id}
                          type="button"
                          onClick={() => handleSelectReview(review)}
                          className={cn(
                            "flex w-full items-start gap-3.5 border-l-2 px-5 py-4 text-left transition-colors",
                            isSelected
                              ? "border-l-primary bg-primary/[0.04]"
                              : "border-l-transparent hover:bg-muted/35",
                          )}
                        >
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-muted text-xs font-semibold text-foreground">
                            <UserAvatarImage
                              src={review.user?.avatarUrl}
                              alt={studentName}
                              fallback={<span>{getInitials(review.user)}</span>}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="mb-0 truncate text-sm font-semibold text-foreground">
                                {review.title}
                              </p>
                              <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                {formatRelativeTime(review.createdAt)}
                              </span>
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground/80">
                                {studentName}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <TypeIcon className="h-3 w-3" />
                                {typeMeta.label}
                              </span>
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                  getStatusBadgeClass(review.status),
                                )}
                              >
                                {formatStatusLabel(review.status)}
                              </span>
                            </div>

                            <p className="mb-0 mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                              {review.message || "No extra context provided."}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {filteredReviews.length > reviewLimit && (
                    <div className="border-t border-border/70 px-5 py-3">
                      <DataPagination
                        page={reviewPage}
                        limit={reviewLimit}
                        total={filteredReviews.length}
                        itemLabel="reviews"
                        onPageChange={setReviewPage}
                        onLimitChange={(nextLimit) => {
                          setReviewLimit(nextLimit);
                          setReviewPage(1);
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Right Column: Flat Review Inspector & Decision Form */}
                <div className="flex min-w-0 flex-col bg-muted/[0.15]">
                  {activeReview ? (
                    <div className="flex flex-1 flex-col divide-y divide-border/70">
                      {/* Review Details */}
                      <div className="space-y-3 p-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              getStatusBadgeClass(activeReview.status),
                            )}
                          >
                            {formatStatusLabel(activeReview.status)}
                          </span>
                          <span className="inline-flex items-center rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {getReviewTypeMeta(activeReview.type).label}
                          </span>
                          <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                            {formatRelativeTime(activeReview.createdAt)}
                          </span>
                        </div>

                        <div>
                          <h3 className="mb-0 text-base font-semibold text-foreground">
                            {activeReview.title}
                          </h3>
                          <p className="mb-0 mt-1 text-xs text-muted-foreground">
                            Submitted by{" "}
                            <span className="font-medium text-foreground">
                              {getDisplayName(activeReview.user)}
                            </span>
                            {activeReview.user?.targetRole
                              ? ` · Target: ${activeReview.user.targetRole}`
                              : ""}
                          </p>
                        </div>

                        <p className="mb-0 rounded-lg border border-border/60 bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground/90">
                          {activeReview.message || "No extra context supplied by the student."}
                        </p>
                      </div>

                      {/* Discussion Thread (Flat list, zero nested boxes) */}
                      <div className="space-y-3 p-5">
                        <div className="flex items-center justify-between">
                          <h4 className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Feedback Thread
                          </h4>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {activeReview.comments?.length ?? 0} comment
                            {(activeReview.comments?.length ?? 0) === 1 ? "" : "s"}
                          </span>
                        </div>

                        {activeReview.comments && activeReview.comments.length > 0 ? (
                          <div className="max-h-56 divide-y divide-border/50 overflow-y-auto pr-1">
                            {activeReview.comments.map((item) => {
                              const authorName = getDisplayName(item.author, "User");
                              return (
                                <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-foreground">
                                      {authorName}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground tabular-nums">
                                      {formatRelativeTime(item.createdAt)}
                                    </span>
                                  </div>
                                  <p className="mb-0 mt-1 text-sm leading-relaxed text-muted-foreground">
                                    {item.body}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="mb-0 text-xs text-muted-foreground">
                            No comments yet. Add a note below to start the thread.
                          </p>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                          <Input
                            value={comment}
                            onChange={(event) => setComment(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" && !event.shiftKey) {
                                event.preventDefault();
                                handleSubmitComment();
                              }
                            }}
                            placeholder="Write threaded feedback..."
                            className="h-9 rounded-lg bg-background text-sm"
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!comment.trim() || addCommentMutation.isPending}
                            onClick={handleSubmitComment}
                            className="h-9 shrink-0 rounded-lg px-3"
                          >
                            {addCommentMutation.isPending ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5" />
                            )}
                            <span className="ml-1.5">Post</span>
                          </Button>
                        </div>
                      </div>

                      {/* Mentor Verdict & Decision */}
                      <div className="space-y-3.5 p-5">
                        <h4 className="mb-0 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Decision & Score
                        </h4>

                        <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                          <div className="space-y-1.5">
                            <label
                              htmlFor="mentor-review-score"
                              className="block text-xs font-medium text-muted-foreground"
                            >
                              Score (0–100)
                            </label>
                            <Input
                              id="mentor-review-score"
                              type="number"
                              min={0}
                              max={100}
                              value={score}
                              onChange={(event) => setScore(event.target.value)}
                              placeholder="85"
                              className="h-9 rounded-lg bg-background text-sm tabular-nums"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label
                              htmlFor="mentor-review-verdict"
                              className="block text-xs font-medium text-muted-foreground"
                            >
                              Decision note / next step
                            </label>
                            <Input
                              id="mentor-review-verdict"
                              value={verdict}
                              onChange={(event) => setVerdict(event.target.value)}
                              placeholder="Summarize feedback or required updates"
                              className="h-9 rounded-lg bg-background text-sm"
                            />
                          </div>
                        </div>

                        <div className="grid gap-2 pt-1 sm:grid-cols-2">
                          <Button
                            type="button"
                            className="h-9 rounded-lg"
                            disabled={updateReviewMutation.isPending}
                            onClick={() =>
                              updateReviewMutation.mutate({
                                id: activeReview.id,
                                status: "APPROVED",
                              })
                            }
                          >
                            {pendingReviewAction === "APPROVED" ? (
                              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                            ) : (
                              <Check className="mr-1.5 h-4 w-4" />
                            )}
                            Approve Review
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className="h-9 rounded-lg"
                            disabled={updateReviewMutation.isPending}
                            onClick={() =>
                              updateReviewMutation.mutate({
                                id: activeReview.id,
                                status: "CHANGES_REQUESTED",
                              })
                            }
                          >
                            {pendingReviewAction === "CHANGES_REQUESTED" ? (
                              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                            ) : null}
                            Request Edits
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
                      <ClipboardList className="h-6 w-6 text-muted-foreground" />
                      <p className="mb-0 mt-3 text-sm font-medium text-foreground">
                        Select a review to inspect
                      </p>
                      <p className="mb-0 mt-1 text-xs text-muted-foreground">
                        Choose an item from the queue to view details, reply, and submit a decision.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 2: UPCOMING SESSIONS (Flat Table / List Surface) */}
      {activeTab === "sessions" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardHeader className="flex flex-col gap-4 border-b border-border/70 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "All", count: upcomingSessions.length },
                  {
                    id: "REQUESTED",
                    label: "Requested",
                    count: upcomingSessions.filter((s) => s.status === "REQUESTED").length,
                  },
                  {
                    id: "APPROVED",
                    label: "Approved",
                    count: upcomingSessions.filter((s) => s.status === "APPROVED").length,
                  },
                ] as Array<{ id: SessionFilter; label: string; count: number }>
              ).map((filter) => {
                const active = sessionFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => {
                      setSessionFilter(filter.id);
                      setSessionPage(1);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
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

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={sessionSearch}
                onChange={(event) => {
                  setSessionSearch(event.target.value);
                  setSessionPage(1);
                }}
                placeholder="Search session topic or student..."
                className="h-9 rounded-lg bg-background pl-9 pr-8 text-sm"
              />
              {sessionSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setSessionSearch("");
                    setSessionPage(1);
                  }}
                  aria-label="Clear session search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {filteredSessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border/70 bg-muted/40 text-muted-foreground">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                  No upcoming mentor sessions
                </p>
                <p className="mb-0 mt-1 max-w-sm text-xs text-muted-foreground">
                  {sessionSearch || sessionFilter !== "ALL"
                    ? "No sessions match your active filter."
                    : "New mentoring session requests will appear here for approval."}
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-border/60">
                  {paginatedSessions.map((session: MentorSession) => {
                    const studentName = getDisplayName(session.user);
                    const isApproving = pendingSessionAction === `${session.id}:APPROVED`;
                    const isRejecting = pendingSessionAction === `${session.id}:REJECTED`;
                    const isBusy = isApproving || isRejecting;

                    return (
                      <div
                        key={session.id}
                        className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-muted text-xs font-semibold text-foreground">
                            <UserAvatarImage
                              src={session.user?.avatarUrl}
                              alt={studentName}
                              fallback={<span>{getInitials(session.user)}</span>}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="mb-0 truncate text-sm font-semibold text-foreground">
                                {session.topic}
                              </p>
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium",
                                  getStatusBadgeClass(session.status),
                                )}
                              >
                                {formatStatusLabel(session.status)}
                              </span>
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span className="font-medium text-foreground/80">
                                {studentName}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <CalendarClock className="h-3.5 w-3.5" />
                                {formatScheduledDate(session.scheduledAt)}
                              </span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3.5 w-3.5" />
                                {session.durationMinutes} min
                              </span>
                            </div>

                            {session.message && (
                              <p className="mb-0 mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                                {session.message}
                              </p>
                            )}
                          </div>
                        </div>

                        {session.status === "REQUESTED" && (
                          <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                            <Button
                              type="button"
                              size="sm"
                              className="h-8 rounded-lg px-3 text-xs"
                              disabled={isBusy}
                              onClick={() =>
                                updateSessionMutation.mutate({
                                  id: session.id,
                                  status: "APPROVED",
                                })
                              }
                            >
                              {isApproving ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              Approve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 rounded-lg px-3 text-xs"
                              disabled={isBusy}
                              onClick={() =>
                                updateSessionMutation.mutate({
                                  id: session.id,
                                  status: "REJECTED",
                                })
                              }
                            >
                              {isRejecting ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : null}
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {filteredSessions.length > sessionLimit && (
                  <div className="border-t border-border/70 px-5 py-3">
                    <DataPagination
                      page={sessionPage}
                      limit={sessionLimit}
                      total={filteredSessions.length}
                      itemLabel="sessions"
                      onPageChange={setSessionPage}
                      onLimitChange={(nextLimit) => {
                        setSessionLimit(nextLimit);
                        setSessionPage(1);
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: ACTIVITY FEED (Flat Log Stream) */}
      {activeTab === "activity" && (
        <Card className="rounded-xl border border-border/70 bg-card shadow-sm">
          <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "ALL", label: "All Activity", count: activityFeed.length },
                  {
                    id: "REVIEW",
                    label: "Reviews",
                    count: activityFeed.filter((item) => item.type === "REVIEW").length,
                  },
                  {
                    id: "SESSION",
                    label: "Sessions",
                    count: activityFeed.filter((item) => item.type === "SESSION").length,
                  },
                ] as Array<{ id: ActivityFilter; label: string; count: number }>
              ).map((filter) => {
                const active = activityFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => {
                      setActivityFilter(filter.id);
                      setActivityPage(1);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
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

            <span className="text-xs text-muted-foreground tabular-nums">
              Showing {filteredActivity.length} recent event
              {filteredActivity.length === 1 ? "" : "s"}
            </span>
          </CardHeader>

          <CardContent className="p-0">
            {filteredActivity.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border/70 bg-muted/40 text-muted-foreground">
                  <Activity className="h-5 w-5" />
                </div>
                <p className="mb-0 mt-3 text-sm font-semibold text-foreground">
                  No mentor activity yet
                </p>
                <p className="mb-0 mt-1 max-w-sm text-xs text-muted-foreground">
                  Recent review decisions and session updates will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-border/60">
                  {paginatedActivity.map((item) => {
                    const isSession = item.type === "SESSION";
                    const Icon = isSession ? CalendarClock : ClipboardList;
                    const studentName = getDisplayName(item.user);

                    return (
                      <div
                        key={`${item.type}:${item.id}`}
                        className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-foreground/80">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="mb-0 truncate text-sm font-medium text-foreground">
                              {item.title}
                            </p>
                            <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                              {isSession ? "Session" : "Review"} · {studentName}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 pl-11 sm:pl-0">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                              getStatusBadgeClass(item.status),
                            )}
                          >
                            {formatStatusLabel(item.status)}
                          </span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredActivity.length > activityLimit && (
                  <div className="border-t border-border/70 px-5 py-3">
                    <DataPagination
                      page={activityPage}
                      limit={activityLimit}
                      total={filteredActivity.length}
                      itemLabel="events"
                      onPageChange={setActivityPage}
                      onLimitChange={(nextLimit) => {
                        setActivityLimit(nextLimit);
                        setActivityPage(1);
                      }}
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
