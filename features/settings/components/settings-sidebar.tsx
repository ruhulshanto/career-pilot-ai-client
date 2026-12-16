"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronRight, Shield, User, Wallet } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useWorkspaceBase } from "@/shared/hooks/use-workspace-base";
import { getWorkspaceHref } from "@/shared/lib/role-routing";
import { ThemeModeToggle } from "@/shared/components/theme/theme-mode-toggle";
import { useAuthStore } from "@/shared/store/auth-store";

const navItems = [
  {
    icon: User,
    label: "Profile & Portfolio",
    subtitle: "Identity, skills, projects & links",
    path: "settings/profile",
  },
  {
    icon: Bell,
    label: "Notifications",
    subtitle: "Alert channels, cadence & quiet hours",
    path: "settings/notifications",
  },
  {
    icon: Shield,
    label: "Security & Access",
    subtitle: "Verification, password & sessions",
    path: "settings/security",
  },
  {
    icon: Wallet,
    label: "Billing & Plan",
    subtitle: "Tier limits, usage & invoices",
    path: "settings/billing",
  },
] as const;

export function SettingsSidebar() {
  const pathname = usePathname();
  const workspaceBase = useWorkspaceBase();
  const settingsHref = getWorkspaceHref(workspaceBase, "settings");
  const user = useAuthStore((state) => state.user);
  const role = useAuthStore((state) => state.role);

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.name ||
    user?.username ||
    "Workspace Member";

  return (
    <aside aria-label="Settings sections" className="space-y-4 lg:sticky lg:top-24">
      <div className="rounded-2xl border border-border/75 bg-card p-3 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-border/60 px-2 pb-3">
          <div className="min-w-0">
            <p className="mb-0 truncate text-sm font-semibold text-foreground">
              {displayName}
            </p>
            <p className="mb-0 truncate text-xs text-muted-foreground">
              {user?.email || "Account workspace"}
            </p>
          </div>
          {role ? (
            <span className="shrink-0 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
              {role}
            </span>
          ) : null}
        </div>

        <nav className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
          {navItems.map((item) => {
            const href = getWorkspaceHref(workspaceBase, item.path);
            const active =
              pathname === href ||
              (item.path.endsWith("/profile") && pathname === settingsHref);
            const Icon = item.icon;

            return (
              <Link
                key={item.path}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all",
                  active
                    ? "border-primary/30 bg-primary/10 text-foreground shadow-sm"
                    : "border-transparent text-muted-foreground hover:border-border/60 hover:bg-muted/45 hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                    active
                      ? "border-primary/25 bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                      : "border-border/70 bg-background text-muted-foreground group-hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {item.label}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {item.subtitle}
                  </span>
                </span>
                <ChevronRight
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform",
                    active
                      ? "text-primary"
                      : "text-muted-foreground/50 group-hover:translate-x-0.5",
                  )}
                />
              </Link>
            );
          })}
        </nav>
      </div>

      <ThemeModeToggle className="rounded-2xl border-border/75 bg-card p-3 shadow-sm" label="Appearance" />
    </aside>
  );
}
