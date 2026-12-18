import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";
import { createDeathReason, updateDeathReason } from "../api";
import type { DeathReason } from "../types";

function message(error: unknown): string {
  return error instanceof Error ? error.message : "The death reason could not be saved.";
}

export function DeathReasonList({ reasons, canEdit }: { reasons: DeathReason[]; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<DeathReason | null>(null);
  const [editName, setEditName] = useState("");
  const [editActive, setEditActive] = useState(true);
  const create = useMutation({
    mutationFn: createDeathReason,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings-lists"] }),
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { name?: string; isActive?: boolean } }) =>
      updateDeathReason(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings-lists"] }),
  });

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate({ name }, { onSuccess: () => setName("") });
  }

  function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    update.mutate(
      { id: editing.id, input: { name: editName, isActive: editActive } },
      { onSuccess: () => setEditing(null) },
    );
  }

  return (
    <Card>
      <div className="mb-4">
        <h2 className="text-lg font-semibold">Death reasons</h2>
        <p className="mt-1 text-sm text-slate-600">Inactive reasons stay on previous records but cannot be selected for new ones.</p>
      </div>
      {canEdit && (
        <form className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end" onSubmit={handleCreate}>
          <Input label="New death reason" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} />
          <Button type="submit" disabled={create.isPending}>Add reason</Button>
        </form>
      )}
      {create.error && <p role="alert" className="mb-3 text-sm text-red-700">{message(create.error)}</p>}
      {update.error && <p role="alert" className="mb-3 text-sm text-red-700">{message(update.error)}</p>}
      <Table label="Death reasons" headers={["Reason", "Status", "Actions"]}>
        {reasons.map((reason) => (
          <tr key={reason.id}>
            <td className="px-4 py-3 font-medium text-slate-800">{reason.name}</td>
            <td className="px-4 py-3">
              <Badge tone={reason.isActive ? "green" : "gray"}>{reason.isActive ? "Active" : "Hidden"}</Badge>
            </td>
            <td className="px-4 py-3">
              {canEdit ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-9 px-3"
                  onClick={() => {
                    setEditing(reason);
                    setEditName(reason.name);
                    setEditActive(reason.isActive);
                  }}
                >
                  Edit
                </Button>
              ) : "—"}
            </td>
          </tr>
        ))}
      </Table>
      {editing && (
        <Modal title="Edit death reason" onClose={() => setEditing(null)}>
          <form className="grid gap-4" onSubmit={handleUpdate}>
            <Input label="Reason" value={editName} onChange={(event) => setEditName(event.target.value)} required maxLength={80} />
            <label className="flex min-h-11 items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" checked={editActive} onChange={(event) => setEditActive(event.target.checked)} />
              Reason is active
            </label>
            {update.error && <p role="alert" className="text-sm text-red-700">{message(update.error)}</p>}
            <Button type="submit" disabled={update.isPending}>Save reason</Button>
          </form>
        </Modal>
      )}
    </Card>
  );
}
