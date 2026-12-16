"use client";

import Link from "next/link";
import { ArrowRight, Compass, Layers3, ShieldCheck } from "lucide-react";
import { CareerPilotTrajectoryIcon } from "@/shared/components/icons/CareerPilotTrajectoryIcon";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { getRoleDashboardHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";

type PublicInfoPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  items: string[];
  ctaHref?: string;
  ctaLabel?: string;
};

export function PublicInfoPage({
  eyebrow,
  title,
  description,
  items,
  ctaHref = "/register",
  ctaLabel = "Start free",
}: PublicInfoPageProps) {
  const { accessToken, role, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const resolvedHref =
    isAuthenticated && ctaHref === "/register" ? getRoleDashboardHref(role) : ctaHref;
  const resolvedLabel =
    isAuthenticated && ctaHref === "/register" && ctaLabel === "Start free"
      ? "Open Workspace"
      : ctaLabel;
  const itemIcons = [Compass, Layers3, ShieldCheck, CareerPilotTrajectoryIcon] as const;

  return (
    <section className="min-h-[calc(100vh-4rem)] bg-background px-4 pb-20 pt-28 text-foreground sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
      <div className="w-full space-y-8">
        <div className="rounded-3xl border border-border/75 bg-card/70 p-6 shadow-sm sm:p-10">
          <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            {eyebrow}
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button asChild className="h-10 rounded-xl px-5 text-xs font-semibold shadow-sm shadow-primary/20">
              <Link href={resolvedHref}>
                {resolvedLabel}
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 rounded-xl px-4 text-xs font-semibold">
              <Link href="/explore">Explore Tools</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item, index) => {
            const Icon = itemIcons[index % itemIcons.length];
            return (
              <Card
                key={item}
                className="rounded-2xl border border-border/75 bg-card shadow-sm transition-colors hover:border-primary/30"
              >
                <CardContent className="flex items-start gap-4 p-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">{item}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
