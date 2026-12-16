"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { DashboardShell } from "@/shared/components/layout/dashboard-shell";
import { SettingsSidebar } from "@/features/settings/components/settings-sidebar";

type SettingsSectionShellProps = {
  children: ReactNode;
};

export function SettingsSectionShell({ children }: SettingsSectionShellProps) {
  const pathname = usePathname();

  return (
    <DashboardShell
      title="Settings"
      description="Configure your public portfolio, notification cadence, account security, and workspace plan."
    >
      <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-8">
        <SettingsSidebar />
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="min-w-0 space-y-6"
        >
          {children}
        </motion.div>
      </div>
    </DashboardShell>
  );
}
