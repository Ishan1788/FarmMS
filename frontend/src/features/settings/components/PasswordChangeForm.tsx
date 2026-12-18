import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ApiError } from "@/api/client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { changePassword } from "../api";

function message(error: unknown): string {
  return error instanceof ApiError ? error.message : error instanceof Error ? error.message : "Could not update password.";
}

export function PasswordChangeForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      setNotice("Password updated.");
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    if (newPassword !== confirmation) {
      setNotice("New password and confirmation do not match.");
      return;
    }
    mutation.mutate({ currentPassword, newPassword });
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold">Change your password</h2>
      <form className="mt-4 grid max-w-xl gap-4" onSubmit={submit}>
        <Input label="Current password" type="password" autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        <Input label="New password" type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
        <Input label="Confirm new password" type="password" autoComplete="new-password" minLength={12} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        {mutation.error && <p role="alert" className="text-sm text-red-700">{message(mutation.error)}</p>}
        {notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}
        <Button type="submit" disabled={mutation.isPending} className="justify-self-start">
          {mutation.isPending ? "Saving…" : "Update password"}
        </Button>
      </form>
    </Card>
  );
}
