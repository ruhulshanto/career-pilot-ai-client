"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  CalendarClock,
  Mail,
  Map,
  MessageCircle,
  MoonStar,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { useToast } from "@/shared/hooks/use-toast";
import { SwitchControl } from "./profile-section-editors";

type NotificationPreferences = {
  emailNotifications: boolean;
  inAppNotifications: boolean;
  emailDigestCadence: "instant" | "daily" | "weekly";
  digestDeliveryTime: string;
  roadmapReminders: boolean;
  roadmapCadence: "daily" | "every_3_days" | "weekly";
  interviewReminders: boolean;
  interviewLeadTime: "15m" | "1h" | "24h";
  jobAlerts: boolean;
  jobMatchThreshold: "50" | "75" | "85";
  mentoringReminders: boolean;
  mentoringCadence: "weekly" | "biweekly" | "monthly";
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  pauseWeekends: boolean;
};

const defaultPreferences: NotificationPreferences = {
  emailNotifications: true,
  inAppNotifications: true,
  emailDigestCadence: "daily",
  digestDeliveryTime: "09:00",
  roadmapReminders: true,
  roadmapCadence: "every_3_days",
  interviewReminders: true,
  interviewLeadTime: "1h",
  jobAlerts: true,
  jobMatchThreshold: "75",
  mentoringReminders: true,
  mentoringCadence: "weekly",
  quietHoursEnabled: false,
  quietHoursStart: "22:00",
  quietHoursEnd: "08:00",
  pauseWeekends: false,
};

const storageKey = "career-ai-notification-preferences";

