import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppLayout } from "@/app/layout/AppLayout";

export function DashboardPage() {
  return (
    <AppLayout title="Dashboard" eyebrow="Farm overview">
      <Card className="p-3 sm:p-6">
        <EmptyState
          title="Your ledger is ready"
          description="Farm records and totals will appear here as you begin entering data."
        />
      </Card>
    </AppLayout>
  );
}
