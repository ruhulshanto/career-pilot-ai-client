"use client";

import { useEffect, type PropsWithChildren, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Menu } from "lucide-react";
import { motion } from "framer-motion";

import { Sidebar } from "./sidebar";
import { Button } from "@/shared/components/ui/button";

import { careerApi } from "@/services/api/career";
import { CareerJourneyHeader } from "@/features/career/components/career-journey-header";
import { useUiStore } from "@/shared/store/ui-store";
import { useAiContextStore } from "@/shared/store/ai-context-store";
import { useKeyboardShortcuts } from "@/shared/hooks/use-keyboard-shortcuts";

interface DashboardShellProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function DashboardShell({
  title,
  description,
  actions,
  children,
}: PropsWithChildren<DashboardShellProps>) {
  const pathname = usePathname();
  
  const { closeAllDrawers, toggleMobileDrawer } = useUiStore();
  const updateAiContext = useAiContextStore((s) => s.updateContext);

  // Initialize global keyboard shortcuts (Esc)
  useKeyboardShortcuts();

  // Close overlays on route change and update AI context
  useEffect(() => {
    closeAllDrawers();
    updateAiContext({
      routePath: pathname || "/",
      pageMetadata: { title, description }
    });
  }, [pathname, title, description, closeAllDrawers, updateAiContext]);

  const careerContextQuery = useQuery({
    queryKey: ["career-context"],
    queryFn: careerApi.getContext,
    staleTime: 30_000,
    retry: 1,
  });

  return (
    <div className="dark-workspace-bg fixed inset-0 flex overflow-hidden bg-background selection:bg-primary/30">
      <Sidebar />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile-only navigation trigger */}
        <div className="flex h-12 shrink-0 items-center gap-3 border-b border-border/40 bg-card/80 px-4 backdrop-blur-xl md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleMobileDrawer}
            className="h-8 w-8 shrink-0 text-foreground"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <span className="truncate text-sm font-semibold text-foreground">
            {title || "Dashboard"}
          </span>
        </div>

        <main className="dark-content-layer min-h-0 flex-1 overflow-y-auto overflow-x-hidden scroll-smooth">
          <div className="w-full px-4 py-6 sm:px-6 lg:px-8 xl:px-10 lg:py-8">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              <div className="mb-8">
                <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                  <div className="space-y-1.5">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                      {title}
                    </h1>
                    {description && (
                      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                        {description}
                      </p>
                    )}
                  </div>
                  {actions && (
                    <div className="flex flex-wrap items-center gap-3">
                      {actions}
                    </div>
                  )}
                </div>
              </div>

              <CareerJourneyHeader context={careerContextQuery.data} />

              <div className="relative z-10">{children}</div>
            </motion.div>

            <footer className="mt-12 border-t border-border/40 px-4 py-6 text-center text-sm text-muted-foreground/60 sm:px-6 lg:px-8">
              &copy; {new Date().getFullYear()} Career Pilot AI.
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
