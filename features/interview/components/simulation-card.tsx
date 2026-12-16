"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  Layers,
  Lightbulb,
  ListChecks,
  Loader2,
  LockKeyhole,
  Play,
  RefreshCcw,
  Route,
  Send,
  Sparkles,
} from "lucide-react";
import { toast as sonnerToast } from "sonner";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { CardGridLoading, TableLoading } from "@/shared/components/loading/loading-system";
import { useToast } from "@/shared/hooks/use-toast";
import { useWorkspaceBase } from "@/shared/hooks/use-workspace-base";
import { getWorkspaceHref } from "@/shared/lib/role-routing";
import { cn } from "@/shared/lib/utils";
import {
  interviewApi,
  type InterviewQuestion,
  type InterviewSession,
  type InterviewSlot,
} from "@/services/api/interview";

type InterviewSimulationCardProps = {
  activeSessionId: string | null;
  onSessionChange: (sessionId: string | null) => void;
  initialRole?: string;
  initialLevel?: string;
};

type FeedbackFocus = "all" | "strengths" | "weaknesses";
type FeedbackSort = "default" | "score-high" | "score-low";
type ScheduleMode = "now" | "slot";
type PracticeLayout = "step" | "all";

const levelOptions = ["Entry", "Junior", "Mid", "Senior", "Lead"] as const;
const questionCountOptions = [3, 5, 8, 10] as const;

const feedbackFocusOptions: Array<{ value: FeedbackFocus; label: string }> = [
  { value: "all", label: "All Feedback" },
  { value: "strengths", label: "What Worked" },
  { value: "weaknesses", label: "To Improve" },
];

const feedbackSortOptions: Array<{ value: FeedbackSort; label: string }> = [
  { value: "default", label: "Question order" },
  { value: "score-high", label: "Highest score" },
  { value: "score-low", label: "Lowest score" },
];

const statusText: Record<InterviewSession["status"], string> = {
  SCHEDULED: "Scheduled",
  ACTIVE: "In Progress",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Evaluation Ready",
  CANCELLED: "Cancelled",
};

const SLOT_START_BUFFER_MS = 5 * 60 * 1000;

const formatError = (error: unknown) =>
  error && typeof error === "object" && "message" in error
    ? String((error as { message?: unknown }).message)
    : "Something went wrong. Please try again.";

const formatScheduledAt = (value?: string) =>
  value
    ? new Intl.DateTimeFormat("en", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(value))
    : null;

