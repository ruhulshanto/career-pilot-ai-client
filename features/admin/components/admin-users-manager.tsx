"use client";

import React, { useMemo, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Activity,
  ChevronDown,
  Clock,
  Eye,
  Loader2,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserCircle,
  UsersRound,
  UserX,
  X,
} from "lucide-react";

import { adminApi } from "@/services/api/admin";
import { useToast } from "@/shared/hooks/use-toast";
import { cn } from "@/shared/lib/utils";
import { UserAvatarImage } from "@/shared/components/ui/user-avatar-image";
import { DataPagination } from "@/shared/components/ui/data-pagination";

import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { TableLoading } from "@/shared/components/loading/loading-system";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";

import { ProfileImagePreview } from "@/shared/components/ui/profile-image-preview";
import { AdminUserProfileModal } from "./admin-user-profile-modal";
import { AdminUserActivityModal } from "./admin-user-activity-modal";
import { useDebounce } from "@/shared/hooks/use-debounce";

const ROLE_TABS = [
  { value: "all", label: "All" },
  { value: "USER", label: "Users" },
  { value: "MENTOR", label: "Mentors" },
  { value: "ADMIN", label: "Admins" },
] as const;

function formatRelativeTime(dateStr: string) {
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const diffMs = new Date(dateStr).getTime() - Date.now();
  const diffMins = Math.round(diffMs / (1000 * 60));
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (Math.abs(diffMins) < 60) return rtf.format(diffMins, "minute");
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, "hour");
  if (Math.abs(diffDays) < 30) return rtf.format(diffDays, "day");
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatJoinedDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function AdminUsersManager() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [selectedDetailUserId, setSelectedDetailUserId] = useState<string | null>(null);
  const [selectedActivityUser, setSelectedActivityUser] = useState<{
    id: string;
    username: string;
  } | null>(null);
  const [selectedSuspendUser, setSelectedSuspendUser] = useState<{
    id: string;
    username: string;
    isActive: boolean;
    deletedAt?: string | null;
  } | null>(null);

  const debouncedSearch = useDebounce(search, 400);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["admin-users", page, limit, debouncedSearch, role, status],
    queryFn: () =>
      adminApi.getUsers({
        page,
        limit,
        search: debouncedSearch || undefined,
        role: role !== "all" ? role : undefined,
        status: status !== "all" ? status : undefined,
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

  const suspendMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.updateUserStatus(id, isActive),
    onSuccess: (data) => {
      toast({
        variant: "success",
        title: `Account ${data.isActive ? "Restored" : "Suspended"}`,
        description: `User account has been successfully ${
          data.isActive ? "restored to active status" : "suspended"
        }.`,
      });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setSelectedSuspendUser(null);
    },
    onError: (err: any) => {
      toast({
        variant: "destructive",
        title: "Action Failed",
        description:
          err.response?.data?.message ||
          err.message ||
          "Failed to update user account status.",
      });
      setSelectedSuspendUser(null);
    },
  });

  const hasActiveFilters = Boolean(search || role !== "all" || status !== "all");

  const handleResetFilters = () => {
    setSearch("");
    setRole("all");
    setStatus("all");
    setPage(1);
  };

  const pageStats = useMemo(() => {
    const users = query.data?.users ?? [];
    const verified = users.filter((u) => !u.deletedAt && u.isActive && u.emailVerifiedAt).length;
    const unverified = users.filter((u) => !u.deletedAt && u.isActive && !u.emailVerifiedAt).length;
    const restricted = users.filter((u) => Boolean(u.deletedAt) || !u.isActive).length;
    return {
      total: query.data?.total ?? 0,
      onPage: users.length,
      verified,
      unverified,
      restricted,
    };
  }, [query.data]);

  if (query.isLoading) {
    return <TableLoading rows={6} columns={5} />;
  }

  return (
    <div className="space-y-6">
      {/* Compact Overview Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {hasActiveFilters ? "Matching Accounts" : "Total Registered Users"}
            </span>
            <UsersRound className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="mb-0 mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {pageStats.total.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Verified (This Page)
            </span>
            <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mb-0 mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {pageStats.verified}
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">
              / {pageStats.onPage}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Pending Verification
            </span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mb-0 mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {pageStats.unverified}
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Suspended / Deleted
            </span>
            <UserX className="h-4 w-4 text-destructive" />
          </div>
          <p className="mb-0 mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
            {pageStats.restricted}
          </p>
        </div>
      </div>

      {/* Main Directory Card */}
      <Card className="overflow-hidden rounded-xl border-border/70 bg-card shadow-sm">
        <CardHeader className="space-y-4 border-b border-border/60 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                User Directory
                <span className="inline-flex items-center rounded-md border border-border/70 bg-muted/60 px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                  {pageStats.total.toLocaleString()}
                </span>
              </CardTitle>
              <CardDescription className="mb-0 mt-1 text-xs sm:text-sm">
                Search, filter, inspect activity, and manage access across all platform accounts.
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => query.refetch()}
              disabled={query.isFetching}
              className="h-9 self-start rounded-lg border-border/80 px-3 text-xs font-medium sm:self-auto"
            >
              <RefreshCw
                className={cn("mr-1.5 h-3.5 w-3.5", query.isFetching && "animate-spin")}
              />
              Refresh
            </Button>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Role segmented tabs */}
            <div
              role="tablist"
              aria-label="Filter by role"
              className="inline-flex w-full items-center rounded-lg border border-border/70 bg-muted/40 p-1 sm:w-auto"
            >
              {ROLE_TABS.map((tab) => {
                const isActive = role === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setRole(tab.value);
                      setPage(1);
                    }}
                    className={cn(
                      "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-all sm:flex-none",
                      isActive
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Search + Status filter */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-72 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search name, email, or @username..."
                  className="h-9 rounded-lg border-border/80 bg-background pl-9 pr-8 text-sm"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative">
                <select
                  aria-label="Filter by status"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                  }}
                  className="h-9 w-full appearance-none rounded-lg border border-border/80 bg-background pl-3 pr-8 text-xs font-medium text-foreground outline-none transition-colors hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20 sm:w-40"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="unverified">Unverified</option>
                  <option value="deleted">Deleted</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              </div>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-9 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Reset
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-4 py-3.5">Last Active</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody
                className={cn(
                  "divide-y divide-border/50 transition-opacity duration-150",
                  query.isPlaceholderData && "opacity-60",
                )}
              >
                {query.isError ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-destructive/60" />
                      <p className="mb-1 text-sm font-medium text-foreground">
                        Unable to load users
                      </p>
                      <p className="mb-4 text-xs text-muted-foreground">
                        Something went wrong while fetching the directory.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => query.refetch()}
                        className="rounded-lg"
                      >
                        Try again
                      </Button>
                    </td>
                  </tr>
                ) : query.data?.users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <UserCircle className="mx-auto mb-3 h-9 w-9 text-muted-foreground/30" />
                      <p className="mb-1 text-sm font-medium text-foreground">
                        No matching users found
                      </p>
                      <p className="mb-0 text-xs text-muted-foreground">
                        Try adjusting your search query, role tab, or status filter.
                      </p>
                      {hasActiveFilters && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleResetFilters}
                          className="mt-4 rounded-lg text-xs"
                        >
                          Clear all filters
                        </Button>
                      )}
                    </td>
                  </tr>
                ) : (
                  query.data?.users.map((user) => {
                    const fullName =
                      [user.firstName, user.lastName].filter(Boolean).join(" ") ||
                      user.username;

                    return (
                      <tr
                        key={user.id}
                        className="group transition-colors hover:bg-muted/35"
                      >
                        {/* User cell */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <ProfileImagePreview
                              avatarUrl={user.avatarUrl}
                              name={fullName}
                            >
                              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-border/70 bg-muted">
                                <UserAvatarImage
                                  src={user.avatarUrl}
                                  alt={fullName}
                                  fallback={
                                    <div className="flex h-full w-full items-center justify-center bg-primary/10 text-xs font-semibold text-primary">
                                      {(user.firstName?.[0] || user.email[0]).toUpperCase()}
                                    </div>
                                  }
                                />
                              </div>
                            </ProfileImagePreview>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setSelectedDetailUserId(user.id)}
                                className="block max-w-[240px] truncate text-left text-sm font-medium text-foreground transition-colors hover:text-primary hover:underline"
                              >
                                {fullName}
                              </button>
                              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <span className="max-w-[220px] truncate">{user.email}</span>
                                <span className="text-border">•</span>
                                <span className="truncate font-mono text-[11px]">
                                  @{user.username}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Role cell */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide",
                              user.role === "ADMIN"
                                ? "border-destructive/25 bg-destructive/10 text-destructive"
                                : user.role === "MENTOR"
                                  ? "border-primary/25 bg-primary/10 text-primary"
                                  : "border-border/80 bg-muted/60 text-foreground/80",
                            )}
                          >
                            {user.role}
                          </span>
                        </td>

                        {/* Status cell */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {user.deletedAt ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
                              <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                              Deleted
                            </span>
                          ) : !user.isActive ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-0.5 text-xs font-medium text-destructive">
                              <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
                              Suspended
                            </span>
                          ) : user.emailVerifiedAt ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                              Unverified
                            </span>
                          )}
                        </td>

                        {/* Joined cell */}
                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums">
                          {formatJoinedDate(user.createdAt)}
                        </td>

                        {/* Last active cell */}
                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted-foreground">
                          {user.lastLoginAt ? (
                            <span className="text-foreground/80">
                              {formatRelativeTime(user.lastLoginAt)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/70">Never</span>
                          )}
                        </td>

                        {/* Actions cell */}
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setSelectedDetailUserId(user.id)}
                              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                              title="View profile"
                              aria-label={`View ${fullName} profile`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                                  aria-label={`More actions for ${fullName}`}
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-48 rounded-xl border-border/70 bg-popover/95 p-1.5 shadow-xl backdrop-blur-xl"
                              >
                                <DropdownMenuLabel className="px-2.5 py-1.5 text-xs font-normal text-muted-foreground">
                                  @{user.username}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator className="my-1" />
                                <DropdownMenuItem
                                  className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
                                  onClick={() => setSelectedDetailUserId(user.id)}
                                >
                                  <Eye className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                                  View Profile
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium"
                                  onClick={() =>
                                    setSelectedActivityUser({
                                      id: user.id,
                                      username: user.username,
                                    })
                                  }
                                >
                                  <Activity className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                                  Activity Logs
                                </DropdownMenuItem>
                                {user.role !== "ADMIN" && (
                                  <>
                                    <DropdownMenuSeparator className="my-1" />
                                    <DropdownMenuItem
                                      className={cn(
                                        "cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium",
                                        user.isActive && !user.deletedAt
                                          ? "text-destructive focus:bg-destructive/10 focus:text-destructive"
                                          : "text-emerald-700 focus:bg-emerald-500/10 focus:text-emerald-700 dark:text-emerald-400",
                                      )}
                                      onClick={() =>
                                        setSelectedSuspendUser({
                                          id: user.id,
                                          username: user.username,
                                          isActive: user.isActive,
                                          deletedAt: user.deletedAt,
                                        })
                                      }
                                    >
                                      {user.deletedAt ? (
                                        <>
                                          <ShieldCheck className="mr-2 h-3.5 w-3.5" />
                                          Restore Account
                                        </>
                                      ) : user.isActive ? (
                                        <>
                                          <ShieldAlert className="mr-2 h-3.5 w-3.5" />
                                          Suspend Account
                                        </>
                                      ) : (
                                        <>
                                          <ShieldCheck className="mr-2 h-3.5 w-3.5" />
                                          Un-suspend Account
                                        </>
                                      )}
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Standard Pagination Footer */}
          {query.data && query.data.total > 0 && (
            <DataPagination
              page={page}
              limit={limit}
              total={query.data.total}
              itemLabel="users"
              isFetching={query.isFetching}
              pageSizeOptions={[10, 20, 30, 50]}
              onPageChange={(nextPage) => setPage(nextPage)}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          )}
        </CardContent>
      </Card>

      {/* Modals & Dialogs */}
      <AdminUserProfileModal
        userId={selectedDetailUserId}
        onClose={() => setSelectedDetailUserId(null)}
      />

      <AdminUserActivityModal
        userId={selectedActivityUser?.id ?? null}
        username={selectedActivityUser?.username ?? ""}
        onClose={() => setSelectedActivityUser(null)}
      />

      <AlertDialog
        open={!!selectedSuspendUser}
        onOpenChange={(open) => !open && setSelectedSuspendUser(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedSuspendUser?.deletedAt
                ? "Restore Deleted Account?"
                : selectedSuspendUser?.isActive
                  ? "Suspend User Account?"
                  : "Un-suspend User Account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedSuspendUser?.deletedAt
                ? `Are you sure you want to restore @${selectedSuspendUser?.username}? They will regain full access to the platform.`
                : selectedSuspendUser?.isActive
                  ? `Are you sure you want to suspend @${selectedSuspendUser?.username}? They will be immediately logged out and blocked from accessing authenticated platform features.`
                  : `Are you sure you want to restore active status for @${selectedSuspendUser?.username}? They will be able to log in and access the platform again.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={suspendMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className={cn(
                selectedSuspendUser?.isActive
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : "bg-emerald-600 text-white hover:bg-emerald-700",
              )}
              disabled={suspendMutation.isPending}
              onClick={() => {
                if (selectedSuspendUser) {
                  suspendMutation.mutate({
                    id: selectedSuspendUser.id,
                    isActive: !selectedSuspendUser.isActive,
                  });
                }
              }}
            >
              {suspendMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
                </>
              ) : selectedSuspendUser?.deletedAt ? (
                "Restore Account"
              ) : selectedSuspendUser?.isActive ? (
                "Yes, Suspend Account"
              ) : (
                "Yes, Un-suspend Account"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
