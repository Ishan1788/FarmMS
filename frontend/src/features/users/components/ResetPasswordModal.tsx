import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";

export function ResetPasswordModal({
  displayName,
  onClose,
  onReset,
}: {
  displayName: string;
  onClose(): void;
  onReset(password: string): Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onReset(password);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reset password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Reset password: ${displayName}`} onClose={onClose}>
      <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
        <Input label="New password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={256} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Reset password"}</Button>
      </form>
    </Modal>
  );
}