const formatSlotDate = (value?: string) =>
  value
    ? new Intl.DateTimeFormat("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(value))
    : null;

const formatSlotTime = (value?: string) =>
  value
    ? new Intl.DateTimeFormat("en", {
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }).format(new Date(value))
    : null;

const getLocalTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || "Local time";

const formatLocalDateParam = (date = new Date()) => {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatSlotLabel = (value: string) =>
  new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

export function InterviewSimulationCard({
  activeSessionId,
  onSessionChange,
  initialRole,
  initialLevel,
}: InterviewSimulationCardProps) {
  const workspaceBase = useWorkspaceBase();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const bookingToastIdRef = useRef<string | number | null>(null);

  const [roleTarget, setRoleTarget] = useState(initialRole || "Frontend Developer");
  const [level, setLevel] = useState(initialLevel || "Junior");
  const [questionCount, setQuestionCount] = useState(5);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [practiceLayout, setPracticeLayout] = useState<PracticeLayout>("step");
  const [feedbackQueued, setFeedbackQueued] = useState(false);
  const [feedbackFocus, setFeedbackFocus] = useState<FeedbackFocus>("all");
  const [feedbackSort, setFeedbackSort] = useState<FeedbackSort>("default");
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>("now");
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [pendingSlot, setPendingSlot] = useState<InterviewSlot | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

  const activeQuery = useQuery({
    queryKey: ["interview-session", activeSessionId],
    queryFn: () => interviewApi.getSession(activeSessionId as string),
    enabled: Boolean(activeSessionId),
    refetchInterval: (query) => {
      const session = query.state.data as InterviewSession | undefined;
      if (!session || session.status === "COMPLETED") return false;
      const scheduledForFuture =
        session.scheduledAt && new Date(session.scheduledAt).getTime() > Date.now();
      if (scheduledForFuture && session.questions?.length) return false;
      return 2500;
    },
  });

  const session = activeQuery.data;
  const questions = session?.questions ?? [];
  const feedback = session?.aiFeedbacks?.[0];
  const scheduledAtLabel = formatScheduledAt(session?.scheduledAt);
  const scheduledAtMs = session?.scheduledAt ? new Date(session.scheduledAt).getTime() : null;
  const isScheduledForFuture = Boolean(
    scheduledAtMs && scheduledAtMs > nowMs && session?.status === "SCHEDULED",
  );
  const perQuestionFeedback = feedback?.questionFeedback ?? [];
  const isGeneratingQuestions =
    Boolean(activeSessionId) && questions.length === 0 && !feedback;
  const isGeneratingFeedback =
    Boolean(session) &&
    questions.length > 0 &&
    session?.status !== "COMPLETED" &&
    questions.some((question) => question.answer);
  const canPracticeNow = !isScheduledForFuture;

  const slotsQuery = useQuery({
    queryKey: ["interview-slots", roleTarget.trim(), level],
    queryFn: () =>
      interviewApi.getSlots({
        date: formatLocalDateParam(),
        days: 7,
        roleTarget: roleTarget.trim(),
        level,
        timezoneOffsetMinutes: new Date().getTimezoneOffset(),
        now: new Date().toISOString(),
      }),
    enabled: roleTarget.trim().length >= 2,
    staleTime: 60_000,
    retry: 1,
  });

  const availableSlots = useMemo(
    () =>
      (slotsQuery.data ?? [])
        .filter(
          (slot) =>
            slot.available &&
            new Date(slot.startsAt).getTime() > nowMs + SLOT_START_BUFFER_MS,
        )
        .slice(0, 10),
    [nowMs, slotsQuery.data],
  );

  const selectedSlotLabel = formatScheduledAt(selectedSlot ?? undefined);
  const pendingSlotDate = formatSlotDate(pendingSlot?.startsAt);
  const pendingSlotStart = formatSlotTime(pendingSlot?.startsAt);
  const pendingSlotEnd = formatSlotTime(pendingSlot?.endsAt);
  const localTimeZone = getLocalTimeZone();

  const answeredCount = useMemo(
    () =>
      questions.filter((q) => (answers[q.questionId] ?? "").trim().length >= 5).length,
    [answers, questions],
  );

  const allAnswersReady = useMemo(
    () => questions.length > 0 && answeredCount === questions.length,
    [answeredCount, questions.length],
  );

  const visibleQuestionFeedback = useMemo(() => {
    const items = questions.map((question, index) => {
      const item = perQuestionFeedback.find(
        (entry) => entry.questionId === question.questionId,
      );
      return {
        index,
        question,
        feedback: item,
        score: item?.score ?? 0,
        hasStrengths: Boolean(item?.whatWorked?.length),
        hasWeaknesses: Boolean(item?.improve?.length),
      };
    });

    const filtered = items.filter((item) => {
      if (feedbackFocus === "strengths") return item.hasStrengths;
      if (feedbackFocus === "weaknesses") return item.hasWeaknesses;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (feedbackSort === "score-high") return b.score - a.score;
      if (feedbackSort === "score-low") return a.score - b.score;
      return a.index - b.index;
    });
  }, [feedbackFocus, feedbackSort, perQuestionFeedback, questions]);

  useEffect(() => {
    if (!questions.length) return;
    setCurrentQuestionIndex((prev) => Math.min(prev, questions.length - 1));
    setAnswers((current) => {
      const next = { ...current };
      for (const question of questions) {
        if (next[question.questionId] === undefined) {
          next[question.questionId] = question.answer ?? "";
        }
      }
      return next;
    });
  }, [questions]);

  useEffect(() => {
    setCurrentQuestionIndex(0);
  }, [activeSessionId]);

  useEffect(() => {
    if (initialRole) setRoleTarget(initialRole);
  }, [initialRole]);

  useEffect(() => {
    if (initialLevel) setLevel(initialLevel);
  }, [initialLevel]);

  useEffect(() => {
    if (feedback) setFeedbackQueued(false);
  }, [feedback]);

  useEffect(() => {
    if (scheduleMode === "now") setPendingSlot(null);
  }, [scheduleMode]);

  useEffect(() => {
    if (scheduleMode !== "slot") return;
    const intervalId = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(intervalId);
  }, [scheduleMode]);

  useEffect(() => {
    setSelectedSlot(null);
    setPendingSlot(null);
  }, [roleTarget, level]);

  useEffect(() => {
    if (!selectedSlot) return;
    if (new Date(selectedSlot).getTime() <= nowMs + SLOT_START_BUFFER_MS) {
      setSelectedSlot(null);
    }
  }, [nowMs, selectedSlot]);

  useEffect(() => {
    if (!pendingSlot) return;
    if (new Date(pendingSlot.startsAt).getTime() <= nowMs + SLOT_START_BUFFER_MS) {
      setPendingSlot(null);
    }
  }, [nowMs, pendingSlot]);

  useEffect(() => {
    if (!isScheduledForFuture) return;
    const intervalId = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(intervalId);
  }, [isScheduledForFuture]);

  useEffect(() => {
    if (!scheduledAtMs || scheduledAtMs <= Date.now() || !activeSessionId) return;

    const timeoutId = window.setTimeout(() => {
      setNowMs(Date.now());
      void queryClient.invalidateQueries({
        queryKey: ["interview-session", activeSessionId],
      });
      void queryClient.invalidateQueries({ queryKey: ["interviews"] });
    }, scheduledAtMs - Date.now() + 1000);

    return () => window.clearTimeout(timeoutId);
  }, [activeSessionId, queryClient, scheduledAtMs]);

  useEffect(() => {
    if (!pendingSlot) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingSlot(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingSlot]);

  const startMutation = useMutation({
    mutationFn: (scheduledAtOverride?: string) =>
      interviewApi.startSession({
        title: `${roleTarget} Mock Interview`,
        roleTarget,
        level,
        questionCount,
        scheduledAt:
          scheduledAtOverride ??
          (scheduleMode === "slot" ? selectedSlot ?? undefined : undefined),
      }),
    onSuccess: async (createdSession) => {
      setAnswers({});
      setCurrentQuestionIndex(0);
      setFeedbackQueued(false);
      setFeedbackFocus("all");
      setFeedbackSort("default");
      onSessionChange(createdSession.id);
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
      await queryClient.invalidateQueries({ queryKey: ["interview-slots"] });
      await queryClient.invalidateQueries({ queryKey: ["career-context"] });
      const wasScheduled = Boolean(createdSession.scheduledAt);
      if (bookingToastIdRef.current) {
        sonnerToast.dismiss(bookingToastIdRef.current);
        bookingToastIdRef.current = null;
      }
      if (wasScheduled) {
        sonnerToast.success("Interview scheduled", {
          description: `Booked for ${formatScheduledAt(createdSession.scheduledAt)}.`,
        });
      }
      toast({
        variant: wasScheduled ? "success" : "default",
        title: wasScheduled ? "Interview scheduled" : "Interview started",
        description: wasScheduled
          ? `Booked for ${formatScheduledAt(createdSession.scheduledAt)}. Questions are prepared early and unlock at your slot time.`
          : "AI question generation is now in progress.",
      });
    },
    onError: (error) => {
      if (bookingToastIdRef.current) {
        sonnerToast.dismiss(bookingToastIdRef.current);
        bookingToastIdRef.current = null;
      }
      sonnerToast.error("Could not book schedule", { description: formatError(error) });
      toast({
        title: "Could not start interview",
        description: formatError(error),
        variant: "destructive",
      });
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      interviewApi.submitAnswers(activeSessionId as string, {
        answers: questions.map((question) => ({
          questionId: question.questionId,
          answer: answers[question.questionId].trim(),
        })),
        transcript: questions
          .map((question) => `${question.prompt}\n${answers[question.questionId].trim()}`)
          .join("\n\n"),
      }),
    onMutate: () => {
      setFeedbackQueued(true);
      setFeedbackFocus("all");
      setFeedbackSort("default");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["interview-session", activeSessionId],
      });
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
      await queryClient.invalidateQueries({ queryKey: ["career-context"] });
      toast({
        title: "Answers submitted",
        description: "AI evaluation is being generated.",
      });
    },
    onError: (error) => {
      setFeedbackQueued(false);
      toast({
        title: "Could not submit answers",
        description: formatError(error),
        variant: "destructive",
      });
    },
  });

  const startNewInterview = () => {
    onSessionChange(null);
    setAnswers({});
    setCurrentQuestionIndex(0);
    setFeedbackQueued(false);
    setFeedbackFocus("all");
    setFeedbackSort("default");
  };

  const isWaitingForFeedback =
    submitMutation.isPending || feedbackQueued || isGeneratingFeedback;

  const confirmPendingSlot = () => {
    if (!pendingSlot) return;
    const slotStartsAt = pendingSlot.startsAt;
    if (new Date(slotStartsAt).getTime() <= Date.now() + SLOT_START_BUFFER_MS) {
      toast({
        variant: "destructive",
        title: "Slot is no longer available",
        description: "Please choose a future interview slot.",
      });
      setPendingSlot(null);
      void queryClient.invalidateQueries({ queryKey: ["interview-slots"] });
      return;
    }
    setSelectedSlot(slotStartsAt);
    setPendingSlot(null);
    setScheduleMode("slot");
    bookingToastIdRef.current = sonnerToast.loading("Booking interview slot...", {
      description: `Reserving ${formatScheduledAt(slotStartsAt)}.`,
    });
    startMutation.mutate(slotStartsAt);
  };

  const handleScheduleModeChange = (mode: ScheduleMode) => {
    setScheduleMode(mode);
    setNowMs(Date.now());
    if (mode === "slot") void slotsQuery.refetch();
  };

  const handleSlotClick = (slot: InterviewSlot) => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    if (new Date(slot.startsAt).getTime() <= currentNow + SLOT_START_BUFFER_MS) {
      toast({
        variant: "destructive",
        title: "Slot is no longer available",
        description: "Please choose a future interview slot.",
      });
      void queryClient.invalidateQueries({ queryKey: ["interview-slots"] });
      return;
    }
    setPendingSlot(slot);
  };

  const activeQuestion = questions[currentQuestionIndex];
  const overallScore = Math.round(feedback?.score ?? session?.score ?? 0);

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* 1. STUDIO SESSION BUILDER (Clean when configuring, compact once active) */}
      {/* ===================================================================== */}
      <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="mb-0 text-base font-semibold text-foreground">
                  {session ? session.title : "Configure Mock Interview"}
                </h2>
                {session && (
                  <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    {statusText[session.status]}
                  </span>
                )}
              </div>
              <p className="mb-0 text-xs text-muted-foreground">
                Role-tailored technical & behavioral prompts with line-by-line AI evaluation.
              </p>
            </div>
          </div>

          {session && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={startNewInterview}
              className="h-8 self-start rounded-lg px-3 text-xs sm:self-auto"
            >
              <RefreshCcw className="mr-1.5 h-3.5 w-3.5" />
              New Session
            </Button>
          )}
        </CardHeader>

        {/* Show Setup Form prominently when no session is loaded */}
        {!session && (
          <CardContent className="space-y-5 p-5">
            <div className="grid gap-4 lg:grid-cols-12">
              {/* Target Role */}
              <div className="space-y-1.5 lg:col-span-5">
                <label
                  htmlFor="interview-role-input"
                  className="block text-xs font-semibold text-foreground"
                >
                  Target Role
                </label>
                <Input
                  id="interview-role-input"
                  value={roleTarget}
                  onChange={(e) => setRoleTarget(e.target.value)}
                  placeholder="e.g. Frontend Developer, Data Analyst"
                  className="h-10 bg-background text-sm"
                />
              </div>

              {/* Experience Level Chips */}
              <div className="space-y-1.5 lg:col-span-4">
                <span className="block text-xs font-semibold text-foreground">
                  Experience Level
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {levelOptions.map((opt) => {
                    const active = level === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setLevel(opt)}
                        className={cn(
                          "h-10 rounded-lg border px-3 text-xs font-medium transition-colors",
                          active
                            ? "border-primary/35 bg-primary/10 text-primary"
                            : "border-border/70 bg-muted/40 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Question Count Pills */}
              <div className="space-y-1.5 lg:col-span-3">
                <span className="block text-xs font-semibold text-foreground">Questions</span>
                <div className="grid grid-cols-4 gap-1.5">
                  {questionCountOptions.map((count) => {
                    const active = questionCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setQuestionCount(count)}
                        className={cn(
                          "h-10 rounded-lg border text-xs font-semibold tabular-nums transition-colors",
                          active
                            ? "border-primary/35 bg-primary/10 text-primary"
                            : "border-border/70 bg-muted/40 text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Session Timing Bar */}
            <div className="space-y-4 border-t border-border/60 pt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="inline-flex w-fit rounded-xl border border-border/70 bg-muted/40 p-1">
                  {[
                    { value: "now", label: "Practice Now" },
                    { value: "slot", label: "Book Time Slot" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleScheduleModeChange(option.value as ScheduleMode)}
                      className={cn(
                        "rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors",
                        scheduleMode === option.value
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {scheduleMode === "now" && (
                  <Button
                    type="button"
                    disabled={roleTarget.trim().length < 2 || startMutation.isPending}
                    loading={startMutation.isPending}
                    onClick={() => startMutation.mutate(undefined)}
                    className="h-10 rounded-lg px-5 text-xs font-semibold shadow-sm shadow-primary/25"
                  >
                    <Play className="mr-1.5 h-3.5 w-3.5" />
                    Start Mock Interview
                  </Button>
                )}
              </div>

              {scheduleMode === "slot" && (
                <div className="space-y-3">
                  {slotsQuery.isLoading ? (
                    <CardGridLoading count={4} />
                  ) : slotsQuery.isError ? (
                    <div className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/10 p-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                      <span>
                        Could not load interview slots. Retry or switch to Practice Now.
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 rounded-lg text-xs"
                        onClick={() => void slotsQuery.refetch()}
                      >
                        Retry Slots
                      </Button>
                    </div>
                  ) : availableSlots.length > 0 ? (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                      {availableSlots.map((slot) => (
                        <button
                          key={slot.startsAt}
                          type="button"
                          onClick={() => handleSlotClick(slot)}
                          className={cn(
                            "rounded-xl border p-3 text-left transition-colors",
                            selectedSlot === slot.startsAt
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border/70 bg-muted/30 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                          )}
                        >
                          <Clock3 className="mb-1.5 h-3.5 w-3.5 text-primary" />
                          <span className="block text-xs font-semibold leading-snug">
                            {formatSlotLabel(slot.startsAt)}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mb-0 text-xs text-muted-foreground">
                      No open interview slots available this week. Use Practice Now to start
                      immediately.
                    </p>
                  )}

                  {selectedSlotLabel && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/10 px-4 py-2.5 text-xs">
                      <span className="text-foreground">
                        Selected slot: <strong className="font-semibold">{selectedSlotLabel}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedSlot(null)}
                        className="font-semibold text-primary hover:underline"
                      >
                        Change
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* ===================================================================== */}
      {/* 2. ERROR / LOADING STATES                                             */}
      {/* ===================================================================== */}
      {activeQuery.error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Interview Error</AlertTitle>
          <AlertDescription>{formatError(activeQuery.error)}</AlertDescription>
        </Alert>
      )}

      {isGeneratingQuestions && (
        <Card className="rounded-xl border border-primary/25 bg-primary/[0.05] shadow-sm">
          <CardContent className="flex flex-col items-center justify-center gap-3 p-10 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="mb-0 text-sm font-semibold text-foreground">
              Preparing tailored questions for {roleTarget}...
            </p>
            <p className="mb-0 text-xs text-muted-foreground">
              Generating {questionCount} role-specific prompts calibrated to {level} level.
            </p>
          </CardContent>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* 3. LOCKED FUTURE BOOKING                                              */}
      {/* ===================================================================== */}
      {questions.length > 0 && isScheduledForFuture && (
        <Card className="rounded-xl border border-primary/25 bg-primary/[0.06] shadow-sm">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/15 text-primary">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="mb-0 text-sm font-semibold text-foreground">
                Interview locked until {scheduledAtLabel}
              </p>
              <p className="mb-0 text-xs leading-relaxed text-muted-foreground">
                Career Pilot AI has prepared {questions.length} tailored questions in advance.
                Answer editors will unlock automatically at your scheduled slot time.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* 4. ACTIVE PRACTICE WORKSPACE (Step Focus Mode OR All Questions)       */}
      {/* ===================================================================== */}
      {questions.length > 0 && !isScheduledForFuture && !feedback && (
        <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
          <CardHeader className="space-y-3 border-b border-border/70 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-foreground tabular-nums">
                  {answeredCount} of {questions.length} answered
                </span>
                <span className="text-xs text-muted-foreground">
                  · Min 5 characters per answer
                </span>
              </div>

              {/* View Toggle: Step Focus vs All */}
              <div className="inline-flex rounded-lg border border-border/70 bg-muted/40 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPracticeLayout("step")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors",
                    practiceLayout === "step"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Layers className="h-3.5 w-3.5" />
                  Focused Step
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeLayout("all")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors",
                    practiceLayout === "all"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <ListChecks className="h-3.5 w-3.5" />
                  All Questions
                </button>
              </div>
            </div>

            {/* Answer Progress Bar */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{
                  width: `${Math.round((answeredCount / Math.max(1, questions.length)) * 100)}%`,
                }}
              />
            </div>

            {/* Step Selector Pills (shown in Focused Step mode) */}
            {practiceLayout === "step" && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {questions.map((q, idx) => {
                  const isDone = (answers[q.questionId] ?? "").trim().length >= 5;
                  const isCurrent = idx === currentQuestionIndex;
                  return (
                    <button
                      key={q.questionId}
                      type="button"
                      onClick={() => setCurrentQuestionIndex(idx)}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold tabular-nums transition-colors",
                        isCurrent
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : isDone
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-border/70 bg-muted/40 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {isDone && !isCurrent && <Check className="h-3 w-3" />}
                      Q{idx + 1}
                    </button>
                  );
                })}
              </div>
            )}
          </CardHeader>

          <CardContent className="p-5 sm:p-6">
            {isWaitingForFeedback ? (
              <div className="space-y-4 py-8 text-center">
                <Loader2 className="mx-auto h-7 w-7 animate-spin text-primary" />
                <div>
                  <p className="mb-0 text-sm font-semibold text-foreground">
                    {submitMutation.isPending
                      ? "Submitting your responses..."
                      : "Evaluating answers & building your coaching report..."}
                  </p>
                  <p className="mb-0 mt-1 text-xs text-muted-foreground">
                    Scoring depth, clarity, and generating model stronger answers.
                  </p>
                </div>
                <TableLoading rows={2} columns={1} />
              </div>
            ) : practiceLayout === "step" && activeQuestion ? (
              <div className="space-y-5">
                <div className="space-y-2">
                  <span className="inline-flex rounded-md border border-primary/20 bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                    Question {currentQuestionIndex + 1} of {questions.length}
                  </span>
                  <h3 className="mb-0 text-base font-semibold leading-relaxed text-foreground sm:text-lg">
                    {activeQuestion.prompt}
                  </h3>
                </div>

                <div className="space-y-2">
                  <textarea
                    value={answers[activeQuestion.questionId] ?? ""}
                    onChange={(e) =>
                      setAnswers((curr) => ({
                        ...curr,
                        [activeQuestion.questionId]: e.target.value,
                      }))
                    }
                    disabled={session?.status === "COMPLETED" || !canPracticeNow}
                    placeholder="Structure your answer using Context → Action → Measurable Outcome (STAR)..."
                    className="min-h-44 w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Tip: Include concrete metrics, trade-offs, and your direct ownership.</span>
                    <span className="tabular-nums">
                      {(answers[activeQuestion.questionId] ?? "").trim().length} chars
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={currentQuestionIndex === 0}
                      onClick={() => setCurrentQuestionIndex((i) => Math.max(0, i - 1))}
                      className="h-9 rounded-lg px-3.5 text-xs"
                    >
                      <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                      Previous
                    </Button>
                    {currentQuestionIndex < questions.length - 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setCurrentQuestionIndex((i) => Math.min(questions.length - 1, i + 1))
                        }
                        className="h-9 rounded-lg px-3.5 text-xs"
                      >
                        Next Question
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      !allAnswersReady ||
                      !canPracticeNow ||
                      submitMutation.isPending ||
                      feedbackQueued
                    }
                    loading={submitMutation.isPending}
                    onClick={() => submitMutation.mutate()}
                    className="h-9 rounded-lg px-5 text-xs font-semibold shadow-sm shadow-primary/25"
                  >
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                    Submit All Answers
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="divide-y divide-border/70">
                  {questions.map((question, idx) => (
                    <div key={question.questionId} className="space-y-3 py-5 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-xs font-semibold text-primary tabular-nums">
                          {idx + 1}
                        </span>
                        <p className="mb-0 text-sm font-medium leading-relaxed text-foreground">
                          {question.prompt}
                        </p>
                      </div>
                      <textarea
                        value={answers[question.questionId] ?? ""}
                        onChange={(e) =>
                          setAnswers((curr) => ({
                            ...curr,
                            [question.questionId]: e.target.value,
                          }))
                        }
                        disabled={session?.status === "COMPLETED" || !canPracticeNow}
                        placeholder="Write your answer with context, action, and measurable outcome..."
                        className="min-h-28 w-full resize-y rounded-xl border border-input bg-background px-4 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end border-t border-border/60 pt-4">
                  <Button
                    type="button"
                    disabled={
                      !allAnswersReady ||
                      !canPracticeNow ||
                      submitMutation.isPending ||
                      feedbackQueued
                    }
                    loading={submitMutation.isPending}
                    onClick={() => submitMutation.mutate()}
                    className="h-10 rounded-lg px-6 text-xs font-semibold shadow-sm shadow-primary/25"
                  >
                    <Send className="mr-1.5 h-3.5 w-3.5" />
                    Submit All Answers
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* 5. COMPLETED SESSION AI EVALUATION REPORT                             */}
      {/* ===================================================================== */}
      {questions.length > 0 && !isScheduledForFuture && feedback && (
        <div className="space-y-6">
          {/* Executive Score Banner */}
          <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
            <CardContent className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_240px] lg:items-center">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Evaluation Complete
                  </span>
                  {session?.performance?.grade && (
                    <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-primary">
                      {session.performance.grade}
                    </span>
                  )}
                </div>

                <h3 className="mb-0 text-xl font-bold tracking-tight text-foreground">
                  Interview Performance Summary
                </h3>
                <p className="mb-0 text-sm leading-relaxed text-muted-foreground">
                  {feedback.summary}
                </p>
              </div>

              <div className="rounded-xl border border-border/70 bg-muted/25 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">Overall Score</span>
                  <Award className="h-4 w-4 text-primary" />
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold tracking-tight text-foreground tabular-nums">
                    {overallScore}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">/ 100</span>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${Math.max(0, Math.min(overallScore, 100))}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Flat 3-Column Strengths / Gaps / Next Actions Strip */}
          <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
            <div className="grid divide-y divide-border/70 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
              <div className="space-y-3 p-5">
                <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Key Strengths
                </p>
                <ul className="space-y-2">
                  {(feedback.strengths?.length
                    ? feedback.strengths
                    : ["Clear communication baseline established."]
                  ).map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 p-5">
                <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Identified Gaps
                </p>
                <ul className="space-y-2">
                  {(feedback.weaknesses?.length
                    ? feedback.weaknesses
                    : ["No critical gaps flagged in this session."]
                  ).map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 p-5">
                <p className="mb-0 text-xs font-semibold uppercase tracking-wider text-primary">
                  Recommended Next Actions
                </p>
                <ul className="space-y-2">
                  {(feedback.suggestions?.length
                    ? feedback.suggestions
                    : ["Revisit model answers below and practice again."]
                  ).map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90"
                    >
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          {/* Per-Question Coaching Breakdown */}
          <Card className="rounded-xl border border-border/75 bg-card shadow-sm">
            <CardHeader className="flex flex-col gap-3 border-b border-border/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-primary" />
                <h4 className="mb-0 text-base font-semibold text-foreground">
                  Question-by-Question Coaching
                </h4>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-border/70 bg-muted/40 p-0.5 text-xs">
                  {feedbackFocusOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFeedbackFocus(opt.value)}
                      className={cn(
                        "rounded-md px-2.5 py-1 font-medium transition-colors",
                        feedbackFocus === opt.value
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <select
                  value={feedbackSort}
                  onChange={(e) => setFeedbackSort(e.target.value as FeedbackSort)}
                  className="h-8 rounded-lg border border-border/70 bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:ring-2 focus:ring-ring"
                  aria-label="Sort feedback questions"
                >
                  {feedbackSortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </CardHeader>

            <CardContent className="divide-y divide-border/70 p-0">
              {visibleQuestionFeedback.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-muted-foreground">
                  No question feedback matches this filter.
                </div>
              ) : (
                visibleQuestionFeedback.map((item) => (
                  <div key={item.question.questionId} className="space-y-4 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                          Question {item.index + 1}
                        </span>
                        <p className="mb-0 mt-1 text-sm font-semibold text-foreground">
                          {item.question.prompt}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums">
                        {Math.round(item.feedback?.score ?? 0)} / 100
                      </span>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                      {feedbackFocus !== "weaknesses" && (
                        <div className="space-y-1.5">
                          <p className="mb-0 text-xs font-semibold text-foreground">
                            What Worked
                          </p>
                          <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
                            {(item.feedback?.whatWorked?.length
                              ? item.feedback.whatWorked
                              : ["Clear baseline attempt."]
                            ).map((point) => (
                              <li key={point}>• {point}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {feedbackFocus !== "strengths" && (
                        <div className="space-y-1.5">
                          <p className="mb-0 text-xs font-semibold text-foreground">
                            How to Improve
                          </p>
                          <ul className="space-y-1 text-xs leading-relaxed text-muted-foreground">
                            {(item.feedback?.improve?.length
                              ? item.feedback.improve
                              : ["Add measurable impact metrics."]
                            ).map((point) => (
                              <li key={point}>• {point}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div
                        className={cn(
                          "rounded-lg border border-primary/20 bg-primary/[0.06] p-3.5",
                          feedbackFocus !== "all" && "lg:col-span-2",
                        )}
                      >
                        <p className="mb-1 text-xs font-semibold text-primary">
                          Model Stronger Answer
                        </p>
                        <p className="mb-0 text-xs leading-relaxed text-foreground/90">
                          {item.feedback?.strongerAnswer ??
                            "Structure your response around context, concrete action taken, and measurable outcome."}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Clean Next-Step Action Bar */}
          <div className="flex flex-col gap-3 rounded-xl border border-border/75 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="mb-0 text-sm font-semibold text-foreground">
                Ready for your next step?
              </p>
              <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                Start another mock interview or update your Skill Matrix & Roadmap from these
                results.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-lg px-3.5 text-xs"
                asChild
              >
                <Link href={getWorkspaceHref(workspaceBase, "roadmap")}>
                  <Route className="mr-1.5 h-3.5 w-3.5 text-primary" />
                  View Roadmap
                </Link>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={startNewInterview}
                className="h-9 rounded-lg px-4 text-xs font-semibold shadow-sm shadow-primary/20"
              >
                <RefreshCcw className="mr-1.5 h-3.5 w-3.5" />
                New Practice Session
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 6. SLOT BOOKING CONFIRMATION MODAL                                    */}
      {/* ===================================================================== */}
      {pendingSlot && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="slot-confirmation-title"
          onClick={() => setPendingSlot(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                <CalendarClock className="h-5 w-5" />
              </div>
              <div>
                <h3
                  id="slot-confirmation-title"
                  className="mb-0 text-base font-semibold text-foreground"
                >
                  Confirm Interview Slot
                </h3>
                <p className="mb-0 mt-1 text-xs leading-relaxed text-muted-foreground">
                  Review your role, level, and local start time before booking.
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-border/70 bg-muted/25 p-4 text-xs">
              <div>
                <span className="text-muted-foreground">Scheduled Time</span>
                <p className="mb-0 mt-0.5 text-sm font-semibold text-foreground">
                  {pendingSlotDate}
                </p>
                <p className="mb-0 mt-0.5 text-foreground/85">
                  {pendingSlotStart} – {pendingSlotEnd}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-border/60 pt-3">
                <div>
                  <span className="text-muted-foreground">Target Role</span>
                  <p className="mb-0 mt-0.5 font-semibold text-foreground">{roleTarget}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Level</span>
                  <p className="mb-0 mt-0.5 font-semibold text-foreground">{level}</p>
                </div>
              </div>
              <p className="mb-0 rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-primary">
                Time zone: {localTimeZone}. Prompts unlock automatically at start time.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-lg text-xs"
                disabled={startMutation.isPending}
                onClick={() => setPendingSlot(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="h-9 rounded-lg text-xs font-semibold shadow-sm shadow-primary/20"
                loading={startMutation.isPending}
                disabled={startMutation.isPending}
                onClick={confirmPendingSlot}
              >
                {startMutation.isPending ? "Booking..." : "Confirm & Book"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
