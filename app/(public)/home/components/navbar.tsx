"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  Compass,
  FileSearch,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Route,
  Settings,
  Target,
  UserCircle,
  X,
} from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import {
  ThemeModeDropdown,
  ThemeModeToggle,
} from "@/shared/components/theme/theme-mode-toggle";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import { cn } from "@/shared/lib/utils";
import { getRoleDashboardHref, getWorkspaceHref } from "@/shared/lib/role-routing";
import { useAuthStore } from "@/shared/store/auth-store";
import { authApi } from "@/services/auth/auth-api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { BrandLogo } from "@/shared/components/layout/brand-logo";
import { ProfileImagePreview } from "@/shared/components/ui/profile-image-preview";
import { UserAvatarImage } from "@/shared/components/ui/user-avatar-image";

const navItems = [
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
] as const;

const careerTools = [
  {
    label: "CV & Resume Analysis",
    href: "/#features",
    description: "Spot skill gaps and turn feedback into actionable edits.",
    icon: FileSearch,
  },
  {
    label: "ATS Readiness Check",
    href: "/#features",
    description: "Evaluate structure, keywords, and screening clarity.",
    icon: ClipboardCheck,
  },
  {
    label: "Career Goal Roadmap",
    href: "/#workflow",
    description: "Convert target roles into guided weekly milestones.",
    icon: Route,
  },
  {
    label: "Job Role Matching",
    href: "/#workflow",
    description: "Discover roles aligned to your verified CV skills.",
    icon: Target,
  },
  {
    label: "Interview Practice",
    href: "/#features",
    description: "Practice technical and behavioral questions with AI.",
    icon: MessageSquareText,
  },
] as const;

const resourceLinks = [
  {
    label: "Blog",
    href: "/blog",
    description: "Practical career and hiring insights.",
    icon: BookOpen,
  },
  {
    label: "Career Guides",
    href: "/blog",
    description: "Resume, roadmap, interview, and job search guides.",
    icon: Compass,
  },
  {
    label: "FAQ",
    href: "/faq",
    description: "Common questions about Career Pilot AI.",
    icon: HelpCircle,
  },
  {
    label: "Contact",
    href: "/contact",
    description: "Support, feedback, and enterprise inquiries.",
    icon: MessageSquareText,
  },
  {
    label: "Privacy",
    href: "/privacy",
    description: "How your CV and workspace data stay private.",
    icon: UserCircle,
  },
  {
    label: "Terms",
    href: "/terms",
    description: "Terms of service and responsible AI usage.",
    icon: ClipboardCheck,
  },
] as const;

const isRouteActive = (pathname: string | null, href: string) => {
  if (!pathname || href.includes("#")) return false;
  return pathname === href;
};

