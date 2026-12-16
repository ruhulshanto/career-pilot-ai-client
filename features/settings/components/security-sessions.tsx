"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Globe,
  Laptop,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { authApi } from "@/services/auth/auth-api";
import { useToast } from "@/shared/hooks/use-toast";

type Session = {
  id: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  lastSeenAt: string;
  expiresAt: string;
  createdAt: string;
  isCurrent: boolean;
};

function parseSessionDevice(userAgent?: string | null) {
  const ua = (userAgent || "").toLowerCase();
  const isMobile = /iphone|ipad|android|mobile/.test(ua);

  let browser = "Browser session";
  if (ua.includes("edg/")) browser = "Microsoft Edge";
  else if (ua.includes("chrome/")) browser = "Google Chrome";
  else if (ua.includes("firefox/")) browser = "Mozilla Firefox";
  else if (ua.includes("safari/") && !ua.includes("chrome")) browser = "Apple Safari";

  let os = "Unknown OS";
  if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("mac os") || ua.includes("macintosh")) os = "macOS";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("iphone") || ua.includes("ipad")) os = "iOS";
  else if (ua.includes("linux")) os = "Linux";

  return {
    label: userAgent ? `${browser} · ${os}` : "Unknown device",
    isMobile,
  };
}

export function SecuritySessions() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const sessionsQuery = useQuery({
    queryKey: ["auth-sessions"],
    queryFn: async () => {
      const response = await authApi.sessions();
      return (response.data ?? []) as Session[];
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => authApi.revokeSession(sessionId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth-sessions"] });
      toast({
        variant: "success",
        title: "Session revoked",
        description: "That device no longer has access.",
      });
    },
    onError: (error: { message?: string }) => {
      toast({
        variant: "destructive",
        title: "Could not revoke session",
        description: error.message || "Please try again.",
      });
    },
  });

  const revokeOthersMutation = useMutation({
    mutationFn: () => authApi.revokeOtherSessions(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["auth-sessions"] });
      toast({
        variant: "success",
        title: "Other sessions logged out",
        description: "Only this device remains active.",
      });
    },
    onError: (error: { message?: string }) => {
      toast({
        variant: "destructive",
        title: "Could not update sessions",
        description: error.message || "Please try again.",
      });
    },
  });

  const sessions = sessionsQuery.data ?? [];

  return (
    <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
      <CardHeader className="border-b border-border/60 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Active Devices & Sessions
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              Review signed-in browsers, IP locations, and revoke unfamiliar devices.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-9 rounded-xl px-3.5 text-xs font-semibold"
            onClick={() => revokeOthersMutation.mutate()}
            disabled={revokeOthersMutation.isPending || sessions.length <= 1}
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Logout other sessions
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-5 sm:p-6">
        {sessionsQuery.isLoading ? (
          <p className="mb-0 text-xs text-muted-foreground">Loading active sessions...</p>
        ) : null}

        {!sessionsQuery.isLoading && sessions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
            No active sessions found.
          </div>
        ) : null}

        {sessions.map((session) => {
          const device = parseSessionDevice(session.userAgent);
          const DeviceIcon = device.isMobile ? Smartphone : Laptop;

          return (
            <div
              key={session.id}
              className="flex flex-col gap-4 rounded-xl border border-border/75 bg-background/50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                  <DeviceIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="mb-0 text-sm font-semibold text-foreground">
                      {device.label}
                    </p>
                    {session.isCurrent ? (
                      <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Current device
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Globe className="h-3 w-3" />
                      {session.ipAddress || "Unknown IP"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MonitorSmartphone className="h-3 w-3" />
                      Last seen {new Date(session.lastSeenAt).toLocaleString()}
                    </span>
                  </div>
                  {session.userAgent ? (
                    <p
                      title={session.userAgent}
                      className="mb-0 truncate text-[11px] text-muted-foreground/80"
                    >
                      {session.userAgent}
                    </p>
                  ) : null}
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="h-8 shrink-0 rounded-xl px-3 text-xs font-semibold"
                disabled={session.isCurrent || revokeMutation.isPending}
                onClick={() => revokeMutation.mutate(session.id)}
              >
                {session.isCurrent ? "Active" : "Revoke"}
              </Button>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
