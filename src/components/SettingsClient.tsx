"use client";

import { useState } from "react";
import { Button, Field, Input, Panel } from "./ui";
import { useToast } from "./Toast";
import { Avatar } from "./ui";
import { KeyRound, Mail, UserRound } from "lucide-react";

export function SettingsClient({ user }: { user: { name: string; email: string } }) {
  const [name, setName] = useState(user.name);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [error, setError] = useState("");
  const [pwError, setPwError] = useState("");
  const { toast } = useToast();

  async function update(body: object, isPassword = false) {
    const setter = isPassword ? setPasswordBusy : setBusy;
    const err = isPassword ? setPwError : setError;
    setter(true);
    err("");
    try {
      const r = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      toast(isPassword ? "Password updated" : "Profile saved");
      if (isPassword) {
        setCurrent("");
        setNext("");
      } else {
        location.reload();
      }
    } catch (e) {
      err(e instanceof Error ? e.message : "Could not update");
    } finally {
      setter(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <Panel title="Profile information" description="Your name appears in your workspace.">
        <div className="mb-5 flex items-center gap-3">
          <Avatar name={user.name} className="h-11 w-11 text-[13px]" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink">{user.name}</p>
            <p className="truncate text-[11.5px] text-muted">{user.email}</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ name });
          }}
          className="space-y-4"
        >
          <Field label="Full name" htmlFor="profile-name">
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
          </Field>
          <Field label="Email address" htmlFor="profile-email" hint="Not editable">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <Input id="profile-email" value={user.email} disabled className="pl-8" />
            </div>
          </Field>
          {error && (
            <p role="alert" className="text-[11.5px] text-danger">{error}</p>
          )}
          <Button loading={busy} size="sm">Save profile</Button>
        </form>
      </Panel>

      <Panel title="Change password" description="Use at least 8 characters with a letter and a number.">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ currentPassword: current, newPassword: next }, true);
          }}
          className="space-y-4"
        >
          <Field label="Current password" htmlFor="current-pw">
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <Input
                id="current-pw"
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
                className="pl-8"
              />
            </div>
          </Field>
          <Field label="New password" htmlFor="new-pw">
            <Input
              id="new-pw"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
              minLength={8}
            />
          </Field>
          {pwError && (
            <p role="alert" className="text-[11.5px] text-danger">{pwError}</p>
          )}
          <Button loading={passwordBusy} size="sm">Update password</Button>
        </form>
        <div className="mt-5 flex items-start gap-2 border-t border-line pt-4 text-[11px] leading-5 text-faint">
          <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Changing your password does not sign you out of other devices automatically.
        </div>
      </Panel>
    </div>
  );
}
