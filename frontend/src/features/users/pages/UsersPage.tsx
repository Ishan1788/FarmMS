import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/app/providers";
import { AppLayout } from "@/app/layout/AppLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { CreateUserModal } from "../components/CreateUserModal";
import { ResetPasswordModal } from "../components/ResetPasswordModal";
import { UserTable } from "../components/UserTable";
import { createUser, getUsers, updateUser } from "../api";
import type { ManagedUser, UserRole } from "../types";

export function UsersPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const users = useQuery({ queryKey: ["users"], queryFn: getUsers });
  const [creating, setCreating] = useState(false);
  const [resetting, setResetting] = useState<ManagedUser | null>(null);
  const create = useMutation({
    mutationFn: createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { role?: UserRole; isActive?: boolean; password?: string } }) =>
      updateUser(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });

  async function createAccount(input: { email: string; displayName: string; password: string; role: UserRole }) {
    await create.mutateAsync(input);
  }

  async function changeRole(id: string, role: UserRole) {
    await update.mutateAsync({ id, input: { role } });
  }

  async function toggleActive(managedUser: ManagedUser) {
    await update.mutateAsync({ id: managedUser.id, input: { isActive: !managedUser.isActive } });
  }

  async function resetPassword(password: string) {
    if (!resetting) return;
    await update.mutateAsync({ id: resetting.id, input: { password } });
  }

  return (
    <AppLayout title="Users and roles" eyebrow="Admin user management">
      <div className="grid gap-5">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Farm users</h2>
              <p className="mt-1 text-sm text-slate-600">Create accounts, set roles, reset passwords, or deactivate access.</p>
            </div>
            <Button onClick={() => setCreating(true)}>Create user</Button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-slate-600">
            <Badge tone="amber">Important</Badge>
            The last active Admin cannot be demoted or deactivated.
          </p>
        </Card>
        {(create.error || update.error) && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {(create.error ?? update.error)?.message}
          </p>
        )}
        {users.isPending && <p role="status" className="text-sm text-slate-600">Loading users…</p>}
        {users.isError && (
          <Card>
            <p role="alert" className="text-sm text-red-700">{users.error.message}</p>
            <Button className="mt-4" variant="secondary" onClick={() => void users.refetch()}>Try again</Button>
          </Card>
        )}
        {users.data && (
          users.data.users.length ? (
            <UserTable
              users={users.data.users}
              calendar={user?.calendarPref ?? "BS"}
              onChangeRole={changeRole}
              onToggleActive={toggleActive}
              onResetPassword={setResetting}
            />
          ) : (
            <EmptyState title="No users yet" description="Create a user account to share farm records." />
          )
        )}
      </div>
      {creating && <CreateUserModal onClose={() => setCreating(false)} onCreate={createAccount} />}
      {resetting && (
        <ResetPasswordModal
          displayName={resetting.displayName}
          onClose={() => setResetting(null)}
          onReset={resetPassword}
        />
      )}
    </AppLayout>
  );
}
