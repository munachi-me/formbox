"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, ImagePlus, Mail, Trash2, UserRound } from "lucide-react";
import { Avatar, Button, Field, Input, Panel } from "@/components/ui";
import { useToast } from "@/components/Toast";
import { AVATAR_SIZE_LABEL, AVATAR_TYPES, MAX_AVATAR_SIZE } from "@/lib/avatar";
import { cn } from "@/lib/utils";

export function ProfileImageManager({
  initialAvatarUrl,
  storageEnabled,
  name,
}: {
  initialAvatarUrl: string | null;
  storageEnabled: boolean;
  name: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [selected, setSelected] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function choose(file?: File) {
    if (!file) return;
    if (!AVATAR_TYPES[file.type]) {
      toast("Choose a JPEG, PNG, or WebP image.", "error");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      toast(`Profile images must be ${AVATAR_SIZE_LABEL} or smaller.`, "error");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setSelected(file);
    setPreview(URL.createObjectURL(file));
  }

  function cancel() {
    if (preview) URL.revokeObjectURL(preview);
    setSelected(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function save() {
    if (!selected) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", selected);
      const response = await fetch("/api/account/avatar", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not save this image.");
      setAvatarUrl(data.avatarUrl ?? `/api/account/avatar?v=${Date.now()}`);
      cancel();
      toast("Profile picture updated.");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not save this image.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Remove your profile picture? Your initials will be shown instead.")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/account/avatar", { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not remove this image.");
      setAvatarUrl(null);
      cancel();
      toast("Profile picture removed.");
      router.refresh();
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not remove this image.", "error");
    } finally {
      setBusy(false);
    }
  }

  const shown = preview ?? avatarUrl;

  return (
    <Panel title="Profile picture" description="A private image shown only to you across FormBox.">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative">
          {shown ? (
            <Image
              src={shown}
              alt={`${name}'s profile picture`}
              width={96}
              height={96}
              unoptimized
              className="h-20 w-20 rounded-full border border-line object-cover shadow-xs"
            />
          ) : (
            <Avatar name={name} className="h-20 w-20 text-[22px]" />
          )}
          <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-elevated text-muted shadow-xs">
            <Camera className="h-3 w-3" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] leading-5 text-muted">
            JPEG, PNG, or WebP up to {AVATAR_SIZE_LABEL}. The image is stored privately and served through an authenticated route.
          </p>
          {storageEnabled ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label="Choose a profile image"
                onChange={(event) => choose(event.target.files?.[0])}
              />
              {selected ? (
                <>
                  <Button type="button" size="sm" onClick={save} loading={busy}>Save picture</Button>
                  <Button type="button" size="sm" variant="ghost" onClick={cancel} disabled={busy}>Cancel</Button>
                </>
              ) : (
                <Button type="button" size="sm" variant="secondary" onClick={() => inputRef.current?.click()} disabled={busy}>
                  <ImagePlus className="h-3.5 w-3.5" /> {avatarUrl ? "Replace picture" : "Upload picture"}
                </Button>
              )}
              {avatarUrl && !selected ? (
                <Button type="button" size="sm" variant="ghost" onClick={remove} disabled={busy}>
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="mt-3 rounded-lg border border-dashed border-line bg-subtle/50 px-3 py-2.5 text-[11px] leading-5 text-muted">
              Image storage is not configured. You can still update your name and other account settings.
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function ProfileForm({
  initialName,
  email,
}: {
  initialName: string;
  email: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = name.trim() !== initialName;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Could not save your profile.");
      toast("Profile updated.");
      router.refresh();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Could not save your profile.";
      setError(message);
      toast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Personal information" description="How your name appears across your workspace.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" htmlFor="settings-name" hint="2–80 characters">
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input
              id="settings-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={80}
              required
              className="pl-8"
            />
          </div>
        </Field>
        <Field label="Email address" htmlFor="settings-email" hint="Read-only">
          <div className="relative">
            <Mail className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <Input id="settings-email" value={email} readOnly aria-readonly="true" className={cn("pl-8", "bg-subtle/50 text-muted")} />
          </div>
        </Field>
        <p className="rounded-lg border border-line bg-subtle/50 px-3 py-2.5 text-[11px] leading-5 text-muted">
          FormBox signs you in with email and password. Changing your email is not available in this release because it requires a verified email-change flow.
        </p>
        {error ? <p role="alert" className="text-[11.5px] text-danger">{error}</p> : null}
        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" loading={busy} disabled={!dirty || name.trim().length < 2}>Save changes</Button>
          {dirty && <span className="text-[10.5px] text-faint">Unsaved changes</span>}
        </div>
      </form>
    </Panel>
  );
}