export function NotificationsSettings() {
  const { toast } = useToast();
  const [preferences, setPreferences] =
    useState<NotificationPreferences>(defaultPreferences);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(storageKey);
    if (raw) {
      try {
        setPreferences({ ...defaultPreferences, ...JSON.parse(raw) });
      } catch {
        window.localStorage.removeItem(storageKey);
      }
    }
    setLoaded(true);
  }, []);

  const toggleBoolean = (
    key:
      | "emailNotifications"
      | "inAppNotifications"
      | "roadmapReminders"
      | "interviewReminders"
      | "jobAlerts"
      | "mentoringReminders"
      | "quietHoursEnabled"
      | "pauseWeekends",
  ) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  const setSelect = <K extends keyof NotificationPreferences>(
    key: K,
    value: NotificationPreferences[K],
  ) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  const savePreferences = () => {
    window.localStorage.setItem(storageKey, JSON.stringify(preferences));
    toast({
      variant: "success",
      title: "Notification preferences saved",
      description: "Your channels, alert cadence, and quiet hours were updated.",
    });
  };

  const resetPreferences = () => {
    setPreferences(defaultPreferences);
    window.localStorage.setItem(storageKey, JSON.stringify(defaultPreferences));
    toast({
      title: "Defaults restored",
      description: "Notification settings have been reset to recommended defaults.",
    });
  };

  const enabledAlertCount = [
    preferences.roadmapReminders,
    preferences.interviewReminders,
    preferences.jobAlerts,
    preferences.mentoringReminders,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6 pb-6">
      {/* 1. Delivery Channels & Digest */}
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <Mail className="h-4 w-4 text-primary" />
                Delivery Channels & Digest
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Control where notifications are delivered and how email summaries are batched.
              </CardDescription>
            </div>
            <span className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary tabular-nums">
              {enabledAlertCount}/4 alert streams active
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="rounded-xl border border-border/75 bg-background/50 p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Mail className="h-4 w-4" />
                </div>
                <div>
                  <p className="mb-0 text-sm font-semibold text-foreground">
                    Email notifications
                  </p>
                  <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                    Receive roadmap check-ins, job matches, and security notices in your inbox.
                  </p>
                </div>
              </div>
              <SwitchControl
                checked={preferences.emailNotifications}
                disabled={!loaded}
                label="Toggle email notifications"
                onCheckedChange={() => toggleBoolean("emailNotifications")}
              />
            </div>

            {preferences.emailNotifications && (
              <div className="mt-4 grid gap-3 border-t border-border/60 pt-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    Email digest cadence
                  </label>
                  <select
                    value={preferences.emailDigestCadence}
                    onChange={(e) =>
                      setSelect(
                        "emailDigestCadence",
                        e.target.value as NotificationPreferences["emailDigestCadence"],
                      )
                    }
                    className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none"
                  >
                    <option value="instant">Instant (send as events happen)</option>
                    <option value="daily">Daily digest summary</option>
                    <option value="weekly">Weekly Monday recap</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    Preferred digest window
                  </label>
                  <select
                    value={preferences.digestDeliveryTime}
                    onChange={(e) => setSelect("digestDeliveryTime", e.target.value)}
                    disabled={preferences.emailDigestCadence === "instant"}
                    className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none disabled:opacity-50"
                  >
                    <option value="09:00">Morning (09:00 AM)</option>
                    <option value="13:00">Midday (01:00 PM)</option>
                    <option value="18:00">Evening (06:00 PM)</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-border/75 bg-background/50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <p className="mb-0 text-sm font-semibold text-foreground">
                  In-app workspace alerts
                </p>
                <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                  Show badge counts and real-time completion alerts inside Career Pilot.
                </p>
              </div>
            </div>
            <SwitchControl
              checked={preferences.inAppNotifications}
              disabled={!loaded}
              label="Toggle in-app notifications"
              onCheckedChange={() => toggleBoolean("inAppNotifications")}
            />
          </div>
        </CardContent>
      </Card>

      {/* 2. Career & Learning Triggers with Child Rules */}
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <CardTitle className="flex items-center gap-2 text-lg font-bold">
            <Sparkles className="h-4 w-4 text-primary" />
            Career & Learning Alerts
          </CardTitle>
          <CardDescription className="mt-1 text-xs">
            Fine-tune reminder timing and minimum match quality for each activity stream.
          </CardDescription>
        </CardHeader>

        <CardContent className="grid gap-4 p-5 sm:p-6 md:grid-cols-2">
          {/* Roadmap Reminders */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/75 bg-background/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <Map className="h-4 w-4" />
                </div>
                <div>
                  <p className="mb-0 text-sm font-semibold text-foreground">
                    Roadmap reminders
                  </p>
                  <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                    Nudges for pending milestones and skill progression.
                  </p>
                </div>
              </div>
              <SwitchControl
                checked={preferences.roadmapReminders}
                disabled={!loaded}
                label="Toggle roadmap reminders"
                onCheckedChange={() => toggleBoolean("roadmapReminders")}
              />
            </div>

            <div className="space-y-1 border-t border-border/60 pt-3">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Check-in cadence
              </label>
              <select
                value={preferences.roadmapCadence}
                disabled={!preferences.roadmapReminders}
                onChange={(e) =>
                  setSelect(
                    "roadmapCadence",
                    e.target.value as NotificationPreferences["roadmapCadence"],
                  )
                }
                className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none disabled:opacity-50"
              >
                <option value="daily">Daily progress nudge</option>
                <option value="every_3_days">Every 3 days (Recommended)</option>
                <option value="weekly">Weekly Monday check-in</option>
              </select>
            </div>
          </div>

          {/* Interview Reminders */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/75 bg-background/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <CalendarClock className="h-4 w-4" />
                </div>
                <div>
                  <p className="mb-0 text-sm font-semibold text-foreground">
                    Interview practice alerts
                  </p>
                  <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                    Preparation reminders before scheduled mock sessions.
                  </p>
                </div>
              </div>
              <SwitchControl
                checked={preferences.interviewReminders}
                disabled={!loaded}
                label="Toggle interview reminders"
                onCheckedChange={() => toggleBoolean("interviewReminders")}
              />
            </div>

            <div className="space-y-1 border-t border-border/60 pt-3">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Reminder lead time
              </label>
              <select
                value={preferences.interviewLeadTime}
                disabled={!preferences.interviewReminders}
                onChange={(e) =>
                  setSelect(
                    "interviewLeadTime",
                    e.target.value as NotificationPreferences["interviewLeadTime"],
                  )
                }
                className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none disabled:opacity-50"
              >
                <option value="15m">15 minutes before</option>
                <option value="1h">1 hour before</option>
                <option value="24h">24 hours before</option>
              </select>
            </div>
          </div>

          {/* Job Alerts */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/75 bg-background/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <BriefcaseBusiness className="h-4 w-4" />
                </div>
                <div>
                  <p className="mb-0 text-sm font-semibold text-foreground">Job match alerts</p>
                  <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                    Notify when new roles match your resume & target skills.
                  </p>
                </div>
              </div>
              <SwitchControl
                checked={preferences.jobAlerts}
                disabled={!loaded}
                label="Toggle job alerts"
                onCheckedChange={() => toggleBoolean("jobAlerts")}
              />
            </div>

            <div className="space-y-1 border-t border-border/60 pt-3">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Minimum fit score threshold
              </label>
              <select
                value={preferences.jobMatchThreshold}
                disabled={!preferences.jobAlerts}
                onChange={(e) =>
                  setSelect(
                    "jobMatchThreshold",
                    e.target.value as NotificationPreferences["jobMatchThreshold"],
                  )
                }
                className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none disabled:opacity-50"
              >
                <option value="50">All relevant matches (50%+)</option>
                <option value="75">Strong matches only (75%+)</option>
                <option value="85">Top-tier matches only (85%+)</option>
              </select>
            </div>
          </div>

          {/* Mentoring Reminders */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-border/75 bg-background/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div>
                  <p className="mb-0 text-sm font-semibold text-foreground">
                    Mentoring updates
                  </p>
                  <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                    Session feedback alerts and weekly mentor review nudges.
                  </p>
                </div>
              </div>
              <SwitchControl
                checked={preferences.mentoringReminders}
                disabled={!loaded}
                label="Toggle mentoring reminders"
                onCheckedChange={() => toggleBoolean("mentoringReminders")}
              />
            </div>

            <div className="space-y-1 border-t border-border/60 pt-3">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Prompt frequency
              </label>
              <select
                value={preferences.mentoringCadence}
                disabled={!preferences.mentoringReminders}
                onChange={(e) =>
                  setSelect(
                    "mentoringCadence",
                    e.target.value as NotificationPreferences["mentoringCadence"],
                  )
                }
                className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none disabled:opacity-50"
              >
                <option value="weekly">Weekly review prompt</option>
                <option value="biweekly">Bi-weekly check-in</option>
                <option value="monthly">Monthly milestone summary</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Quiet Hours */}
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <MoonStar className="h-4 w-4 text-primary" />
                Quiet Hours & Focus Window
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Pause non-critical emails during sleep or deep-work hours.
              </CardDescription>
            </div>
            <SwitchControl
              checked={preferences.quietHoursEnabled}
              disabled={!loaded}
              label="Enable quiet hours"
              onCheckedChange={() => toggleBoolean("quietHoursEnabled")}
            />
          </div>
        </CardHeader>

        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Mute from
              </label>
              <input
                type="time"
                value={preferences.quietHoursStart}
                disabled={!preferences.quietHoursEnabled}
                onChange={(e) => setSelect("quietHoursStart", e.target.value)}
                className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground">
                Resume at
              </label>
              <input
                type="time"
                value={preferences.quietHoursEnd}
                disabled={!preferences.quietHoursEnabled}
                onChange={(e) => setSelect("quietHoursEnd", e.target.value)}
                className="h-9 w-full rounded-xl border border-border/80 bg-background px-3 text-xs text-foreground outline-none disabled:opacity-50"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/75 bg-background/50 px-3.5 py-2.5">
              <div>
                <p className="mb-0 text-xs font-semibold text-foreground">Pause weekends</p>
                <p className="mb-0 text-[11px] text-muted-foreground">Skip Sat–Sun digests</p>
              </div>
              <SwitchControl
                checked={preferences.pauseWeekends}
                disabled={!loaded}
                label="Pause weekend notifications"
                onCheckedChange={() => toggleBoolean("pauseWeekends")}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 rounded-xl px-3 text-xs text-muted-foreground"
              onClick={resetPreferences}
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Reset defaults
            </Button>
            <Button
              type="button"
              className="h-10 rounded-xl px-5 text-xs font-semibold shadow-sm shadow-primary/20"
              onClick={savePreferences}
            >
              <Save className="mr-1.5 h-3.5 w-3.5" />
              Save preferences
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
