"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { Badge, Button, Field, Input, Panel } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { formatDateTime } from "@/lib/utils";
import type { DateFormatPreference } from "@/lib/preferences-shared";

type Session = {
  id: string;
  createdAt: string | Date;
  lastActiveAt: string | Date;
  expiresAt: string | Date;
  userAgent: string | null;
  ipHash: string | null;
};

function deviceLabel(userAgent: string | null) {
  if (!userAgent) return "Unknown browser";
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Chrome\//.test(userAgent) ? "Chrome" : /Firefox\//.test(userAgent) ? "Firefox" : /Safari\//.test(userAgent) ? "Safari" : "Browser";
  const platform = /iPhone|iPad/.test(userAgent) ? "iOS" : /Android/.test(userAgent) ? "Android" : /Mac OS X/.test(userAgent) ? "macOS" : /Windows/.test(userAgent) ? "Windows" : /Linux/.test(userAgent) ? "Linux" : "";
  return platform ? `${browser} on ${platform}` : browser;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="relative">
        <LockKeyhole className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          maxLength={128}
          required
          className="pl-8 pr-9"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-faint transition-colors hover:text-ink"
        >
          {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </button>
      </div>
    </Field>
  );
}

export function PasswordSettings() {
  const router = useRouter();
  const { toast } = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const requirements = useMemo(
    () => [
      { label: "At least 8 characters", met: next.length >= 8 },
      { label: "Contains a letter", met: /[a-zA-Z]/.test(next) },
      { label: "Contains a number", met: /[0-9]/.test(next) },
      { label: "Matches confirmation", met: Boolean(next) && next === confirm },
    ],
    [next, confirm]
  );

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (next !== confirm) {
      setError("New passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not change your password.");
      setCurrent("");
      setNext("");
      setConfirm("");
      toast("Password updated. Other sessions were signed out.");
      router.refresh();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Could not change your password.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Password" description="Changing your password signs out every other active session.">
      <form onSubmit={submit} className="space-y-4">
        <PasswordField id="current-password" label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" />
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField id="new-password" label="New password" value={next} onChange={setNext} autoComplete="new-password" hint="8–128 characters" />
          <PasswordField id="confirm-password" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </div>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {requirements.map((item) => (
            <li key={item.label} className={`flex items-center gap-1.5 text-[10.5px] ${item.met ? "text-emerald-600 dark:text-emerald-400" : "text-faint"}`}>
              {item.met ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
              {item.label}
            </li>
          ))}
        </ul>
        {error ? <p role="alert" className="text-[11.5px] text-danger">{error}</p> : null}
        <Button type="submit" size="sm" loading={busy} disabled={!current || requirements.some((item) => !item.met)}>
          <KeyRound className="h-3.5 w-3.5" /> Update password
        </Button>
      </form>
    </Panel>
  );
}

export function SessionSettings({
  sessions,
  currentSessionId,
  timeZone,
  dateFormat,
}: {
  sessions: Session[];
  currentSessionId: string | null;
  timeZone: string;
  dateFormat: DateFormatPreference;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState("");
  const [busyAll, setBusyAll] = useState(false);
  const others = sessions.filter((session) => session.id !== currentSessionId);

  async function revoke(sessionId: string) {
    setBusyId(sessionId);
    try {
      const response = await fetch("/api/account/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not revoke this session.");
      toast("Session signed out.");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not revoke this session.", "error");
    } finally {
      setBusyId("");
    }
  }

  async function revokeOthers() {
    setBusyAll(true);
    try {
      const response = await fetch("/api/account/sessions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not sign out other sessions.");
      toast(`${data.count ?? 0} other session${data.count === 1 ? "" : "s"} signed out.`);
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not sign out other sessions.", "error");
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <Panel
      title="Active sessions"
      description="Devices currently signed in to your account."
      actions={others.length ? (
        <Button type="button" size="xs" variant="outline" onClick={revokeOthers} loading={busyAll}>
          Sign out others
        </Button>
      ) : null}
    >
      {sessions.length ? (
        <ul className="divide-y divide-line">
          {sessions.map((session) => {
            const current = session.id === currentSessionId;
            const mobile = /iPhone|Android|Mobile/i.test(session.userAgent ?? "");
            const Icon = mobile ? Smartphone : Laptop;
            return (
              <li key={session.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-subtle text-muted">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[12px] font-medium text-ink">{deviceLabel(session.userAgent)}</p>
                    {current ? <Badge tone="success" dot>Current</Badge> : null}
                  </div>
                  <p className="mt-0.5 truncate text-[10.5px] text-faint">{session.userAgent ?? "Browser session"}</p>
                  <p className="mt-1 text-[10.5px] text-muted">
                    Started {formatDateTime(session.createdAt, { timeZone, dateFormat })} · Last active {formatDateTime(session.lastActiveAt, { timeZone, dateFormat })}
                  </p>
                </div>
                {!current && currentSessionId ? (
                  <Button type="button" size="xs" variant="ghost" onClick={() => revoke(session.id)} loading={busyId === session.id}>
                    Revoke
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed border-line px-4 py-6 text-center">
          <ShieldCheck className="mx-auto h-5 w-5 text-faint" />
          <p className="mt-2 text-[12px] font-medium text-ink">No tracked sessions</p>
          <p className="mt-0.5 text-[11px] text-muted">
            {currentSessionId ? "No active sessions were found." : "Sign out and back in to enable session tracking for this browser."}
          </p>
        </div>
      )}
    </Panel>
  );
}

export function DeleteAccountSettings() {
  const router = useRouter();
  const { toast } = useToast();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!window.confirm("This permanently deletes your account, forms, responses, preferences, and stored images. This cannot be undone.")) return;
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: password, confirmation }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not delete your account.");
      toast("Your account was deleted.");
      router.replace("/");
      router.refresh();
    } catch (deleteError) {
      const message = deleteError instanceof Error ? deleteError.message : "Could not delete your account.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-danger/25 bg-danger-soft/35 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger">
          <Trash2 className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-[13px] font-semibold text-danger">Delete account</h2>
          <p className="mt-0.5 max-w-2xl text-[11.5px] leading-5 text-muted">
            This permanently deletes your profile, forms, questions, responses, preferences, notifications, and stored images. It cannot be undone.
          </p>
        </div>
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Current password" htmlFor="delete-account-password">
            <Input
              id="delete-account-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </Field>
          <Field label="Type DELETE to confirm" htmlFor="delete-account-confirmation">
            <Input
              id="delete-account-confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="DELETE"
              required
            />
          </Field>
        </div>
        {error ? <p role="alert" className="text-[11.5px] text-danger">{error}</p> : null}
        <Button type="submit" variant="danger" size="sm" disabled={busy || confirmation !== "DELETE" || !password}>
          {busy ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Deleting…</> : "Permanently delete account"}
        </Button>
      </form>
    </section>
  );
}
