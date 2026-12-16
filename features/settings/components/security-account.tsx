"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  KeyRound,
  Lock,
  MailCheck,
  MailWarning,
  ShieldAlert,
  ShieldCheck,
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
import { useAuthStore } from "@/shared/store/auth-store";
import { useToast } from "@/shared/hooks/use-toast";

export function SecurityAccount() {
  const { toast } = useToast();
  const storedUser = useAuthStore((state) => state.user);
  const storedRole = useAuthStore((state) => state.role);
  const userQuery = useQuery({
    queryKey: ["auth-me"],
    queryFn: async () => {
      const response = await authApi.me();
      return response.data;
    },
  });

  const userData = userQuery.data ?? storedUser;
  const email = userData?.email || "";
  const verified = Boolean(userQuery.data?.emailVerifiedAt);
  const roleLabel = userQuery.data?.role || storedRole || "USER";
  const verifiedDate = userQuery.data?.emailVerifiedAt
    ? new Date(userQuery.data.emailVerifiedAt).toLocaleDateString()
    : null;

  const resendMutation = useMutation({
    mutationFn: () => authApi.resendVerification(),
    onSuccess: () => {
      toast({
        variant: "success",
        title: "Verification email sent",
        description: "Check your inbox for a fresh verification link.",
      });
    },
    onError: (error: { message?: string }) => {
      toast({
        variant: "destructive",
        title: "Could not send verification",
        description: error.message || "Please try again.",
      });
    },
  });

  const passwordResetMutation = useMutation({
    mutationFn: () => authApi.forgotPassword(email),
    onSuccess: () => {
      toast({
        variant: "success",
        title: "Password reset link sent",
        description: "Use the link in your inbox to set a new password.",
      });
    },
    onError: (error: { message?: string }) => {
      toast({
        variant: "destructive",
        title: "Could not send reset link",
        description: error.message || "Please try again.",
      });
    },
  });

  return (
    <div className="space-y-6">
      <Card className="rounded-2xl border border-border/75 bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <ShieldAlert className="h-4 w-4 text-primary" />
                Sign-in & Credentials
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                Verify account ownership and manage email-backed password recovery.
              </CardDescription>
            </div>
            <span
              className={
                verified
                  ? "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                  : "inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary"
              }
            >
              {verified ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <MailWarning className="h-3.5 w-3.5" />
              )}
              {verified ? "Email Verified" : "Verification Pending"}
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 p-5 sm:p-6">
          {/* Account Summary Child Strip */}
          <div className="grid gap-3 rounded-xl border border-border/70 bg-muted/25 p-4 sm:grid-cols-3">
            <div>
              <p className="mb-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Primary Email
              </p>
              <p className="mb-0 mt-1 truncate text-xs font-semibold text-foreground">
                {email || "Not available"}
              </p>
            </div>
            <div>
              <p className="mb-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Workspace Role
              </p>
              <p className="mb-0 mt-1 text-xs font-semibold text-foreground">
                {roleLabel}
              </p>
            </div>
            <div>
              <p className="mb-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Verification State
              </p>
              <p className="mb-0 mt-1 text-xs font-semibold text-foreground">
                {verified
                  ? verifiedDate
                    ? `Verified on ${verifiedDate}`
                    : "Verified"
                  : "Action required"}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Child Card 1: Email Verification */}
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/75 bg-background/50 p-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    {verified ? (
                      <MailCheck className="h-5 w-5" />
                    ) : (
                      <MailWarning className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="mb-0 text-sm font-semibold text-foreground">
                      Email verification
                    </p>
                    <p className="mb-0 mt-0.5 truncate text-xs text-muted-foreground">
                      {email || "No email available"}
                    </p>
                  </div>
                </div>

                <ul className="space-y-1.5 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    <span>Protects account recovery and password resets</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    <span>Enables verified security alerts for new sign-ins</span>
                  </li>
                </ul>
              </div>

              <Button
                className="h-9 w-full rounded-xl text-xs font-semibold"
                variant={verified ? "outline" : "default"}
                disabled={verified || resendMutation.isPending}
                onClick={() => resendMutation.mutate()}
              >
                {verified ? "Email Verified" : "Resend verification email"}
              </Button>
            </div>

            {/* Child Card 2: Password Management */}
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/75 bg-background/50 p-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="mb-0 text-sm font-semibold text-foreground">
                      Password & recovery
                    </p>
                    <p className="mb-0 mt-0.5 text-xs text-muted-foreground">
                      Request a time-limited token link to update your password.
                    </p>
                  </div>
                </div>

                <ul className="space-y-1.5 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-primary" />
                    <span>Use at least 12 characters with mixed symbols</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    <span>Reset links expire automatically after use</span>
                  </li>
                </ul>
              </div>

              <Button
                className="h-9 w-full rounded-xl text-xs font-semibold"
                variant="outline"
                disabled={!email || passwordResetMutation.isPending}
                onClick={() => passwordResetMutation.mutate()}
              >
                {passwordResetMutation.isPending
                  ? "Sending reset link..."
                  : "Send password reset link"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
