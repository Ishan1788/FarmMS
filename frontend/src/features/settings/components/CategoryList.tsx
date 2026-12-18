import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Table } from "@/components/ui/Table";
import { createCategory, updateCategory } from "../api";
import type { Category, EntryKind } from "../types";

const kinds: Array<{ value: EntryKind; label: string }> = [
  { value: "EXPENSE", label: "Expense" },
  { value: "INVESTMENT", label: "Investment" },
  { value: "INCOME", label: "Income" },
];

function message(error: unknown): string {
  return error instanceof Error ? error.message : "The category could not be saved.";
}

export function CategoryList({ categories, canEdit }: { categories: Category[]; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<EntryKind>("EXPENSE");
  const [editing, setEditing] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");
  const [editActive, setEditActive] = useState(true);

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings-lists"] }),
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { name?: string; isActive?: boolean } }) =>
      updateCategory(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings-lists"] }),
  });

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    create.mutate({ kind, name }, { onSuccess: () => setName("") });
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
        <h2 className="text-lg font-semibold">Categories</h2>
        <p className="mt-1 text-sm text-slate-600">Hide categories you no longer use; existing records keep their category.</p>
      </div>
      {canEdit && (
        <form className="mb-5 grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end" onSubmit={handleCreate}>
          <Select label="Type" value={kind} onChange={(event) => setKind(event.target.value as EntryKind)}>
            {kinds.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </Select>
          <Input label="New category" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} />
          <Button type="submit" disabled={create.isPending}>Add category</Button>
        </form>
      )}
      {create.error && <p role="alert" className="mb-3 text-sm text-red-700">{message(create.error)}</p>}
      {update.error && <p role="alert" className="mb-3 text-sm text-red-700">{message(update.error)}</p>}
      <Table label="Farm categories" headers={["Category", "Type", "Status", "Actions"]}>
        {categories.map((category) => (
          <tr key={category.id}>
            <td className="px-4 py-3 font-medium text-slate-800">{category.name}</td>
            <td className="px-4 py-3 text-slate-600">{kinds.find((item) => item.value === category.kind)?.label}</td>
            <td className="px-4 py-3">
              <Badge tone={category.isActive ? "green" : "gray"}>{category.isActive ? "Active" : "Hidden"}</Badge>
              {category.isSystem && <Badge className="ml-2">System</Badge>}
            </td>
            <td className="px-4 py-3">
              {canEdit && !category.isSystem ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-9 px-3"
                  onClick={() => {
                    setEditing(category);
                    setEditName(category.name);
                    setEditActive(category.isActive);
                  }}
                >
                  Edit
                </Button>
              ) : category.isSystem ? <span className="text-xs text-slate-500">Cannot change</span> : "—"}
            </td>
          </tr>
        ))}
      </Table>
      {editing && (
        <Modal title="Edit category" onClose={() => setEditing(null)}>
          <form className="grid gap-4" onSubmit={handleUpdate}>
            <Input label="Category name" value={editName} onChange={(event) => setEditName(event.target.value)} required maxLength={80} />
            <label className="flex min-h-11 items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" checked={editActive} onChange={(event) => setEditActive(event.target.checked)} />
              Category is active
            </label>
            {update.error && <p role="alert" className="text-sm text-red-700">{message(update.error)}</p>}
            <Button type="submit" disabled={update.isPending}>Save category</Button>
          </form>
        </Modal>
      )}
    </Card>
  );
}
