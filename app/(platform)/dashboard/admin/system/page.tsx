import { DashboardShell } from "@/shared/components/layout/dashboard-shell";
import { SystemHealthDashboard } from "@/features/admin/components/system-health-dashboard";

export default function AdminSystemHealthPage() {
  return (
    <DashboardShell title="System Health & Infrastructure">
      <SystemHealthDashboard />
    </DashboardShell>
  );
}