function NavDropdown({
  label,
  items,
  active,
}: {
  label: string;
  items: typeof careerTools | typeof resourceLinks;
  active?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleOpen = () => {
    clearCloseTimer();
    setIsOpen(true);
  };

  const handleDelayedClose = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 120);
  };

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={handleOpen}
      onMouseLeave={handleDelayedClose}
    >
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium outline-none transition-colors",
          active || isOpen
            ? "bg-muted text-foreground"
            : "text-foreground/75 hover:bg-muted/70 hover:text-foreground",
        )}
        aria-label={`Open ${label} menu`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        {label}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 opacity-70 transition-transform duration-200",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute left-0 top-full z-50 pt-2.5"
        >
          <div className="w-[34rem] rounded-xl border border-border/70 bg-popover/95 p-3 shadow-xl shadow-elevation/15 backdrop-blur-xl animate-in fade-in-0 zoom-in-95 duration-150">
            <p className="mb-1 px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {label}
            </p>
            <div className="grid grid-cols-2 gap-1">
              {items.map((item) => (
                <Link
                  key={`${label}-${item.label}`}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                  className="flex items-start gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted/60 focus:bg-muted/60 focus:outline-none"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/60 text-foreground">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { accessToken, logout, role, user, hasHydrated } = useAuthStore();
  const isAuthenticated = hasHydrated && Boolean(accessToken);
  const dashboardHref = getRoleDashboardHref(role);

  const displayName = user
    ? user.name || `${user.firstName} ${user.lastName}`
    : "Career Pilot User";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 24);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } finally {
      logout();
      closeMobileMenu();
      router.push("/");
    }
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-all duration-300",
        isScrolled || isMobileMenuOpen
          ? "dark-surface-topbar border-border/80 bg-background/95 shadow-sm shadow-elevation/5 backdrop-blur-xl"
          : "border-border/60 bg-background/90 backdrop-blur-md",
      )}
    >
      <nav className="flex h-[72px] w-full items-center justify-between px-4 sm:px-6 lg:px-10 xl:px-14 2xl:px-16">
        {/* Left: Brand + Primary Navigation */}
        <div className="flex items-center gap-8">
          <BrandLogo variant="navbar" />

          <div className="hidden items-center gap-1 lg:flex">
            <Link
              href={
                isAuthenticated
                  ? getWorkspaceHref(dashboardHref, "resume")
                  : "/login?next=/dashboard/user/resume"
              }
              className={cn(
                "inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium transition-colors",
                isRouteActive(pathname, "/resume")
                  ? "bg-muted text-foreground"
                  : "text-foreground/75 hover:bg-muted/70 hover:text-foreground",
              )}
            >
              CV Analysis
            </Link>
            <NavDropdown label="Career Tools" items={careerTools} />
            <NavDropdown
              label="Resources"
              items={resourceLinks}
              active={["/blog", "/faq", "/contact", "/privacy", "/terms"].includes(
                pathname ?? "",
              )}
            />
            {navItems.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground"
                      : "text-foreground/75 hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right: Utilities & Session Controls */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <div className="flex items-center gap-1.5">
            <ThemeModeDropdown />
            {isAuthenticated && (
              <div className="relative">
                <NotificationBell />
              </div>
            )}
          </div>

          <div className="mx-1 h-5 w-px bg-border/70" />

          {!hasHydrated ? (
            <div className="flex items-center gap-2.5" aria-label="Checking session">
              <div className="h-9 w-28 animate-pulse rounded-lg bg-muted/70" />
              <div className="h-9 w-9 animate-pulse rounded-full bg-muted/70" />
            </div>
          ) : isAuthenticated ? (
            <>
              <Button
                asChild
                size="sm"
                className="h-9 rounded-lg bg-foreground px-4 font-medium text-background hover:bg-foreground/90"
              >
                <Link href={dashboardHref}>
                  <LayoutDashboard className="h-4 w-4" />
                  Workspace
                </Link>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open profile menu"
                    className="inline-flex h-9 items-center gap-2 rounded-full border border-border/70 bg-card/90 py-1 pl-1 pr-2.5 text-foreground outline-none transition-colors hover:bg-muted/70"
                  >
                    <div className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                      <UserAvatarImage
                        src={user?.avatarUrl}
                        alt={displayName}
                        fallback={initials || "U"}
                      />
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 opacity-70" />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="w-72 rounded-xl border-border/70 bg-popover/95 p-2.5 shadow-xl shadow-elevation/15 backdrop-blur-xl"
                >
                  <DropdownMenuLabel className="mb-1.5 rounded-lg bg-muted/40 p-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <ProfileImagePreview avatarUrl={user?.avatarUrl} name={displayName}>
                        <div className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
                          <UserAvatarImage
                            src={user?.avatarUrl}
                            alt={displayName}
                            fallback={initials || "U"}
                          />
                        </div>
                      </ProfileImagePreview>
                      <div className="min-w-0">
                        <p className="mb-0 truncate text-sm font-semibold text-foreground">
                          {displayName}
                        </p>
                        <p className="mb-0 truncate text-xs font-normal text-muted-foreground">
                          {user?.email || "Signed in"}
                        </p>
                      </div>
                    </div>
                  </DropdownMenuLabel>

                  <DropdownMenuSeparator className="my-1.5 bg-border/50" />
                  <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Account
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-2.5 py-2">
                    <Link href={getWorkspaceHref(dashboardHref, "settings/profile")}>
                      <UserCircle className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Profile
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="my-1.5 bg-border/50" />
                  <DropdownMenuLabel className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Workspace
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-2.5 py-2">
                    <Link href={dashboardHref}>
                      <LayoutDashboard className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-2.5 py-2">
                    <Link href={getWorkspaceHref(dashboardHref, "notifications")}>
                      <Bell className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Notifications
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-2.5 py-2">
                    <Link href={getWorkspaceHref(dashboardHref, "settings")}>
                      <Settings className="mr-2.5 h-4 w-4 text-muted-foreground" />
                      Settings
                    </Link>
                  </DropdownMenuItem>

                  <div className="px-1 py-2">
                    <ThemeModeToggle />
                  </div>

                  <DropdownMenuSeparator className="my-1.5 bg-border/50" />
                  <DropdownMenuItem
                    className="cursor-pointer rounded-lg px-2.5 py-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onSelect={(event) => {
                      event.preventDefault();
                      void handleLogout();
                    }}
                  >
                    <LogOut className="mr-2.5 h-4 w-4" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-9 rounded-lg px-3.5 font-medium text-muted-foreground hover:text-foreground"
              >
                <Link href="/login">Sign In</Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="h-9 rounded-lg bg-foreground px-4 font-semibold text-background hover:bg-foreground/90"
              >
                <Link href="/register">
                  Get Started
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border/60 bg-background/80 text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground lg:hidden"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
          aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMobileMenuOpen ? "true" : "false"}
          aria-controls="public-mobile-navigation"
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div
          id="public-mobile-navigation"
          className="max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-border/50 bg-background/98 px-4 py-6 shadow-xl backdrop-blur-xl sm:px-6 lg:hidden custom-scrollbar"
        >
          <div className="w-full space-y-5">
            <div className="grid gap-1">
              <Link
                href={
                  isAuthenticated
                    ? getWorkspaceHref(dashboardHref, "resume")
                    : "/login?next=/dashboard/user/resume"
                }
                onClick={closeMobileMenu}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isRouteActive(pathname, "/resume")
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                CV Analysis
              </Link>
              {navItems.map((item) => {
                const isActive = isRouteActive(pathname, item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={closeMobileMenu}
                    className={cn(
                      "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="pt-3">
                <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Career Tools
                </p>
                {careerTools.map((item) => (
                  <Link
                    key={`mobile-${item.label}`}
                    href={item.href}
                    onClick={closeMobileMenu}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                  >
                    <item.icon className="h-4 w-4 text-foreground/75" />
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="pt-3">
                <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Resources
                </p>
                {resourceLinks.map((item) => (
                  <Link
                    key={`mobile-${item.label}`}
                    href={item.href}
                    onClick={closeMobileMenu}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                  >
                    <item.icon className="h-4 w-4 text-foreground/75" />
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid gap-2.5 border-t border-border/50 pt-4">
              <ThemeModeToggle />
              {!hasHydrated ? (
                <div className="grid gap-2" aria-label="Checking session">
                  <div className="h-10 animate-pulse rounded-lg bg-muted/60" />
                  <div className="h-10 animate-pulse rounded-lg bg-muted/60" />
                </div>
              ) : isAuthenticated ? (
                <>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <div className="flex items-center gap-3">
                      <ProfileImagePreview avatarUrl={user?.avatarUrl} name={displayName}>
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                          <UserAvatarImage
                            src={user?.avatarUrl}
                            alt={displayName}
                            fallback={initials || "U"}
                          />
                        </div>
                      </ProfileImagePreview>
                      <div className="min-w-0">
                        <p className="mb-0 truncate text-sm font-semibold text-foreground">
                          {displayName}
                        </p>
                        <p className="mb-0 truncate text-xs text-muted-foreground">
                          {user?.email || "Signed in"}
                        </p>
                      </div>
                    </div>
                  </div>
                  <Button asChild className="w-full">
                    <Link href={dashboardHref} onClick={closeMobileMenu}>
                      <LayoutDashboard className="h-4 w-4" />
                      Open Workspace
                    </Link>
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button asChild variant="outline" className="w-full">
                      <Link
                        href={getWorkspaceHref(dashboardHref, "settings/profile")}
                        onClick={closeMobileMenu}
                      >
                        <UserCircle className="h-4 w-4" />
                        Profile
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="w-full">
                      <Link
                        href={getWorkspaceHref(dashboardHref, "settings")}
                        onClick={closeMobileMenu}
                      >
                        <Settings className="h-4 w-4" />
                        Settings
                      </Link>
                    </Button>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => void handleLogout()}
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </Button>
                </>
              ) : (
                <div className="grid gap-2">
                  <Button asChild className="w-full">
                    <Link href="/register" onClick={closeMobileMenu}>
                      Get Started
                      <ArrowRight className="ml-1.5 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href="/login" onClick={closeMobileMenu}>
                      Sign In
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
