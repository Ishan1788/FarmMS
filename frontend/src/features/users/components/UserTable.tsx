import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Table } from "@/components/ui/Table";
import { formatDate } from "@/lib/format";
import type { UserRole, ManagedUser } from "../types";

export function UserTable({
  users,
  calendar,
  onChangeRole,
  onToggleActive,
  onResetPassword,
}: {
  users: ManagedUser[];
  calendar: "BS" | "AD";
  onChangeRole(id: string, role: UserRole): Promise<void>;
  onToggleActive(user: ManagedUser): Promise<void>;
  onResetPassword(user: ManagedUser): void;
}) {
  const [error, setError] = useState<string | null>(null);

  async function perform(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The user could not be updated.");
    }
  }

  return (
    <>
      {error && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <Table label="Farm users and roles" headers={["User", "Role", "Status", "Calendar", "Last login", "Actions"]}>
        {users.map((user) => (
          <tr key={user.id}>
            <td className="px-4 py-3">
              <p className="font-medium text-slate-800">{user.displayName}</p>
              <p className="mt-1 text-xs text-slate-500">{user.email}</p>
            </td>
            <td className="px-4 py-3">
              <Select
                id={`role-${user.id}`}
                label={`Role for ${user.displayName}`}
                value={user.role}
                onChange={(event) => {
                  const role = event.target.value;
                  if (role === "ADMIN" || role === "EDITOR" || role === "VIEWER") {
                    void perform(() => onChangeRole(user.id, role));
                  }
                }}
                className="min-h-9 py-1 text-sm"
              >
                <option value="ADMIN">Admin</option>
                <option value="EDITOR">Editor</option>
                <option value="VIEWER">Viewer</option>
              </Select>
            </td>
            <td className="px-4 py-3">
              <Badge tone={user.isActive ? "green" : "gray"}>{user.isActive ? "Active" : "Inactive"}</Badge>
            </td>
            <td className="px-4 py-3 text-slate-600">{user.calendarPref}</td>
            <td className="px-4 py-3 text-slate-600">
              {user.lastLoginAt ? formatDate(user.lastLoginAt.slice(0, 10), calendar) : "Never"}
            </td>
            <td className="px-4 py-3">
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" className="min-h-9 px-3" onClick={() => onResetPassword(user)}>
                  Reset password
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-9 px-3"
                  onClick={() => void perform(() => onToggleActive(user))}
                >
                  {user.isActive ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
