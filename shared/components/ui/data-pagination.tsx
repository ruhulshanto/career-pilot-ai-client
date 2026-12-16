"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

interface DataPaginationProps {
  page: number;
  limit: number;
  total: number;
  itemLabel?: string;
  isFetching?: boolean;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  className?: string;
}

function getVisiblePages(currentPage: number, totalPages: number): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];

  if (currentPage > 3) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (currentPage < totalPages - 2) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

export function DataPagination({
  page,
  limit,
  total,
  itemLabel = "items",
  isFetching = false,
  pageSizeOptions = [10, 20, 30, 50],
  onPageChange,
  onLimitChange,
  className,
}: DataPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const endItem = Math.min(safePage * limit, total);
  const visiblePages = getVisiblePages(safePage, totalPages);

  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-t border-border/60 bg-muted/20 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      {/* Left: Result summary + rows per page */}
      <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-start">
        <p className="mb-0 text-xs text-muted-foreground tabular-nums">
          Showing{" "}
          <span className="font-semibold text-foreground">
            {startItem}–{endItem}
          </span>{" "}
          of <span className="font-semibold text-foreground">{total}</span>{" "}
          {itemLabel}
        </p>

        {onLimitChange && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Rows</span>
            <div className="relative">
              <select
                aria-label="Rows per page"
                value={limit}
                disabled={isFetching}
                onChange={(event) => onLimitChange(Number(event.target.value))}
                className="h-8 appearance-none rounded-lg border border-border/80 bg-background pl-2.5 pr-7 text-xs font-medium text-foreground tabular-nums outline-none transition-colors hover:border-border focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      {/* Right: Page navigation controls */}
      <nav
        aria-label="Pagination"
        className="flex items-center justify-between gap-1.5 sm:justify-end"
      >
        {isFetching && (
          <Loader2
            className="mr-1.5 h-3.5 w-3.5 animate-spin text-muted-foreground"
            aria-label="Loading page"
          />
        )}

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="hidden h-8 w-8 rounded-lg border-border/70 bg-background hover:bg-muted sm:inline-flex"
            disabled={safePage <= 1 || isFetching}
            onClick={() => onPageChange(1)}
            aria-label="First page"
            title="First page"
          >
            <ChevronsLeft className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1 rounded-lg border-border/70 bg-background px-2.5 text-xs font-medium hover:bg-muted"
            disabled={safePage <= 1 || isFetching}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Prev</span>
          </Button>

          {/* Compact page indicator on mobile */}
          <span className="px-2 text-xs font-medium text-muted-foreground tabular-nums sm:hidden">
            Page <span className="text-foreground">{safePage}</span> of {totalPages}
          </span>

          {/* Numbered page buttons on tablet/desktop */}
          <div className="hidden items-center gap-1 sm:flex">
            {visiblePages.map((entry, idx) =>
              entry === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="flex h-8 w-7 select-none items-center justify-center text-xs text-muted-foreground"
                  aria-hidden="true"
                >
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  disabled={isFetching}
                  onClick={() => onPageChange(entry)}
                  aria-label={`Page ${entry}`}
                  aria-current={entry === safePage ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-medium tabular-nums transition-colors disabled:opacity-50",
                    entry === safePage
                      ? "bg-primary font-semibold text-primary-foreground shadow-sm shadow-primary/20"
                      : "border border-transparent text-muted-foreground hover:border-border/70 hover:bg-background hover:text-foreground",
                  )}
                >
                  {entry}
                </button>
              ),
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1 rounded-lg border-border/70 bg-background px-2.5 text-xs font-medium hover:bg-muted"
            disabled={safePage >= totalPages || isFetching}
            onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
            aria-label="Next page"
          >
            <span className="hidden md:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="hidden h-8 w-8 rounded-lg border-border/70 bg-background hover:bg-muted sm:inline-flex"
            disabled={safePage >= totalPages || isFetching}
            onClick={() => onPageChange(totalPages)}
            aria-label="Last page"
            title="Last page"
          >
            <ChevronsRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </nav>
    </div>
  );
}
