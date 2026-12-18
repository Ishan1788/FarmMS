import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import type { UserRole } from "../types";

export function CreateUserModal({
  onClose,
  onCreate,
}: {
  onClose(): void;
  onCreate(input: { email: string; displayName: string; password: string; role: UserRole }): Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("EDITOR");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onCreate({ email, displayName, password, role });
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create user.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Create user" onClose={onClose}>
      <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
        <Input label="Display name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={100} />
        <Input label="Email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
        <Select label="Role" value={role} onChange={(event) => setRole(event.target.value as UserRole)}>
          <option value="ADMIN">Admin</option>
          <option value="EDITOR">Editor</option>
          <option value="VIEWER">Viewer</option>
        </Select>
        <Input label="Temporary password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={256} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button type="submit" disabled={saving}>{saving ? "Creating…" : "Create user"}</Button>
      </form>
    </Modal>
  );
}
