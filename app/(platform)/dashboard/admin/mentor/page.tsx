import { DashboardShell } from "@/shared/components/layout/dashboard-shell";
import { MentorDashboard } from "@/features/mentor/components/mentor-dashboard";

export default function AdminMentorPage() {
  return (
    <DashboardShell title="Mentor Operations">
      <MentorDashboard />
    </DashboardShell>
  );
}
