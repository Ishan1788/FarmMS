import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/app/layout/AppLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/app/providers";
import { getSettingsLists } from "../api";
import { CategoryList } from "../components/CategoryList";
import { DeathReasonList } from "../components/DeathReasonList";
import { PasswordChangeForm } from "../components/PasswordChangeForm";

export function SettingsPage() {
  const { user } = useAuth();
  const settings = useQuery({ queryKey: ["settings-lists"], queryFn: getSettingsLists });
  const canEditLists = user?.role === "ADMIN" || user?.role === "EDITOR";

  return (
    <AppLayout title="Settings" eyebrow="Farm preferences and lists">
      {settings.isPending && <p role="status" className="text-sm text-slate-600">Loading settings…</p>}
      {settings.isError && (
        <Card>
          <p role="alert" className="text-sm text-red-700">{settings.error.message}</p>
          <Button className="mt-4" variant="secondary" onClick={() => void settings.refetch()}>Try again</Button>
        </Card>
      )}
      {settings.data && (
        <div className="grid min-w-0 gap-5">
          <CategoryList categories={settings.data.categories} canEdit={Boolean(canEditLists)} />
          <DeathReasonList reasons={settings.data.deathReasons} canEdit={Boolean(canEditLists)} />
          <Card>
            <h2 className="text-lg font-semibold">Payment methods</h2>
            <p className="mt-1 text-sm text-slate-600">Payment methods are fixed choices used on entries and payments.</p>
            {settings.data.paymentMethods.length === 0 ? (
              <EmptyState title="No payment methods" description="No payment methods are configured." />
            ) : (
              <ul className="mt-4 flex flex-wrap gap-2">
                {settings.data.paymentMethods.map((method) => (
                  <li key={method.value}><Badge>{method.label}</Badge></li>
                ))}
              </ul>
            )}
          </Card>
          <PasswordChangeForm />
        </div>
      )}
    </AppLayout>
  );
}
