"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { CareerPilotTrajectoryIcon } from "@/shared/components/icons/CareerPilotTrajectoryIcon";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/shared/lib/utils";
import {
  loginSchema,
  signupSchema,
  type LoginSchema,
  type SignupSchema,
} from "../schemas/auth-schema";
import {
  useLoginMutation,
  useSignupMutation,
} from "../hooks/use-auth-mutations";
import { useAuthStore } from "@/shared/store/auth-store";
import { authApi } from "@/services/auth/auth-api";
import { getRoleDashboardHref } from "@/shared/lib/role-routing";

interface AuthFormProps {
  mode: "login" | "signup";
}

export const AuthForm = ({ mode }: AuthFormProps) => {
  const router = useRouter();
  const { toast } = useToast();
  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.role);
  const hasHydrated = useAuthStore((state) => state.hasHydrated);
  const setSession = useAuthStore((state) => state.setSession);
  const [activeMode, setActiveMode] = useState<"login" | "signup">(mode);
  const [nextPath, setNextPath] = useState("/");
  const [demoRoleLoading, setDemoRoleLoading] = useState<
    "USER" | "ADMIN" | "MENTOR" | null
  >(null);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const isCompletingAuthRef = useRef(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [contentHeight, setContentHeight] = useState<number | "auto">("auto");

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  useEffect(() => {
    const el = contentRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const measure = () => {
      const nextHeight = el.getBoundingClientRect().height;
      if (nextHeight > 0) {
        setContentHeight(Math.ceil(nextHeight));
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeMode]);

  const switchMode = (targetMode: "login" | "signup") => {
    if (targetMode === activeMode) return;
    setActiveMode(targetMode);
    if (typeof window !== "undefined") {
      const targetUrl =
        (targetMode === "signup" ? "/register" : "/login") +
        window.location.search;
      window.history.replaceState(null, "", targetUrl);
    }
  };

  const loginMutation = useLoginMutation();
  const signupMutation = useSignupMutation();

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next");
    if (next?.startsWith("/") && !next.startsWith("//")) {
      setNextPath(next);
    }
  }, []);

  useEffect(() => {
    if (!hasHydrated || !accessToken || isCompletingAuthRef.current) return;

    const rolePath = getRoleDashboardHref(role);
    const targetPath =
      nextPath && nextPath !== "/" && nextPath.startsWith(rolePath)
        ? nextPath
        : rolePath;
    router.replace(targetPath);
  }, [accessToken, hasHydrated, nextPath, role, router]);

  const loginForm = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<SignupSchema>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const signupPassword = signupForm.watch("password");
  const signupConfirmPassword = signupForm.watch("confirmPassword");
  const hasMinLength = signupPassword.length >= 6;
  const passwordsMatch =
    signupPassword.length > 0 && signupPassword === signupConfirmPassword;

  const finishAuth = (
    response: Awaited<ReturnType<typeof authApi.demoLogin>>,
    fallbackPath = nextPath,
  ) => {
    isCompletingAuthRef.current = true;
    setSession({
      accessToken: response.data.accessToken,
      role: response.data.user.role,
      user: {
        id: response.data.user.id || "",
        firstName: response.data.user.firstName || "",
        lastName: response.data.user.lastName || "",
        username: response.data.user.username || "",
        email: response.data.user.email,
        avatarUrl: response.data.user.avatarUrl,
        name:
          response.data.user.name ||
          [response.data.user.firstName, response.data.user.lastName]
            .filter(Boolean)
            .join(" ") ||
          "User",
      },
    });

    const rolePath = getRoleDashboardHref(response.data.user.role);
    const finalPath =
      fallbackPath && fallbackPath !== "/" && fallbackPath.startsWith(rolePath)
        ? fallbackPath
        : rolePath;

    router.replace(finalPath);
  };

  const onLogin = loginForm.handleSubmit(async (data) => {
    try {
      const response = await loginMutation.mutateAsync(data);
      if (response.success) {
        finishAuth(response);
        toast({
          variant: "success",
          duration: 2500,
          title: "Welcome back",
          description: "Successfully signed in to your account",
        });
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        duration: 3500,
        title: "Sign in failed",
        description:
          err.response?.data?.message ||
          err.message ||
          "Invalid email or password",
      });
    }
  });

  const onSignup = signupForm.handleSubmit(async (data) => {
    try {
      const { confirmPassword: _confirmPassword, ...registerData } = data;
      const response = await signupMutation.mutateAsync(registerData as any);

      if (response.success) {
        finishAuth(response);
        toast({
          variant: "success",
          duration: 2500,
          title: "Account created",
          description:
            "Welcome to Career Pilot AI! We sent you an email verification link.",
        });
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        duration: 3500,
        title: "Sign up failed",
        description:
          err.response?.data?.message ||
          err.message ||
          "Failed to create account",
      });
    }
  });

  const onDemoLogin = async (demoRole: "USER" | "ADMIN" | "MENTOR") => {
    setDemoRoleLoading(demoRole);
    try {
      const response = await authApi.demoLogin(demoRole);
      finishAuth(response);
      toast({
        variant: "success",
        duration: 2500,
        title: "Demo account ready",
        description:
          demoRole === "ADMIN"
            ? "Opening the demo admin dashboard."
            : demoRole === "MENTOR"
              ? "Opening the demo mentor experience."
              : "Opening the demo user workspace.",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        duration: 3500,
        title: "Demo login failed",
        description:
          err.response?.data?.message ||
          err.message ||
          "Demo accounts may need to be seeded on the server.",
      });
    } finally {
      setDemoRoleLoading(null);
    }
  };

  const isSignupDirection = activeMode === "signup";

  return (
    <div className="w-full space-y-5">
      {/* Smooth Gliding Mode Switcher Tabs */}
      <div className="relative grid grid-cols-2 gap-1 rounded-xl border border-border/75 bg-muted/40 p-1">
        {(
          [
            { id: "login" as const, label: "Sign In" },
            { id: "signup" as const, label: "Create Account" },
          ]
        ).map((tab) => {
          const isSelected = activeMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchMode(tab.id)}
              className={cn(
                "relative z-10 flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition-colors",
                isSelected
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {isSelected && (
                <motion.span
                  layoutId="auth-mode-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 -z-10 rounded-lg bg-primary shadow-sm shadow-primary/25"
                />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Smooth Height + Horizontal Swipe Container */}
      <motion.div
        initial={false}
        animate={{ height: contentHeight }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden"
      >
        <div ref={contentRef} className="relative">
          <AnimatePresence mode="popLayout" initial={false}>
            {activeMode === "login" ? (
              <motion.div
                key="login-pane"
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isSignupDirection ? -24 : 24 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="w-full space-y-5"
              >
              <div className="space-y-1">
                <h2 className="mb-0 text-2xl font-bold tracking-tight text-foreground">
                  Welcome back
                </h2>
                <p className="mb-0 text-xs text-muted-foreground sm:text-sm">
                  Sign in to access your CV reviews, roadmap, and interviews.
                </p>
              </div>

              <form onSubmit={onLogin} className="space-y-4">
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="text-xs font-semibold text-foreground">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        className="h-11 rounded-xl border-border/80 bg-background pl-10 text-sm"
                        {...loginForm.register("email")}
                      />
                    </div>
                    {loginForm.formState.errors.email ? (
                      <p className="mb-0 text-xs text-destructive">
                        {loginForm.formState.errors.email.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="password"
                        className="text-xs font-semibold text-foreground"
                      >
                        Password
                      </label>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showLoginPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        className="h-11 rounded-xl border-border/80 bg-background pl-10 pr-10 text-sm"
                        {...loginForm.register("password")}
                      />
                      <button
                        type="button"
                        aria-label={showLoginPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground hover:text-foreground"
                      >
                        {showLoginPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {loginForm.formState.errors.password ? (
                      <p className="mb-0 text-xs text-destructive">
                        {loginForm.formState.errors.password.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loginMutation.isPending}
                  className="h-11 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary/90 sm:text-sm"
                >
                  {loginMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : null}
                  <span>{loginMutation.isPending ? "Signing in..." : "Sign in"}</span>
                  {!loginMutation.isPending ? (
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  ) : null}
                </Button>
              </form>

              <div className="space-y-3 pt-1">
                <div className="relative flex items-center">
                  <div className="flex-1 border-t border-border/75" />
                  <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Instant Demo Workspaces
                  </span>
                  <div className="flex-1 border-t border-border/75" />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <DemoTile
                    icon={CareerPilotTrajectoryIcon}
                    label="User"
                    sub="Candidate"
                    loading={demoRoleLoading === "USER"}
                    disabled={
                      Boolean(demoRoleLoading) ||
                      loginMutation.isPending ||
                      signupMutation.isPending
                    }
                    onClick={() => onDemoLogin("USER")}
                  />
                  <DemoTile
                    icon={GraduationCap}
                    label="Mentor"
                    sub="Reviewer"
                    loading={demoRoleLoading === "MENTOR"}
                    disabled={
                      Boolean(demoRoleLoading) ||
                      loginMutation.isPending ||
                      signupMutation.isPending
                    }
                    onClick={() => onDemoLogin("MENTOR")}
                  />
                  <DemoTile
                    icon={ShieldCheck}
                    label="Admin"
                    sub="Analytics"
                    loading={demoRoleLoading === "ADMIN"}
                    disabled={
                      Boolean(demoRoleLoading) ||
                      loginMutation.isPending ||
                      signupMutation.isPending
                    }
                    onClick={() => onDemoLogin("ADMIN")}
                  />
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="signup-pane"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="w-full space-y-5"
            >
              <div className="space-y-1">
                <h2 className="mb-0 text-2xl font-bold tracking-tight text-foreground">
                  Create your free account
                </h2>
                <p className="mb-0 text-xs text-muted-foreground sm:text-sm">
                  Start analyzing your CV and building your career roadmap.
                </p>
              </div>

              <form onSubmit={onSignup} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="firstName"
                  className="text-xs font-semibold text-foreground"
                >
                  First name
                </label>
                <Input
                  id="firstName"
                  autoComplete="given-name"
                  placeholder="John"
                  className="h-10 rounded-xl border-border/80 bg-background text-sm"
                  {...signupForm.register("firstName")}
                />
                {signupForm.formState.errors.firstName ? (
                  <p className="mb-0 text-[11px] text-destructive">
                    {signupForm.formState.errors.firstName.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="lastName"
                  className="text-xs font-semibold text-foreground"
                >
                  Last name
                </label>
                <Input
                  id="lastName"
                  autoComplete="family-name"
                  placeholder="Doe"
                  className="h-10 rounded-xl border-border/80 bg-background text-sm"
                  {...signupForm.register("lastName")}
                />
                {signupForm.formState.errors.lastName ? (
                  <p className="mb-0 text-[11px] text-destructive">
                    {signupForm.formState.errors.lastName.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="text-xs font-semibold text-foreground"
              >
                Username
              </label>
              <div className="relative">
                <AtSign className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="username"
                  autoComplete="username"
                  placeholder="johndoe"
                  className="h-10 rounded-xl border-border/80 bg-background pl-10 text-sm"
                  {...signupForm.register("username")}
                />
              </div>
              {signupForm.formState.errors.username ? (
                <p className="mb-0 text-[11px] text-destructive">
                  {signupForm.formState.errors.username.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-foreground">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="john@example.com"
                  className="h-10 rounded-xl border-border/80 bg-background pl-10 text-sm"
                  {...signupForm.register("email")}
                />
              </div>
              {signupForm.formState.errors.email ? (
                <p className="mb-0 text-[11px] text-destructive">
                  {signupForm.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-xs font-semibold text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showSignupPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Min 6 chars"
                    className="h-10 rounded-xl border-border/80 bg-background pr-9 text-sm"
                    {...signupForm.register("password")}
                  />
                  <button
                    type="button"
                    aria-label={showSignupPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowSignupPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showSignupPassword ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                {signupForm.formState.errors.password ? (
                  <p className="mb-0 text-[11px] text-destructive">
                    {signupForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirmPassword"
                  className="text-xs font-semibold text-foreground"
                >
                  Confirm
                </label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    className="h-10 rounded-xl border-border/80 bg-background pr-9 text-sm"
                    {...signupForm.register("confirmPassword")}
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                {signupForm.formState.errors.confirmPassword ? (
                  <p className="mb-0 text-[11px] text-destructive">
                    {signupForm.formState.errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Live Password Readiness Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium transition-colors",
                  hasMinLength
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-muted/40 text-muted-foreground",
                )}
              >
                <Check className="h-3 w-3" />
                6+ characters
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium transition-colors",
                  passwordsMatch
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-muted/40 text-muted-foreground",
                )}
              >
                <Check className="h-3 w-3" />
                Passwords match
              </span>
            </div>

            <Button
              type="submit"
              disabled={signupMutation.isPending}
              className="h-11 w-full rounded-xl bg-primary text-xs font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary/90 sm:text-sm"
            >
              {signupMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              <span>
                {signupMutation.isPending ? "Creating account..." : "Create free account"}
              </span>
              {!signupMutation.isPending ? (
                <ArrowRight className="ml-1.5 h-4 w-4" />
              ) : null}
            </Button>
              </form>

              <p className="mb-0 text-center text-[11px] leading-relaxed text-muted-foreground">
                By creating an account, you agree to our{" "}
                <Link href="/terms" className="font-medium text-primary hover:underline">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="font-medium text-primary hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

function DemoTile({
  icon: Icon,
  label,
  sub,
  loading,
  disabled,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  sub: string;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="group flex flex-col items-center gap-1.5 rounded-xl border border-border/80 bg-muted/25 px-2 py-3 text-center transition-all hover:border-primary/45 hover:bg-primary/[0.06] disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary transition-transform group-hover:scale-105">
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Icon className="h-4 w-4" />
        )}
      </span>
      <div>
        <p className="mb-0 text-xs font-bold text-foreground">{label}</p>
        <p className="mb-0 text-[10px] text-muted-foreground">{sub}</p>
      </div>
    </button>
  );
}
